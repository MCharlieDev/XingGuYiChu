/**
 * 星谷衣橱 · 全局类型定义（V1）
 *
 * 设计约定：
 * 1. 代码与 JSON 中统一使用英文码作为枚举值，界面文案通过本文件的 *_LABEL 映射表获取；
 * 2. 服饰（ClothingItem）的颜色 / 材质 / 风格是物品自带的固定词条，全部只读，搭配过程中不可更改；
 * 3. 妆发（头发 / 眉毛 / 眼睛）的颜色是可切换的“固定枚举”：物品只声明 availableColorIds，
 *    可选值必须来自 ColorPalette 色盘，不存在连续调色盘，也不允许任意色值。
 *
 * 注意：风格、颜色、材质、获取途径已按星布谷地 bwiki「服饰筛选 / 服饰套装」的真实词表校准
 * （见 scripts/build-data.mjs 的映射表）；妆发色盘仍为 V1 占位，待官方色号页数据补齐后只改 colors 即可。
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

/** 饰品的佩戴子部位（bwiki param9）：头 / 面 / 耳 / 背 / 手持（手套归在「手持配饰」下） */
export type AccessorySlot = 'head' | 'face' | 'ear' | 'back' | 'hand' | 'held';

/**
 * 可单独穿戴的「散件」部位（对应一个单选槽位）。
 * 注意：套装（suit）不在其中——套装是若干散件的虚拟组合，本身不占槽位，穿戴时拆成它包含的各个散件。
 */
export type GarmentSlot = Exclude<ClothingCategory, 'accessory' | 'suit'>;

/**
 * 散件浏览的顶层分类页签（「散件」页的横向胶囊条）：
 * 上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品。
 * 套装单独成页（/wardrobe/sets），妆发不在这里，也不参与服饰筛选。
 */
export const CLOTHING_TAB_ORDER = [
  'top',
  'bottom',
  'onepiece',
  'socks',
  'shoes',
  'accessory',
] as const;

export type ClothingTab = (typeof CLOTHING_TAB_ORDER)[number];

/** 服饰的固定颜色词条（写死在物品上，不可在搭配中更改） */
export type ClothingColor =
  | 'white'
  | 'black'
  | 'grey'
  | 'brown'
  | 'red'
  | 'pink'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'cyan'
  | 'blue'
  | 'purple'
  | 'silver'
  | 'gold'
  | 'multi';

/** 服饰的固定材质词条 */
export type Material =
  | 'fabric'
  | 'denim'
  | 'plush'
  | 'silk'
  | 'metal'
  | 'leather'
  | 'knit'
  | 'rubber'
  | 'plastic'
  | 'rattan'
  | 'paper';

/** 服饰的固定风格标签 */
export type StyleTag =
  | 'fun'
  | 'youthful'
  | 'romantic'
  | 'handsome'
  | 'professional'
  | 'classic'
  | 'sporty'
  | 'artistic';

/** 友邻尺码：S / M / L */
export type Size = 'S' | 'M' | 'L';

/** 获取途径：按 bwiki 原始途径文本归类，精确原文保存在 ItemMeta.sourceText */
export type AcquisitionChannel =
  | 'gelianShop'
  | 'tvShop'
  | 'gacha'
  | 'curioShop'
  | 'starMarket'
  | 'wanliHouse'
  | 'friendship'
  | 'event'
  | 'quest'
  | 'starter'
  | 'other';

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
  ear: '耳饰',
  back: '背饰',
  hand: '手饰',
  held: '手持物',
};

export const CLOTHING_COLOR_LABEL: Readonly<Record<ClothingColor, string>> = {
  white: '白色',
  black: '黑色',
  grey: '灰色',
  brown: '棕色',
  red: '红色',
  pink: '粉色',
  orange: '橙色',
  yellow: '黄色',
  green: '绿色',
  cyan: '青色',
  blue: '蓝色',
  purple: '紫色',
  silver: '银色',
  gold: '金色',
  multi: '彩色',
};

/** 颜色筛选项的固定顺序（与游戏数据 / 枚举顺序一致，不要按色相重排） */
export const CLOTHING_COLOR_ORDER: readonly ClothingColor[] = [
  'white',
  'black',
  'grey',
  'brown',
  'red',
  'pink',
  'orange',
  'yellow',
  'green',
  'cyan',
  'blue',
  'purple',
  'silver',
  'gold',
  'multi',
];

export const MATERIAL_LABEL: Readonly<Record<Material, string>> = {
  fabric: '布艺',
  denim: '牛仔布',
  plush: '毛绒',
  silk: '丝绸',
  metal: '金属',
  leather: '皮革',
  knit: '针织',
  rubber: '橡胶',
  plastic: '塑料',
  rattan: '藤草',
  paper: '纸制',
};

export const STYLE_LABEL: Readonly<Record<StyleTag, string>> = {
  fun: '趣味',
  youthful: '青春',
  romantic: '浪漫',
  handsome: '帅气',
  professional: '职业',
  classic: '古典',
  sporty: '运动',
  artistic: '艺术',
};

export const SIZE_LABEL: Readonly<Record<Size, string>> = {
  S: 'S 码',
  M: 'M 码',
  L: 'L 码',
};

export const ACQUISITION_CHANNEL_LABEL: Readonly<Record<AcquisitionChannel, string>> = {
  gelianShop: '格连商店',
  tvShop: '络米电视购',
  gacha: '星海唤舟',
  curioShop: '奇物商城',
  starMarket: '星空街市',
  wanliHouse: '万礼馆',
  friendship: '友邻',
  event: '活动',
  quest: '任务',
  starter: '初始解锁',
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

/** 生成分享码 / 快照时散件服饰 ID 的固定输出顺序，保证同一搭配的结果稳定（套装不在其中） */
export const CLOTHING_SLOT_ORDER: readonly ClothingSlot[] = [
  'top',
  'bottom',
  'onepiece',
  'socks',
  'shoes',
  'accessory:head',
  'accessory:face',
  'accessory:ear',
  'accessory:back',
  'accessory:hand',
  'accessory:held',
];

/** 搭配槽位 → 中文标签（饰品槽位用子部位名，例如 头饰 / 手持） */
export const CLOTHING_SLOT_LABEL: Readonly<Record<ClothingSlot, string>> = {
  top: CLOTHING_CATEGORY_LABEL.top,
  bottom: CLOTHING_CATEGORY_LABEL.bottom,
  onepiece: CLOTHING_CATEGORY_LABEL.onepiece,
  socks: CLOTHING_CATEGORY_LABEL.socks,
  shoes: CLOTHING_CATEGORY_LABEL.shoes,
  'accessory:head': ACCESSORY_SLOT_LABEL.head,
  'accessory:face': ACCESSORY_SLOT_LABEL.face,
  'accessory:ear': ACCESSORY_SLOT_LABEL.ear,
  'accessory:back': ACCESSORY_SLOT_LABEL.back,
  'accessory:hand': ACCESSORY_SLOT_LABEL.hand,
  'accessory:held': ACCESSORY_SLOT_LABEL.held,
};

/**
 * 搭配中的散件服饰槽位：
 * - 上装 / 下装 / 连体衣 / 袜子 / 鞋子 各 1 个槽位；
 * - 饰品按子部位拆成 6 个槽位（accessory:head / face / ear / back / hand / held），不同子部位可以同时佩戴。
 *   其中「手饰」是手套类（bwiki 原表把手套与手持物都列在「手持配饰」下，导入时按子类拆开），「手持物」是手杖、伞等。
 * - 套装不是槽位，不会出现在 selectedClothing 里；它由 store.applySuit() 拆成多个散件写入。
 */
export type ClothingSlot = GarmentSlot | `accessory:${AccessorySlot}`;

/**
 * 从 bwiki 一并带回来的可选资料（展示 / 详情用，不参与搭配逻辑）。
 * 字段都可缺省：手工编写的 mock 或未来只填核心词条的物品仍然合法。
 */
export interface ItemMeta {
  /** 稀有度（星级，bwiki param3：1 / 3 / 4 / 5 / 6） */
  readonly rarity?: number;
  /** 更细一级的子类别原文，例如 连体裤 / T恤 / 短发 / 头部饰品 */
  readonly subCategory?: string;
  /** 获取途径原文（含礼盒、活动等长文本），界面优先展示它而不是归类后的 source */
  readonly sourceText?: string;
  /** 获取途径归类；服饰上为必填（见 ClothingBase），妆发与旧版手写 mock 可缺省 */
  readonly source?: AcquisitionChannel;
  /** 是否限时（bwiki param12 = 限时） */
  readonly limited?: boolean;
  /** 相关活动名（bwiki param11，可为空） */
  readonly activity?: string;
  /** 可穿这件服饰的友邻名单（bwiki param8 相关友邻，可为空） */
  readonly relatedNeighbors?: readonly string[];
  /** 所属套组名（服饰；由「服饰套装」页的组件列表回填） */
  readonly setName?: string;
  /** 套装包含的组件名称（套装必填，见 SuitItem；普通散件不出现该字段） */
  readonly components?: readonly string[];
}

/** 所有服饰的公共字段（固定词条，全部 readonly） */
export interface ClothingBase extends ItemMeta {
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
  /** 可穿这件衣服的友邻尺码（S/M/L 的子集）；不在列表里的尺码即“不能穿”，空数组表示数据暂未标注尺码 */
  readonly availableSizes: readonly Size[];
  /** 获取途径 */
  readonly source: AcquisitionChannel;
}

/** 饰品：必须声明佩戴子部位 accessorySlot */
export interface AccessoryItem extends ClothingBase {
  readonly category: 'accessory';
  readonly accessorySlot: AccessorySlot;
}

/** 非饰品散件（上装 / 下装 / 连体衣 / 袜子 / 鞋子）：不存在 accessorySlot 字段 */
export interface GarmentItem extends ClothingBase {
  readonly category: GarmentSlot;
  readonly accessorySlot?: never;
}

/** 可单独穿戴的散件服饰：饰品（带子部位）或普通服装部件 */
export type WearableClothingItem = AccessoryItem | GarmentItem;

/**
 * 套装：bwiki「服饰套装」页定义的虚拟组合。
 * 它有自己的名称 / 图片 / 词条，但 category 为 'suit'，不是可佩戴的槽位；
 * 真正被穿戴的是 components 里列出的各个散件（以及随套装一起的发型 / 瞳色等妆发部件）。
 */
export interface SuitItem extends ClothingBase {
  readonly category: 'suit';
  readonly accessorySlot?: never;
  readonly components: readonly string[];
}

/** 套装页的次级分类：游戏内套装 / 社区分享套装 / 玩家自定义套装 */
export type SuitGroup = 'game' | 'community' | 'custom';

export const SUIT_GROUP_LABEL: Readonly<Record<SuitGroup, string>> = {
  game: '游戏套装',
  community: '社区套装',
  custom: '自定义套装',
};

/** 服饰类物品（含套装）：以 category 区分的可辨识联合。only for 图鉴 / 套组定义；搭配槽位只接收 WearableClothingItem */
export type ClothingItem = WearableClothingItem | SuitItem;

// ===========================================================================
// 四、妆发（Makeup & Hair）
// ===========================================================================

/** 妆发物品的公共字段：颜色只能从固定色盘 ID 里选 */
export interface MakeupBase extends ItemMeta {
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

/**
 * 散件筛选器的三个维度：空数组 = 该维度不限。
 * 分类由顶层分类页签（ClothingTab）决定，妆发不参与这里的筛选。
 */
export interface WardrobeFilters {
  styles: StyleTag[];
  sources: AcquisitionChannel[];
  sizes: Size[];
}

/** 筛选维度 -> 该维度允许的值类型 */
export interface FilterValueMap {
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
