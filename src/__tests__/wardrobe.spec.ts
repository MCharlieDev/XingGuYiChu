import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import wardrobeMock from '../mock/data.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import {
  decodeShareCode,
  encodeShareCode,
  fnv1a32,
  fnv1a32Bytes,
  SHARE_CODE_PREFIX,
  SHARE_CODE_VERSION,
  ShareCodeError,
  type ShareCodeErrorCode,
} from '../lib/shareCode';
import { getClothingSlot, matchesClothingFilters, useWardrobeStore } from '../stores/wardrobe';
import type { ClothingItem, OutfitSnapshot, WardrobeFilters, WearableClothingItem } from '../types';

// ---------------------------------------------------------------------------
// 测试夹具
// ---------------------------------------------------------------------------

/** Mock 原始数据校验后的基准数据 */
const baseData = parseWardrobeData(wardrobeMock);

/** 在基准数据基础上补充的服饰：覆盖下装 / 连体衣 / 套装 / 袜子 / 鞋子 / 多个饰品槽位 */
const extraClothing: ClothingItem[] = [
  { id: 'bottom-001', name: '测试下装', category: 'bottom', colors: ['blue'], materials: ['denim'], styles: ['fun', 'handsome'], availableSizes: ['M', 'L'], source: 'gelianShop' },
  { id: 'onepiece-001', name: '测试连体衣', category: 'onepiece', colors: ['green'], materials: ['fabric'], styles: ['romantic'], availableSizes: ['S', 'M'], source: 'quest' },
  { id: 'suit-001', name: '测试套装', category: 'suit', components: ['测试下装', '测试袜子'], colors: ['cyan'], materials: ['plush'], styles: ['classic', 'professional'], availableSizes: [], source: 'gacha' },
  { id: 'socks-001', name: '测试袜子', category: 'socks', colors: ['white'], materials: ['fabric'], styles: ['fun'], availableSizes: ['S', 'M', 'L'], source: 'quest' },
  { id: 'shoes-001', name: '测试鞋子', category: 'shoes', colors: ['brown'], materials: ['leather'], styles: ['artistic'], availableSizes: ['M', 'L'], source: 'event' },
  { id: 'accessory-002', name: '测试面饰', category: 'accessory', accessorySlot: 'face', colors: ['black'], materials: ['leather'], styles: ['handsome'], availableSizes: ['S', 'M', 'L'], source: 'gacha' },
  { id: 'accessory-003', name: '测试头饰二', category: 'accessory', accessorySlot: 'head', colors: ['pink'], materials: ['silk'], styles: ['romantic'], availableSizes: ['S'], source: 'event' },
  { id: 'accessory-004', name: '测试手持', category: 'accessory', accessorySlot: 'held', colors: ['yellow'], materials: ['plastic'], styles: ['sporty'], availableSizes: ['S', 'M'], source: 'other' },
];

/** 基准数据 + extraClothing + 眉 / 眼各一个，同样经过运行时校验 */
const richData = parseWardrobeData({
  ...baseData,
  clothing: [...baseData.clothing, ...extraClothing],
  makeup: {
    hair: baseData.makeup.hair,
    brow: [
      ...baseData.makeup.brow,
      { id: 'brow-001', name: '测试平眉', kind: 'brow' as const, availableColorIds: ['brow-deep-brown', 'brow-grey'] },
    ],
    eye: [
      ...baseData.makeup.eye,
      { id: 'eye-001', name: '测试圆眼', kind: 'eye' as const, availableColorIds: ['eye-blue', 'eye-violet'] },
    ],
  },
});

/** 用指定数据创建并加载 store；需在 setActivePinia 之后调用 */
async function loadedStore(data: unknown = baseData) {
  const store = useWardrobeStore();
  await store.loadWardrobe(async () => data);
  return store;
}

/** 把 Mock 数据转成“可随意改坏的松散结构”，用于负向校验测试 */
interface LooseData {
  schemaVersion: number;
  clothing: Record<string, unknown>[];
  makeup: {
    hair: Record<string, unknown>[];
    brow: Record<string, unknown>[];
    eye: Record<string, unknown>[];
  };
  colors: {
    hair: Record<string, unknown>[];
    brow: Record<string, unknown>[];
    eye: Record<string, unknown>[];
  };
}

function looseMock(): LooseData {
  return structuredClone(wardrobeMock) as unknown as LooseData;
}

/** 给任意 v2 二进制载荷（不含校验）追加 4 字节校验并拼成 XGYG2 分享码（负向测试用） */
function signV2Bytes(data: number[]): string {
  const payload = new Uint8Array(data);
  const checksum = fnv1a32Bytes(payload);
  const bytes = new Uint8Array(payload.length + 4);
  bytes.set(payload);
  bytes[payload.length] = (checksum >>> 24) & 0xff;
  bytes[payload.length + 1] = (checksum >>> 16) & 0xff;
  bytes[payload.length + 2] = (checksum >>> 8) & 0xff;
  bytes[payload.length + 3] = checksum & 0xff;
  return `XGYG${SHARE_CODE_VERSION}.${Buffer.from(bytes).toString('base64url')}`;
}

/** 手工拼一个旧版 XGYG1 分享码（对 JSON 的 base64url 文本求校验值） */
function legacyCode(payload: unknown): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `XGYG1.${body}.${fnv1a32(body)}`;
}

/** 断言 decodeShareCode 抛出的 ShareCodeError 的 code */
function expectShareCodeError(code: string, expected: ShareCodeErrorCode): ShareCodeError {
  try {
    decodeShareCode(code);
  } catch (error) {
    expect(error).toBeInstanceOf(ShareCodeError);
    const shareError = error as ShareCodeError;
    expect(shareError.code).toBe(expected);
    return shareError;
  }
  throw new Error(`预期分享码 "${code}" 解码失败，但它成功解码了`);
}

beforeEach(() => {
  setActivePinia(createPinia());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// 一、Mock 数据与运行时校验
// ---------------------------------------------------------------------------

describe('mock/data.json 与 parseWardrobeData', () => {
  it('Mock 数据包含 2 件上装、1 个饰品、1 个多色头发，且标签与尺码各不相同', () => {
    const { clothing, makeup, colors } = baseData;

    expect(clothing).toHaveLength(3);
    const tops = clothing.filter((item) => item.category === 'top');
    expect(tops.map((item) => item.id)).toEqual(['top-001', 'top-002']);

    // 两件上装的风格与友邻尺码互不相同
    expect(tops[0]!.styles).toEqual(['romantic', 'classic']);
    expect(tops[1]!.styles).toEqual(['handsome', 'artistic']);
    expect(tops[0]!.availableSizes).toEqual(['S', 'M']);
    expect(tops[1]!.availableSizes).toEqual(['M', 'L']);

    const accessories = clothing.filter((item) => item.category === 'accessory');
    expect(accessories).toHaveLength(1);
    expect(accessories[0]!.id).toBe('accessory-001');
    expect(accessories[0]!.category === 'accessory' && accessories[0]!.accessorySlot).toBe('head');

    // 头发只有 1 个，但支持 4 种固定发色
    expect(makeup.hair).toHaveLength(1);
    expect(makeup.hair[0]!.id).toBe('hair-001');
    expect(makeup.hair[0]!.availableColorIds).toEqual(['hair-brown', 'hair-blonde', 'hair-pink', 'hair-blue']);
    expect(makeup.brow).toEqual([]);
    expect(makeup.eye).toEqual([]);

    // 色盘：发色覆盖 7 大色系，眉色 4 种，瞳色 5 种
    expect(colors.hair).toHaveLength(7);
    expect(new Set(colors.hair.map((color) => color.family))).toEqual(
      new Set(['black', 'brown', 'blonde', 'red', 'pink', 'blue', 'purple']),
    );
    expect(colors.brow).toHaveLength(4);
    expect(colors.eye).toHaveLength(5);
  });

  it('校验器接受合法数据，并返回与输入等价的深拷贝', () => {
    const parsed = parseWardrobeData(wardrobeMock);
    expect(parsed).toEqual(baseData);
    expect(parsed).not.toBe(baseData);
    expect(parsed.clothing[0]).not.toBe(baseData.clothing[0]);
  });

  it('校验器拒绝非对象、错误 schemaVersion 与非数组 clothing', () => {
    expect(() => parseWardrobeData(null)).toThrow('服饰数据格式不正确：数据根节点 应为对象');
    expect(() => parseWardrobeData([])).toThrow('数据根节点 应为对象');

    const wrongVersion = looseMock();
    wrongVersion.schemaVersion = 2;
    expect(() => parseWardrobeData(wrongVersion)).toThrow('schemaVersion 应为 1，实际为 2');

    const looseClothing = looseMock();
    (looseClothing as unknown as { clothing: unknown }).clothing = {};
    expect(() => parseWardrobeData(looseClothing)).toThrow('clothing 应为数组');
  });

  it('校验器要求饰品必须带 accessorySlot，非饰品不允许带 accessorySlot', () => {
    const missingSlot = looseMock();
    delete missingSlot.clothing[2]!.accessorySlot;
    expect(() => parseWardrobeData(missingSlot)).toThrow('clothing[2].accessorySlot 取值不合法');

    const badSlot = looseMock();
    badSlot.clothing[2]!.accessorySlot = 'waist';
    expect(() => parseWardrobeData(badSlot)).toThrow('clothing[2].accessorySlot 取值不合法');

    const garmentWithSlot = looseMock();
    garmentWithSlot.clothing[0]!.accessorySlot = 'head';
    expect(() => parseWardrobeData(garmentWithSlot)).toThrow(
      'clothing[0].accessorySlot 只允许出现在饰品上',
    );
  });

  it('校验器校验服饰的枚举词条，并允许颜色 / 尺码为空数组（未标注）', () => {
    const badStyle = looseMock();
    badStyle.clothing[0]!.styles = ['vintage'];
    expect(() => parseWardrobeData(badStyle)).toThrow('clothing[0].styles[0] 取值不合法');

    const badSource = looseMock();
    badSource.clothing[1]!.source = 'shop';
    expect(() => parseWardrobeData(badSource)).toThrow('clothing[1].source 取值不合法');

    const badSize = looseMock();
    badSize.clothing[0]!.availableSizes = ['S', 'XL'];
    expect(() => parseWardrobeData(badSize)).toThrow('clothing[0].availableSizes[1] 取值不合法');

    const emptySizes = looseMock();
    emptySizes.clothing[0]!.availableSizes = [];
    expect(parseWardrobeData(emptySizes).clothing[0]!.availableSizes).toEqual([]);

    const emptyColors = looseMock();
    emptyColors.clothing[0]!.colors = [];
    expect(parseWardrobeData(emptyColors).clothing[0]!.colors).toEqual([]);

    const badCategory = looseMock();
    badCategory.clothing[0]!.category = 'dress';
    expect(() => parseWardrobeData(badCategory)).toThrow('clothing[0].category 取值不合法');
  });

  it('校验器要求物品 ID 全局唯一且格式合法', () => {
    const duplicate = looseMock();
    duplicate.clothing[1]!.id = 'top-001';
    expect(() => parseWardrobeData(duplicate)).toThrow('clothing[1].id 与已有 ID 重复：top-001');

    const duplicateMakeup = looseMock();
    duplicateMakeup.makeup.hair[0]!.id = 'accessory-001';
    expect(() => parseWardrobeData(duplicateMakeup)).toThrow(
      'makeup.hair[0].id 与已有 ID 重复：accessory-001',
    );

    const badId = looseMock();
    badId.clothing[0]!.id = 'top 001';
    expect(() => parseWardrobeData(badId)).toThrow('clothing[0].id 只能包含字母、数字、下划线和连字符');
  });

  it('校验器要求色盘 ID 唯一、hex 合法、发色带合法色系', () => {
    const badHex = looseMock();
    badHex.colors.eye[0]!.hex = '#12345';
    expect(() => parseWardrobeData(badHex)).toThrow('colors.eye[0].hex 应为 #RRGGBB 格式');

    const duplicateColor = looseMock();
    duplicateColor.colors.brow[0]!.id = 'hair-black';
    expect(() => parseWardrobeData(duplicateColor)).toThrow('colors.brow[0].id 与已有 ID 重复：hair-black');

    const badFamily = looseMock();
    badFamily.colors.hair[0]!.family = 'silver';
    expect(() => parseWardrobeData(badFamily)).toThrow('colors.hair[0].family 取值不合法');

    const emptyPalette = looseMock();
    emptyPalette.colors.hair = [];
    expect(() => parseWardrobeData(emptyPalette)).toThrow('colors.hair 不能为空');
  });

  it('校验器要求妆发 kind 正确，颜色必须引用对应色盘中存在的 ID', () => {
    const wrongKind = looseMock();
    wrongKind.makeup.hair[0]!.kind = 'brow';
    expect(() => parseWardrobeData(wrongKind)).toThrow('makeup.hair[0].kind 应为 "hair"，实际为 "brow"');

    const ghostColor = looseMock();
    ghostColor.makeup.hair[0]!.availableColorIds = ['hair-brown', 'hair-ghost'];
    expect(() => parseWardrobeData(ghostColor)).toThrow(
      'makeup.hair[0].availableColorIds[1] 引用了不存在的颜色 ID：hair-ghost',
    );

    // 跨系统引用：眉色 ID 出现在发色列表里也不合法
    const crossSystem = looseMock();
    crossSystem.makeup.hair[0]!.availableColorIds = ['brow-black'];
    expect(() => parseWardrobeData(crossSystem)).toThrow(
      'makeup.hair[0].availableColorIds[0] 引用了不存在的颜色 ID：brow-black',
    );

    const emptyColors = looseMock();
    emptyColors.makeup.hair[0]!.availableColorIds = [];
    expect(() => parseWardrobeData(emptyColors)).toThrow('makeup.hair[0].availableColorIds 不能为空数组');

    const duplicateColors = looseMock();
    duplicateColors.makeup.hair[0]!.availableColorIds = ['hair-brown', 'hair-brown'];
    expect(() => parseWardrobeData(duplicateColors)).toThrow('makeup.hair[0].availableColorIds 存在重复的颜色 ID');
  });
});

// ---------------------------------------------------------------------------
// 二、数据加载
// ---------------------------------------------------------------------------

describe('loadWardrobe：数据加载', () => {
  it('初始状态为 idle，加载成功后进入 ready 并暴露数据', async () => {
    const store = useWardrobeStore();
    expect(store.status).toBe('idle');
    expect(store.isLoading).toBe(false);
    expect(store.isReady).toBe(false);
    expect(store.data).toBeNull();
    expect(store.allClothing).toEqual([]);
    expect(store.filteredClothing).toEqual([]);
    expect(store.hairItems).toEqual([]);
    expect(store.palette).toBeNull();

    await store.loadWardrobe(async () => structuredClone(wardrobeMock));

    expect(store.status).toBe('ready');
    expect(store.isReady).toBe(true);
    expect(store.isLoading).toBe(false);
    expect(store.error).toBeNull();
    expect(store.allClothing.map((item) => item.id)).toEqual(['top-001', 'top-002', 'accessory-001']);
    // V1.5 默认停在上装页签：全部 3 件里只有 2 件上装会列出来
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001', 'top-002']);
    expect(store.hairItems.map((item) => item.id)).toEqual(['hair-001']);
    expect(store.browItems).toEqual([]);
    expect(store.eyeItems).toEqual([]);
    expect(store.allMakeupItems.map((item) => item.id)).toEqual(['hair-001']);
    expect(store.palette?.hair).toHaveLength(7);
  });

  it('加载期间 isLoading 为 true', async () => {
    const store = useWardrobeStore();
    let release!: (value: unknown) => void;
    const pending = new Promise<unknown>((resolve) => {
      release = resolve;
    });

    const loading = store.loadWardrobe(() => pending);
    expect(store.status).toBe('loading');
    expect(store.isLoading).toBe(true);
    expect(store.isReady).toBe(false);

    release(structuredClone(wardrobeMock));
    await loading;
    expect(store.status).toBe('ready');
    expect(store.isLoading).toBe(false);
  });

  it('默认加载器通过 fetch 读取 data/wardrobe.json 并解析 JSON', async () => {
    const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
      async () =>
        new Response(JSON.stringify(wardrobeMock), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const store = useWardrobeStore();
    await store.loadWardrobe();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('data/wardrobe.json');
    expect(store.status).toBe('ready');
    expect(store.allClothing).toHaveLength(3);
  });

  it('默认加载器遇到非 2xx 响应时进入 error 状态并带上状态码', async () => {
    const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
      async () => new Response('not found', { status: 404 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const store = useWardrobeStore();
    await store.loadWardrobe();

    expect(store.status).toBe('error');
    expect(store.isLoading).toBe(false);
    expect(store.isReady).toBe(false);
    expect(store.error).toBe('加载服饰数据失败：HTTP 404');
    expect(store.data).toBeNull();
    expect(store.allClothing).toEqual([]);
  });

  it('加载失败会清空已加载数据、已选搭配与筛选条件，之后可重新加载恢复', async () => {
    const store = await loadedStore(richData);
    store.selectClothing('top-001');
    store.toggleFilterValue('styles', 'romantic');

    await store.loadWardrobe(async () => ({ unexpected: true }));

    expect(store.status).toBe('error');
    expect(store.error).toContain('服饰数据格式不正确');
    expect(store.data).toBeNull();
    expect(store.allClothing).toEqual([]);
    expect(store.palette).toBeNull();
    expect(store.selectedClothingIds).toEqual([]);
    expect(store.selectedHair).toBeNull();
    expect(store.hasActiveFilters).toBe(false);

    await store.loadWardrobe(async () => structuredClone(wardrobeMock));
    expect(store.status).toBe('ready');
    expect(store.error).toBeNull();
    expect(store.allClothing).toHaveLength(3);
  });

  it('加载器抛出非 Error 值时，错误信息退化为字符串', async () => {
    const store = useWardrobeStore();
    await store.loadWardrobe(async () => {
      throw '网络断开';
    });
    expect(store.status).toBe('error');
    expect(store.error).toBe('网络断开');
  });

  it('并发加载时只采纳最后一次请求的结果，过期结果与过期错误都被丢弃', async () => {
    const store = useWardrobeStore();

    let resolveSlow!: (value: unknown) => void;
    const slow = new Promise<unknown>((resolve) => {
      resolveSlow = resolve;
    });

    const slowLoad = store.loadWardrobe(() => slow);
    const fastLoad = store.loadWardrobe(async () => richData);
    await fastLoad;

    expect(store.status).toBe('ready');
    expect(store.allClothing).toHaveLength(richData.clothing.length);

    // 第一次请求晚到：不得覆盖第二次的结果
    resolveSlow(structuredClone(wardrobeMock));
    await slowLoad;
    expect(store.status).toBe('ready');
    expect(store.allClothing).toHaveLength(richData.clothing.length);

    // 第一次请求晚到地失败：同样不得覆盖已成功的数据
    let rejectSlow!: (reason?: unknown) => void;
    const failing = new Promise<unknown>((_resolve, reject) => {
      rejectSlow = reject;
    });
    const failingLoad = store.loadWardrobe(() => failing);
    const secondLoad = store.loadWardrobe(async () => baseData);
    await secondLoad;

    rejectSlow(new Error('过期的错误'));
    await failingLoad;
    expect(store.status).toBe('ready');
    expect(store.error).toBeNull();
    expect(store.allClothing).toHaveLength(3);
  });

  it('数据变更后，已不存在的服饰、妆发物品与失效颜色会被清理', async () => {
    const store = await loadedStore(richData);

    store.toggleClothing('top-001');
    store.toggleClothing('onepiece-001'); // 互斥：top-001 被清掉，这里再重新选回来
    store.selectClothing('top-001');
    store.toggleClothing('accessory-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');
    store.selectMakeup('brow', 'brow-001');
    store.setMakeupColor('brow', 'brow-grey');
    store.selectMakeup('eye', 'eye-001');
    store.setMakeupColor('eye', 'eye-violet');

    expect(store.selectedClothingIds).toEqual(['top-001', 'accessory-001']);
    expect(store.makeupSelection.brow).toEqual({ itemId: 'brow-001', colorId: 'brow-grey' });

    // 切回只有基准数据的数据集：top-001 / accessory-001 / hair-001 仍存在，眉与眼物品消失
    await store.loadWardrobe(async () => structuredClone(wardrobeMock));
    expect(store.status).toBe('ready');
    expect(store.selectedClothingIds).toEqual(['top-001', 'accessory-001']);
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-pink' });
    expect(store.makeupSelection.brow).toBeNull();
    expect(store.makeupSelection.eye).toBeNull();
    expect(store.selectedBrow).toBeNull();
    expect(store.selectedEyeColor).toBeNull();

    // 头发仍存在但不再支持 hair-pink：该妆发选择被清空
    const trimmed = parseWardrobeData({
      ...richData,
      makeup: {
        ...richData.makeup,
        hair: richData.makeup.hair.map((item) => ({
          ...item,
          availableColorIds: item.availableColorIds.filter((colorId) => colorId !== 'hair-pink'),
        })),
      },
    });
    await store.loadWardrobe(async () => trimmed);
    expect(store.status).toBe('ready');
    expect(store.makeupSelection.hair).toBeNull();
    expect(store.selectedClothingIds).toEqual(['top-001', 'accessory-001']);
  });
});

// ---------------------------------------------------------------------------
// 三、筛选（V1.5：部位不再进筛选——外层页签切换 categoryTab；筛选条只保留风格 / 获取途径 / 友邻尺码）
// ---------------------------------------------------------------------------

describe('筛选：部位页签 + toggleFilterValue / resetFilters / matchesClothingFilters', () => {
  const emptyFilters = (): WardrobeFilters => ({ styles: [], sources: [], sizes: [] });

  it('matchesClothingFilters：空条件放行，同维度 OR、跨维度 AND', () => {
    const top = baseData.clothing[0]! as WearableClothingItem; // top-001：romantic/classic，S/M，gelianShop
    expect(matchesClothingFilters(top, emptyFilters())).toBe(true);

    // 单个维度：命中任一取值即可
    expect(matchesClothingFilters(top, { ...emptyFilters(), styles: ['handsome', 'classic'] })).toBe(true);
    expect(matchesClothingFilters(top, { ...emptyFilters(), styles: ['handsome', 'artistic'] })).toBe(false);
    expect(matchesClothingFilters(top, { ...emptyFilters(), sizes: ['M'] })).toBe(true);
    expect(matchesClothingFilters(top, { ...emptyFilters(), sizes: ['L'] })).toBe(false);
    expect(matchesClothingFilters(top, { ...emptyFilters(), sources: ['gacha'] })).toBe(false);

    // 跨维度：全部通过才命中
    const combined: WardrobeFilters = {
      styles: ['classic'],
      sources: ['gelianShop'],
      sizes: ['S', 'L'],
    };
    expect(matchesClothingFilters(top, combined)).toBe(true);
    expect(matchesClothingFilters(top, { ...combined, sizes: ['L'] })).toBe(false);
    expect(matchesClothingFilters(top, { ...combined, sources: ['gacha'] })).toBe(false);
  });

  it('getClothingSlot：普通服饰按 category，饰品按 accessorySlot 拆分', () => {
    expect(getClothingSlot(baseData.clothing[0]! as WearableClothingItem)).toBe('top');
    expect(getClothingSlot(extraClothing[1]! as WearableClothingItem)).toBe('onepiece');
    expect(getClothingSlot(baseData.clothing[2]! as WearableClothingItem)).toBe('accessory:head');
    expect(getClothingSlot(extraClothing[5]! as WearableClothingItem)).toBe('accessory:face');
  });

  it('未加载数据时筛选结果为空，也不抛错', () => {
    const store = useWardrobeStore();
    store.toggleFilterValue('styles', 'romantic');
    expect(store.hasActiveFilters).toBe(true);
    expect(store.filteredClothing).toEqual([]);
  });

  it('外层部位页签：默认上装，切换页签后只列该部位的散件；切页签不算筛选条件；套装不进散件页签', async () => {
    const store = await loadedStore(richData);
    expect(store.categoryTab).toBe('top');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001', 'top-002']);

    store.setCategoryTab('accessory');
    // 饰品是一个部位页签：头饰 / 面饰 / 手饰等子槽位都在里面，由卡片角标区分
    expect(store.filteredClothing.map((item) => item.id)).toEqual([
      'accessory-001',
      'accessory-002',
      'accessory-003',
      'accessory-004',
    ]);
    expect(store.hasActiveFilters).toBe(false);

    store.setCategoryTab('bottom');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['bottom-001']);

    store.setCategoryTab('top');
    store.setCategoryTab('accessory');
    expect(store.filteredClothing).toHaveLength(4);
    expect(store.filteredClothing.some((item) => item.id === 'suit-001')).toBe(false);
  });

  it('风格 / 获取途径 / 友邻尺码逐层叠加为 AND，同时不修改原物品列表', async () => {
    const store = await loadedStore();

    store.toggleFilterValue('styles', 'artistic');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-002']);

    store.setCategoryTab('accessory');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    store.toggleFilterValue('sources', 'event');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    // 只选 S 码：饰品支持 S/M/L，保留
    store.toggleFilterValue('sizes', 'S');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    // 筛选只影响 filteredClothing，不改动物品自带的固定词条与全量列表
    expect(store.allClothing.length).toBeGreaterThanOrEqual(3);
    expect(store.allWearableClothing.find((item) => item.id === 'top-002')!.styles).toEqual(['handsome', 'artistic']);
    expect(store.allWearableClothing.find((item) => item.id === 'top-002')!.availableSizes).toEqual(['M', 'L']);
  });

  it('尺码筛选按“能穿”理解：不接受 S 码的上装不会出现在 S 码筛选结果里', async () => {
    const store = await loadedStore();
    store.setCategoryTab('accessory');
    store.toggleFilterValue('sizes', 'S');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    await store.loadWardrobe(async () => richData);
    store.resetFilters();
    store.toggleFilterValue('sizes', 'L');
    store.setCategoryTab('top');
    // top-002 支持 M/L，命中；top-001 只有 S/M，不命中
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-002']);
  });

  it('resetFilters 清空风格 / 获取途径 / 友邻尺码三个维度与关键字（不动当前部位页签）', async () => {
    const store = await loadedStore();
    store.toggleFilterValue('styles', 'romantic');
    store.toggleFilterValue('sources', 'gelianShop');
    store.toggleFilterValue('sizes', 'S');
    store.setKeyword('奶油');
    expect(store.hasActiveFilters).toBe(true);
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001']);

    store.resetFilters();
    expect(store.hasActiveFilters).toBe(false);
    expect(store.filters).toEqual(emptyFilters());
    expect(store.categoryTab).toBe('top');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['top-001', 'top-002']);
  });

  it('饰品细分 accessoryFilter：只在饰品页签内按子槽位过滤，可叠加风格；切页签或重置会回到「全部」', async () => {
    const handAccessory: ClothingItem = {
      id: 'accessory-hand-001',
      name: '测试手饰',
      category: 'accessory',
      accessorySlot: 'hand',
      colors: ['red'],
      materials: ['fabric'],
      styles: ['fun'],
      availableSizes: ['S', 'M', 'L'],
      source: 'event',
    };
    const dataWithHand = parseWardrobeData({
      ...baseData,
      clothing: [...baseData.clothing, handAccessory],
    });
    const store = await loadedStore(dataWithHand);

    store.setCategoryTab('accessory');
    expect(store.accessoryFilter).toBe('all');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001', 'accessory-hand-001']);

    // 手饰：只剩手套；这也算一个生效中的筛选条件
    store.setAccessoryFilter('hand');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-hand-001']);
    expect(store.hasActiveFilters).toBe(true);

    // 与风格叠加：手饰 + 浪漫 → 空；换成头饰 → 命中 accessory-001
    store.toggleFilterValue('styles', 'romantic');
    expect(store.filteredClothing).toEqual([]);
    store.setAccessoryFilter('head');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    // 切到别的页签再回来：细分复位为「全部」，风格筛选仍保留
    store.setCategoryTab('top');
    expect(store.accessoryFilter).toBe('all');
    store.setCategoryTab('accessory');
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001']);

    // 重置全部：细分与词条一起清空，回到全部饰品
    store.setAccessoryFilter('hand');
    store.resetFilters();
    expect(store.accessoryFilter).toBe('all');
    expect(store.hasActiveFilters).toBe(false);
    expect(store.filteredClothing.map((item) => item.id)).toEqual(['accessory-001', 'accessory-hand-001']);
  });
});

// ---------------------------------------------------------------------------
// 四、服饰选择
// ---------------------------------------------------------------------------

describe('服饰选择：selectClothing / toggleClothing / clearClothingSlot / clearOutfit', () => {
  it('选中与再次点击取消', async () => {
    const store = await loadedStore();

    store.selectClothing('top-001');
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothingIds).toEqual(['top-001']);
    expect(store.selectedClothingItems.map((item) => item.id)).toEqual(['top-001']);

    store.toggleClothing('top-001');
    expect(store.selectedClothing.top).toBeNull();
    expect(store.selectedClothingIds).toEqual([]);
    expect(store.selectedClothingItems).toEqual([]);

    store.toggleClothing('top-001');
    expect(store.selectedClothing.top).toBe('top-001');
  });

  it('选择不存在的物品会抛错，且不影响现有选择', async () => {
    const store = await loadedStore();
    store.selectClothing('top-001');

    expect(() => store.selectClothing('ghost')).toThrow('未找到 ID 为 "ghost" 的服饰');
    expect(() => store.toggleClothing('ghost')).toThrow('未找到 ID 为 "ghost" 的服饰');
    expect(store.selectedClothingIds).toEqual(['top-001']);
  });

  it('selectedClothingIds 始终按槽位固定顺序输出，与点击顺序无关', async () => {
    const store = await loadedStore(richData);

    store.selectClothing('accessory-002'); // accessory:face
    store.selectClothing('shoes-001');
    store.selectClothing('top-001');
    store.selectClothing('accessory-001'); // accessory:head
    store.selectClothing('socks-001');

    expect(store.selectedClothingIds).toEqual([
      'top-001',
      'socks-001',
      'shoes-001',
      'accessory-001',
      'accessory-002',
    ]);
    expect(store.outfitSnapshot.clothing).toEqual(store.selectedClothingIds);
  });

  it('上装与下装可共存，换成连体衣会清掉上下装，反之亦然；套装不走 selectClothing', async () => {
    const store = await loadedStore(richData);

    store.selectClothing('top-001');
    store.selectClothing('bottom-001');
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothing.bottom).toBe('bottom-001');

    // 选中连体衣：清掉上装与下装
    store.selectClothing('onepiece-001');
    expect(store.selectedClothing.onepiece).toBe('onepiece-001');
    expect(store.selectedClothing.top).toBeNull();
    expect(store.selectedClothing.bottom).toBeNull();

    // 再选上装：清掉连体衣
    store.selectClothing('top-001');
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothing.onepiece).toBeNull();

    // 下装 / 鞋子各自独立
    store.selectClothing('bottom-001');
    store.selectClothing('shoes-001');
    expect(store.selectedClothing.bottom).toBe('bottom-001');
    expect(store.selectedClothing.shoes).toBe('shoes-001');

    // 套装不是可单独穿戴的槽位：必须走 applySuit 拆成散件
    expect(() => store.selectClothing('suit-001')).toThrow(/套装/);
    expect(() => store.toggleClothing('suit-001')).toThrow(/套装/);
    expect(store.selectedClothing.onepiece).toBeNull();
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.suitPartInfo(store.allSuits[0]!).complete).toBe(false);
  });

  it('同一槽位单选：新物品直接替换旧物品；toggle 不同物品也是替换', async () => {
    const store = await loadedStore(richData);

    store.selectClothing('top-001');
    store.selectClothing('bottom-001');
    store.selectClothing('top-002');
    expect(store.selectedClothing.top).toBe('top-002');
    expect(store.selectedClothing.bottom).toBe('bottom-001');
    expect(store.selectedClothingIds).toEqual(['top-002', 'bottom-001']);

    store.toggleClothing('top-001'); // 当前槽位不是 top-001，因此是替换而不是取消
    expect(store.selectedClothing.top).toBe('top-001');
  });

  it('饰品按子部位各自独立，可同时佩戴；同一子部位只能有一个', async () => {
    const store = await loadedStore(richData);

    store.selectClothing('accessory-001'); // head
    store.selectClothing('accessory-002'); // face
    store.selectClothing('accessory-004'); // held
    expect(store.selectedClothingIds).toEqual(['accessory-001', 'accessory-002', 'accessory-004']);
    expect(store.selectedClothingIds).toEqual(
      expect.arrayContaining(['accessory-001', 'accessory-002', 'accessory-004']),
    );

    // 换一个头饰：只替换 accessory:head，不影响 face 与 held
    store.selectClothing('accessory-003');
    expect(store.selectedClothing['accessory:head']).toBe('accessory-003');
    expect(store.selectedClothing['accessory:face']).toBe('accessory-002');
    expect(store.selectedClothing['accessory:held']).toBe('accessory-004');
    expect(store.selectedClothingIds).toHaveLength(3);
  });

  it('袜子与鞋子各占一个独立槽位', async () => {
    const store = await loadedStore(richData);
    store.selectClothing('socks-001');
    store.selectClothing('shoes-001');
    expect(store.selectedClothingIds).toEqual(['socks-001', 'shoes-001']);

    store.clearClothingSlot('socks');
    expect(store.selectedClothing.socks).toBeNull();
    expect(store.selectedClothing.shoes).toBe('shoes-001');
  });

  it('clearClothingSlot 只清空指定槽位；clearOutfit 清空全部服饰与妆发', async () => {
    const store = await loadedStore(richData);
    store.selectClothing('top-001');
    store.selectClothing('shoes-001');
    store.selectClothing('accessory-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-blue');

    store.clearClothingSlot('shoes');
    expect(store.selectedClothing.shoes).toBeNull();
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothing['accessory:head']).toBe('accessory-001');

    store.clearOutfit();
    expect(store.selectedClothingIds).toEqual([]);
    expect(store.selectedClothingItems).toEqual([]);
    expect(store.selectedClothing.top).toBeNull();
    expect(store.selectedClothing['accessory:head']).toBeNull();
    expect(store.makeupSelection).toEqual({ hair: null, brow: null, eye: null });
    expect(store.selectedHair).toBeNull();
    expect(store.selectedHairColor).toBeNull();
    expect(store.outfitSnapshot).toEqual({ clothing: [], hair: null, brow: null, eye: null });
  });
});

// ---------------------------------------------------------------------------
// 五、妆发与换色
// ---------------------------------------------------------------------------

describe('妆发与换色：selectMakeup / toggleMakeup / setMakeupColor', () => {
  it('选中头发后按色盘顺序落到第一个可用颜色，并支持切换固定色', async () => {
    const store = await loadedStore();

    store.selectMakeup('hair', 'hair-001');
    expect(store.selectedHair?.id).toBe('hair-001');
    expect(store.selectedHair?.name).toBe('微卷双马尾');
    // 色盘顺序是 black / brown / blonde / red / pink / blue / purple；
    // hair-001 支持 brown / blonde / pink / blue，因此默认是 hair-brown（栗棕）
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-brown' });
    expect(store.selectedHairColor?.name).toBe('栗棕');
    expect(store.selectedHairColor?.hex).toBe('#6B4226');

    store.setMakeupColor('hair', 'hair-pink');
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-pink' });
    expect(store.selectedHairColor?.name).toBe('樱粉');
    expect(store.selectedHairColor?.hex).toBe('#F2A7C3');

    store.setMakeupColor('hair', 'hair-blue');
    expect(store.selectedHairColor?.id).toBe('hair-blue');
    expect(store.outfitSnapshot.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-blue' });

    // 换色只改颜色，不动物品与其他系统
    expect(store.selectedHair?.id).toBe('hair-001');
    expect(store.makeupSelection.brow).toBeNull();
    expect(store.makeupSelection.eye).toBeNull();
  });

  it('setMakeupColor 拒绝不在固定色盘中的颜色与物品不支持的颜色，且保持原选择不变', async () => {
    const store = await loadedStore();
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');

    // hair-red 在发色色盘里，但 hair-001 的 availableColorIds 未包含它
    expect(() => store.setMakeupColor('hair', 'hair-red')).toThrow(
      '已选中的头发物品 "hair-001" 不支持颜色 "hair-red"',
    );
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-pink' });

    // 完全不在色盘里的 ID
    expect(() => store.setMakeupColor('hair', 'hair-ghost')).toThrow('颜色 "hair-ghost" 不在头发固定色盘中');

    // 其他系统的颜色 ID 也不能跨系统使用
    expect(() => store.setMakeupColor('hair', 'eye-blue')).toThrow('颜色 "eye-blue" 不在头发固定色盘中');

    // 任意 hex 色值不被接受：只认固定枚举 ID
    expect(() => store.setMakeupColor('hair', '#ff00ff')).toThrow('不在头发固定色盘中');
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-pink' });
  });

  it('未选中对应妆发系统时不能换色；不同系统彼此独立', async () => {
    const store = await loadedStore(richData);

    expect(() => store.setMakeupColor('brow', 'brow-grey')).toThrow('尚未选中眉毛，无法切换颜色');
    expect(() => store.setMakeupColor('eye', 'eye-blue')).toThrow('尚未选中眼睛，无法切换颜色');

    store.selectMakeup('hair', 'hair-001');
    expect(() => store.setMakeupColor('brow', 'brow-grey')).toThrow('尚未选中眉毛，无法切换颜色');

    store.selectMakeup('brow', 'brow-001');
    // 眉色色盘顺序：black / deep-brown / light-brown / grey；brow-001 支持 deep-brown 与 grey
    expect(store.makeupSelection.brow).toEqual({ itemId: 'brow-001', colorId: 'brow-deep-brown' });
    store.setMakeupColor('brow', 'brow-grey');
    expect(store.selectedBrowColor?.name).toBe('灰棕');
    expect(() => store.setMakeupColor('brow', 'brow-black')).toThrow(
      '已选中的眉毛物品 "brow-001" 不支持颜色 "brow-black"',
    );

    store.selectMakeup('eye', 'eye-001');
    // 瞳色色盘顺序：amber / blue / green / violet / red；eye-001 支持 blue 与 violet
    expect(store.makeupSelection.eye).toEqual({ itemId: 'eye-001', colorId: 'eye-blue' });
    store.setMakeupColor('eye', 'eye-violet');
    expect(store.selectedEyeColor?.name).toBe('紫罗兰');

    // 三个系统互不影响
    expect(store.selectedHair?.id).toBe('hair-001');
    expect(store.makeupSelection.hair?.colorId).toBe('hair-brown');
    expect(store.selectedBrow?.id).toBe('brow-001');
    expect(store.selectedEye?.id).toBe('eye-001');
  });

  it('toggleMakeup：点击已选中的妆发取消并清掉颜色，再点重新选中并回到默认色', async () => {
    const store = await loadedStore();

    store.toggleMakeup('hair', 'hair-001');
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-brown' });

    store.setMakeupColor('hair', 'hair-blue');
    expect(store.selectedHairColor?.id).toBe('hair-blue');

    store.toggleMakeup('hair', 'hair-001');
    expect(store.makeupSelection.hair).toBeNull();
    expect(store.selectedHair).toBeNull();
    expect(store.selectedHairColor).toBeNull();

    store.toggleMakeup('hair', 'hair-001');
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-brown' });
    expect(store.selectedHairColor?.id).toBe('hair-brown');
  });

  it('每个妆发系统同时只能选一件，选新物品时颜色重置为新物品的默认色', async () => {
    const store = await loadedStore(richData);

    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');

    // 给 richData 加一个只支持 hair-purple 的发型，验证换物品时颜色会重新落默认值
    const withSecondHair = parseWardrobeData({
      ...richData,
      makeup: {
        ...richData.makeup,
        hair: [
          ...richData.makeup.hair,
          { id: 'hair-002', name: '测试短发', kind: 'hair' as const, availableColorIds: ['hair-purple'] },
        ],
      },
    });
    await store.loadWardrobe(async () => withSecondHair);
    // 旧选择仍然有效（hair-001 + hair-pink 在新数据里依然存在）
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-pink' });

    store.selectMakeup('hair', 'hair-002');
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-002', colorId: 'hair-purple' });
    expect(store.selectedHair?.id).toBe('hair-002');
    expect(store.selectedHairColor?.id).toBe('hair-purple');
    expect(store.hairItems).toHaveLength(2);
  });

  it('选择不存在的妆发物品会抛错，且不影响现有选择', async () => {
    const store = await loadedStore(richData);
    store.selectMakeup('hair', 'hair-001');

    expect(() => store.selectMakeup('hair', 'ghost')).toThrow('未找到 ID 为 "ghost" 的头发物品');
    expect(() => store.selectMakeup('brow', 'ghost')).toThrow('未找到 ID 为 "ghost" 的眉毛物品');
    expect(() => store.selectMakeup('eye', 'hair-001')).toThrow('未找到 ID 为 "hair-001" 的眼睛物品');
    expect(() => store.toggleMakeup('brow', 'ghost')).toThrow('未找到 ID 为 "ghost" 的眉毛物品');
    expect(store.makeupSelection).toEqual({
      hair: { itemId: 'hair-001', colorId: 'hair-brown' },
      brow: null,
      eye: null,
    });
  });

  it('未加载数据时选择妆发会抛错', async () => {
    const store = useWardrobeStore();
    expect(() => store.selectMakeup('hair', 'hair-001')).toThrow('未找到 ID 为 "hair-001" 的头发物品');
    expect(store.makeupSelection.hair).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 六、分享码
// ---------------------------------------------------------------------------

describe('搭配方案与分享码：generateShareCode / encodeShareCode / decodeShareCode', () => {
  const emptySnapshot: OutfitSnapshot = { clothing: [], hair: null, brow: null, eye: null };

  /**
   * 分享码 v2 只接受标准三位编号；测试夹具里的 accessory-001..004 在这里统一换成 acc-… 形态
   * （其他测试仍用原 ID 做数据校验 / 选择逻辑）。
   */
  const shareData = (() => {
    const rename: Record<string, string> = {
      'accessory-001': 'acc-head-001',
      'accessory-002': 'acc-face-001',
      'accessory-003': 'acc-head-002',
      'accessory-004': 'acc-held-001',
    };
    return parseWardrobeData({
      ...richData,
      clothing: richData.clothing.map((item) => {
        const next = rename[item.id];
        return next === undefined ? item : { ...item, id: next };
      }),
    });
  })();

  /** 在 shareData 下搭出一套完整搭配，并返回 store 与其快照 */
  async function dressedShareStore() {
    const store = await loadedStore(shareData);
    store.selectClothing('top-001');
    store.selectClothing('bottom-001');
    store.selectClothing('shoes-001');
    store.selectClothing('acc-head-001');
    store.selectClothing('acc-face-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');
    store.selectMakeup('brow', 'brow-001');
    store.setMakeupColor('brow', 'brow-grey');
    store.selectMakeup('eye', 'eye-001');
    store.setMakeupColor('eye', 'eye-violet');
    return store;
  }

  it('空搭配：生成 XGYG2 两段短码并原样解码', () => {
    const code = encodeShareCode(emptySnapshot);
    expect(code.startsWith(`${SHARE_CODE_PREFIX}${SHARE_CODE_VERSION}.`)).toBe(true);
    expect(code.split('.')).toHaveLength(2);
    // 空搭配 11 字节 → 15 个 base64url 字符 + "XGYG2." 前缀 = 21 字符
    expect(code.length).toBe(21);
    expect(decodeShareCode(code)).toEqual(emptySnapshot);
  });

  it('generateShareCode：完整搭配编码后可无损还原，且比旧版 JSON 码短很多', async () => {
    const store = await dressedShareStore();
    const snapshot = store.outfitSnapshot;

    expect(snapshot).toEqual({
      clothing: ['top-001', 'bottom-001', 'shoes-001', 'acc-head-001', 'acc-face-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-pink' },
      brow: { itemId: 'brow-001', colorId: 'brow-grey' },
      eye: { itemId: 'eye-001', colorId: 'eye-violet' },
    });

    const code = store.generateShareCode();
    expect(code.startsWith('XGYG2.')).toBe(true);
    expect(code.split('.')).toHaveLength(2);
    // 5 件服饰 + 3 项妆发 = 21 字节 → 28 个 base64url 字符；整码 34 字符
    expect(code.length).toBe(34);
    expect(decodeShareCode(code)).toEqual(snapshot);

    // 旧协议用 JSON + base64url，同样的搭配要 300 多字符
    const legacy = legacyCode({ v: 1, c: snapshot.clothing, h: ['hair-001', 'hair-pink'], b: ['brow-001', 'brow-grey'], e: ['eye-001', 'eye-violet'] });
    expect(legacy.length).toBeGreaterThan(code.length * 5);
  });

  it('编码结果确定：同一份快照每次生成的分享码相同', async () => {
    const store = await dressedShareStore();
    const snapshot = store.outfitSnapshot;
    expect(encodeShareCode(snapshot)).toBe(encodeShareCode(snapshot));
    expect(store.generateShareCode()).toBe(encodeShareCode(snapshot));
  });

  it('只选了一部分时，未选中的妆发编码为 null 并可还原', () => {
    const partial: OutfitSnapshot = {
      clothing: ['socks-001', 'acc-ear-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-pink' },
      brow: null,
      eye: null,
    };
    expect(decodeShareCode(encodeShareCode(partial))).toEqual(partial);
  });

  it('二进制布局冻结：1 件上装 + 樱粉头发的最小样例', () => {
    const snapshot: OutfitSnapshot = {
      clothing: ['top-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-pink' },
      brow: null,
      eye: null,
    };
    const code = encodeShareCode(snapshot);
    const body = code.split('.')[1] as string;
    const raw = Buffer.from(body, 'base64url');
    // [服饰件数=1][上装(序号1) 序号1][发色樱粉(序号5) 头发序号1][眉 0,0][眼 0,0] + 4 字节校验
    expect(raw.length).toBe(13);
    expect([...raw.subarray(0, 9)]).toEqual([1, 1, 1, 5, 1, 0, 0, 0, 0]);
    expect(decodeShareCode(code)).toEqual(snapshot);
  });

  it('篡改内容会被 CHECKSUM_MISMATCH 拒绝', async () => {
    const store = await dressedShareStore();
    const code = store.generateShareCode();
    const [tag, body] = code.split('.') as [string, string];

    // 翻转正文里的一个字符：校验值仍能取到，但内容已对不上
    const flipAt = Math.floor(body.length / 2);
    const flipped = `${body.slice(0, flipAt)}${body[flipAt] === 'A' ? 'B' : 'A'}${body.slice(flipAt + 1)}`;
    expect(expectShareCodeError(`${tag}.${flipped}`, 'CHECKSUM_MISMATCH').message).toContain('校验失败');

    // 删掉末尾 4 个字符（3 字节）：长度仍合法，但校验值一定不匹配
    expect(expectShareCodeError(`${tag}.${body.slice(0, -4)}`, 'CHECKSUM_MISMATCH').message).toContain('校验失败');
  });

  it('整体格式错误会被 INVALID_FORMAT 拒绝', async () => {
    const store = await dressedShareStore();
    const [tag, body] = store.generateShareCode().split('.') as [string, string];

    expectShareCodeError('', 'INVALID_FORMAT');
    expectShareCodeError('   ', 'INVALID_FORMAT');
    expectShareCodeError('不是分享码', 'INVALID_FORMAT');
    expectShareCodeError('XGYG2', 'INVALID_FORMAT');
    expectShareCodeError(`${tag}.`, 'INVALID_FORMAT');
    expectShareCodeError(`${tag}.${body}.extra`, 'INVALID_FORMAT');
    expectShareCodeError(`ABCD2.${body}`, 'INVALID_FORMAT');
    expectShareCodeError(`XGYG.${body}`, 'INVALID_FORMAT');
    expectShareCodeError(`${tag}.${body}!`, 'INVALID_FORMAT');
    expectShareCodeError(`${tag}.${body}=`, 'INVALID_FORMAT');
    expectShareCodeError('XGYG2.A', 'INVALID_FORMAT');
    // 4 个 base64 字符解出 3 字节，加上 4 字节校验仍不足最小载荷
    expectShareCodeError('XGYG2.AAAA', 'INVALID_FORMAT');
    expectShareCodeError(null as unknown as string, 'INVALID_FORMAT');
  });

  it('不支持的版本号会得到 UNSUPPORTED_VERSION', async () => {
    const store = await dressedShareStore();
    const body = store.generateShareCode().split('.')[1] as string;
    for (const version of [0, 3, 10]) {
      expectShareCodeError(`XGYG${version}.${body}`, 'UNSUPPORTED_VERSION');
    }
  });

  it('校验值正确但二进制载荷结构 / 取值不合法会被 INVALID_PAYLOAD 拒绝', () => {
    // 空搭配的合法载荷：件数 0，三组妆发都为 0,0
    expect(decodeShareCode(signV2Bytes([0, 0, 0, 0, 0, 0, 0]))).toEqual(emptySnapshot);

    // 载荷多出 1 个字节，长度对不上
    expectShareCodeError(signV2Bytes([0, 0, 0, 0, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 声称有 1 件服饰，却没跟数据
    expectShareCodeError(signV2Bytes([1, 0, 0, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 类别序号 11 不存在
    expectShareCodeError(signV2Bytes([1, 11, 1, 0, 0, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 物品序号不能为 000
    expectShareCodeError(signV2Bytes([1, 1, 0, 0, 0, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 同一件服饰出现两次
    expectShareCodeError(signV2Bytes([2, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 妆发只填了颜色没填款式
    expectShareCodeError(signV2Bytes([0, 0, 1, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 发色只有 7 种，第 8 种越界
    expectShareCodeError(signV2Bytes([0, 8, 1, 0, 0, 0, 0]), 'INVALID_PAYLOAD');
    // 瞳色只有 5 种，第 6 种越界
    expectShareCodeError(signV2Bytes([0, 0, 0, 0, 0, 6, 1]), 'INVALID_PAYLOAD');
  });

  it('解码只做协议层校验，不校验物品是否存在；两端空白会被忽略', async () => {
    const store = await dressedShareStore();
    const code = store.generateShareCode();
    expect(decodeShareCode(` \n ${code}\t `)).toEqual(store.outfitSnapshot);

    // top-255 不在数据里，但仍是合法的 v2 编号 → 协议层放行
    const madeUp: OutfitSnapshot = { clothing: ['top-255', 'acc-held-255'], hair: null, brow: null, eye: null };
    expect(decodeShareCode(encodeShareCode(madeUp))).toEqual(madeUp);
  });

  it('编码会拒绝非标准编号 / 重复项 / 未知颜色', async () => {
    const store = await loadedStore(richData);
    expect(store.isReady).toBe(true);

    const badIds: OutfitSnapshot[] = [
      { ...emptySnapshot, clothing: ['accessory-001'] },
      { ...emptySnapshot, clothing: ['top-1'] },
      { ...emptySnapshot, clothing: ['shirt-001'] },
      { ...emptySnapshot, clothing: ['topp-001'] },
      { ...emptySnapshot, clothing: ['acc-hand-000'] },
      { ...emptySnapshot, clothing: ['top-001', 'top-001'] },
      { ...emptySnapshot, hair: { itemId: 'hair-001', colorId: 'hair-violet' } },
      { ...emptySnapshot, hair: { itemId: 'brow-001', colorId: 'brow-grey' } },
      { ...emptySnapshot, brow: { itemId: 'brow-001', colorId: 'hair-pink' } },
      { ...emptySnapshot, eye: { itemId: 'eye-001', colorId: 'eye-pink' } },
    ];
    for (const snapshot of badIds) {
      let error: unknown = null;
      try {
        encodeShareCode(snapshot);
      } catch (caught) {
        error = caught;
      }
      expect(error, JSON.stringify(snapshot)).toBeInstanceOf(ShareCodeError);
      expect((error as ShareCodeError).code).toBe('INVALID_PAYLOAD');
    }

    // 正常的标准编号（含 000 以外的三位补零）可以编码
    expect(decodeShareCode(encodeShareCode({ ...emptySnapshot, clothing: ['acc-head-012', 'onepiece-053'] }))).toEqual({
      ...emptySnapshot,
      clothing: ['acc-head-012', 'onepiece-053'],
    });
  });

  it('仍能读取旧版 XGYG1 分享码（只读兼容）', () => {
    const legacy = legacyCode({
      v: 1,
      c: ['top-001', 'accessory-001'],
      h: ['hair-001', 'hair-blue'],
      b: null,
      e: null,
    });
    expect(legacy.startsWith('XGYG1.')).toBe(true);
    expect(decodeShareCode(legacy)).toEqual({
      clothing: ['top-001', 'accessory-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-blue' },
      brow: null,
      eye: null,
    });

    // 校验位被改坏
    const tampered = `${legacy.slice(0, -1)}${legacy.endsWith('0') ? '1' : '0'}`;
    expectShareCodeError(tampered, 'CHECKSUM_MISMATCH');

    // 校验值正确，但旧载荷本身缺字段 / 版本不对
    expectShareCodeError(legacyCode({ v: 1, c: [], h: null, b: null }), 'INVALID_PAYLOAD');
    expectShareCodeError(legacyCode({ v: 2, c: [], h: null, b: null, e: null }), 'UNSUPPORTED_VERSION');
  });
});
