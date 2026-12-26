import type { ClothingSlot, WearableClothingItem } from '../types';

/**
 * 「本套服装」清单的一行：已选服饰 + 可能出现的星光小站搜索链接。
 * 从 DisplayView 抽出，供 OutfitListDialog 组件与页面共享类型。
 */
export interface OutfitListRow {
  slot: ClothingSlot;
  label: string;
  item: WearableClothingItem;
  /** 非格连商店 / 受限宿主 / 名称为空时为 null，行尾不渲染跳转按钮 */
  stationUrl: string | null;
}
