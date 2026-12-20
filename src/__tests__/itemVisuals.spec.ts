/**
 * 物品小图（ItemThumb）相关的纯逻辑测试：
 * - glyphKindForItem / tintForItem：服饰按部位与首个风格映射，饰品要拆到 accessory:子部位，妆发按系统映射；
 * - parseWardrobeData：可选 image 字段——缺省时对象里不产生该键，提供时必须是字符串（官方素材到位后直接填 URL 即可）；
 * - 搭配展示卡用到的 store 快照字段（名字、颜色）保持可用。
 */
import { describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import wardrobeMock from '../mock/data.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import { STYLE_TINT, glyphKindForItem, tintForItem, tintForStyle } from '../lib/tints';
import { useWardrobeStore } from '../stores/wardrobe';
import type { MakeupItem } from '../types';

const parsed = parseWardrobeData(wardrobeMock);

interface LooseData {
  clothing: Array<Record<string, unknown>>;
  makeup: {
    hair: Array<Record<string, unknown>>;
    brow: unknown[];
    eye: unknown[];
  };
}

/** 复制一份 mock，用来改字段后测校验（不改动共享的 parsed） */
function looseClone(): LooseData {
  return structuredClone(wardrobeMock) as unknown as LooseData;
}

const topSweet = parsed.clothing.find((item) => item.id === 'top-001')!;
const topCool = parsed.clothing.find((item) => item.id === 'top-002')!;
const hat = parsed.clothing.find((item) => item.id === 'accessory-001')!;
const hair = parsed.makeup.hair[0]!;

describe('glyphKindForItem：物品 → 占位插画形状', () => {
  it('普通服饰直接用它的 category（上装 → top）', () => {
    expect(topSweet.category).toBe('top');
    expect(glyphKindForItem(topSweet)).toBe('top');
    expect(glyphKindForItem(topCool)).toBe('top');
  });

  it('饰品要拆成 accessory:子部位（贝雷帽 → accessory:head）', () => {
    expect(hat.category).toBe('accessory');
    expect('accessorySlot' in hat && hat.accessorySlot).toBe('head');
    expect(glyphKindForItem(hat)).toBe('accessory:head');
  });

  it('妆发直接用系统 kind（头发 → hair，眉毛 → brow，眼睛 → eye）', () => {
    expect(glyphKindForItem(hair)).toBe('hair');

    const brow: MakeupItem = { id: 'brow-test', name: '测试眉形', kind: 'brow', availableColorIds: [] };
    const eye: MakeupItem = { id: 'eye-test', name: '测试瞳色', kind: 'eye', availableColorIds: [] };
    expect(glyphKindForItem(brow)).toBe('brow');
    expect(glyphKindForItem(eye)).toBe('eye');
  });
});

describe('tintForItem：物品 → 小图底色', () => {
  it('服饰取第一个风格对应的粉彩（与物品大卡同一套 STYLE_TINT）', () => {
    expect(topSweet.styles[0]).toBe('romantic');
    expect(tintForItem(topSweet)).toBe(STYLE_TINT.romantic);
    expect(tintForItem(topCool)).toBe(STYLE_TINT.handsome);
    expect(tintForItem(hat)).toBe(STYLE_TINT[hat.styles[0]!]);
    expect(tintForStyle(undefined)).toBe('honey');
  });

  it('妆发按系统固定取色：头发 clay / 眉毛 honey / 眼睛 violet', () => {
    expect(tintForItem(hair)).toBe('clay');
    const brow: MakeupItem = { id: 'brow-test', name: '测试眉形', kind: 'brow', availableColorIds: [] };
    const eye: MakeupItem = { id: 'eye-test', name: '测试瞳色', kind: 'eye', availableColorIds: [] };
    expect(tintForItem(brow)).toBe('honey');
    expect(tintForItem(eye)).toBe('violet');
  });

  it('带 image 的服饰仍然能正常取形状与底色（图片加载失败时还能回退占位图）', () => {
    const withImage = { ...topSweet, image: '/assets/clothing/top-001.png' };
    expect(glyphKindForItem(withImage)).toBe('top');
    expect(tintForItem(withImage)).toBe(STYLE_TINT.romantic);
  });
});

describe('parseWardrobeData：可选 image 字段', () => {
  it('mock 数据没有图片时，解析结果里不产生多余的 image 键', () => {
    expect('image' in topSweet).toBe(false);
    expect('image' in hat).toBe(false);
    expect('image' in hair).toBe(false);
  });

  it('服饰与妆发都能带 image：解析后原样保留', () => {
    const loose = looseClone();
    loose.clothing[0]!.image = '/assets/clothing/top-001.png';
    loose.clothing[2]!.image = 'https://cdn.example.com/accessory/hat.webp';
    loose.makeup.hair[0]!.image = '/assets/hair/hair-001.png';

    const result = parseWardrobeData(loose);
    expect(result.clothing[0]!.image).toBe('/assets/clothing/top-001.png');
    expect(result.clothing[2]!.image).toBe('https://cdn.example.com/accessory/hat.webp');
    expect(result.makeup.hair[0]!.image).toBe('/assets/hair/hair-001.png');
  });

  it('服饰的 image 为空字符串 / 非字符串 / null 时报出带路径的错误', () => {
    const loose = looseClone();
    loose.clothing[0]!.image = '';
    expect(() => parseWardrobeData(loose)).toThrow('服饰数据格式不正确：clothing[0].image 应为非空字符串');

    const numeric = looseClone();
    numeric.clothing[0]!.image = 123;
    expect(() => parseWardrobeData(numeric)).toThrow('clothing[0].image 应为非空字符串');

    const nullish = looseClone();
    nullish.clothing[0]!.image = null;
    expect(() => parseWardrobeData(nullish)).toThrow('clothing[0].image 应为非空字符串');
  });

  it('妆发的 image 校验错误会带上 makeup 路径', () => {
    const loose = looseClone();
    loose.makeup.hair[0]!.image = '';
    expect(() => parseWardrobeData(loose)).toThrow('服饰数据格式不正确：makeup.hair[0].image 应为非空字符串');
  });
});

describe('展示卡读取的 store 快照字段', () => {
  it('已选服饰与妆发颜色都能从 store 取到（名字与色值）', async () => {
    setActivePinia(createPinia());
    const store = useWardrobeStore();
    const data = structuredClone(wardrobeMock);
    const accessory = data.clothing.find((item) => item.id === 'accessory-001');
    if (accessory !== undefined) accessory.id = 'acc-head-001';
    await store.loadWardrobe(async () => data as never);

    store.selectClothing('top-001');
    store.selectClothing('acc-head-001');
    store.selectMakeup('hair', 'hair-001');
    store.setMakeupColor('hair', 'hair-pink');

    expect(store.selectedClothingItems.map((item) => item.name)).toEqual(['奶油泡泡袖衬衫', '星屑贝雷帽']);
    expect(store.selectedHair?.name).toBe('微卷双马尾');
    expect(store.selectedHairColor?.name).toBe('樱粉');
    expect(store.selectedHairColor?.hex).toBe('#F2A7C3');
    expect(store.generateShareCode()).toMatch(/^XGYG2\./);
  });
});
