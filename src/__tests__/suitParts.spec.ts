import { describe, expect, it } from 'vitest';
import {
  resolveSuitParts,
  suitOwnedIds,
  suitOwnedInfo,
  suitPartInfo,
  type SuitPartsContext,
} from '../lib/suitParts';
import type {
  ClothingSlot,
  HairItem,
  MakeupChoice,
  MakeupKind,
  SuitItem,
  WearableClothingItem,
} from '../types';

function wearable(id: string, name: string, category: 'top' | 'socks'): WearableClothingItem {
  return {
    id,
    name,
    category,
    colors: ['blue'],
    materials: ['fabric'],
    styles: ['fun'],
    availableSizes: ['M'],
    source: 'gacha',
  };
}

const topA = wearable('top-901', '测试上衣', 'top');
const topB = wearable('top-902', '测试外套', 'top');
const socks = wearable('socks-901', '测试短袜', 'socks');
const held: WearableClothingItem = {
  id: 'accessory-901',
  name: '测试手持',
  category: 'accessory',
  accessorySlot: 'held',
  colors: ['yellow'],
  materials: ['plastic'],
  styles: ['sporty'],
  availableSizes: ['S'],
  source: 'event',
};
const hair: HairItem = {
  id: 'hair-901',
  name: '星夜双马尾',
  kind: 'hair',
  availableColorIds: ['hair-black'],
};

const suit: SuitItem = {
  id: 'suit-901',
  name: '测试套装',
  category: 'suit',
  components: ['测试上衣', '测试外套', '发型：星夜双马尾', '测试手持', '不存在的组件'],
  colors: ['cyan'],
  materials: ['plush'],
  styles: ['classic'],
  availableSizes: [],
  source: 'gacha',
};

function emptyClothing(): Record<ClothingSlot, string | null> {
  return {
    top: null,
    bottom: null,
    onepiece: null,
    socks: null,
    shoes: null,
    'accessory:head': null,
    'accessory:face': null,
    'accessory:ear': null,
    'accessory:back': null,
    'accessory:hand': null,
    'accessory:held': null,
  };
}

function emptyMakeup(): Record<MakeupKind, MakeupChoice | null> {
  return { hair: null, brow: null, eye: null };
}

function context(overrides: Partial<SuitPartsContext> = {}): SuitPartsContext {
  return {
    clothing: [topA, topB, socks, held],
    makeup: [hair],
    selectedClothing: emptyClothing(),
    makeupSelection: emptyMakeup(),
    ...overrides,
  };
}

describe('suitParts：resolveSuitParts', () => {
  it('按散件名 / 去前缀的妆发名匹配，匹配不到记「未找到组件」', () => {
    const parts = resolveSuitParts(suit, context());
    expect(parts.map((part) => part.item?.id ?? null)).toEqual([
      'top-901',
      'top-902',
      'hair-901',
      'accessory-901',
      null,
    ]);
    expect(parts[2]?.label).toBe('头发');
    expect(parts[3]?.slot).toBe('accessory:held');
    expect(parts[4]).toMatchObject({ slot: null, label: '未找到组件', overridden: false, worn: false });
  });

  it('同槽位出现多件时清单靠后的为准，前面的标记 overridden 且不算穿着', () => {
    const parts = resolveSuitParts(suit, context({ selectedClothing: { ...emptyClothing(), top: 'top-901' } }));
    expect(parts[0]).toMatchObject({ overridden: true, worn: false });
    expect(parts[1]).toMatchObject({ overridden: false, worn: false });
    expect(parts[3]).toMatchObject({ overridden: false, worn: false });
  });

  it('worn 按当前搭配实时判断：散件看槽位，妆发看 itemId', () => {
    const parts = resolveSuitParts(
      suit,
      context({
        selectedClothing: { ...emptyClothing(), top: 'top-902', 'accessory:held': 'accessory-901' },
        makeupSelection: { ...emptyMakeup(), hair: { itemId: 'hair-901', colorId: 'hair-black' } },
      }),
    );
    expect(parts.map((part) => part.worn)).toEqual([false, true, true, true, false]);
  });
});

describe('suitParts：suitPartInfo', () => {
  it('总数按未被覆盖的有效部件计算，冲突部位会列出 label 与件数', () => {
    const info = suitPartInfo(suit, context());
    // 上衣被覆盖 1 件、另有 1 个找不到的组件，都不算有效部件 → topB + 头发 + 手持 = 3
    expect(info.total).toBe(3);
    expect(info.worn).toBe(0);
    expect(info.complete).toBe(false);
    expect(info.conflicts).toEqual([{ label: '上装', count: 2 }]);
  });

  it('有效部件全部穿上才 complete', () => {
    const info = suitPartInfo(
      suit,
      context({
        selectedClothing: { ...emptyClothing(), top: 'top-902', 'accessory:held': 'accessory-901' },
        makeupSelection: { ...emptyMakeup(), hair: { itemId: 'hair-901', colorId: 'hair-black' } },
      }),
    );
    expect(info.worn).toBe(3);
    expect(info.complete).toBe(true);
  });

  it('有效部件为 0 时不算 complete', () => {
    const empty: SuitItem = { ...suit, components: ['不存在的组件'] };
    const info = suitPartInfo(empty, context());
    expect(info.total).toBe(0);
    expect(info.complete).toBe(false);
  });
});

describe('suitParts：suitOwnedIds / suitOwnedInfo', () => {
  it('拥有 ID 去重并包含解析到的妆发，不包含缺失组件', () => {
    expect(suitOwnedIds(suit, context())).toEqual([
      'top-901',
      'top-902',
      'hair-901',
      'accessory-901',
    ]);
    const duplicated: SuitItem = { ...suit, components: ['测试上衣', '测试上衣', '不存在的组件'] };
    expect(suitOwnedIds(duplicated, context())).toEqual(['top-901']);
  });

  it('全部组件都已拥有才 complete；部分拥有给出正确计数', () => {
    const partial = suitOwnedInfo(suit, context(), new Set(['top-901', 'top-902', 'hair-901']));
    expect(partial).toEqual({ total: 4, owned: 3, complete: false });
    const full = suitOwnedInfo(suit, context(), new Set(['top-901', 'top-902', 'hair-901', 'accessory-901', 'unrelated']));
    expect(full).toEqual({ total: 4, owned: 4, complete: true });
  });

  it('组件全部缺失时 total=0 且不算完整拥有', () => {
    const broken: SuitItem = { ...suit, components: ['不存在的组件'] };
    expect(suitOwnedInfo(broken, context(), new Set(['top-901']))).toEqual({ total: 0, owned: 0, complete: false });
  });
});
