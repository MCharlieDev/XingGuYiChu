import { describe, expect, it } from 'vitest';
import {
  createEmptyClothingSelection,
  createEmptyMakeupSelection,
  createInitialFilters,
  getClothingSlot,
  getClothingTab,
  isSuitItem,
  matchesClothingFilters,
  normalizeComponentName,
} from '../lib/wardrobeSelectors';
import type { SuitItem, WardrobeFilters, WearableClothingItem } from '../types';

const top: WearableClothingItem = {
  id: 'top-901',
  name: '测试上衣',
  category: 'top',
  colors: ['blue'],
  materials: ['fabric'],
  styles: ['fun', 'handsome'],
  availableSizes: ['M'],
  source: 'gelianShop',
};

const accessory: WearableClothingItem = {
  id: 'accessory-901',
  name: '测试手持',
  category: 'accessory',
  accessorySlot: 'held',
  colors: ['yellow'],
  materials: ['plastic'],
  styles: ['sporty'],
  availableSizes: ['S', 'M'],
  source: 'event',
};

const suit: SuitItem = {
  id: 'suit-901',
  name: '测试套装',
  category: 'suit',
  components: ['测试上衣', '测试手持'],
  colors: ['cyan'],
  materials: ['plush'],
  styles: ['classic'],
  availableSizes: [],
  source: 'gacha',
};

const noFilters: WardrobeFilters = { styles: [], sources: [], sizes: [] };

describe('wardrobeSelectors：套装 / 页签 / 槽位', () => {
  it('isSuitItem 仅套装为真', () => {
    expect(isSuitItem(suit)).toBe(true);
    expect(isSuitItem(top)).toBe(false);
    expect(isSuitItem(accessory)).toBe(false);
  });

  it('getClothingTab：饰品归到 accessory，其余保持自身 category', () => {
    expect(getClothingTab(top)).toBe('top');
    expect(getClothingTab(accessory)).toBe('accessory');
  });

  it('getClothingSlot：普通服饰用自己的 category，饰品按 accessorySlot 拆槽', () => {
    expect(getClothingSlot(top)).toBe('top');
    expect(getClothingSlot(accessory)).toBe('accessory:held');
  });

  it('normalizeComponentName：去掉 bwiki 的「发型 / 瞳型 / 眉型」前缀（全角与半角冒号）', () => {
    expect(normalizeComponentName('发型：云摇晴空双马尾')).toBe('云摇晴空双马尾');
    expect(normalizeComponentName('眉型: 三角豆眉')).toBe('三角豆眉');
    expect(normalizeComponentName('瞳型：睡不醒瞳')).toBe('睡不醒瞳');
    expect(normalizeComponentName('普通上衣')).toBe('普通上衣');
  });
});

describe('wardrobeSelectors：matchesClothingFilters', () => {
  it('所有维度为空时为不限，全部通过', () => {
    expect(matchesClothingFilters(top, noFilters)).toBe(true);
    expect(matchesClothingFilters(accessory, noFilters)).toBe(true);
  });

  it('风格：多选风格与物品 styles 有交集即可（OR）', () => {
    const fun: WardrobeFilters = { styles: ['fun'], sources: [], sizes: [] };
    const romantic: WardrobeFilters = { styles: ['romantic'], sources: [], sizes: [] };
    expect(matchesClothingFilters(top, fun)).toBe(true);
    expect(matchesClothingFilters(accessory, fun)).toBe(false);
    expect(matchesClothingFilters(top, romantic)).toBe(false);
  });

  it('获取途径：命中才通过', () => {
    expect(
      matchesClothingFilters(top, { styles: [], sources: ['gelianShop'], sizes: [] }),
    ).toBe(true);
    expect(matchesClothingFilters(top, { styles: [], sources: ['event'], sizes: [] })).toBe(false);
  });

  it('友邻尺码：物品可穿尺码与所选尺码有交集即可（OR）', () => {
    expect(matchesClothingFilters(top, { styles: [], sources: [], sizes: ['S', 'M'] })).toBe(true);
    expect(matchesClothingFilters(top, { styles: ['fun'], sources: ['gelianShop'], sizes: ['L'] })).toBe(false);
  });

  it('维度之间取 AND：风格 / 途径 / 尺码同时满足才通过', () => {
    const filters: WardrobeFilters = { styles: ['fun'], sources: ['gelianShop'], sizes: ['M'] };
    expect(matchesClothingFilters(top, filters)).toBe(true);
    expect(matchesClothingFilters(accessory, filters)).toBe(false);
  });
});

describe('wardrobeSelectors：初始状态工厂', () => {
  it('createInitialFilters 每次返回独立的新数组', () => {
    const a = createInitialFilters();
    const b = createInitialFilters();
    expect(a).toEqual({ styles: [], sources: [], sizes: [] });
    a.styles.push('fun');
    expect(b.styles).toEqual([]);
  });

  it('createEmptyClothingSelection 覆盖全部 11 个槽位且初始为 null', () => {
    const selection = createEmptyClothingSelection();
    const keys = Object.keys(selection);
    expect(keys).toHaveLength(11);
    expect(keys).toEqual(
      expect.arrayContaining([
        'top', 'bottom', 'onepiece', 'socks', 'shoes',
        'accessory:head', 'accessory:face', 'accessory:ear',
        'accessory:back', 'accessory:hand', 'accessory:held',
      ]),
    );
    expect(Object.values(selection).every((value) => value === null)).toBe(true);
  });

  it('createEmptyMakeupSelection 三类妆发初始为 null', () => {
    expect(createEmptyMakeupSelection()).toEqual({ hair: null, brow: null, eye: null });
  });
});
