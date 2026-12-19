/**
 * 静态服饰数据的运行时校验（src/data/wardrobe.json；旧的 src/mock/data.json 也走同一套校验）。
 *
 * TypeScript 只能在编译期检查代码里的类型，fetch 到的 JSON 是 unknown；
 * 这里在数据进入 store 之前做一次完整的结构校验：
 * - 枚举字段必须是合法枚举值；
 * - ID 不能重复；
 * - 饰品必须声明 accessorySlot，非饰品不允许带该字段；
 * - 妆发的 availableColorIds 必须存在于 ColorPalette 对应系统的色盘中。
 *
 * 校验失败统一抛出 Error，信息以「服饰数据格式不正确：」开头，并带上出错字段路径。
 */
import {
  MAKEUP_KINDS,
  WARDROBE_DATA_SCHEMA_VERSION,
  type AccessorySlot,
  type AcquisitionChannel,
  type ClothingCategory,
  type ClothingColor,
  type ClothingItem,
  type ColorPalette,
  type ColorSwatch,
  type GarmentSlot,
  type HairColorFamily,
  type HairColorOption,
  type MakeupItemByKind,
  type MakeupItems,
  type ItemMeta,
  type MakeupKind,
  type Material,
  type Size,
  type StyleTag,
  type WardrobeData,
} from '../types';

// 各枚举的合法取值清单（数组顺序与类型定义无关，仅用于运行时校验）
const CLOTHING_CATEGORIES: readonly ClothingCategory[] = [
  'suit',
  'onepiece',
  'top',
  'bottom',
  'socks',
  'shoes',
  'accessory',
];
const ACCESSORY_SLOTS: readonly AccessorySlot[] = ['head', 'face', 'ear', 'back', 'hand', 'held'];
const CLOTHING_COLORS: readonly ClothingColor[] = [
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
const MATERIALS: readonly Material[] = [
  'fabric',
  'denim',
  'plush',
  'silk',
  'metal',
  'leather',
  'knit',
  'rubber',
  'plastic',
  'rattan',
  'paper',
];
const STYLES: readonly StyleTag[] = [
  'fun',
  'youthful',
  'romantic',
  'handsome',
  'professional',
  'classic',
  'sporty',
  'artistic',
];
const SIZES: readonly Size[] = ['S', 'M', 'L'];
const ACQUISITION_CHANNELS: readonly AcquisitionChannel[] = [
  'gelianShop',
  'tvShop',
  'gacha',
  'curioShop',
  'starMarket',
  'wanliHouse',
  'friendship',
  'event',
  'quest',
  'starter',
  'other',
];
const HAIR_COLOR_FAMILIES: readonly HairColorFamily[] = [
  'black',
  'brown',
  'blonde',
  'red',
  'pink',
  'blue',
  'purple',
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

/** 抛出格式错误（带字段路径），返回 never 以便参与类型收窄 */
function fail(message: string): never {
  throw new Error(`服饰数据格式不正确：${message}`);
}

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(`${path} 应为对象`);
  }
  return value as Record<string, unknown>;
}

function asArray(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    fail(`${path} 应为数组`);
  }
  return value;
}

function asString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    fail(`${path} 应为非空字符串`);
  }
  return value;
}

/** 可选图片地址：缺省返回 undefined；一旦提供就必须是非空字符串 */
function readOptionalImage(obj: Record<string, unknown>, path: string): string | undefined {
  return obj.image === undefined ? undefined : asString(obj.image, `${path}.image`);
}

/** 允许空数组的枚举数组（目前用于 availableSizes：空数组 = 尺码暂未标注） */
function asEnumArray<T extends string>(value: unknown, allowed: readonly T[], path: string): T[] {
  return asArray(value, path).map((item, index) => asEnum(item, allowed, `${path}[${index}]`));
}

function asStringArray(value: unknown, path: string): string[] {
  return asArray(value, path).map((item, index) => asString(item, `${path}[${index}]`));
}

/**
 * 读取 bwiki 一并带回的可选资料（ItemMeta）。
 * 只拷贝出现过的字段，保持「缺省即不带该键」的约定，避免把 undefined 塞进 JSON。
 */
function readOptionalMeta(obj: Record<string, unknown>, path: string): ItemMeta {
  const meta: {
    rarity?: number;
    subCategory?: string;
    sourceText?: string;
    source?: AcquisitionChannel;
    limited?: boolean;
    activity?: string;
    relatedNeighbors?: string[];
    setName?: string;
    components?: string[];
  } = {};

  if (obj.rarity !== undefined) {
    if (typeof obj.rarity !== 'number' || !Number.isInteger(obj.rarity) || obj.rarity < 1) {
      fail(`${path}.rarity 应为正整数`);
    }
    meta.rarity = obj.rarity;
  }
  if (obj.subCategory !== undefined) {
    meta.subCategory = asString(obj.subCategory, `${path}.subCategory`);
  }
  if (obj.sourceText !== undefined) {
    meta.sourceText = asString(obj.sourceText, `${path}.sourceText`);
  }
  if (obj.source !== undefined) {
    meta.source = asEnum(obj.source, ACQUISITION_CHANNELS, `${path}.source`);
  }
  if (obj.limited !== undefined) {
    if (typeof obj.limited !== 'boolean') fail(`${path}.limited 应为布尔值`);
    meta.limited = obj.limited;
  }
  if (obj.activity !== undefined) {
    meta.activity = asString(obj.activity, `${path}.activity`);
  }
  if (obj.relatedNeighbors !== undefined) {
    meta.relatedNeighbors = asStringArray(obj.relatedNeighbors, `${path}.relatedNeighbors`);
  }
  if (obj.setName !== undefined) {
    meta.setName = asString(obj.setName, `${path}.setName`);
  }
  if (obj.components !== undefined) {
    meta.components = asStringArray(obj.components, `${path}.components`);
  }
  return meta;
}

function asEnum<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    fail(`${path} 取值不合法：${JSON.stringify(value)}`);
  }
  return value as T;
}

/** 校验并登记一个全局唯一 ID，返回原始 ID 字符串 */
function readUniqueId(value: unknown, path: string, seen: Set<string>): string {
  const id = asString(value, path);
  if (!ID_RE.test(id)) {
    fail(`${path} 只能包含字母、数字、下划线和连字符：${id}`);
  }
  if (seen.has(id)) {
    fail(`${path} 与已有 ID 重复：${id}`);
  }
  seen.add(id);
  return id;
}

// ---------------------------------------------------------------------------
// 色盘
// ---------------------------------------------------------------------------

function parseColorSwatch(raw: unknown, path: string, seen: Set<string>): ColorSwatch {
  const obj = asRecord(raw, path);
  const id = readUniqueId(obj.id, `${path}.id`, seen);
  const name = asString(obj.name, `${path}.name`);
  const hex = asString(obj.hex, `${path}.hex`);
  if (!HEX_COLOR_RE.test(hex)) {
    fail(`${path}.hex 应为 #RRGGBB 格式：${hex}`);
  }
  return { id, name, hex };
}

function parseHairColor(raw: unknown, path: string, seen: Set<string>): HairColorOption {
  const obj = asRecord(raw, path);
  const swatch = parseColorSwatch(obj, path, seen);
  const family = asEnum(obj.family, HAIR_COLOR_FAMILIES, `${path}.family`);
  return { ...swatch, family };
}

function parsePalette(raw: unknown): ColorPalette {
  const obj = asRecord(raw, 'colors');
  const seen = new Set<string>();

  const hairRaw = asArray(obj.hair, 'colors.hair');
  if (hairRaw.length === 0) {
    fail('colors.hair 不能为空：至少需要一种固定发色可选');
  }
  const hair = hairRaw.map((item, index) => parseHairColor(item, `colors.hair[${index}]`, seen));
  const brow = asArray(obj.brow, 'colors.brow').map((item, index) =>
    parseColorSwatch(item, `colors.brow[${index}]`, seen),
  );
  const eye = asArray(obj.eye, 'colors.eye').map((item, index) =>
    parseColorSwatch(item, `colors.eye[${index}]`, seen),
  );

  return { hair, brow, eye };
}

// ---------------------------------------------------------------------------
// 服饰
// ---------------------------------------------------------------------------

function parseClothingItem(raw: unknown, path: string, seen: Set<string>): ClothingItem {
  const obj = asRecord(raw, path);
  const id = readUniqueId(obj.id, `${path}.id`, seen);
  const name = asString(obj.name, `${path}.name`);
  const image = readOptionalImage(obj, path);
  const category = asEnum(obj.category, CLOTHING_CATEGORIES, `${path}.category`);

  // 固定词条：颜色 / 材质 / 风格来自 bwiki 原表，允许为空数组（原表有个别条目未标注材质 / 风格），界面按「未标注」展示
  const colors = asEnumArray(obj.colors, CLOTHING_COLORS, `${path}.colors`);
  const materials = asEnumArray(obj.materials, MATERIALS, `${path}.materials`);
  const styles = asEnumArray(obj.styles, STYLES, `${path}.styles`);
  // availableSizes 列出“能穿这件衣服的友邻尺码”，不在列表中的尺码视为不可穿；空数组 = bwiki 暂未标注
  const availableSizes = asEnumArray(obj.availableSizes, SIZES, `${path}.availableSizes`);
  const source = asEnum(obj.source, ACQUISITION_CHANNELS, `${path}.source`);
  const meta = readOptionalMeta(obj, path);

  // 组件清单只属于套装定义；普通散件身上出现 components 直接判为数据错误
  if (category !== 'suit' && obj.components !== undefined) {
    fail(`${path}.components 只允许出现在套装上`);
  }
  // 非饰品不允许出现 accessorySlot 字段，避免数据歧义
  if (category !== 'accessory' && obj.accessorySlot !== undefined) {
    fail(`${path}.accessorySlot 只允许出现在饰品上`);
  }

  const base = {
    id,
    name,
    ...(image === undefined ? {} : { image }),
    ...meta,
    colors,
    materials,
    styles,
    availableSizes,
    source,
  };

  if (category === 'accessory') {
    const accessorySlot = asEnum(obj.accessorySlot, ACCESSORY_SLOTS, `${path}.accessorySlot`);
    return { ...base, category, accessorySlot };
  }

  // 套装：虚拟组合，不是可佩戴槽位；必须带非空的组件名单
  if (category === 'suit') {
    if (meta.components === undefined || meta.components.length === 0) {
      fail(`${path}.components 不能为空数组：套装至少要列出一件组件`);
    }
    return { ...base, category: 'suit', components: meta.components };
  }

  const garmentCategory: GarmentSlot = category;
  return { ...base, category: garmentCategory };
}

// ---------------------------------------------------------------------------
// 妆发
// ---------------------------------------------------------------------------

function parseMakeupItem<K extends MakeupKind>(
  raw: unknown,
  path: string,
  kind: K,
  allowedColorIds: ReadonlySet<string>,
  seen: Set<string>,
): MakeupItemByKind[K] {
  const obj = asRecord(raw, path);
  const id = readUniqueId(obj.id, `${path}.id`, seen);
  const name = asString(obj.name, `${path}.name`);
  const image = readOptionalImage(obj, path);
  const meta = readOptionalMeta(obj, path);

  const actualKind = asEnum(obj.kind, MAKEUP_KINDS, `${path}.kind`);
  if (actualKind !== kind) {
    fail(`${path}.kind 应为 "${kind}"，实际为 "${actualKind}"`);
  }

  const colorIdsRaw = asArray(obj.availableColorIds, `${path}.availableColorIds`);
  if (colorIdsRaw.length === 0) {
    fail(`${path}.availableColorIds 不能为空数组：每个妆发物品至少需要一种可用颜色`);
  }
  const availableColorIds = colorIdsRaw.map((value, index) => {
    const colorId = asString(value, `${path}.availableColorIds[${index}]`);
    if (!allowedColorIds.has(colorId)) {
      fail(`${path}.availableColorIds[${index}] 引用了不存在的颜色 ID：${colorId}`);
    }
    return colorId;
  });
  if (new Set(availableColorIds).size !== availableColorIds.length) {
    fail(`${path}.availableColorIds 存在重复的颜色 ID`);
  }

  // kind 已校验与入参一致，这里按 kind 收窄为对应的 HairItem / BrowItem / EyeItem
  return {
    id,
    name,
    ...(image === undefined ? {} : { image }),
    ...meta,
    kind,
    availableColorIds,
  } as unknown as MakeupItemByKind[K];
}

function colorIdSet(swatches: readonly ColorSwatch[]): ReadonlySet<string> {
  return new Set(swatches.map((swatch) => swatch.id));
}

function parseMakeup(raw: unknown, palette: ColorPalette, seen: Set<string>): MakeupItems {
  const obj = asRecord(raw, 'makeup');

  const hair = asArray(obj.hair, 'makeup.hair').map((item, index) =>
    parseMakeupItem(item, `makeup.hair[${index}]`, 'hair', colorIdSet(palette.hair), seen),
  );
  const brow = asArray(obj.brow, 'makeup.brow').map((item, index) =>
    parseMakeupItem(item, `makeup.brow[${index}]`, 'brow', colorIdSet(palette.brow), seen),
  );
  const eye = asArray(obj.eye, 'makeup.eye').map((item, index) =>
    parseMakeupItem(item, `makeup.eye[${index}]`, 'eye', colorIdSet(palette.eye), seen),
  );

  return { hair, brow, eye };
}

// ---------------------------------------------------------------------------
// 入口
// ---------------------------------------------------------------------------

/**
 * 校验未知 JSON 并返回结构化后的 WardrobeData。
 * 传入的不是对象、schemaVersion 不是当前版本、或任一字段不合法时抛出 Error。
 */
export function parseWardrobeData(raw: unknown): WardrobeData {
  const obj = asRecord(raw, '数据根节点');

  if (obj.schemaVersion !== WARDROBE_DATA_SCHEMA_VERSION) {
    fail(
      `schemaVersion 应为 ${WARDROBE_DATA_SCHEMA_VERSION}，实际为 ${JSON.stringify(obj.schemaVersion)}`,
    );
  }

  const colors = parsePalette(obj.colors);

  // 服饰与妆发共用同一个 ID 登记表，保证所有物品 ID 全局唯一
  const seen = new Set<string>();
  const clothing = asArray(obj.clothing, 'clothing').map((item, index) =>
    parseClothingItem(item, `clothing[${index}]`, seen),
  );
  const makeup = parseMakeup(obj.makeup, colors, seen);

  return { schemaVersion: WARDROBE_DATA_SCHEMA_VERSION, clothing, makeup, colors };
}
