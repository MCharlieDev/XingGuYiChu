/**
 * 星谷衣橱 · 服饰的纯规则（不依赖 Pinia / 浏览器）：
 * 槽位归属、浏览分类、套组组件名归一化与筛选匹配。
 * 从 stores/wardrobe.ts 拆出，store 继续 re-export 这些函数，旧引用路径不变。
 */
import type {
  ClothingItem,
  ClothingSlot,
  ClothingTab,
  MakeupChoice,
  MakeupKind,
  SuitItem,
  WardrobeFilters,
  WearableClothingItem,
} from '../types';

/** 判断一件服饰条目是不是套装定义 */
export function isSuitItem(item: ClothingItem): item is SuitItem {
  return item.category === 'suit';
}

/** 散件所属的顶层浏览分类：饰品归到 accessory，其余就是自身 category */
export function getClothingTab(item: WearableClothingItem): ClothingTab {
  return item.category === 'accessory' ? 'accessory' : item.category;
}

/**
 * 套组组件名归一化：bwiki 的组件清单里妆发写作「发型：寻梦星团长发」「瞳型：…」，
 * 而妆发物品自身的名称不带前缀，所以去掉「发型：/ 瞳型：/ 眉型：」前缀后再匹配。
 */
export function normalizeComponentName(name: string): string {
  return name.replace(/^(?:发型|瞳型|眉型)[：:]\s*/, '').trim();
}

/**
 * 计算某件散件服饰落在哪个槽位。
 * 饰品按 accessorySlot 拆分为 6 个独立槽位（头 / 面 / 耳 / 背 / 手 / 手持）；其余服饰一个 category 对应一个槽位。
 */
export function getClothingSlot(item: WearableClothingItem): ClothingSlot {
  return item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category;
}

/**
 * 判断一件服饰是否命中当前筛选条件。
 * - 每个维度内部多选为 OR（命中任一即通过）；
 * - 维度之间为 AND（所有维度都要通过）；
 * - 某维度为空数组表示不限。
 * 风格：物品的 styles 与所选风格有交集即可；尺码：物品可穿的 availableSizes 与所选尺码有交集即可。
 */
export function matchesClothingFilters(item: WearableClothingItem, filters: WardrobeFilters): boolean {
  const styleOk =
    filters.styles.length === 0 || item.styles.some((style) => filters.styles.includes(style));
  const sourceOk =
    filters.sources.length === 0 || filters.sources.includes(item.source);
  const sizeOk =
    filters.sizes.length === 0 ||
    item.availableSizes.some((size) => filters.sizes.includes(size));
  return styleOk && sourceOk && sizeOk;
}

/** 初始筛选条件：所有维度不限 */
export function createInitialFilters(): WardrobeFilters {
  return { styles: [], sources: [], sizes: [] };
}

/** 空搭配：每个槽位都是 null，key 的顺序即 CLOTHING_SLOT_ORDER */
export function createEmptyClothingSelection(): Record<ClothingSlot, string | null> {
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

/** 空妆发：头发 / 眉毛 / 眼睛都未选择 */
export function createEmptyMakeupSelection(): Record<MakeupKind, MakeupChoice | null> {
  return { hair: null, brow: null, eye: null };
}
