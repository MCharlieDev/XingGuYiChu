import type { ClothingSlot, WearableClothingItem } from '../types';

/**
 * 「本套服装」清单的一行：已选服饰 + 槽位信息。
 * 从 DisplayView 抽出，供 OutfitListDialog 组件与页面共享类型。
 */
export interface OutfitListRow {
  slot: ClothingSlot;
  label: string;
  item: WearableClothingItem;
}
