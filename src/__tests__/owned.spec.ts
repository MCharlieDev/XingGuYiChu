import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import wardrobeJson from '../data/wardrobe.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import { useWardrobeStore } from '../stores/wardrobe';
import { useWikiStore } from '../stores/wiki';
import {
  OWNED_BITS_PER_PREFIX,
  OWNED_BYTES,
  OWNED_CODE_PREFIX,
  OWNED_CODE_TYPE_OWNED,
  OWNED_ID_PREFIXES,
  OwnedCodeError,
  decodeOwnedCode,
  encodeOwnedCode,
  ownedCodeErrorMessage,
} from '../lib/ownedCode';
import { OWNED_STORAGE_KEY, readOwnedIds, writeOwnedIds } from '../lib/ownedStorage';
import { fnv1a32Bytes } from '../lib/shareCode';

// ---------------------------------------------------------------------------
// 测试夹具
// ---------------------------------------------------------------------------

/** 真实全量数据：用于验证「693 件可拥有」的计数与筛选（730 总条目 = 633 散件 + 37 套装 + 60 妆发） */
const data = parseWardrobeData(wardrobeJson);

/** 内存版 localStorage，可注入 setItem 失败模拟配额满 */
function createMemoryStorage(options: { failWrites?: boolean } = {}): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      if (options.failWrites) throw new Error('QuotaExceededError');
      map.set(key, String(value));
    },
  };
}

let storage: Storage;

function stubStorage(next: Storage): void {
  storage = next;
  vi.stubGlobal('localStorage', next);
  // store 通过 window.localStorage 取存储（与浏览器一致），Node 测试里补一个最小 window
  // toast 会用 window.setTimeout 自动消失，这里补一个空实现避免 Node 环境报错
  vi.stubGlobal('window', { localStorage: next, setTimeout: () => 1 });
}

async function freshStores() {
  setActivePinia(createPinia());
  const wardrobe = useWardrobeStore();
  await wardrobe.loadWardrobe(async () => data);
  const wiki = useWikiStore();
  return { wardrobe, wiki };
}

beforeEach(() => {
  stubStorage(createMemoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// 1. 拥有码编解码
// ---------------------------------------------------------------------------

describe('拥有码 XGYG3（bitset）', () => {
  it('空清单也能编码：固定长度 609 字符，可解码回空数组', () => {
    const code = encodeOwnedCode([]);
    expect(code.startsWith(`${OWNED_CODE_PREFIX}.`)).toBe(true);
    expect(code).toHaveLength(609);
    expect(decodeOwnedCode(code)).toEqual([]);
    // 基础参数：14 个前缀 × 255 位 = 3570 位 → 447 字节；载荷 1+447+4=452 字节 → base64url 603 字符 → 加前缀 609
    expect(OWNED_ID_PREFIXES).toHaveLength(14);
    expect(OWNED_BITS_PER_PREFIX).toBe(255);
    expect(OWNED_BYTES).toBe(447);
  });

  it('跨全部 14 个前缀、边界序号（1 / 255）往返一致，并按前缀顺序输出', () => {
    const ids = [
      'top-001',
      'top-255',
      'onepiece-053',
      'acc-held-018',
      'acc-head-112',
      'hair-029',
      'brow-008',
      'eye-023',
      'bottom-103',
      'socks-058',
      'shoes-079',
      'acc-face-033',
      'acc-ear-009',
      'acc-back-015',
      'acc-hand-018',
    ];
    const code = encodeOwnedCode(ids);
    const decoded = decodeOwnedCode(code);
    // 解码顺序 = OWNED_ID_PREFIXES 顺序 + 序号升序
    expect([...decoded].sort()).toEqual([...ids].sort());
    expect(decoded[0]).toBe('onepiece-053');
    expect(decoded).toHaveLength(ids.length);

    // 顺序固定，重新编码得到同一个码（不受输入顺序影响）
    expect(encodeOwnedCode([...ids].reverse())).toBe(code);
  });

  it('重复 ID 只记一次；越界 / 未知前缀 / 套装 / 妆发以外的编号被忽略', () => {
    const decoded = decodeOwnedCode(
      encodeOwnedCode(['top-001', 'top-001', 'top-000', 'top-256', 'unknown-001', 'suit-001', 'hair-x']),
    );
    expect(decoded).toEqual(['top-001']);
  });

  it('单个位图改动可被还原；写入多件后逐位不串位', () => {
    const a = decodeOwnedCode(encodeOwnedCode(['top-001']));
    const b = decodeOwnedCode(encodeOwnedCode(['top-002']));
    expect(a).toEqual(['top-001']);
    expect(b).toEqual(['top-002']);
    expect(decodeOwnedCode(encodeOwnedCode(['acc-held-018', 'acc-hand-018']))).toEqual([
      'acc-hand-018',
      'acc-held-018',
    ]);
  });

  it('非 XGYG3 / 缺分隔 / 非法字符 / 过短 → INVALID_FORMAT 且提示「这不是有效的拥有码」', () => {
    for (const bad of ['', 'XGYG3', 'XGYG2.AAAA', 'XGYG3.@@@@', 'XGYG3.abc', 'XGYG3.AAAA.AAAA']) {
      let caught: unknown;
      try {
        decodeOwnedCode(bad);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(OwnedCodeError);
      expect((caught as OwnedCodeError).code).toBe('INVALID_FORMAT');
      expect(ownedCodeErrorMessage(caught)).toBe('这不是有效的拥有码');
    }
  });

  it('改动数据任意一个字符 → 校验失败，不写入半截结果', () => {
    const code = encodeOwnedCode(['top-001', 'hair-001']);
    const body = code.slice(OWNED_CODE_PREFIX.length + 1);
    // 翻转数据段中部的字符（base64url 字母表内），保持长度合法
    const index = 100;
    const original = body[index]!;
    const replacement = original === 'A' ? 'B' : 'A';
    const corrupted = `${OWNED_CODE_PREFIX}.${body.slice(0, index)}${replacement}${body.slice(index + 1)}`;
    let caught: unknown;
    try {
      decodeOwnedCode(corrupted);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(OwnedCodeError);
    expect(['CHECKSUM_MISMATCH', 'INVALID_FORMAT']).toContain((caught as OwnedCodeError).code);
    expect(ownedCodeErrorMessage(caught)).toBe('这不是有效的拥有码');
  });

  it('载荷类型不是 3（例如旧搭配码的 type=1）→ UNSUPPORTED_TYPE，提示更新工具', () => {
    const payload = new Uint8Array(1 + OWNED_BYTES);
    payload[0] = 1; // 旧容器类型
    const checksum = fnv1a32Bytes(payload);
    const bytes = new Uint8Array(payload.length + 4);
    bytes.set(payload);
    const offset = payload.length;
    bytes[offset] = (checksum >>> 24) & 0xff;
    bytes[offset + 1] = (checksum >>> 16) & 0xff;
    bytes[offset + 2] = (checksum >>> 8) & 0xff;
    bytes[offset + 3] = checksum & 0xff;
    const code = `${OWNED_CODE_PREFIX}.${Buffer.from(bytes).toString('base64url')}`;

    let caught: unknown;
    try {
      decodeOwnedCode(code);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(OwnedCodeError);
    expect((caught as OwnedCodeError).code).toBe('UNSUPPORTED_TYPE');
    expect((caught as Error).message).toBe('暂不支持此码，请更新工具');
    expect(ownedCodeErrorMessage(caught)).toBe('暂不支持此码，请更新工具');
    expect(OWNED_CODE_TYPE_OWNED).toBe(3);
  });

  it('规范 base64url：无 = 填充，只含 A-Z a-z 0-9 - _', () => {
    const code = encodeOwnedCode(['top-001', 'bottom-002', 'eye-023']);
    const body = code.slice(OWNED_CODE_PREFIX.length + 1);
    expect(body).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(body).not.toContain('=');
  });
});

// ---------------------------------------------------------------------------
// 2. 本地存档 ownedStorage
// ---------------------------------------------------------------------------

describe('已拥有存档 localStorage', () => {
  it('空存储 / 非法 JSON / 错版本 / 错形状都安全回落为空数组', () => {
    expect(readOwnedIds(null)).toEqual([]);
    expect(readOwnedIds(storage)).toEqual([]);
    for (const raw of ['not json', 'null', '{}', '[]', '{"version":2,"ids":["top-001"]}', '{"version":1,"ids":"top-001"}']) {
      storage.setItem(OWNED_STORAGE_KEY, raw);
      expect(readOwnedIds(storage)).toEqual([]);
    }
  });

  it('读取时去重、只保留非空字符串 ID', () => {
    storage.setItem(
      OWNED_STORAGE_KEY,
      JSON.stringify({ version: 1, ids: ['top-001', 'top-001', '', 7, null, 'hair-001'], updatedAt: 1 }),
    );
    expect(readOwnedIds(storage)).toEqual(['top-001', 'hair-001']);
  });

  it('写入结构为 {version:1, ids, updatedAt}，重复 ID 只存一次', () => {
    expect(writeOwnedIds(storage, ['top-001', 'top-001', 'bottom-001'])).toBe(true);
    const raw = storage.getItem(OWNED_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!) as { version: number; ids: string[]; updatedAt: number };
    expect(parsed.version).toBe(1);
    expect(parsed.ids).toEqual(['top-001', 'bottom-001']);
    expect(typeof parsed.updatedAt).toBe('number');
    expect(parsed.updatedAt).toBeGreaterThan(0);
    expect(readOwnedIds(storage)).toEqual(['top-001', 'bottom-001']);
  });

  it('空清单会移除这个 key（不留下空的 ids 数组）', () => {
    writeOwnedIds(storage, ['top-001']);
    expect(writeOwnedIds(storage, [])).toBe(true);
    expect(storage.getItem(OWNED_STORAGE_KEY)).toBeNull();
    expect(readOwnedIds(storage)).toEqual([]);
  });

  it('存储不可用 / setItem 抛错时返回 false 而不是崩掉', () => {
    expect(writeOwnedIds(null, ['top-001'])).toBe(false);
    const failing = createMemoryStorage({ failWrites: true });
    expect(writeOwnedIds(failing, ['top-001'])).toBe(false);
  });

  it('getItem 抛错时读取安全返回空数组', () => {
    const throwing: Storage = {
      ...createMemoryStorage(),
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(readOwnedIds(throwing)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 3. 拥有状态、筛选、联动
// ---------------------------------------------------------------------------

describe('wardrobe store：已拥有清单', () => {
  it('总数 693（633 散件 + 60 妆发），套装不计入可拥有；未拥有 = 693 - 已拥有', async () => {
    const { wardrobe } = await freshStores();
    expect(wardrobe.allWearableClothing).toHaveLength(633);
    expect(wardrobe.allMakeupItems).toHaveLength(60);
    expect(wardrobe.allSuits).toHaveLength(37);
    expect(wardrobe.ownableIdSet.size).toBe(693);
    expect(wardrobe.ownedCount).toBe(0);
    expect(wardrobe.unownedCount).toBe(693);
    expect(wardrobe.ownedIdSet.size).toBe(0);
  });

  it('标记 / 取消标记单品会写入 localStorage；未知 ID 与套装 ID 不被接受', async () => {
    const { wardrobe } = await freshStores();

    expect(wardrobe.toggleOwned('top-001')).toBe(true);
    expect(wardrobe.isOwned('top-001')).toBe(true);
    expect(wardrobe.ownedCount).toBe(1);
    expect(wardrobe.unownedCount).toBe(692);
    let stored = JSON.parse(storage.getItem(OWNED_STORAGE_KEY)!) as { ids: string[] };
    expect(stored.ids).toEqual(['top-001']);
    expect(wardrobe.ownedIdSet.has('top-001')).toBe(true);

    // 套装 ID 不是可拥有单品；未知 ID 同样忽略
    wardrobe.setOwned('suit-001', true);
    wardrobe.setOwned('ghost-001', true);
    expect(wardrobe.ownedCount).toBe(1);
    expect(wardrobe.isOwned('suit-001')).toBe(false);
    stored = JSON.parse(storage.getItem(OWNED_STORAGE_KEY)!) as { ids: string[] };
    expect(stored.ids).toEqual(['top-001']);

    expect(wardrobe.toggleOwned('top-001')).toBe(false);
    expect(wardrobe.ownedCount).toBe(0);
    expect(storage.getItem(OWNED_STORAGE_KEY)).toBeNull();
  });

  it('首次加载时会丢弃当前数据中已不存在的旧 ID，并回写清理后的清单', async () => {
    storage.setItem(
      OWNED_STORAGE_KEY,
      JSON.stringify({ version: 1, ids: ['top-001', 'ghost-001', 'suit-001', 'hair-001'], updatedAt: 1 }),
    );
    const { wardrobe } = await freshStores();
    expect([...wardrobe.validOwnedIds].sort()).toEqual(['hair-001', 'top-001']);
    expect(wardrobe.ownedCount).toBe(2);
    // 旧 suit ID 不是可拥有 ID，被剔除
    const stored = JSON.parse(storage.getItem(OWNED_STORAGE_KEY)!) as { ids: string[] };
    expect([...stored.ids].sort()).toEqual(['hair-001', 'top-001']);
  });

  it('刷新后新 store 从 localStorage 恢复清单', async () => {
    const first = await freshStores();
    first.wardrobe.setOwned('top-001', true);
    first.wardrobe.setOwned('eye-023', true);

    const second = await freshStores();
    expect(second.wardrobe.ownedCount).toBe(2);
    expect(second.wardrobe.isOwned('top-001')).toBe(true);
    expect(second.wardrobe.isOwned('eye-023')).toBe(true);
  });

  it('setOwnedMany 只处理有效可拥有 ID；importOwned 的 merge / replace 语义正确', async () => {
    const { wardrobe } = await freshStores();

    wardrobe.setOwnedMany(['top-001', 'ghost-001', 'suit-001', 'hair-001'], true);
    expect([...wardrobe.validOwnedIds].sort()).toEqual(['hair-001', 'top-001']);

    wardrobe.setOwnedMany(['top-001', 'ghost-009'], false);
    expect([...wardrobe.validOwnedIds]).toEqual(['hair-001']);

    wardrobe.importOwned(['bottom-001', 'top-001', 'ghost-001'], 'merge');
    expect([...wardrobe.validOwnedIds].sort()).toEqual(['bottom-001', 'hair-001', 'top-001']);

    wardrobe.importOwned(['eye-023', 'ghost-002'], 'replace');
    expect([...wardrobe.validOwnedIds]).toEqual(['eye-023']);
    const stored = JSON.parse(storage.getItem(OWNED_STORAGE_KEY)!) as { ids: string[] };
    expect(stored.ids).toEqual(['eye-023']);
  });

  it('整套拥有：suitOwnedInfo 按全部组件（含妆发）计算，部分拥有不算完整；可整套标记 / 取消', async () => {
    const { wardrobe } = await freshStores();
    const suit = wardrobe.allSuits[0]!;
    const ids = wardrobe.suitOwnedIds(suit);
    expect(ids.length).toBeGreaterThan(0);
    // 组件都能在真实数据里解析到（无缺失）
    expect(wardrobe.resolveSuitParts(suit).every((part) => part.item !== null)).toBe(true);

    let info = wardrobe.suitOwnedInfo(suit);
    expect(info).toEqual({ total: ids.length, owned: 0, complete: false });

    // 只标其中一件（或前 n-1 件）不算完整
    wardrobe.setOwnedMany(ids.slice(0, Math.max(0, ids.length - 1)), true);
    info = wardrobe.suitOwnedInfo(suit);
    expect(info.owned).toBe(Math.max(0, ids.length - 1));
    expect(info.complete).toBe(false);

    wardrobe.setOwnedMany([ids[ids.length - 1]!], true);
    info = wardrobe.suitOwnedInfo(suit);
    expect(info.owned).toBe(ids.length);
    expect(info.complete).toBe(true);

    wardrobe.setOwnedMany(ids, false);
    info = wardrobe.suitOwnedInfo(suit);
    expect(info).toEqual({ total: ids.length, owned: 0, complete: false });
  });

  it('拥有筛选与其他筛选 AND：已拥有只留已标记；未拥有只留未标记；套装备注不出现', async () => {
    const { wardrobe } = await freshStores();
    wardrobe.setOwned('top-001', true);
    wardrobe.setOwnedFilter('owned');
    expect(wardrobe.filteredClothing.map((item) => item.id)).toEqual(['top-001']);
    expect(wardrobe.hasActiveFilters).toBe(true);

    wardrobe.setOwnedFilter('unowned');
    const unowned = wardrobe.filteredClothing;
    expect(unowned.some((item) => item.id === 'top-001')).toBe(false);
    expect(unowned).toHaveLength(wardrobe.categoryCounts.top - 1);

    // 已拥有 + 部位页签（下装）：结果为空
    wardrobe.setCategoryTab('bottom');
    wardrobe.setOwnedFilter('owned');
    expect(wardrobe.filteredClothing).toEqual([]);

    // 重置全部条件
    wardrobe.resetFilters();
    expect(wardrobe.ownedFilter).toBe('all');
    expect(wardrobe.hasActiveFilters).toBe(false);
    expect(wardrobe.filteredClothing).toHaveLength(wardrobe.categoryCounts.bottom);
  });

  it('颜色筛选：单选、再点取消；多色单品含所选色即出现；与其他筛选 AND；重置清空', async () => {
    const { wardrobe } = await freshStores();
    const tops = wardrobe.allWearableClothing.filter((item) => item.category === 'top');
    const multi = tops.find((item) => item.colors.length > 1)!;
    expect(multi).toBeDefined();

    // 取多色单品的第二个颜色（保证不是第一色）
    const color = multi.colors[1]!;
    wardrobe.toggleColorFilter(color);
    expect(wardrobe.colorFilter).toBe(color);
    expect(wardrobe.filteredClothing.every((item) => item.colors.includes(color))).toBe(true);
    expect(wardrobe.filteredClothing.some((item) => item.id === multi.id)).toBe(true);

    // 再点同一色 → 取消
    wardrobe.toggleColorFilter(color);
    expect(wardrobe.colorFilter).toBeNull();

    // setColorFilter(null) 同样清空；设置后 hasActiveFilters 为 true
    wardrobe.setColorFilter(color);
    expect(wardrobe.hasActiveFilters).toBe(true);
    wardrobe.setColorFilter(null);
    expect(wardrobe.hasActiveFilters).toBe(false);

    wardrobe.setColorFilter(color);
    wardrobe.resetFilters();
    expect(wardrobe.colorFilter).toBeNull();

    // 颜色筛选与拥有筛选叠加：不满足其中任一条件都不会出现
    wardrobe.setOwnedFilter('owned');
    wardrobe.toggleColorFilter(color);
    expect(wardrobe.filteredClothing).toEqual([]);
  });

  it('generateOwnedCode 与 decodeOwnedCode 往返一致；清空会回「全部」并移除存储', async () => {
    const { wardrobe } = await freshStores();
    wardrobe.setOwnedMany(['top-001', 'acc-held-018', 'hair-001', 'eye-023'], true);
    const code = wardrobe.generateOwnedCode();
    expect(decodeOwnedCode(code).sort()).toEqual(['acc-held-018', 'eye-023', 'hair-001', 'top-001'].sort());

    wardrobe.setOwnedFilter('owned');
    wardrobe.clearOwned();
    expect(wardrobe.ownedCount).toBe(0);
    expect(wardrobe.ownedFilter).toBe('all');
    expect(storage.getItem(OWNED_STORAGE_KEY)).toBeNull();
  });

  it('写入失败（配额满）不阻断会话内标记：ownedCount 仍生效，仅提示一次错误', async () => {
    stubStorage(createMemoryStorage({ failWrites: true }));
    const { wardrobe } = await freshStores();
    // toast 队列是模块级状态，直接检查错误提示是否入队（不校验视觉样式）
    const { useToast } = await import('../composables/useToast');
    const { toasts } = useToast();
    toasts.value = [];

    expect(() => wardrobe.toggleOwned('top-001')).not.toThrow();
    expect(wardrobe.isOwned('top-001')).toBe(true);
    expect(wardrobe.ownedCount).toBe(1);
    expect(toasts.value.some((item) => item.message === '当前浏览器无法保存，已拥有标记不会保存')).toBe(true);
    expect(storage.getItem(OWNED_STORAGE_KEY)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 4. 图鉴 store 的拥有筛选
// ---------------------------------------------------------------------------

describe('wiki store：已拥有 / 未拥有筛选', () => {
  it('散件与妆发按拥有状态过滤；套装按组件是否齐全计入；计数与条目一致', async () => {
    const { wardrobe, wiki } = await freshStores();
    expect(wiki.entries).toHaveLength(730);
    expect(wiki.ownedFilter).toBe('all');
    expect(wiki.hasAnyCondition).toBe(false);

    wardrobe.setOwnedMany(['top-001', 'hair-001'], true);
    wiki.setOwnedFilter('owned');
    expect(wiki.ownedFilter).toBe('owned');
    expect(wiki.hasAnyCondition).toBe(true);
    expect(wiki.matchedClothing.map((item) => item.id)).toEqual(['top-001']);
    expect(wiki.matchedMakeup.map((item) => item.id)).toEqual(['hair-001']);
    // 两件不是同一套的完整组件时，已拥有套装应为 0（若恰好某套齐全则至少 1 且都是完整套）
    for (const suit of wiki.matchedSuits) {
      expect(wardrobe.suitOwnedInfo(suit).complete).toBe(true);
    }

    wiki.setOwnedFilter('unowned');
    expect(wiki.matchedClothing).toHaveLength(632);
    expect(wiki.matchedMakeup).toHaveLength(59);
    expect(wiki.matchedClothing.some((item) => item.id === 'top-001')).toBe(false);

    wiki.setOwnedFilter('all');
    expect(wiki.entries).toHaveLength(730);
  });

  it('套装只有全部组件拥有才出现在「已拥有」中；部分拥有仍算未拥有', async () => {
    const { wardrobe, wiki } = await freshStores();
    // 找到一套组件全部可解析的套装
    const suit = wardrobe.allSuits.find((candidate) => {
      const parts = wardrobe.resolveSuitParts(candidate);
      return parts.length > 0 && parts.every((part) => part.item !== null);
    })!;
    const ids = wardrobe.suitOwnedIds(suit);
    expect(ids.length).toBeGreaterThan(1);

    // 只标一件 → 未拥有里有它，已拥有里没有
    wardrobe.setOwned(ids[0]!, true);
    wiki.setOwnedFilter('unowned');
    expect(wiki.matchedSuits.some((entry) => entry.id === suit.id)).toBe(true);
    wiki.setOwnedFilter('owned');
    expect(wiki.matchedSuits.some((entry) => entry.id === suit.id)).toBe(false);

    // 补齐剩余组件 → 已拥有里有它，未拥有里没有
    wardrobe.setOwnedMany(ids.slice(1), true);
    wiki.setOwnedFilter('unowned');
    expect(wiki.matchedSuits.some((entry) => entry.id === suit.id)).toBe(false);
    wiki.setOwnedFilter('owned');
    expect(wiki.matchedSuits.some((entry) => entry.id === suit.id)).toBe(true);
  });

  it('拥有筛选与关键字 / 类型页签叠加；resetWikiFilters 一并清空拥有筛选', async () => {
    const { wardrobe, wiki } = await freshStores();
    wardrobe.setOwned('top-001', true);
    wiki.setOwnedFilter('owned');
    wiki.kind = 'makeup';
    expect(wiki.entries).toEqual([]);
    wiki.kind = 'all';
    wiki.keyword = 'top-001';
    expect(wiki.entries).toHaveLength(1);
    expect(wiki.entries[0]?.type).toBe('clothing');

    wiki.resetWikiFilters();
    expect(wiki.ownedFilter).toBe('all');
    expect(wiki.keyword).toBe('');
    expect(wiki.kind).toBe('all');
    expect(wiki.entries).toHaveLength(730);
    // 图鉴的拥有筛选不会改动工作区的搭配状态
    expect(wardrobe.ownedCount).toBe(1);
  });
});
