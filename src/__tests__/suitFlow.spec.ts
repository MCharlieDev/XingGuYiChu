import { describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import wardrobeMock from '../mock/data.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import { useWardrobeStore } from '../stores/wardrobe';

/**
 * 套装新语义（V1.5）：
 * 套装不是槽位、不是一件可穿戴单品，而是「多件散件的组件清单」。
 * 穿上整套 = 把清单里的散件逐件穿到各自槽位（同槽位后者覆盖前者）；脱下整套 = 只取下确实来自这套的部件。
 * 搭配快照（分享码 / 本地存档）里只存散件 ID，不会出现套装 ID。
 */

const raw: any = structuredClone(wardrobeMock);
raw.makeup.brow = [
  {
    id: 'brow-001',
    name: '测试平眉',
    kind: 'brow',
    availableColorIds: ['brow-deep-brown', 'brow-grey'],
  },
];
raw.clothing.push(
  { id: 'bottom-001', name: '测试下装', category: 'bottom', colors: ['blue'], materials: ['denim'], styles: ['fun'], availableSizes: ['M'], source: 'gelianShop' },
  { id: 'socks-001', name: '测试袜子', category: 'socks', colors: ['white'], materials: ['fabric'], styles: ['fun'], availableSizes: ['M'], source: 'quest' },
  { id: 'accessory-003', name: '测试头饰二', category: 'accessory', accessorySlot: 'head', colors: ['pink'], materials: ['silk'], styles: ['romantic'], availableSizes: ['S'], source: 'event' },
  { id: 'suit-001', name: '测试套装', category: 'suit', components: ['测试下装', '测试袜子'], colors: [], materials: [], styles: ['classic'], availableSizes: [], source: 'gacha' },
  { id: 'suit-002', name: '重复部位套装', category: 'suit', components: ['测试头饰二', '测试头饰二', '微卷双马尾', '测试平眉'], colors: [], materials: [], styles: ['romantic'], availableSizes: [], source: 'event' },
);
const data = parseWardrobeData(raw);

async function loadedStore() {
  const store = useWardrobeStore();
  await store.loadWardrobe(async () => data);
  return store;
}

function suitOf(store: Awaited<ReturnType<typeof loadedStore>>, id: string) {
  const suit = store.allSuits.find((entry) => entry.id === id);
  if (!suit) throw new Error(`测试数据缺少套装 ${id}`);
  return suit;
}

describe('套装：整套穿戴 / 脱下 / 槽位冲突 / 快照', () => {
  it('套装单独归类：allSuits 只放套装，allWearableClothing 不含套装，allClothing 是两者的并集', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();
    expect(store.allSuits.map((suit) => suit.id)).toEqual(['suit-001', 'suit-002']);
    expect(store.allWearableClothing.some((item) => (item.category as string) === 'suit')).toBe(false);
    expect(store.allWearableClothing.length + store.allSuits.length).toBe(store.allClothing.length);
    // 散件页签里没有「套装」这个部位
    expect(Object.keys(store.categoryCounts)).toEqual(['top', 'bottom', 'onepiece', 'socks', 'shoes', 'accessory']);
    expect((store.categoryCounts as Record<string, number>).suit).toBeUndefined();
  });

  it('applySuit 把组件逐件穿到对应槽位；toggleSuit 已整套 → 脱下并返回 false，再点 → 补齐并返回 true', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();

    store.applySuit('suit-001');
    expect(store.selectedClothing.bottom).toBe('bottom-001');
    expect(store.selectedClothing.socks).toBe('socks-001');
    expect(store.suitPartInfo(suitOf(store, 'suit-001')).complete).toBe(true);
    // 套装本身不占任何槽位
    expect(store.selectedClothingIds).toEqual(['bottom-001', 'socks-001']);

    expect(store.toggleSuit('suit-001')).toBe(false);
    expect(store.selectedClothing.bottom).toBeNull();
    expect(store.selectedClothing.socks).toBeNull();
    expect(store.suitPartInfo(suitOf(store, 'suit-001')).complete).toBe(false);

    expect(store.toggleSuit('suit-001')).toBe(true);
    expect(store.suitPartInfo(suitOf(store, 'suit-001')).complete).toBe(true);
  });

  it('只穿了一部分时点整套 → 补齐整套：被换掉的槽位按清单换回来', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();

    store.applySuit('suit-001');
    store.selectClothing('top-001'); // 不影响这套
    store.clearClothingSlot('socks'); // 手动脱掉袜子 → 只穿了一部分
    let info = store.suitPartInfo(suitOf(store, 'suit-001'));
    expect(info.complete).toBe(false);
    expect(info.worn).toBe(1);
    expect(info.total).toBe(2);

    expect(store.toggleSuit('suit-001')).toBe(true); // 不是整套 → 补全
    info = store.suitPartInfo(suitOf(store, 'suit-001'));
    expect(info.complete).toBe(true);
    expect(store.selectedClothing.top).toBe('top-001'); // 不属于这套的单品不受影响
    expect(store.selectedClothing.socks).toBe('socks-001');
  });

  it('同一部位在清单里出现多次：靠后的那件生效，前面的标记 overridden，不参与穿戴与进度统计', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();
    const suit = suitOf(store, 'suit-002');

    const info0 = store.suitPartInfo(suit);
    expect(info0.total).toBe(3); // 头饰 1 + 头发 1 + 眉毛 1（重复的头饰只算一次）
    expect(info0.worn).toBe(0);
    expect(info0.complete).toBe(false);
    const duplicated = info0.parts.filter((part) => part.component === '测试头饰二');
    expect(duplicated).toHaveLength(2);
    expect(duplicated[0]!.overridden).toBe(true);
    expect(duplicated[1]!.overridden).toBe(false);
    expect(info0.conflicts).toEqual([{ label: '头饰', count: 2 }]);

    store.applySuit('suit-002');
    expect(store.selectedClothing['accessory:head']).toBe('accessory-003');
    expect(store.makeupSelection.hair?.itemId).toBe('hair-001');
    expect(store.makeupSelection.brow?.itemId).toBe('brow-001');
    expect(store.suitPartInfo(suit).complete).toBe(true);
    // 套装里带的妆发用各自默认色
    expect(store.makeupSelection.hair?.colorId).toBe('hair-brown');
    expect(store.makeupSelection.brow?.colorId).toBe('brow-deep-brown');
  });

  it('applySuit 保留同款妆发已挑好的颜色、不动不属于这套的单品；removeSuit 只脱下来自这套的部件', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();

    store.selectClothing('top-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-blue');

    store.applySuit('suit-002');
    expect(store.makeupSelection.hair).toEqual({ itemId: 'hair-001', colorId: 'hair-blue' });
    expect(store.makeupSelection.brow).toEqual({ itemId: 'brow-001', colorId: 'brow-deep-brown' });
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothing['accessory:head']).toBe('accessory-003');

    // 玩家手动脱下了套装带的头饰：整套不再完整，但其它部位仍算这套的
    store.clearClothingSlot('accessory:head');
    expect(store.suitPartInfo(suitOf(store, 'suit-002')).complete).toBe(false);

    store.removeSuit('suit-002');
    expect(store.makeupSelection.hair).toBeNull();
    expect(store.makeupSelection.brow).toBeNull();
    expect(store.selectedClothing['accessory:head']).toBeNull();
    expect(store.selectedClothing.top).toBe('top-001'); // 不属于这套 → 保留
  });

  it('搭配快照只接受散件 ID：套装 ID 会被拒绝；整套穿上的结果是普通散件快照，可分享还原', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();

    store.applySuit('suit-001');
    const snapshot = store.outfitSnapshot;
    expect(snapshot.clothing).toEqual(['bottom-001', 'socks-001']);

    store.selectClothing('top-001');
    expect(() =>
      store.applySnapshot({ clothing: ['suit-001'], hair: null, brow: null, eye: null }),
    ).toThrow(/套装/);
    // 严格导入失败不改变原搭配
    expect(store.selectedClothing.top).toBe('top-001');
    expect(store.selectedClothing.socks).toBe('socks-001');

    store.clearOutfit();
    store.applySnapshot(snapshot);
    expect(store.selectedClothingIds).toEqual(['bottom-001', 'socks-001']);
    expect(store.suitPartInfo(suitOf(store, 'suit-001')).complete).toBe(true);
  });

  it('selectClothing / toggleClothing 传入套装 ID 会抛中文错误并提示改用 applySuit', async () => {
    setActivePinia(createPinia());
    const store = await loadedStore();
    expect(() => store.selectClothing('suit-001')).toThrow(/applySuit/);
    expect(() => store.toggleClothing('suit-001')).toThrow(/applySuit/);
    expect(store.hasAnySelection).toBe(false);
  });
});
