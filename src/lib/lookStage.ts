/**
 * 展示台（试衣间）用到的部位 / 图层约定。
 *
 * 现在舞台用「占位插画拼贴」展示整套穿搭；等官方的 2D 部件图到位后，
 * 同一个舞台会把每个部位的 `item.image` 按 `LOOK_LAYER_Z` 的顺序叠进同一个坐标系
 * （上层盖住下层），再往后把舞台换成 3D 建模渲染即可——衣橱与 store 的交互不需要改。
 */
import type { ClothingSlot, MakeupKind } from '../types';

/** 展示台上的可编辑「部位」：服饰槽位（含饰品六个小类：头 / 面 / 耳 / 背 / 手 / 手持物）或妆发三个类别 */
export type LookSlotKey = ClothingSlot | MakeupKind;

/** 妆发三个类别的类型收窄：用来判断当前选中的是头发 / 眉毛 / 眼睛还是服饰槽位 */
export function isMakeupKey(key: LookSlotKey): key is MakeupKind {
  return key === 'hair' || key === 'brow' || key === 'eye';
}

/**
 * 2D 上身拼搭的图层顺序预留：数字越大越靠上层（也越靠近观众）。
 * 背饰在最底 → 袜、鞋 → 下装 → 上装 → 连体衣（与上下装互斥）→ 眉眼与头发 → 面饰 / 耳饰 / 头饰 → 手饰（手套）→ 手持物。
 * 鞋在袜之上、但在裤脚之下；妆发里头发压住眉眼，面饰（眼镜等）、耳饰、头饰再压在头发之上。
 * 头发目前只占一层（整头）；以后拿到「后发 / 前发」分层素材时可以再拆。
 */
export const LOOK_LAYER_Z: Readonly<Record<LookSlotKey, number>> = {
  'accessory:back': 10,
  socks: 14,
  shoes: 16,
  bottom: 20,
  top: 22,
  onepiece: 24,
  eye: 40,
  brow: 42,
  hair: 44,
  'accessory:face': 48,
  'accessory:ear': 49,
  'accessory:head': 50,
  'accessory:hand': 52,
  'accessory:held': 56,
};
