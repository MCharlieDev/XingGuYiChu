/**
 * 卡片「大头像区」的配色令牌名（对应 global.css 里的 --tint-<name>-bg / --tint-<name>-ink）。
 * 服饰按第一个风格标签取色；妆发用固定的几种粉彩，让两类卡面一眼可辨。
 */
import type { ClothingItem, ClothingSlot, MakeupItem, MakeupKind, StyleTag } from '../types';

export type TintName = 'honey' | 'clay' | 'green' | 'lake' | 'violet';

export const STYLE_TINT: Readonly<Record<StyleTag, TintName>> = {
  fun: 'honey',
  youthful: 'green',
  romantic: 'clay',
  handsome: 'lake',
  professional: 'violet',
  classic: 'honey',
  sporty: 'green',
  artistic: 'violet',
};

export function tintForStyle(style: StyleTag | undefined): TintName {
  return style === undefined ? 'honey' : STYLE_TINT[style];
}

/** 衣橱里的任意一件物品（服饰或妆发） */
export type WardrobeItem = ClothingItem | MakeupItem;

/** ItemGlyph 能画的全部形状：散件槽位 / 妆发系统 / 套装（仅用作占位插画，不代表可佩戴槽位） */
export type GlyphKind = ClothingSlot | MakeupKind | 'suit';

/**
 * 物品 → ItemGlyph 的 kind：饰品要按子部位拆成 accessory:head 这类形状，
 * 妆发按系统（hair / brow / eye），套装用专属的西装图标。
 */
export function glyphKindForItem(item: WardrobeItem): GlyphKind {
  if ('category' in item) {
    if (item.category === 'suit') return 'suit';
    return item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category;
  }
  return item.kind;
}

/** 物品小图底色：服饰按第一个风格取色（与物品大卡一致），妆发用固定粉彩 */
export function tintForItem(item: WardrobeItem): TintName {
  if ('category' in item) return tintForStyle(item.styles[0]);
  if (item.kind === 'hair') return 'clay';
  if (item.kind === 'brow') return 'honey';
  return 'violet';
}
