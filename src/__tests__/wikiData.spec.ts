/**
 * 真实数据回归：bwiki「服饰筛选 / 服饰套装」生成的 src/data/wardrobe.json 必须通过运行时校验，
 * 并且关键数量、字段与图片地址保持与抓取时的原表一致（数据更新后本文件同步更新期望值即可）。
 */
import { describe, expect, it } from 'vitest';
import wardrobeJson from '../data/wardrobe.json';
import { parseWardrobeData } from '../lib/wardrobeData';
import { CLOTHING_SLOT_ORDER, type ClothingItem } from '../types';

const data = parseWardrobeData(wardrobeJson);
const allItems = [...data.clothing, ...data.makeup.hair, ...data.makeup.brow, ...data.makeup.eye];

function countCategory(category: ClothingItem['category']): number {
  return data.clothing.filter((item) => item.category === category).length;
}

function findClothing(name: string): ClothingItem {
  const item = data.clothing.find((entry) => entry.name === name);
  if (!item) throw new Error(`测试数据里找不到服饰：${name}`);
  return item;
}

describe('bwiki 全量数据（src/data/wardrobe.json）', () => {
  it('通过运行时校验，数量与 bwiki 列表对得上', () => {
    expect(data.clothing).toHaveLength(670);
    expect(countCategory('suit')).toBe(37);
    expect(countCategory('onepiece')).toBe(53);
    expect(countCategory('top')).toBe(135);
    expect(countCategory('bottom')).toBe(103);
    expect(countCategory('socks')).toBe(58);
    expect(countCategory('shoes')).toBe(79);
    expect(countCategory('accessory')).toBe(205);

    expect(data.makeup.hair).toHaveLength(29);
    expect(data.makeup.brow).toHaveLength(8);
    expect(data.makeup.eye).toHaveLength(23);
    expect(allItems).toHaveLength(730);
  });

  it('所有槽位（含手饰 / 手持物）都有数据，套装带组件清单，饰品的子部位来自原表', () => {
    for (const slot of CLOTHING_SLOT_ORDER) {
      const hasItem = data.clothing.some((item) =>
        item.category === 'accessory'
          ? slot === `accessory:${item.accessorySlot}`
          : item.category === slot,
      );
      expect(hasItem, `槽位 ${slot} 应有数据`).toBe(true);
    }

    const accessorySlots = new Map<string, number>();
    for (const item of data.clothing) {
      if (item.category === 'accessory') {
        accessorySlots.set(item.accessorySlot, (accessorySlots.get(item.accessorySlot) ?? 0) + 1);
      }
    }
    expect(Object.fromEntries(accessorySlots)).toEqual({
      head: 112,
      face: 33,
      ear: 9,
      back: 15,
      hand: 18,
      held: 18,
    });

    const suits = data.clothing.filter((item) => item.category === 'suit');
    expect(suits).toHaveLength(37);
    for (const suit of suits) {
      expect(suit.components?.length, `套装 ${suit.name} 应包含组件`).toBeGreaterThan(0);
      expect(suit.availableSizes).toEqual([]);
    }
    const bamboo = suits.find((suit) => suit.name === '一筒空竹');
    expect(bamboo?.id).toBe('suit-001');
    expect(bamboo?.components).toEqual([
      '一筒空竹小须',
      '一筒空竹手套',
      '一筒空竹服',
      '一筒空竹长筒袜',
      '一筒空竹靴',
    ]);
    expect(bamboo?.source).toBe('tvShop');
    expect(bamboo?.rarity).toBe(3);
  });

  it('服饰词条按原表映射：一筒空竹服 / 冬日雪宴鞋 / 不羁短发', () => {
    const bamboo = findClothing('一筒空竹服');
    expect(bamboo.id).toBe('onepiece-001');
    expect(bamboo.category).toBe('onepiece');
    expect(bamboo.subCategory).toBe('连体裤');
    expect(bamboo.colors).toEqual(['green']);
    expect(bamboo.materials).toEqual(['rubber']);
    expect(bamboo.styles).toEqual(['fun']);
    expect(bamboo.source).toBe('tvShop');
    expect(bamboo.sourceText).toBe('络米电视购');
    expect(bamboo.rarity).toBe(3);
    expect(bamboo.limited).toBe(false);
    expect(bamboo.setName).toBe('一筒空竹');
    expect(bamboo.availableSizes).toEqual([]);
    expect(bamboo.relatedNeighbors).toEqual([]);

    // 原表里唯一一条没标材质的服饰：保持空数组，界面按「未标注」展示
    const snowShoes = findClothing('冬日雪宴鞋');
    expect(snowShoes.materials).toEqual([]);
    expect(snowShoes.styles).toEqual(['romantic']);

    const hair = data.makeup.hair.find((item) => item.name === '不羁短发');
    expect(hair?.id).toBe('hair-001');
    expect(hair?.kind).toBe('hair');
    expect(hair?.sourceText).toBe('络米电视购');
    // V1 占位色盘：头发支持全部 7 种固定发色，妆发物品都可换色
    expect(hair?.availableColorIds).toEqual(data.colors.hair.map((swatch) => swatch.id));
    expect(hair?.availableColorIds.length).toBe(7);
    expect(data.makeup.brow.every((item) => item.availableColorIds.length === 4)).toBe(true);
    expect(data.makeup.eye.every((item) => item.availableColorIds.length === 5)).toBe(true);
  });

  it('首屏按大类轮流混搭，不会一整屏都是套装', () => {
    const firstKeys = data.clothing
      .slice(0, 11)
      .map((item) => (item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category));
    expect(new Set(firstKeys).size).toBe(11);
  });

  it('ID 全局唯一且都有可用缩略图地址（套装 220px、其余 192px），可选字段不会带上 undefined', () => {
    expect(new Set(allItems.map((item) => item.id)).size).toBe(allItems.length);
    for (const item of allItems) {
      expect(item.id, item.name).toMatch(/^[a-z]+(-[a-z]+)*-\d{3}$/);
      // bwiki 的套装页只生成 220px 规格的缩略图，强行换成 192px 会 404；其余品类统一用 192px
      const imagePattern =
        'category' in item && item.category === 'suit'
          ? /^https:\/\/patchwiki\.biligame\.com\/images\/xbgd\/thumb\/.*\/220px-.+\.png$/
          : /^https:\/\/patchwiki\.biligame\.com\/images\/xbgd\/thumb\/.*\/192px-.+\.png$/;
      expect(item.image, `${item.name} 的图片`).toMatch(imagePattern);
      expect(Object.values(item).includes(undefined)).toBe(false);
    }
  });

  it('相关友邻 / 活动 / 限时标记有被解析出来', () => {
    const limited = data.clothing.filter((item) => item.limited);
    expect(limited.length).toBeGreaterThan(0);
    const withNeighbors = data.clothing.filter((item) => (item.relatedNeighbors?.length ?? 0) > 0);
    expect(withNeighbors.length).toBeGreaterThan(0);
    expect(withNeighbors.every((item) => item.relatedNeighbors!.every((name) => name.length > 0))).toBe(true);

    const activities = new Set(data.clothing.map((item) => item.activity).filter(Boolean));
    expect([...activities]).toContain('好星友就这么搭');
    expect([...activities]).toContain('致种星人的一封信');
  });
});
