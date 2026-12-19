/**
 * 界面相关的状态测试：
 * - 当前搭配持久化到 localStorage（写入 / 恢复 / 清空 / 损坏存档 / 宽容裁剪）；
 * - applySnapshot 严格导入（失败不改动现有搭配与存档）；
 * - 搜索关键字、hasAnySelection；
 * - 图鉴 store 的入口 tab、六维筛选与关键字组合。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import wardrobeMock from '../mock/data.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import {
  OUTFIT_STORAGE_KEY,
  readStoredOutfit,
  writeStoredOutfit,
  type StorageLike,
} from '../lib/outfitStorage';
import { useWardrobeStore } from '../stores/wardrobe';
import { useWikiStore } from '../stores/wiki';
import type { OutfitSnapshot } from '../types';

const baseData = parseWardrobeData(wardrobeMock);

interface MemoryStorage extends StorageLike {
  /** 读取当前存档原文（没有则 null） */
  dump(): string | null;
  clear(): void;
}

/** 只实现 localStorage 用到的三个方法，用来注入测试替身 */
function createMemoryStorage(): MemoryStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => map.get(OUTFIT_STORAGE_KEY) ?? null,
    clear: () => {
      map.clear();
    },
  };
}

let storage: MemoryStorage;

beforeEach(() => {
  setActivePinia(createPinia());
  storage = createMemoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function loadedStore(data: unknown = baseData) {
  const store = useWardrobeStore();
  await store.loadWardrobe(async () => data);
  return store;
}

/** 新建一个 Pinia 实例并重新加载，模拟「刷新页面后重新打开」 */
async function reloadIntoFreshStore() {
  setActivePinia(createPinia());
  return loadedStore();
}

function readDump(): { version: number; snapshot: OutfitSnapshot } {
  const raw = storage.dump();
  expect(raw).not.toBeNull();
  return JSON.parse(raw ?? '{}') as { version: number; snapshot: OutfitSnapshot };
}

describe('localStorage 搭配存档', () => {
  it('没有 window / localStorage 时静默降级：读写不抛错', async () => {
    vi.unstubAllGlobals();
    const store = await loadedStore();
    expect(() => store.selectClothing('top-001')).not.toThrow();
    expect(store.selectedClothing.top).toBe('top-001');
    // 直接调用存储工具，null 存储返回安全结果
    expect(readStoredOutfit(null)).toBeNull();
    expect(writeStoredOutfit(null, store.outfitSnapshot)).toBe(false);
  });

  it('空搭配加载后不写存档；选中服饰 / 妆发 / 换色都会立即写入', async () => {
    const store = await loadedStore();
    expect(storage.dump()).toBeNull();

    store.selectClothing('top-001');
    expect(readDump().snapshot).toEqual({
      clothing: ['top-001'],
      hair: null,
      brow: null,
      eye: null,
    });

    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');

    const parsed = readDump();
    expect(parsed.version).toBe(1);
    expect(parsed.snapshot).toEqual({
      clothing: ['top-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-pink' },
      brow: null,
      eye: null,
    });
  });

  it('重新进入（新的 Pinia + 重新加载）后能完整还原服饰、妆发与颜色', async () => {
    const first = await loadedStore();
    first.selectClothing('top-002');
    first.selectClothing('accessory-001');
    first.selectMakeup('hair', 'hair-001');
    first.setMakeupColor('hair', 'hair-blue');
    const saved = first.outfitSnapshot;

    const second = await reloadIntoFreshStore();
    expect(second.status).toBe('ready');
    expect(second.outfitSnapshot).toEqual(saved);
    expect(second.selectedClothing.top).toBe('top-002');
    expect(second.selectedClothing['accessory:head']).toBe('accessory-001');
    expect(second.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-blue' });
    expect(second.hasAnySelection).toBe(true);
    expect(second.selectedHairColor?.id).toBe('hair-blue');
  });

  it('toggle 取消、clearClothingSlot 与 clearOutfit 都会同步存档；清空后存档 key 被移除', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');
    store.selectClothing('accessory-001');
    store.toggleClothing('top-001');
    expect(readDump().snapshot.clothing).toEqual(['accessory-001']);

    store.clearClothingSlot('accessory:head');
    expect(storage.dump()).toBeNull();

    store.selectMakeup('hair', 'hair-001');
    expect(storage.dump()).not.toBeNull();
    store.clearOutfit();
    expect(storage.dump()).toBeNull();

    const again = await reloadIntoFreshStore();
    expect(again.hasAnySelection).toBe(false);
    expect(again.makeupSelection.hair).toBeNull();
  });

  it('宽容恢复：丢弃不存在的物品、不支持的妆发颜色，槽位冲突时保留先读到的一件，并回写裁剪结果', async () => {
    storage.setItem(
      OUTFIT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        snapshot: {
          clothing: ['top-001', 'top-002', 'bottom-001'],
          hair: { itemId: 'hair-001', colorId: 'hair-purple' },
          brow: null,
          eye: { itemId: 'eye-001', colorId: 'eye-amber' },
        },
      }),
    );

    const store = await loadedStore();
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothing.bottom).toBeNull();
    expect(store.makeupSelection.hair).toBeNull();
    expect(store.makeupSelection.eye).toBeNull();

    expect(readDump().snapshot).toEqual({
      clothing: ['top-001'],
      hair: null,
      brow: null,
      eye: null,
    });
  });

  it('损坏的 JSON、不认识的版本、错误的快照形状都会被忽略，不影响数据加载', async () => {
    storage.setItem(OUTFIT_STORAGE_KEY, '{broken');
    let store = await loadedStore();
    expect(store.status).toBe('ready');
    expect(store.hasAnySelection).toBe(false);
    expect(storage.dump()).toBe('{broken'); // 读取失败不主动清别人的存档

    storage.setItem(
      OUTFIT_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        snapshot: { clothing: ['top-001'], hair: null, brow: null, eye: null },
      }),
    );
    store = await reloadIntoFreshStore();
    expect(store.hasAnySelection).toBe(false);

    storage.setItem(
      OUTFIT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        snapshot: { clothing: 'top-001', hair: null, brow: null, eye: null },
      }),
    );
    store = await reloadIntoFreshStore();
    expect(store.status).toBe('ready');
    expect(store.hasAnySelection).toBe(false);
  });

  it('存储写入抛错（如配额已满）不影响本次会话的选择', async () => {
    const failing: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    vi.stubGlobal('window', { localStorage: failing });

    const store = await loadedStore();
    expect(() => store.selectClothing('top-001')).not.toThrow();
    expect(store.selectedClothing.top).toBe('top-001');
    expect(writeStoredOutfit(failing, store.outfitSnapshot)).toBe(false);
  });
});

describe('applySnapshot 严格导入', () => {
  it('合法快照整体替换当前搭配，并写入存档', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');

    const incoming: OutfitSnapshot = {
      clothing: ['top-002', 'accessory-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-blue' },
      brow: null,
      eye: null,
    };
    store.applySnapshot(incoming);

    expect(store.outfitSnapshot).toEqual(incoming);
    expect(store.selectedClothing.top).toBe('top-002');
    expect(store.selectedClothing['accessory:head']).toBe('accessory-001');
    expect(readDump().snapshot).toEqual(incoming);
  });

  it('空快照可以导入（用于整体清空）', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');
    store.applySnapshot({ clothing: [], hair: null, brow: null, eye: null });
    expect(store.hasAnySelection).toBe(false);
    expect(storage.dump()).toBeNull();
  });

  it('包含不存在的服饰时整体拒绝：抛中文错误，当前搭配与存档保持不变', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');
    store.selectMakeup('hair', 'hair-001');
    const before = store.outfitSnapshot;
    const storedBefore = storage.dump();

    expect(() =>
      store.applySnapshot({
        clothing: ['top-002', 'ghost-001'],
        hair: null,
        brow: null,
        eye: null,
      }),
    ).toThrow(/无法导入这套搭配.*ghost-001/);

    expect(store.outfitSnapshot).toEqual(before);
    expect(storage.dump()).toBe(storedBefore);
  });

  it('包含物品不支持的妆发颜色（即使色盘里存在）时整体拒绝', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');
    const before = store.outfitSnapshot;

    expect(() =>
      store.applySnapshot({
        clothing: [],
        hair: { itemId: 'hair-001', colorId: 'hair-purple' },
        brow: null,
        eye: null,
      }),
    ).toThrow(/不支持颜色/);

    expect(store.outfitSnapshot).toEqual(before);
  });

  it('同一槽位放两件服饰时整体拒绝', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');
    const before = store.outfitSnapshot;

    expect(() =>
      store.applySnapshot({
        clothing: ['top-001', 'top-002'],
        hair: null,
        brow: null,
        eye: null,
      }),
    ).toThrow(/同一个槽位/);
    expect(store.outfitSnapshot).toEqual(before);
  });

  it('未加载数据时导入任何非空快照都会失败并保持空状态', async () => {
    const store = useWardrobeStore();
    expect(() =>
      store.applySnapshot({
        clothing: ['top-001'],
        hair: null,
        brow: null,
        eye: null,
      }),
    ).toThrow(/无法导入这套搭配/);
    expect(store.hasAnySelection).toBe(false);
  });
});

describe('搜索关键字与 hasAnySelection', () => {
  it('初始没有任何选择；只选一件妆发也算已选', async () => {
    const store = await loadedStore();
    expect(store.hasAnySelection).toBe(false);
    store.selectMakeup('hair', 'hair-001');
    expect(store.hasAnySelection).toBe(true);
  });

  it('setKeyword 按名称或编号忽略大小写包含匹配，并计入 hasActiveFilters', async () => {
    const store = await loadedStore();
    expect(store.hasActiveFilters).toBe(false);

    store.setKeyword('泡泡');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001']);
    expect(store.hasActiveFilters).toBe(true);

    store.setKeyword('TOP-002');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-002']);

    // 搜索只在当前部位页签内生效：切到饰品页签才能搜到 accessory-001
    store.setCategoryTab('accessory');
    store.setKeyword('  accessory  ');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    store.setKeyword('不存在的名字');
    expect(store.filteredClothing).toEqual([]);

    store.setCategoryTab('top');
    store.setKeyword('   ');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001', 'top-002']);
    expect(store.hasActiveFilters).toBe(false);
  });

  it('关键字与标签筛选是「且」的关系；resetFilters 同时清掉关键字', async () => {
    const store = await loadedStore();
    store.toggleFilterValue('styles', 'classic');
    store.setKeyword('奶油');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001']);

    store.setKeyword('贝雷帽');
    expect(store.filteredClothing).toEqual([]);

    store.resetFilters();
    expect(store.keyword).toBe('');
    expect(store.hasActiveFilters).toBe(false);
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001', 'top-002']);
  });
});

describe('图鉴 store：入口 tab、六维筛选与关键字', () => {
  it('全部入口列出服饰 + 妆发；妆发入口只列妆发且忽略服饰维度筛选', async () => {
    await loadedStore();
    const wiki = useWikiStore();
    expect(wiki.totalCount).toBe(4);
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual([
      'top-001',
      'top-002',
      'accessory-001',
      'hair-001',
    ]);

    wiki.kind = 'makeup';
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['hair-001']);

    // 在妆发入口下切换服饰维度，不会影响妆发结果
    wiki.toggleWikiFilterValue('categories', 'top');
    expect(wiki.hasClothingFilters).toBe(true);
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['hair-001']);

    wiki.kind = 'clothing';
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['top-001', 'top-002']);
  });

  it('全部入口下只要选了任一服饰维度，妆发就被排除', async () => {
    await loadedStore();
    const wiki = useWikiStore();
    wiki.toggleWikiFilterValue('materials', 'fabric');
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['top-001']);
    expect(wiki.entries.every((entry) => entry.type === 'clothing')).toBe(true);
  });

  it('多维度叠加：风格 sweet + 尺码 L 只剩饰品；再叠加颜色 black 仍命中', async () => {
    await loadedStore();
    const wiki = useWikiStore();
    wiki.toggleWikiFilterValue('styles', 'romantic');
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['top-001', 'accessory-001']);

    wiki.toggleWikiFilterValue('sizes', 'L');
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['accessory-001']);

    wiki.toggleWikiFilterValue('colors', 'black');
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['accessory-001']);

    // 再点一次取消颜色筛选
    wiki.toggleWikiFilterValue('colors', 'black');
    wiki.toggleWikiFilterValue('colors', 'brown');
    expect(wiki.entries).toEqual([]);
  });

  it('关键字同时搜服饰与妆发的名称 / 编号；重置恢复全部条件', async () => {
    await loadedStore();
    const wiki = useWikiStore();

    wiki.keyword = 'hair';
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['hair-001']);
    expect(wiki.entries[0]?.type).toBe('makeup');

    wiki.keyword = '暮色';
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['top-002']);

    wiki.keyword = '';
    wiki.toggleWikiFilterValue('sources', 'gacha');
    expect(wiki.hasAnyCondition).toBe(true);
    expect(wiki.entries.map((entry) => entry.item.id)).toEqual(['top-002']);

    wiki.resetWikiFilters();
    expect(wiki.hasAnyCondition).toBe(false);
    expect(wiki.entries).toHaveLength(4);
  });
});
