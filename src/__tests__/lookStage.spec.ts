import { describe, expect, it } from 'vitest';
import { LOOK_LAYER_Z, isMakeupKey, type LookSlotKey } from '../lib/lookStage';
import { CLOTHING_SLOT_ORDER, MAKEUP_KINDS } from '../types';

/**
 * 展示台（试衣间）的图层约定：
 * 以后 2D 部件图按 LOOK_LAYER_Z 从小到大叠放，数字越大越靠前（越靠近观众）。
 */
describe('lookStage：试衣间的部位与 2D 图层约定', () => {
  it('LOOK_LAYER_Z 恰好覆盖全部 11 个散件槽位与 3 个妆发类别（套装不占图层）', () => {
    const expected = [...CLOTHING_SLOT_ORDER, ...MAKEUP_KINDS].sort();
    expect(Object.keys(LOOK_LAYER_Z).sort()).toEqual(expected);
    expect(Object.keys(LOOK_LAYER_Z)).toHaveLength(14);
  });

  it('每个部位都有唯一的正数 z 值，层与层之间不会打架', () => {
    const values = Object.values(LOOK_LAYER_Z);
    expect(values.every((z) => Number.isFinite(z) && z > 0)).toBe(true);
    expect(new Set(values).size).toBe(values.length);
  });

  it('叠放顺序：背饰 → 袜 → 鞋 → 下装 → 上装 → 连体衣 → 眼 → 眉 → 头发 → 面饰 → 耳饰 → 头饰 → 手饰 → 手持', () => {
    const ascending: LookSlotKey[] = [
      'accessory:back',
      'socks',
      'shoes',
      'bottom',
      'top',
      'onepiece',
      'eye',
      'brow',
      'hair',
      'accessory:face',
      'accessory:ear',
      'accessory:head',
      'accessory:hand',
      'accessory:held',
    ];
    const ranked = [...ascending].sort((a, b) => LOOK_LAYER_Z[a] - LOOK_LAYER_Z[b]);
    expect(ranked).toEqual(ascending);
    expect(LOOK_LAYER_Z['accessory:back']).toBe(Math.min(...Object.values(LOOK_LAYER_Z)));
    expect(LOOK_LAYER_Z['accessory:held']).toBe(Math.max(...Object.values(LOOK_LAYER_Z)));
  });

  it('服装之间的前后关系符合穿着直觉：袜在鞋下、鞋在裤脚之下、上装盖住下装', () => {
    expect(LOOK_LAYER_Z.socks).toBeLessThan(LOOK_LAYER_Z.shoes);
    expect(LOOK_LAYER_Z.shoes).toBeLessThan(LOOK_LAYER_Z.bottom);
    expect(LOOK_LAYER_Z.bottom).toBeLessThan(LOOK_LAYER_Z.top);
    expect(LOOK_LAYER_Z.top).toBeLessThan(LOOK_LAYER_Z.onepiece);
  });

  it('妆发压在主服装之上：头发盖住眉眼，面饰、耳饰与头饰再压在头发之上', () => {
    expect(LOOK_LAYER_Z.onepiece).toBeLessThan(LOOK_LAYER_Z.eye);
    expect(LOOK_LAYER_Z.eye).toBeLessThan(LOOK_LAYER_Z.brow);
    expect(LOOK_LAYER_Z.brow).toBeLessThan(LOOK_LAYER_Z.hair);
    expect(LOOK_LAYER_Z.hair).toBeLessThan(LOOK_LAYER_Z['accessory:face']);
    expect(LOOK_LAYER_Z['accessory:face']).toBeLessThan(LOOK_LAYER_Z['accessory:ear']);
    expect(LOOK_LAYER_Z['accessory:ear']).toBeLessThan(LOOK_LAYER_Z['accessory:head']);
    expect(LOOK_LAYER_Z['accessory:face']).toBeLessThan(LOOK_LAYER_Z['accessory:head']);
    expect(LOOK_LAYER_Z['accessory:head']).toBeLessThan(LOOK_LAYER_Z['accessory:hand']);
    expect(LOOK_LAYER_Z['accessory:hand']).toBeLessThan(LOOK_LAYER_Z['accessory:held']);
    expect(LOOK_LAYER_Z['accessory:head']).toBeLessThan(LOOK_LAYER_Z['accessory:held']);
  });

  it('isMakeupKey 只认头发 / 眉毛 / 眼睛，其余槽位（含饰品子槽）都判为服饰', () => {
    for (const kind of MAKEUP_KINDS) {
      expect(isMakeupKey(kind)).toBe(true);
    }
    for (const slot of CLOTHING_SLOT_ORDER) {
      expect(isMakeupKey(slot)).toBe(false);
    }
    // 在混合列表里筛选时能把妆发键收窄出来
    const keys: LookSlotKey[] = ['top', 'accessory:head', 'hair', 'eye', 'accessory:hand', 'accessory:held'];
    expect(keys.filter(isMakeupKey)).toEqual(['hair', 'eye']);
  });
});
