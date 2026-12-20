import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import wardrobeMock from '../mock/data.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import {
  CUSTOM_SUITS_STORAGE_KEY,
  MAX_CUSTOM_SUITS,
  useWardrobeStore,
} from '../stores/wardrobe';
import { SUIT_GROUP_LABEL } from '../types';

/** 在 Mock 的基础上补齐所有部位与眉眼，方便验证随机搭配与自定义套装 */
const richData = parseWardrobeData({
  ...wardrobeMock,
  clothing: [
    ...wardrobeMock.clothing.map((item) => (item.id === 'accessory-001' ? { ...item, id: 'acc-head-001' } : item)),
    { id: 'bottom-001', name: '测试下装', category: 'bottom', colors: ['blue'], materials: ['denim'], styles: ['fun', 'handsome'], availableSizes: ['M', 'L'], source: 'gelianShop' },
    { id: 'onepiece-001', name: '测试连体衣', category: 'onepiece', colors: ['green'], materials: ['fabric'], styles: ['romantic'], availableSizes: ['S', 'M'], source: 'quest' },
    { id: 'socks-001', name: '测试袜子', category: 'socks', colors: ['white'], materials: ['fabric'], styles: ['fun'], availableSizes: ['S', 'M', 'L'], source: 'quest' },
    { id: 'shoes-001', name: '测试鞋子', category: 'shoes', colors: ['brown'], materials: ['leather'], styles: ['artistic'], availableSizes: ['M', 'L'], source: 'event' },
    { id: 'acc-hand-001', name: '测试手饰', category: 'accessory', accessorySlot: 'hand', colors: ['pink'], materials: ['silk'], styles: ['romantic'], availableSizes: ['S'], source: 'event' },
    { id: 'acc-held-001', name: '测试手持物', category: 'accessory', accessorySlot: 'held', colors: ['yellow'], materials: ['plastic'], styles: ['sporty'], availableSizes: ['S', 'M'], source: 'other' },
    { id: 'suit-001', name: '测试套装', category: 'suit', components: ['测试下装', '测试袜子'], colors: ['cyan'], materials: ['plush'], styles: ['classic', 'professional'], availableSizes: [], source: 'gacha' },
  ],
  makeup: {
    hair: wardrobeMock.makeup.hair,
    brow: [
      { id: 'brow-001', name: '测试平眉', kind: 'brow' as const, availableColorIds: ['brow-deep-brown', 'brow-grey'] },
    ],
    eye: [
      { id: 'eye-001', name: '测试圆眼', kind: 'eye' as const, availableColorIds: ['eye-blue', 'eye-violet'] },
    ],
  },
});

/** 内存版 localStorage：记录写入并可跨 store 实例读取 */
function createMemoryStorage(): Storage {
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
      map.set(key, String(value));
    },
  };
}

let storage: Storage;

async function freshStore() {
  setActivePinia(createPinia());
  const store = useWardrobeStore();
  await store.loadWardrobe(async () => richData);
  return store;
}

beforeEach(() => {
  storage = createMemoryStorage();
  vi.stubGlobal('localStorage', storage);
  // store 通过 window.localStorage 取存储（与浏览器一致），Node 测试里补一个最小 window
  vi.stubGlobal('window', { localStorage: storage });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('套装分组标签', () => {
  it('游戏套装 / 社区套装 / 自定义套装 三个次级分类齐全', () => {
    expect(SUIT_GROUP_LABEL).toEqual({
      game: '游戏套装',
      community: '社区套装',
      custom: '自定义套装',
    });
  });
});

describe('randomizeOutfit：随机一套', () => {
  it('random 恒为 0：连体衣 + 袜鞋 + 全部饰品，妆发因概率不中而留空，且写回当前搭配', async () => {
    const store = await freshStore();
    const snapshot = store.randomizeOutfit(() => 0);

    expect(snapshot.clothing).toContain('onepiece-001');
    expect(snapshot.clothing).not.toContain('top-001');
    expect(snapshot.clothing).not.toContain('bottom-001');
    expect(snapshot.clothing).toEqual(
      expect.arrayContaining(['socks-001', 'shoes-001', 'acc-head-001', 'acc-hand-001', 'acc-held-001']),
    );
    expect(snapshot.hair).toBeNull();
    expect(snapshot.brow).toBeNull();
    expect(snapshot.eye).toBeNull();
    expect(store.outfitSnapshot).toEqual(snapshot);
    expect(store.outfitSnapshot.clothing.every((id) => store.clothingIndex.has(id))).toBe(true);
  });

  it('random 恒为 0.99：只有上装 + 下装与三件妆发（取各列表最后一项），不穿饰品', async () => {
    const store = await freshStore();
    const snapshot = store.randomizeOutfit(() => 0.99);

    expect(snapshot.clothing).toHaveLength(2);
    expect(snapshot.clothing).toEqual(['top-002', 'bottom-001']);
    expect(snapshot.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-blue' });
    expect(snapshot.brow).toEqual({ itemId: 'brow-001', colorId: 'brow-grey' });
    expect(snapshot.eye).toEqual({ itemId: 'eye-001', colorId: 'eye-violet' });
  });

  it('整体替换旧搭配，而不是在原有选择上追加', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    store.selectClothing('acc-head-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');

    store.randomizeOutfit(() => 0.99);

    expect(store.outfitSnapshot).toEqual({
      clothing: ['top-002', 'bottom-001'],
      hair: { itemId: 'hair-001', colorId: 'hair-blue' },
      brow: { itemId: 'brow-001', colorId: 'brow-grey' },
      eye: { itemId: 'eye-001', colorId: 'eye-violet' },
    });
  });

  it('没有连体衣时退回上装 + 下装（缺的部位跳过）', async () => {
    setActivePinia(createPinia());
    const store = useWardrobeStore();
    await store.loadWardrobe(async () => parseWardrobeData(wardrobeMock));
    const snapshot = store.randomizeOutfit(() => 0);

    // Mock 里没有连体衣 / 下装 / 袜鞋，只应选出上装与头饰（随机数为 0，妆发不中）
    // 这里加载的是原始 Mock（分享码 v2 有更严格的标准编号，这里不经过编码）
    expect(snapshot.clothing).toEqual(['top-001', 'accessory-001']);
    expect(snapshot.hair).toBeNull();
    expect(store.outfitSnapshot).toEqual(snapshot);
  });

  it('多次随机始终落在合法物品与支持的颜色里', async () => {
    const store = await freshStore();
    for (let i = 0; i < 25; i += 1) {
      const snapshot = store.randomizeOutfit();
      for (const id of snapshot.clothing) {
        const item = store.clothingIndex.get(id);
        expect(item).toBeDefined();
        expect(item?.category).not.toBe('suit');
      }
      if (snapshot.hair !== null) {
        const hair = store.allMakeupItems.find((item) => item.id === snapshot.hair?.itemId);
        expect(hair?.availableColorIds).toContain(snapshot.hair.colorId);
      }
      expect(() => store.generateShareCode()).not.toThrow();
    }
  });
});

describe('自定义套装：saveCustomSuit / applyCustomSuit / renameCustomSuit / removeCustomSuit', () => {
  it('空搭配不能保存，给出可读的错误信息', async () => {
    const store = await freshStore();
    expect(() => store.saveCustomSuit('空空')).toThrow('当前搭配还是空的');
    expect(store.customSuits).toHaveLength(0);
  });

  it('保存当前搭配（名称去空白，空名用默认名），并写入本地存档', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    const store = await freshStore();
    store.selectClothing('top-001');
    store.selectClothing('acc-head-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');

    const saved = store.saveCustomSuit('  春日约会  ');

    expect(saved.name).toBe('春日约会');
    expect(saved.id).toMatch(/^custom-/);
    expect(saved.createdAt).toBe(1_700_000_000_000);
    expect(saved.snapshot).toEqual(store.outfitSnapshot);
    expect(store.customSuits).toHaveLength(1);

    const raw = storage.getItem(CUSTOM_SUITS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ version: 1, suits: [saved] });

    const unnamed = store.saveCustomSuit('   ');
    expect(unnamed.name).toBe('我的套装 2');
  });

  it('保存的是快照：之后改当前搭配不影响已存套装', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    const saved = store.saveCustomSuit('只穿上装');
    store.selectClothing('top-002');
    store.selectClothing('bottom-001');

    expect(saved.snapshot.clothing).toEqual(['top-001']);
    expect(store.customSuits[0]?.snapshot.clothing).toEqual(['top-001']);
  });

  it('applyCustomSuit 整份还原保存时的搭配（含妆发颜色）', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');
    const saved = store.saveCustomSuit('约会');

    store.clearOutfit();
    store.selectClothing('top-002');
    expect(store.outfitSnapshot.clothing).toEqual(['top-002']);

    store.applyCustomSuit(saved.id);
    expect(store.outfitSnapshot).toEqual(saved.snapshot);
    expect(store.outfitSnapshot.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-pink' });
  });

  it('applyCustomSuit 找不到时抛错且不改动当前搭配；宽容丢弃已失效的物品', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    expect(() => store.applyCustomSuit('custom-missing')).toThrow('找不到这套自定义套装');
    expect(store.outfitSnapshot.clothing).toEqual(['top-001']);

    const saved = store.saveCustomSuit('旧数据');
    store.selectClothing('top-002');
    storage.setItem(
      CUSTOM_SUITS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        suits: [{ ...saved, snapshot: { clothing: ['ghost-item', 'top-001'], hair: null, brow: null, eye: null } }],
      }),
    );
    const reloaded = await freshStore();
    reloaded.applyCustomSuit(saved.id);
    expect(reloaded.outfitSnapshot).toEqual({ clothing: ['top-001'], hair: null, brow: null, eye: null });
  });

  it('renameCustomSuit 改名并持久化；空白名称被忽略', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    const saved = store.saveCustomSuit('旧名字');

    store.renameCustomSuit(saved.id, '  新名字  ');
    expect(store.customSuits[0]?.name).toBe('新名字');
    const stored = JSON.parse(storage.getItem(CUSTOM_SUITS_STORAGE_KEY) ?? '{}') as { suits: { name: string }[] };
    expect(stored.suits[0]?.name).toBe('新名字');

    store.renameCustomSuit(saved.id, '   ');
    expect(store.customSuits[0]?.name).toBe('新名字');
  });

  it('removeCustomSuit 只删除套装，不影响当前搭配', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    const saved = store.saveCustomSuit('要删的');
    store.removeCustomSuit(saved.id);

    expect(store.customSuits).toHaveLength(0);
    expect(store.outfitSnapshot.clothing).toEqual(['top-001']);
    expect(JSON.parse(storage.getItem(CUSTOM_SUITS_STORAGE_KEY) ?? '{}')).toEqual({ version: 1, suits: [] });
  });

  it('最多保存 MAX_CUSTOM_SUITS 套，超出时抛错且不再写入', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    for (let i = 0; i < MAX_CUSTOM_SUITS; i += 1) {
      store.saveCustomSuit(`第 ${i + 1} 套`);
    }
    expect(store.customSuits).toHaveLength(MAX_CUSTOM_SUITS);
    expect(() => store.saveCustomSuit('再来一套')).toThrow(`最多保存 ${MAX_CUSTOM_SUITS} 套`);
    expect(store.customSuits).toHaveLength(MAX_CUSTOM_SUITS);
  });

  it('刷新页面后能从本地存档恢复（坏存档返回空数组）', async () => {
    const store = await freshStore();
    store.selectClothing('top-001');
    const saved = store.saveCustomSuit('会留住的');

    const reloaded = await freshStore();
    expect(reloaded.customSuits).toEqual([saved]);

    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, '{broken');
    const broken = await freshStore();
    expect(broken.customSuits).toEqual([]);

    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, JSON.stringify({ version: 2, suits: [saved] }));
    const wrongVersion = await freshStore();
    expect(wrongVersion.customSuits).toEqual([]);
  });
});
