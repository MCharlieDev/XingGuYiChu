/**
 * 服饰颜色词条 -> 展示用色值。
 * 注意：这只是 UI 的视觉近似色（用于色点与缩略图底色），不改动任何数据；
 * 服饰的颜色词条本身仍是 types.ts 里固定的 ClothingColor 枚举。
 */
import type { ClothingColor } from '../types';

export const CLOTHING_COLOR_HEX: Readonly<Record<ClothingColor, string>> = {
  white: '#FFF9EC',
  black: '#3B3531',
  grey: '#B8B2AA',
  beige: '#EADFCB',
  brown: '#9A6B4A',
  red: '#C95B54',
  pink: '#F2B4C4',
  orange: '#E8A15C',
  yellow: '#EFD27A',
  green: '#84AC8E',
  blue: '#84A9D1',
  navy: '#3F4D70',
  purple: '#A78CC4',
};
