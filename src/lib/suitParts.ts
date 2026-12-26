/**
 * 套装组件解析（纯函数，不依赖 Pinia）：
 * 把套装的组件清单按当前衣橱数据解析成真实部件，并带上当前穿戴 / 已拥有进度。
 * store 里只做「把当前 data 与选择传进来」的薄包装，规则本身可以脱离 Pinia 单测。
 */
import {
  CLOTHING_SLOT_LABEL,
  MAKEUP_KIND_LABEL,
  type ClothingSlot,
  type MakeupChoice,
  type MakeupItem,
  type MakeupKind,
  type SuitItem,
  type WearableClothingItem,
} from '../types';
import { getClothingSlot, normalizeComponentName } from './wardrobeSelectors';

/** 套装里拆出来的一个部件（供套装卡片 / 详情展示用） */
export interface SuitPartView {
  /** bwiki 套组清单里的组件原文 */
  readonly component: string;
  /** 解析到的真实物品；数据对不上时为 null（正常数据不会出现） */
  readonly item: WearableClothingItem | MakeupItem | null;
  /** 该部件占用的槽位（散件槽位或妆发系统） */
  readonly slot: ClothingSlot | MakeupKind | null;
  /** 槽位中文标签：上装 / 头饰 / 头发… */
  readonly label: string;
  /** 同一部位出现多件时，以清单里靠后的那件为准；被覆盖的前面那件为 true */
  readonly overridden: boolean;
  /** 当前搭配里是否正穿着这一件（仅未被覆盖且解析成功的部件会为 true） */
  readonly worn: boolean;
}

/** 一套套装的穿戴进度快照 */
export interface SuitInfo {
  readonly parts: readonly SuitPartView[];
  /** 去掉缺失 / 被同槽位后件覆盖之后的实际穿戴件数 */
  readonly total: number;
  readonly worn: number;
  readonly complete: boolean;
  /** 同一部位出现多件时的说明，例如 { label: '手持', count: 2 } */
  readonly conflicts: readonly { label: string; count: number }[];
}

/** 一套套装的「已拥有」进度（按组件去重统计，含妆发） */
export interface SuitOwnedInfo {
  readonly total: number;
  readonly owned: number;
  readonly complete: boolean;
}

/** 解析套装部件所需的只读上下文（全部来自 store 的当前数据与当前搭配） */
export interface SuitPartsContext {
  readonly clothing: readonly WearableClothingItem[];
  readonly makeup: readonly MakeupItem[];
  readonly selectedClothing: Readonly<Record<ClothingSlot, string | null>>;
  readonly makeupSelection: Readonly<Record<MakeupKind, MakeupChoice | null>>;
}

/**
 * 把套装的组件清单解析成真实部件：
 * 1. 先按散件名称精确匹配（上装 / 下装 / 饰品…）；
 * 2. 匹配不到再按去掉「发型：/ 瞳型：/ 眉型：」前缀后的名字匹配妆发（头发 / 眉毛 / 眼睛）；
 * 3. 同一部位出现多件时以清单里靠后的那件为准（前面的标记 overridden，不参与穿戴与进度统计）。
 * 返回值同时带上每个部件当前是否正被穿着，供套装卡片 / 详情展示勾选状态。
 */
export function resolveSuitParts(suit: SuitItem, context: SuitPartsContext): SuitPartView[] {
  const clothingByName = new Map<string, WearableClothingItem>();
  for (const item of context.clothing) {
    if (!clothingByName.has(item.name)) clothingByName.set(item.name, item);
  }
  const makeupByName = new Map<string, MakeupItem>();
  for (const item of context.makeup) {
    const key = normalizeComponentName(item.name);
    if (!makeupByName.has(key)) makeupByName.set(key, item);
  }

  const raw: {
    component: string;
    item: WearableClothingItem | MakeupItem | null;
    slot: ClothingSlot | MakeupKind | null;
    label: string;
  }[] = [];

  for (const component of suit.components) {
    const clothingItem = clothingByName.get(component);
    if (clothingItem !== undefined) {
      const slot = getClothingSlot(clothingItem);
      raw.push({ component, item: clothingItem, slot, label: CLOTHING_SLOT_LABEL[slot] });
      continue;
    }
    const makeupItem = makeupByName.get(normalizeComponentName(component));
    if (makeupItem !== undefined) {
      raw.push({
        component,
        item: makeupItem,
        slot: makeupItem.kind,
        label: MAKEUP_KIND_LABEL[makeupItem.kind],
      });
      continue;
    }
    raw.push({ component, item: null, slot: null, label: '未找到组件' });
  }

  // 同一槽位保留清单里靠后的那个下标，其余标记被覆盖
  const lastIndexBySlot = new Map<string, number>();
  raw.forEach((part, index) => {
    if (part.slot !== null) lastIndexBySlot.set(part.slot, index);
  });

  return raw.map((part, index) => {
    const overridden = part.slot !== null && lastIndexBySlot.get(part.slot) !== index;
    let worn = false;
    if (!overridden && part.item !== null) {
      if ('kind' in part.item) {
        worn = context.makeupSelection[part.item.kind]?.itemId === part.item.id;
      } else {
        worn = context.selectedClothing[part.slot as ClothingSlot] === part.item.id;
      }
    }
    return { ...part, overridden, worn };
  });
}

/** 套装的穿戴进度与同槽位冲突说明（组件全穿上才算 complete） */
export function suitPartInfo(suit: SuitItem, context: SuitPartsContext): SuitInfo {
  const parts = resolveSuitParts(suit, context);
  const effective = parts.filter((part) => part.item !== null && part.slot !== null && !part.overridden);
  const worn = effective.filter((part) => part.worn).length;
  const counts = new Map<string, { label: string; count: number }>();
  for (const part of parts) {
    if (part.slot === null) continue;
    const entry = counts.get(part.slot) ?? { label: part.label, count: 0 };
    entry.count += 1;
    counts.set(part.slot, entry);
  }
  return {
    parts,
    total: effective.length,
    worn,
    complete: effective.length > 0 && worn === effective.length,
    conflicts: [...counts.values()].filter((entry) => entry.count > 1),
  };
}

/** 一套套装里所有能解析到的组件的唯一 ID（含妆发） */
export function suitOwnedIds(suit: SuitItem, context: SuitPartsContext): string[] {
  const ids = new Set<string>();
  for (const part of resolveSuitParts(suit, context)) {
    if (part.item !== null) ids.add(part.item.id);
  }
  return [...ids];
}

/** 套装的拥有进度：全部组件（含妆发）都拥有才算「已拥有」 */
export function suitOwnedInfo(
  suit: SuitItem,
  context: SuitPartsContext,
  ownedIds: ReadonlySet<string>,
): SuitOwnedInfo {
  const ids = suitOwnedIds(suit, context);
  const owned = ids.filter((id) => ownedIds.has(id)).length;
  return { total: ids.length, owned, complete: ids.length > 0 && owned === ids.length };
}
