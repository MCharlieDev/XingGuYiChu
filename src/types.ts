/**
 * 星谷衣橱 · 全局类型定义（V1）
 *
 * 设计约定：
 * 1. 代码与 JSON 中统一使用英文码作为枚举值，界面文案通过本文件的 *_LABEL 映射表获取；
 * 2. 服饰（ClothingItem）的颜色 / 材质 / 风格是物品自带的固定词条，全部只读，搭配过程中不可更改；
 * 3. 妆发（头发 / 眉毛 / 眼睛）的颜色是可切换的“固定枚举”：物品只声明 availableColorIds，
 *    可选值必须来自 ColorPalette 色盘，不存在连续调色盘，也不允许任意色值。
 *
 * 注意：V1 的风格、材质、获取途径、色盘选项均为占位清单，接入官方全量数据时集中校准本文件即可。
 */

// ===========================================================================
// 一、基础枚举（英文码）
// ===========================================================================

/** 服饰大类：套装 / 连体衣 / 上装 / 下装 / 袜子 / 鞋子 / 饰品 */
export type ClothingCategory =
  | 'suit'
  | 'onepiece'
  | 'top'
  | 'bottom'
  | 'socks'
  | 'shoes'
  | 'accessory';

/** 饰品的佩戴子部位：头 / 面 / 手 / 背 / 手持 */
export type AccessorySlot = 'head' | 'face' | 'hand' | 'back' | 'held';

/** 除饰品外的服饰部位（对应一个单选槽位） */
export type GarmentSlot = Exclude<ClothingCategory, 'accessory'>;

/** 服饰的固定颜色词条（写死在物品上，不可在搭配中更改） */
export type ClothingColor =
  | 'white'
  | 'black'
  | 'grey'
  | 'beige'
  | 'brown'
  | 'red'
  | 'pink'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'navy'
  | 'purple';

/** 服饰的固定材质词条 */
export type Material =
  | 'cotton'
  | 'linen'
  | 'knit'
  | 'wool'
  | 'denim'
  | 'leather'
  | 'silk'
  | 'synthetic';

/** 服饰的固定风格标签 */
export type StyleTag =
  | 'casual'
  | 'sweet'
  | 'elegant'
  | 'cool'
  | 'sporty'
  | 'retro'
  | 'forest'
  | 'preppy';

/** 友邻尺码：S / M / L */
export type Size = 'S' | 'M' | 'L';

/** 获取途径（V1 占位清单：如格连商店、卡池等） */
export type AcquisitionChannel = 'gelianShop' | 'gacha' | 'event' | 'quest' | 'other';

/** 可换色的妆发系统：头发 / 眉毛 / 眼睛 */
export type MakeupKind = 'hair' | 'brow' | 'eye';

/** 发色所属的 7 大色系 */
export type HairColorFamily = 'black' | 'brown' | 'blonde' | 'red' | 'pink' | 'blue' | 'purple';

/** 数据加载状态机 */
export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

// ===========================================================================
// 二、中文标签映射（界面层只读这里，不直接写死中文文案）
// ===========================================================================

export const CLOTHING_CATEGORY_LABEL: Readonly<Record<ClothingCategory, string>> = {
  suit: '套装',
  onepiece: '连体衣',
  top: '上装',
  bottom: '下装',
  socks: '袜子',
  shoes: '鞋子',
  accessory: '饰品',
};

export const ACCESSORY_SLOT_LABEL: Readonly<Record<AccessorySlot, string>> = {
  head: '头饰',
  face: '面饰',
  hand: '手饰',
  back: '背饰',
  held: '手持',
};

export const CLOTHING_COLOR_LABEL: Readonly<Record<ClothingColor, string>> = {
  white: '白色',
  black: '黑色',
  grey: '灰色',
  beige: '米色',
  brown: '棕色',
  red: '红色',
  pink: '粉色',
  orange: '橙色',
  yellow: '黄色',
  green: '绿色',
  blue: '蓝色',
  navy: '藏青',
  purple: '紫色',
};

export const MATERIAL_LABEL: Readonly<Record<Material, string>> = {
  cotton: '棉',
  linen: '亚麻',
  knit: '针织',
  wool: '毛呢',
  denim: '牛仔',
  leather: '皮革',
  silk: '丝绸',
  synthetic: '合成纤维',
};

export const STYLE_LABEL: Readonly<Record<StyleTag, string>> = {
  casual: '休闲',
  sweet: '甜美',
  elegant: '优雅',
  cool: '酷感',
  sporty: '运动',
  retro: '复古',
  forest: '森系',
  preppy: '学院',
};

export const SIZE_LABEL: Readonly<Record<Size, string>> = {
  S: 'S 码',
  M: 'M 码',
  L: 'L 码',
};

export const ACQUISITION_CHANNEL_LABEL: Readonly<Record<AcquisitionChannel, string>> = {
  gelianShop: '格连商店',
  gacha: '卡池',
  event: '活动',
  quest: '任务',
  other: '其他',
};

export const MAKEUP_KIND_LABEL: Readonly<Record<MakeupKind, string>> = {
  hair: '头发',
  brow: '眉毛',
  eye: '眼睛',
};

export const HAIR_COLOR_FAMILY_LABEL: Readonly<Record<HairColorFamily, string>> = {
  black: '黑色系',
  brown: '棕色系',
  blonde: '金色系',
  red: '红色系',
  pink: '粉色系',
  blue: '蓝色系',
  purple: '紫色系',
};

// ===========================================================================
// 三、服饰（Clothing）
// ===========================================================================

/** 生成分享码 / 快照时服饰 ID 的固定输出顺序，保证同一搭配的结果稳定 */
export const CLOTHING_SLOT_ORDER: readonly ClothingSlot[] = [
  'top',
  'bottom',
  'onepiece',
  'suit',
  'socks',
  'shoes',
  'accessory:head',
  'accessory:face',
  'accessory:hand',
  'accessory:back',
  'accessory:held',
];

/** 搭配槽位 → 中文标签（饰品槽位用子部位名，例如 头饰 / 手持） */
export const CLOTHING_SLOT_LABEL: Readonly<Record<ClothingSlot, string>> = {
  top: CLOTHING_CATEGORY_LABEL.top,
  bottom: CLOTHING_CATEGORY_LABEL.bottom,
  onepiece: CLOTHING_CATEGORY_LABEL.onepiece,
  suit: CLOTHING_CATEGORY_LABEL.suit,
  socks: CLOTHING_CATEGORY_LABEL.socks,
  shoes: CLOTHING_CATEGORY_LABEL.shoes,
  'accessory:head': ACCESSORY_SLOT_LABEL.head,
  'accessory:face': ACCESSORY_SLOT_LABEL.face,
  'accessory:hand': ACCESSORY_SLOT_LABEL.hand,
  'accessory:back': ACCESSORY_SLOT_LABEL.back,
  'accessory:held': ACCESSORY_SLOT_LABEL.held,
};

/**
 * 搭配中的服饰槽位：
 * - 上装 / 下装 / 连体衣 / 套装 / 袜子 / 鞋子 各 1 个槽位；
 * - 饰品按子部位拆成 5 个槽位（accessory:head 等），不同子部位可以同时佩戴。
 */
export type ClothingSlot = GarmentSlot | `accessory:${AccessorySlot}`;

/** 所有服饰的公共字段（固定词条，全部 readonly） */
export interface ClothingBase {
  /** 稳定唯一 ID，例如 top-001 */
  readonly id: string;
  /** 展示名称 */
  readonly name: string;
  /**
   * 物品图片地址（可选，字符串）。
   * 后续接入官方素材或本地静态图时填入（例如 /items/top-001.png）；缺省时界面用 ItemGlyph 占位插画。
   */
  readonly image?: string;
  /** 固定颜色词条（物品写死，不可动态更改） */
  readonly colors: readonly ClothingColor[];
  /** 固定材质词条 */
  readonly materials: readonly Material[];
  /** 固定风格标签 */
  readonly styles: readonly StyleTag[];
  /** 可穿这件衣服的友邻尺码（S/M/L 的子集）；不在列表里的尺码即“不能穿” */
  readonly availableSizes: readonly Size[];
  /** 获取途径 */
  readonly source: AcquisitionChannel;
}

/** 饰品：必须声明佩戴子部位 accessorySlot */
export interface AccessoryItem extends ClothingBase {
  readonly category: 'accessory';
  readonly accessorySlot: AccessorySlot;
}

/** 非饰品服饰（上装 / 下装 / 连体衣 / 套装 / 袜子 / 鞋子）：不存在 accessorySlot 字段 */
export interface GarmentItem extends ClothingBase {
  readonly category: GarmentSlot;
  readonly accessorySlot?: never;
}

/** 服饰类物品：以 category 区分的可辨识联合 */
export type ClothingItem = AccessoryItem | GarmentItem;

// ===========================================================================
// 四、妆发（Makeup & Hair）
// ===========================================================================

/** 妆发物品的公共字段：颜色只能从固定色盘 ID 里选 */
export interface MakeupBase {
  /** 稳定唯一 ID，例如 hair-001 */
  readonly id: string;
  /** 展示名称 */
  readonly name: string;
  /** 物品图片地址（可选；缺省时界面用 ItemGlyph 占位插画） */
  readonly image?: string;
  /** 支持的颜色 ID 列表；每一项都必须存在于 ColorPalette 对应系统的色盘中 */
  readonly availableColorIds: readonly string[];
}

/** 发型（23 种，V1 Mock 只放 1 个） */
export interface HairItem extends MakeupBase {
  readonly kind: 'hair';
}

/** 眉毛（8 种，V1 Mock 暂为空） */
export interface BrowItem extends MakeupBase {
  readonly kind: 'brow';
}

/** 眼睛（22 种，V1 Mock 暂为空） */
export interface EyeItem extends MakeupBase {
  readonly kind: 'eye';
}

/** 妆发物品联合类型 */
export type MakeupItem = HairItem | BrowItem | EyeItem;

/** 妆发系统 -> 对应物品类型的映射（用于 store 中按 kind 泛型查找） */
export interface MakeupItemByKind {
  hair: HairItem;
  brow: BrowItem;
  eye: EyeItem;
}

/** 按系统分组的妆发物品清单 */
export interface MakeupItems {
  readonly hair: readonly HairItem[];
  readonly brow: readonly BrowItem[];
  readonly eye: readonly EyeItem[];
}

/** 便于遍历的妆发系统列表 */
export const MAKEUP_KINDS: readonly MakeupKind[] = ['hair', 'brow', 'eye'];

// ===========================================================================
// 五、固定色盘（ColorPalette）
// ===========================================================================

/** 色盘中的一种固定颜色 */
export interface ColorSwatch {
  /** 稳定唯一 ID，例如 hair-pink / eye-blue */
  readonly id: string;
  /** 中文名，例如“樱粉” */
  readonly name: string;
  /** 仅用于预览展示的色值 */
  readonly hex: string;
}

/** 发色项：额外标注所属的 7 大色系 */
export interface HairColorOption extends ColorSwatch {
  readonly family: HairColorFamily;
}

/** 妆发可切换的全部颜色枚举（固定枚举，不存在连续调色盘） */
export interface ColorPalette {
  /** 发色：覆盖 7 大色系（每系一项，V1 占位数据） */
  readonly hair: readonly HairColorOption[];
  /** 眉色（V1 占位数据） */
  readonly brow: readonly ColorSwatch[];
  /** 瞳色：固定 4–5 种（V1 占位数据） */
  readonly eye: readonly ColorSwatch[];
}

// ===========================================================================
// 六、静态数据与筛选 / 搭配快照
// ===========================================================================

/** mock/data.json 的数据版本；未来拆分为 clothing.json / colors.json 时仍共用该版本号 */
export const WARDROBE_DATA_SCHEMA_VERSION = 1;

/**
 * 静态数据的顶层结构（对应 src/mock/data.json）。
 * 目前放在同一个文件里；后续拆分为 clothing.json / colors.json 时保持各字段结构不变即可。
 */
export interface WardrobeData {
  readonly schemaVersion: typeof WARDROBE_DATA_SCHEMA_VERSION;
  readonly clothing: readonly ClothingItem[];
  readonly makeup: MakeupItems;
  readonly colors: ColorPalette;
}

/** 左侧筛选器的四个维度：空数组 = 该维度不限 */
export interface WardrobeFilters {
  categories: ClothingCategory[];
  styles: StyleTag[];
  sources: AcquisitionChannel[];
  sizes: Size[];
}

/** 筛选维度 -> 该维度允许的值类型 */
export interface FilterValueMap {
  categories: ClothingCategory;
  styles: StyleTag;
  sources: AcquisitionChannel;
  sizes: Size;
}

export type FilterDimension = keyof FilterValueMap;

/** 单件妆发的选择：物品 ID + 颜色 ID（颜色 ID 必须属于该物品的 availableColorIds） */
export interface MakeupChoice {
  readonly itemId: string;
  readonly colorId: string;
}

/** 当前搭配的纯数据快照：分享码的唯一输入，与界面无关 */
export interface OutfitSnapshot {
  /** 已选服饰 ID，按 CLOTHING_SLOT_ORDER 的槽位顺序排列 */
  readonly clothing: readonly string[];
  readonly hair: MakeupChoice | null;
  readonly brow: MakeupChoice | null;
  readonly eye: MakeupChoice | null;
}
