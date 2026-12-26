/**
 * 星谷衣橱 · 当前搭配状态（Pinia setup store）
 *
 * 职责：
 * 1. 异步加载 + 校验静态数据（默认 fetch src/data/wardrobe.json 经 Vite 暴露的 URL；bwiki 全量数据由 scripts/build-data.mjs 生成）；
 * 2. 管理散件的分类页签（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）与筛选条件，并按「同维度 OR、跨维度 AND」过滤；
 * 3. 管理散件选择（按槽位单选，连体衣与上装/下装互斥，饰品按子部位独立）；套装不占槽位，由 applySuit() 拆成组件写入；
 * 4. 管理妆发选择与固定色盘换色；
 * 5. 生成最终搭配快照与分享码（generateShareCode 预留为独立纯函数实现，便于后续替换为官方协议）；
 * 6. 把当前搭配同步到 localStorage，并在下次打开时恢复（只有 clearOutfit 才会清掉存档）。
 *
 * 说明：服饰的颜色 / 材质 / 风格是物品自带的固定词条，本 store 不提供任何修改它们的入口。
 */
import { computed, ref, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import wardrobeDataUrl from '../data/wardrobe.json?url';
import { encodeShareCode } from '../lib/shareCode';
import { decodeSuitCode, encodeSuitCode } from '../lib/suitCode';
import { encodeOwnedCode } from '../lib/ownedCode';
import { readOwnedIds, writeOwnedIds, type OwnedFilterMode } from '../lib/ownedStorage';
import { parseWardrobeData } from '../lib/wardrobeData';
import { useToast } from '../composables/useToast';
import {
  getBrowserStorage,
  isOutfitSnapshotShape,
  readStoredOutfit,
  writeStoredOutfit,
} from '../lib/outfitStorage';
import {
  CLOTHING_SLOT_ORDER,
  CLOTHING_SLOT_LABEL,
  MAKEUP_KINDS,
  MAKEUP_KIND_LABEL,
  type BrowItem,
  type AccessorySlot,
  type ClothingColor,
  type ClothingItem,
  type ClothingSlot,
  type ClothingTab,
  type ColorPalette,
  type ColorSwatch,
  type EyeItem,
  type FilterDimension,
  type FilterValueMap,
  type HairItem,
  type LoadStatus,
  type MakeupChoice,
  type MakeupItem,
  type MakeupItemByKind,
  type MakeupKind,
  type OutfitSnapshot,
  type SuitItem,
  type WardrobeData,
  type WardrobeFilters,
  type WearableClothingItem,
} from '../types';

/** 数据加载器：返回待校验的原始 JSON；测试中可注入替身 */
export type WardrobeLoader = () => Promise<unknown>;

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

/** 默认加载器：fetch 静态 JSON，HTTP 状态非 2xx 时抛出带状态码的错误 */
async function defaultLoader(): Promise<unknown> {
  const response = await fetch(wardrobeDataUrl);
  if (!response.ok) {
    throw new Error(`加载服饰数据失败：HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * 计算某件散件服饰落在哪个槽位。
 * 饰品按 accessorySlot 拆分为 5 个独立槽位（头 / 面 / 耳 / 背 / 手持）；其余服饰一个 category 对应一个槽位。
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

function createInitialFilters(): WardrobeFilters {
  return { styles: [], sources: [], sizes: [] };
}

/** 空搭配：每个槽位都是 null，key 的顺序即 CLOTHING_SLOT_ORDER */
function createEmptyClothingSelection(): Record<ClothingSlot, string | null> {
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

function createEmptyMakeupSelection(): Record<MakeupKind, MakeupChoice | null> {
  return { hair: null, brow: null, eye: null };
}

/** 玩家手动保存的自定义套装（名称 + 当时的完整搭配快照） */
export interface CustomSuit {
  readonly id: string;
  readonly name: string;
  readonly createdAt: number;
  readonly snapshot: OutfitSnapshot;
}

/** 自定义套装的本地存档 key（与当前搭配存档分开，互不影响） */
export const CUSTOM_SUITS_STORAGE_KEY = 'xgyc.customsuits.v1';

/** 自定义套装数量上限，避免本地存档无限增长 */
export const MAX_CUSTOM_SUITS = 30;

function isCustomSuitShape(value: unknown): value is CustomSuit {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    candidate['id'].length > 0 &&
    typeof candidate['name'] === 'string' &&
    typeof candidate['createdAt'] === 'number' &&
    isOutfitSnapshotShape(candidate['snapshot'])
  );
}

/** 从 localStorage 读取自定义套装；损坏或不可用时返回空数组，绝不让页面崩掉 */
function readCustomSuits(): CustomSuit[] {
  const storage = getBrowserStorage();
  if (storage === null) return [];
  try {
    const raw = storage.getItem(CUSTOM_SUITS_STORAGE_KEY);
    if (raw === null || raw === '') return [];
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return [];
    const wrapper = parsed as Record<string, unknown>;
    if (wrapper['version'] !== 1 || !Array.isArray(wrapper['suits'])) return [];
    return (wrapper['suits'] as unknown[]).filter(isCustomSuitShape).slice(0, MAX_CUSTOM_SUITS);
  } catch {
    return [];
  }
}

function writeCustomSuits(list: readonly CustomSuit[]): void {
  const storage = getBrowserStorage();
  if (storage === null) return;
  try {
    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, JSON.stringify({ version: 1, suits: list }));
  } catch {
    // 存储不可用 / 配额已满时静默降级，不影响当前会话
  }
}

/** 返回 [0, length) 范围内的随机下标（注入 random 便于测试） */
function randomIndex(length: number, random: () => number): number {
  return Math.min(length - 1, Math.max(0, Math.floor(random() * length)));
}

export const useWardrobeStore = defineStore('wardrobe', () => {
  const toast = useToast();

  // =========================================================================
  // state
  // =========================================================================

  /** 校验过的静态数据；只在 loadWardrobe 成功时整体替换 */
  const data = shallowRef<WardrobeData | null>(null);
  const status = ref<LoadStatus>('idle');
  const error = ref<string | null>(null);

  /** 左侧筛选条件：四个维度都是“多选 OR”的数组，空数组 = 不限 */
  const filters = ref<WardrobeFilters>(createInitialFilters());

  /** 列表搜索关键字（匹配服饰名称或编号，不区分大小写）；不属于持久化的搭配数据 */
  const keyword = ref('');

  /** 散件页当前选中的顶层分类页签（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）；仅界面状态，不持久化 */
  const categoryTab = ref<ClothingTab>('top');

  /** 饰品页签下的细分部位（头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物）；'all' 表示不限，仅界面状态 */
  const accessoryFilter = ref<AccessorySlot | 'all'>('all');

  /** 颜色筛选（单选；null = 全部）。与部位分类、拥有状态为 AND 关系；切换部位时保留 */
  const colorFilter = ref<ClothingColor | null>(null);

  /** 拥有状态筛选（全部 / 已拥有 / 未拥有）：工作区与图鉴共用同一份状态 */
  const ownedFilter = ref<OwnedFilterMode>('all');

  /** 已拥有物品 ID 列表（持久化在 localStorage，独立于搭配存档） */
  const ownedIds = ref<string[]>(readOwnedIds());

  /** 当前服饰选择：槽位 -> 物品 ID */
  const selectedClothing = ref<Record<ClothingSlot, string | null>>(createEmptyClothingSelection());

  /** 当前妆发选择：系统 -> { 物品 ID, 颜色 ID } */
  const makeupSelection = ref<Record<MakeupKind, MakeupChoice | null>>(createEmptyMakeupSelection());

  /** 自定义套装列表：玩家从当前搭配保存而来，存在 localStorage；增删不影响当前搭配 */
  const customSuits = ref<CustomSuit[]>(readCustomSuits());

  /** 加载序号：并发 / 重复调用 loadWardrobe 时只采纳最后一次请求的结果 */
  let loadSeq = 0;

  // =========================================================================
  // getters：数据
  // =========================================================================

  const allClothing = computed<readonly ClothingItem[]>(() => data.value?.clothing ?? []);
  /** 全部套装定义（37 套）：不是可佩戴槽位，只用于套装页 / 图鉴 */
  const allSuits = computed<readonly SuitItem[]>(() =>
    allClothing.value.filter((item): item is SuitItem => isSuitItem(item)),
  );
  /** 可单独穿戴的散件（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品；不含套装与妆发） */
  const allWearableClothing = computed<readonly WearableClothingItem[]>(() =>
    allClothing.value.filter((item): item is WearableClothingItem => !isSuitItem(item)),
  );
  const palette = computed<ColorPalette | null>(() => data.value?.colors ?? null);
  const hairItems = computed<readonly HairItem[]>(() => data.value?.makeup.hair ?? []);
  const browItems = computed<readonly BrowItem[]>(() => data.value?.makeup.brow ?? []);
  const eyeItems = computed<readonly EyeItem[]>(() => data.value?.makeup.eye ?? []);

  const allMakeupItems = computed<readonly MakeupItem[]>(() => [
    ...hairItems.value,
    ...browItems.value,
    ...eyeItems.value,
  ]);

  const clothingIndex = computed<ReadonlyMap<string, ClothingItem>>(
    () => new Map(allClothing.value.map((item): [string, ClothingItem] => [item.id, item])),
  );

  /** 每个顶层分类页签下的散件数量（用于胶囊条上的计数） */
  const categoryCounts = computed<Readonly<Record<ClothingTab, number>>>(() => {
    const counts: Record<ClothingTab, number> = {
      top: 0,
      bottom: 0,
      onepiece: 0,
      socks: 0,
      shoes: 0,
      accessory: 0,
    };
    for (const item of allWearableClothing.value) counts[getClothingTab(item)] += 1;
    return counts;
  });

  /** 当前分类页签下的全部散件（未套用筛选 / 关键字） */
  const tabItems = computed<readonly WearableClothingItem[]>(() =>
    allWearableClothing.value.filter((item) => getClothingTab(item) === categoryTab.value),
  );

  const isLoading = computed(() => status.value === 'loading');
  const isReady = computed(() => status.value === 'ready' && data.value !== null);

  // =========================================================================
  // getters：筛选
  // =========================================================================

  /** 可标记「已拥有」的单品全量：633 散件 + 60 妆发（套装不单独计） */
  const ownableIdSet = computed<ReadonlySet<string>>(() => {
    const set = new Set<string>();
    for (const item of allWearableClothing.value) set.add(item.id);
    for (const item of allMakeupItems.value) set.add(item.id);
    return set;
  });

  /** 去重、且只保留当前数据里还存在物品的已拥有 ID —— 计数、筛选、编码都以它为准 */
  const validOwnedIds = computed<readonly string[]>(() => {
    const valid = ownableIdSet.value;
    return [...new Set(ownedIds.value)].filter((id) => valid.has(id));
  });

  const ownedIdSet = computed<ReadonlySet<string>>(() => new Set(validOwnedIds.value));
  const ownedCount = computed(() => validOwnedIds.value.length);
  const unownedCount = computed(() => Math.max(0, ownableIdSet.value.size - ownedCount.value));

  const filteredClothing = computed<readonly WearableClothingItem[]>(() =>
    tabItems.value.filter((item) => {
      if (
        categoryTab.value === 'accessory' &&
        accessoryFilter.value !== 'all' &&
        getClothingSlot(item) !== `accessory:${accessoryFilter.value}`
      ) {
        return false;
      }
      if (!matchesClothingFilters(item, filters.value)) return false;
      // 颜色筛选：包含所选颜色标签即显示（无颜色标签的单品不参与颜色筛选）
      if (colorFilter.value !== null && !item.colors.includes(colorFilter.value)) return false;
      // 拥有状态：与部位、颜色、其他维度均为 AND 关系
      if (ownedFilter.value !== 'all') {
        const isOwned = ownedIdSet.value.has(item.id);
        if (ownedFilter.value === 'owned' ? !isOwned : isOwned) return false;
      }
      const kw = keyword.value.trim().toLowerCase();
      if (kw === '') return true;
      return item.name.toLowerCase().includes(kw) || item.id.toLowerCase().includes(kw);
    }),
  );

  const hasActiveFilters = computed(
    () =>
      filters.value.styles.length > 0 ||
      filters.value.sources.length > 0 ||
      filters.value.sizes.length > 0 ||
      accessoryFilter.value !== 'all' ||
      colorFilter.value !== null ||
      ownedFilter.value !== 'all' ||
      keyword.value.trim() !== '',
  );

  // =========================================================================
  // getters：当前搭配
  // =========================================================================

  /** 已选服饰 ID，始终按 CLOTHING_SLOT_ORDER 的槽位顺序排列，与点击先后无关 */
  const selectedClothingIds = computed<readonly string[]>(() =>
    CLOTHING_SLOT_ORDER.map((slot) => selectedClothing.value[slot]).filter(
      (id): id is string => id !== null,
    ),
  );

  /** 已选服饰对象，按槽位固定顺序 */
  const selectedClothingItems = computed<readonly ClothingItem[]>(() => {
    const index = clothingIndex.value;
    const items: ClothingItem[] = [];
    for (const id of selectedClothingIds.value) {
      const item = index.get(id);
      if (item !== undefined) items.push(item);
    }
    return items;
  });

  /** 取某个妆发系统下的物品列表 */
  function makeupList(kind: MakeupKind): readonly MakeupItem[] {
    switch (kind) {
      case 'hair':
        return hairItems.value;
      case 'brow':
        return browItems.value;
      case 'eye':
        return eyeItems.value;
    }
  }

  /** 取某个妆发系统的固定色盘；数据未加载时为空数组 */
  function colorList(kind: MakeupKind): readonly ColorSwatch[] {
    const current = palette.value;
    if (current === null) return [];
    switch (kind) {
      case 'hair':
        return current.hair;
      case 'brow':
        return current.brow;
      case 'eye':
        return current.eye;
    }
  }

  /** 根据妆容选择查找对应物品；未选择或 ID 失效时返回 null */
  function selectedMakeupOf<T extends MakeupItem>(items: readonly T[], choice: MakeupChoice | null): T | null {
    if (choice === null) return null;
    return items.find((item) => item.id === choice.itemId) ?? null;
  }

  const selectedHair = computed<HairItem | null>(() =>
    selectedMakeupOf(hairItems.value, makeupSelection.value.hair),
  );
  const selectedBrow = computed<BrowItem | null>(() =>
    selectedMakeupOf(browItems.value, makeupSelection.value.brow),
  );
  const selectedEye = computed<EyeItem | null>(() =>
    selectedMakeupOf(eyeItems.value, makeupSelection.value.eye),
  );

  /** 取当前选择对应的颜色对象；未选择或颜色失效时返回 null */
  function colorOf(choice: MakeupChoice | null, kind: MakeupKind): ColorSwatch | null {
    if (choice === null) return null;
    return colorList(kind).find((color) => color.id === choice.colorId) ?? null;
  }

  const selectedHairColor = computed<ColorSwatch | null>(() =>
    colorOf(makeupSelection.value.hair, 'hair'),
  );
  const selectedBrowColor = computed<ColorSwatch | null>(() =>
    colorOf(makeupSelection.value.brow, 'brow'),
  );
  const selectedEyeColor = computed<ColorSwatch | null>(() =>
    colorOf(makeupSelection.value.eye, 'eye'),
  );

  /** 当前搭配的纯数据快照：分享码的唯一输入 */
  const outfitSnapshot = computed<OutfitSnapshot>(() => ({
    clothing: selectedClothingIds.value,
    hair: makeupSelection.value.hair,
    brow: makeupSelection.value.brow,
    eye: makeupSelection.value.eye,
  }));

  /** 当前是否已选任何东西（服饰或妆发）：首页据此显示「继续搭配」 */
  const hasAnySelection = computed(
    () =>
      selectedClothingIds.value.length > 0 ||
      MAKEUP_KINDS.some((kind) => makeupSelection.value[kind] !== null),
  );

  // =========================================================================
  // 套装：不是槽位，而是「按组件清单拆成若干散件 / 妆发」的批量穿戴
  // =========================================================================

  /** 按 ID 取套装定义；不是套装或不存在时抛出中文错误 */
  function requireSuit(id: string): SuitItem {
    const item = clothingIndex.value.get(id);
    if (item === undefined) {
      throw new Error(`未找到 ID 为 "${id}" 的套装`);
    }
    if (!isSuitItem(item)) {
      throw new Error(`"${item.name}"（${id}）不是套装`);
    }
    return item;
  }

  /**
   * 把套装的组件清单解析成真实部件：
   * 1. 先按散件名称精确匹配（上装 / 下装 / 饰品…）；
   * 2. 匹配不到再按去掉「发型：/ 瞳型：/ 眉型：」前缀后的名字匹配妆发（头发 / 眉毛 / 眼睛）；
   * 3. 同一部位出现多件时以清单里靠后的那件为准（前面的标记 overridden，不参与穿戴与进度统计）。
   * 返回值同时带上每个部件当前是否正被穿着，供套装卡片 / 详情展示勾选状态。
   */
  function resolveSuitParts(suit: SuitItem): SuitPartView[] {
    const clothingByName = new Map<string, WearableClothingItem>();
    for (const item of allWearableClothing.value) {
      if (!clothingByName.has(item.name)) clothingByName.set(item.name, item);
    }
    const makeupByName = new Map<string, MakeupItem>();
    for (const item of allMakeupItems.value) {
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
          worn = makeupSelection.value[part.item.kind]?.itemId === part.item.id;
        } else {
          worn = selectedClothing.value[part.slot as ClothingSlot] === part.item.id;
        }
      }
      return { ...part, overridden, worn };
    });
  }

  /** 套装的穿戴进度与同槽位冲突说明（组件全穿上才算 complete） */
  function suitPartInfo(suit: SuitItem): SuitInfo {
    const parts = resolveSuitParts(suit);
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

  // =========================================================================
  // actions：数据加载
  // =========================================================================

  /** 把当前搭配写入（或清出）localStorage；存储不可用时静默跳过 */
  function persistCurrentOutfit(): void {
    writeStoredOutfit(getBrowserStorage(), outfitSnapshot.value);
  }

  /**
   * 从存档恢复搭配（宽容模式）：
   * - 已不存在的物品 / 颜色直接丢弃；
   * - 互斥槽位冲突时保留先读到的那一件。
   * 恢复后若发现存档内容被裁剪过，会把裁剪后的结果写回存档。
   */
  function hydrateOutfitFromStorage(): void {
    const stored = readStoredOutfit(getBrowserStorage());
    if (stored === null) return;
    const applied = applySnapshotInternal(stored, false);
    if (applied) persistCurrentOutfit();
  }

  /**
   * 加载并对齐选择：丢弃已不存在的服饰 ID，以及物品 / 颜色已失效的妆发选择。
   * 仅在数据替换成功后调用，保证状态与当前数据始终一致。
   */
  function reconcileSelections(): void {
    const clothingIds = new Set(allClothing.value.map((item) => item.id));
    for (const slot of CLOTHING_SLOT_ORDER) {
      const id = selectedClothing.value[slot];
      if (id !== null && !clothingIds.has(id)) {
        selectedClothing.value[slot] = null;
      }
    }

    for (const kind of MAKEUP_KINDS) {
      const choice = makeupSelection.value[kind];
      if (choice === null) continue;
      const item = makeupList(kind).find((candidate) => candidate.id === choice.itemId);
      const paletteColorIds = new Set(colorList(kind).map((color) => color.id));
      if (
        item === undefined ||
        !item.availableColorIds.includes(choice.colorId) ||
        !paletteColorIds.has(choice.colorId)
      ) {
        makeupSelection.value[kind] = null;
      }
    }
  }

  /**
   * 异步加载服饰数据。
   * - 成功：status = 'ready'，data 为校验后的结构，并清理失效的已选项；
   * - 失败：status = 'error'，error 为错误信息（默认加载器 + 校验器），data 与当前搭配、筛选全部清空；
   * 本方法吞掉异常、只通过状态暴露结果，调用方无需 try/catch。
   */
  async function loadWardrobe(loader: WardrobeLoader = defaultLoader): Promise<void> {
    const token = ++loadSeq;
    status.value = 'loading';
    error.value = null;
    try {
      const raw = await loader();
      const parsed = parseWardrobeData(raw);
      if (token !== loadSeq) return; // 已有更新的加载请求，丢弃本次结果
      data.value = parsed;
      reconcileSelections();
      hydrateOutfitFromStorage();
      hydrateOwned();
      status.value = 'ready';
    } catch (caught) {
      if (token !== loadSeq) return;
      data.value = null;
      selectedClothing.value = createEmptyClothingSelection();
      makeupSelection.value = createEmptyMakeupSelection();
      filters.value = createInitialFilters();
      keyword.value = '';
      error.value = caught instanceof Error ? caught.message : String(caught);
      status.value = 'error';
    }
  }

  // =========================================================================
  // actions：筛选
  // =========================================================================

  function toggleInList<T>(list: T[], value: T): void {
    const index = list.indexOf(value);
    if (index === -1) {
      list.push(value);
    } else {
      list.splice(index, 1);
    }
  }

  /**
   * 切换某个筛选维度下的一个取值：未选中则加入，已选中则移除。
   * 泛型保证 dimension 与 value 必须属于同一维度（例如 categories 只能传 ClothingCategory）。
   */
  function toggleFilterValue<D extends FilterDimension>(dimension: D, value: FilterValueMap[D]): void {
    const list = filters.value[dimension] as unknown as FilterValueMap[D][];
    toggleInList(list, value);
  }

  /** 重置全部筛选条件（含搜索关键字） */
  function resetFilters(): void {
    filters.value = createInitialFilters();
    keyword.value = '';
    accessoryFilter.value = 'all';
    colorFilter.value = null;
    ownedFilter.value = 'all';
  }

  /** 设置列表搜索关键字（服饰名称 / 编号） */
  function setKeyword(value: string): void {
    keyword.value = value;
  }

  /** 切换散件页的顶层分类页签（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品） */
  function setCategoryTab(tab: ClothingTab): void {
    categoryTab.value = tab;
    accessoryFilter.value = 'all';
  }

  /** 切换饰品页签下的细分部位过滤；传 'all' 表示不限 */
  function setAccessoryFilter(slot: AccessorySlot | 'all'): void {
    accessoryFilter.value = slot;
  }

  /** 设置颜色筛选；传 null 回到「全部」 */
  function setColorFilter(color: ClothingColor | null): void {
    colorFilter.value = color;
  }

  /** 点当前选中的颜色 = 取消，回到「全部」 */
  function toggleColorFilter(color: ClothingColor): void {
    colorFilter.value = colorFilter.value === color ? null : color;
  }

  /** 切换拥有状态筛选（全部 / 已拥有 / 未拥有） */
  function setOwnedFilter(filter: OwnedFilterMode): void {
    ownedFilter.value = filter;
  }

  // =========================================================================
  // actions：已拥有（标记 / 拥有码 / 重置）
  // =========================================================================

  /** 写入已拥有存档；失败时提示但不阻断当前会话的标记 */
  function persistOwned(): void {
    const ok = writeOwnedIds(getBrowserStorage(), ownedIds.value);
    if (!ok) toast.error('当前浏览器无法保存，已拥有标记不会保存');
  }

  /** 数据加载完成后调用：丢弃当前数据里已经不存在的旧 ID */
  function hydrateOwned(): void {
    const valid = ownableIdSet.value;
    const pruned = [...new Set(ownedIds.value)].filter((id) => valid.has(id));
    if (pruned.length !== ownedIds.value.length) {
      ownedIds.value = pruned;
      persistOwned();
    }
  }

  function isOwned(id: string): boolean {
    return ownedIdSet.value.has(id);
  }

  /** 标记 / 取消一件单品；只接受当前数据里存在的单品 ID */
  function setOwned(id: string, owned: boolean): void {
    if (!ownableIdSet.value.has(id)) return;
    const has = ownedIdSet.value.has(id);
    if (owned === has) return;
    ownedIds.value = owned
      ? [...validOwnedIds.value, id]
      : validOwnedIds.value.filter((candidate) => candidate !== id);
    persistOwned();
  }

  /** 切换一件单品的拥有状态，返回切换后的状态 */
  function toggleOwned(id: string): boolean {
    const next = !ownedIdSet.value.has(id);
    setOwned(id, next);
    return ownedIdSet.value.has(id);
  }

  /** 批量标记 / 取消（套装整套）：只处理当前数据里存在且可拥有的部件 */
  function setOwnedMany(ids: readonly string[], owned: boolean): void {
    const valid = ownableIdSet.value;
    const current = new Set(validOwnedIds.value);
    let changed = false;
    for (const id of ids) {
      if (!valid.has(id)) continue;
      if (owned && !current.has(id)) {
        current.add(id);
        changed = true;
      } else if (!owned && current.has(id)) {
        current.delete(id);
        changed = true;
      }
    }
    if (!changed) return;
    ownedIds.value = [...current];
    persistOwned();
  }

  /** 一套套装里所有能解析到的组件的唯一 ID（含妆发） */
  function suitOwnedIds(suit: SuitItem): string[] {
    const ids = new Set<string>();
    for (const part of resolveSuitParts(suit)) {
      if (part.item !== null) ids.add(part.item.id);
    }
    return [...ids];
  }

  /** 套装的拥有进度：全部组件（含妆发）都拥有才算「已拥有」 */
  function suitOwnedInfo(suit: SuitItem): SuitOwnedInfo {
    const ids = suitOwnedIds(suit);
    const owned = ids.filter((id) => ownedIdSet.value.has(id)).length;
    return { total: ids.length, owned, complete: ids.length > 0 && owned === ids.length };
  }

  /** 生成当前「已拥有清单」的拥有码（XGYG3 容器，bitset） */
  function generateOwnedCode(): string {
    return encodeOwnedCode(validOwnedIds.value);
  }

  /** 导入拥有清单：merge = 并集写入；replace = 用导入的清单替换本机 */
  function importOwned(ids: readonly string[], mode: 'merge' | 'replace'): void {
    const valid = ownableIdSet.value;
    const incoming = [...new Set(ids)].filter((id) => valid.has(id));
    ownedIds.value =
      mode === 'replace' ? incoming : [...new Set([...validOwnedIds.value, ...incoming])];
    persistOwned();
  }

  /** 清空全部已拥有（调用方负责先备份拥有码）；若筛选停在已拥有 / 未拥有则回到全部 */
  function clearOwned(): void {
    ownedIds.value = [];
    persistOwned();
    if (ownedFilter.value !== 'all') ownedFilter.value = 'all';
  }

  // =========================================================================
  // actions：服饰选择
  // =========================================================================

  function requireClothingItem(id: string): ClothingItem {
    const item = clothingIndex.value.get(id);
    if (item === undefined) {
      throw new Error(`未找到 ID 为 "${id}" 的服饰`);
    }
    return item;
  }

  /** 取下可穿的散件；如果 ID 指向套装则抛出中文错误（套装必须通过 applySuit 拆成组件穿戴） */
  function requireWearableClothing(id: string): WearableClothingItem {
    const item = requireClothingItem(id);
    if (isSuitItem(item)) {
      throw new Error(
        `「${item.name}」是套装（${item.components.length} 个组件），不是可单独穿戴的散件；请用 applySuit() 整套穿上`,
      );
    }
    return item;
  }

  /**
   * 槽位互斥清理规则：
   * - 上装 / 下装 与 连体衣 互斥：选了其中一边，清掉另一边；
   * - 上装与下装可共存、袜子、鞋子、各饰品槽位彼此独立。
   */
  function clearConflictingSlots(slot: ClothingSlot): void {
    const selection = selectedClothing.value;
    if (slot === 'top' || slot === 'bottom') {
      selection.onepiece = null;
    } else if (slot === 'onepiece') {
      selection.top = null;
      selection.bottom = null;
    }
  }

  /**
   * 选中一件散件服饰：按物品自身的槽位写入，自动清掉互斥槽位（例如选中连体衣会替换掉已选的上装 / 下装）。
   * 传入不存在的 ID 或套装 ID 会抛错，不会静默失败。
   */
  function selectClothing(id: string): void {
    const item = requireWearableClothing(id);
    const slot = getClothingSlot(item);
    clearConflictingSlots(slot);
    selectedClothing.value[slot] = item.id;
    persistCurrentOutfit();
  }

  /** 点击物品的切换语义：已选中则取消，否则选中（同样会处理互斥槽位） */
  function toggleClothing(id: string): void {
    const item = requireWearableClothing(id);
    const slot = getClothingSlot(item);
    if (selectedClothing.value[slot] === item.id) {
      selectedClothing.value[slot] = null;
      persistCurrentOutfit();
      return;
    }
    selectClothing(id);
  }

  /** 清空单个槽位（例如只脱下饰品：accessory:head） */
  function clearClothingSlot(slot: ClothingSlot): void {
    selectedClothing.value[slot] = null;
    persistCurrentOutfit();
  }

  /** 清空整套搭配：所有服饰与三套妆发颜色，同时移除 localStorage 存档 */
  function clearOutfit(): void {
    selectedClothing.value = createEmptyClothingSelection();
    makeupSelection.value = createEmptyMakeupSelection();
    persistCurrentOutfit();
  }

  // =========================================================================
  // actions：套装整套穿 / 脱
  // =========================================================================

  /**
   * 穿上整套：按套装组件清单依次穿戴每一个部件。
   * - 服饰走 selectClothing（自动处理连体衣 ↔ 上装 / 下装互斥）；
   * - 妆发走 selectMakeup（若当前已穿着同一件，则保留玩家挑好的颜色，不重置为默认色）；
   * - 同槽位出现多件时，前面被覆盖的部件跳过（以后件为准）；
   * - 不属于这套的其它已选单品保持不变，最后统一写一次 localStorage。
   */
  function applySuit(id: string): void {
    const suit = requireSuit(id);
    const parts = resolveSuitParts(suit);
    for (const part of parts) {
      if (part.item === null || part.overridden) continue;
      if ('kind' in part.item) {
        const kind = part.item.kind;
        const current = makeupSelection.value[kind];
        if (current === null || current.itemId !== part.item.id) {
          selectMakeup(kind, part.item.id);
        }
      } else {
        selectClothing(part.item.id);
      }
    }
    persistCurrentOutfit();
  }

  /**
   * 脱下整套：只取下当前搭配中确实由这套提供的部件（被覆盖的 / 不是这套的都不动）。
   * 如果某个槽位已经被玩家换成了别的单品，也不会误伤。
   */
  function removeSuit(id: string): void {
    const suit = requireSuit(id);
    const parts = resolveSuitParts(suit);
    for (const part of parts) {
      if (part.item === null || part.overridden) continue;
      if ('kind' in part.item) {
        const current = makeupSelection.value[part.item.kind];
        if (current !== null && current.itemId === part.item.id) {
          makeupSelection.value[part.item.kind] = null;
        }
      } else {
        const slot = part.slot as ClothingSlot;
        if (selectedClothing.value[slot] === part.item.id) selectedClothing.value[slot] = null;
      }
    }
    persistCurrentOutfit();
  }

  /**
   * 套装卡片的切换语义：已整套穿齐 → 脱下并返回 false；否则（没穿 / 只穿了一部分）→ 补齐整套并返回 true。
   */
  function toggleSuit(id: string): boolean {
    const suit = requireSuit(id);
    if (suitPartInfo(suit).complete) {
      removeSuit(id);
      return false;
    }
    applySuit(id);
    return true;
  }

  // =========================================================================
  // actions：从搭配快照恢复 / 导入
  // =========================================================================

  /**
   * 对照当前衣橱数据把一份快照解析成「槽位选择 + 妆发选择」，同时收集所有问题。
   * 不修改任何 state：applySnapshotInternal 与 importCustomSuit 共用同一套校验规则。
   */
  function buildSnapshotSelections(snapshot: OutfitSnapshot): {
    clothing: Record<ClothingSlot, string | null>;
    makeup: Record<MakeupKind, MakeupChoice | null>;
    issues: string[];
  } {
    const issues: string[] = [];
    const clothing = createEmptyClothingSelection();
    const index = clothingIndex.value;

    for (const id of snapshot.clothing) {
      const item = index.get(id);
      if (item === undefined) {
        issues.push(`服饰 "${id}" 不在当前衣橱数据中`);
        continue;
      }
      if (isSuitItem(item)) {
        issues.push(`"${id}" 是套装，搭配快照只接受可穿戴的散件 ID，请改用组件散件`);
        continue;
      }
      const slot = getClothingSlot(item);
      const existing = clothing[slot];
      if (existing === id) continue; // 重复 ID 直接忽略
      if (existing !== null) {
        issues.push(`同一个槽位「${slot}」不能同时放两件服饰（"${existing}" 与 "${id}"）`);
        continue;
      }
      let conflict = false;
      if (slot === 'onepiece') {
        conflict = clothing.top !== null || clothing.bottom !== null;
      } else if (slot === 'top' || slot === 'bottom') {
        conflict = clothing.onepiece !== null;
      }
      if (conflict) {
        issues.push(`上装 / 下装不能与连体衣同时选择（"${id}"）`);
        continue;
      }
      clothing[slot] = id;
    }

    const makeup = createEmptyMakeupSelection();
    for (const kind of MAKEUP_KINDS) {
      const choice = snapshot[kind];
      if (choice === null) continue;
      const item = makeupList(kind).find((candidate) => candidate.id === choice.itemId);
      if (item === undefined) {
        issues.push(`${MAKEUP_KIND_LABEL[kind]}物品 "${choice.itemId}" 不在当前衣橱数据中`);
        continue;
      }
      const inPalette = colorList(kind).some((color) => color.id === choice.colorId);
      if (!inPalette || !item.availableColorIds.includes(choice.colorId)) {
        issues.push(`${MAKEUP_KIND_LABEL[kind]}物品 "${item.id}" 不支持颜色 "${choice.colorId}"`);
        continue;
      }
      makeup[kind] = { itemId: item.id, colorId: choice.colorId };
    }

    return { clothing, makeup, issues };
  }

  /**
   * 用一份快照整体替换当前搭配。
   * - strict = true（页面导入）：任何失效物品、颜色或槽位冲突都会整体拒绝并抛出中文错误，原搭配保持不变；
   * - strict = false（localStorage 恢复）：丢弃失效 / 冲突项，尽量恢复其余部分。
   * 返回 true 表示存档内容被裁剪过（宽容模式）或已成功严格应用（严格模式）。
   */
  function applySnapshotInternal(snapshot: OutfitSnapshot, strict: boolean): boolean {
    const { clothing, makeup, issues } = buildSnapshotSelections(snapshot);

    if (strict && issues.length > 0) {
      throw new Error(`无法导入这套搭配：${issues.join('；')}`);
    }

    selectedClothing.value = clothing;
    makeupSelection.value = makeup;
    persistCurrentOutfit();
    // 宽容模式：返回 true 表示有内容被裁剪过，调用方需要把裁剪后的存档写回
    return strict || issues.length > 0;
  }

  /**
   * 导入一份搭配快照并整体替换当前搭配（严格校验，失败抛错且不改动现有搭配）。
   * 供首页「导入搭配码」在 decodeShareCode 成功后调用。
   */
  function applySnapshot(snapshot: OutfitSnapshot): void {
    if (!isOutfitSnapshotShape(snapshot)) {
      throw new Error('无法导入这套搭配：数据格式不正确');
    }
    applySnapshotInternal(snapshot, true);
  }

  // =========================================================================
  // actions：妆发与换色
  // =========================================================================

  function requireMakeupItem<K extends MakeupKind>(kind: K, id: string): MakeupItemByKind[K] {
    const item = makeupList(kind).find((candidate) => candidate.id === id);
    if (item === undefined) {
      throw new Error(`未找到 ID 为 "${id}" 的${MAKEUP_KIND_LABEL[kind]}物品`);
    }
    // list 与 kind 一一对应，这里按 kind 收窄回具体物品类型
    return item as unknown as MakeupItemByKind[K];
  }

  /**
   * 默认颜色：按该妆发系统固定色盘的顺序，取物品支持的第一个颜色。
   * 物品的 availableColorIds 已经过数据校验，必然能在色盘中找到；找不到时兜底抛错。
   */
  function defaultColorIdFor(item: MakeupItem, kind: MakeupKind): string {
    const color = colorList(kind).find((candidate) => item.availableColorIds.includes(candidate.id));
    if (color === undefined) {
      throw new Error(`物品 "${item.id}" 没有可用的${MAKEUP_KIND_LABEL[kind]}颜色`);
    }
    return color.id;
  }

  /**
   * 选中一件妆发（头发 / 眉毛 / 眼睛），并自动落到默认颜色（色盘顺序中第一个可用色）。
   * 每个系统同时只能选一件；只影响该系统的选择。
   */
  function selectMakeup<K extends MakeupKind>(kind: K, itemId: string): void {
    const item = requireMakeupItem(kind, itemId);
    makeupSelection.value[kind] = { itemId: item.id, colorId: defaultColorIdFor(item, kind) };
    persistCurrentOutfit();
  }

  /** 点击妆发的切换语义：已选中同一物品则取消（并清掉颜色），否则选中并给默认色 */
  function toggleMakeup<K extends MakeupKind>(kind: K, itemId: string): void {
    const current = makeupSelection.value[kind];
    if (current !== null && current.itemId === itemId) {
      makeupSelection.value[kind] = null;
      persistCurrentOutfit();
      return;
    }
    selectMakeup(kind, itemId);
  }

  /**
   * 切换已选妆发的颜色。颜色只能是固定枚举：
   * 1. 必须已经选中该妆发系统下的物品；
   * 2. 颜色 ID 必须在该系统的 ColorPalette 色盘中；
   * 3. 该物品必须声明支持这个颜色（availableColorIds）。
   * 任一条件不满足都会抛错，且不会改动当前选择。
   */
  function setMakeupColor(kind: MakeupKind, colorId: string): void {
    const label = MAKEUP_KIND_LABEL[kind];
    const choice = makeupSelection.value[kind];
    if (choice === null) {
      throw new Error(`尚未选中${label}，无法切换颜色`);
    }
    const item = requireMakeupItem(kind, choice.itemId);
    if (!colorList(kind).some((color) => color.id === colorId)) {
      throw new Error(`颜色 "${colorId}" 不在${label}固定色盘中`);
    }
    if (!item.availableColorIds.includes(colorId)) {
      throw new Error(`已选中的${label}物品 "${item.id}" 不支持颜色 "${colorId}"`);
    }
    makeupSelection.value[kind] = { itemId: choice.itemId, colorId };
    persistCurrentOutfit();
  }

  // =========================================================================
  // actions：随机一套与自定义套装
  // =========================================================================

  /**
   * 随机换一整套：从当前衣橱数据里挑选服饰、妆发与各自的固定颜色，整体替换当前搭配。
   * - 约三成概率是连体衣，否则上装 + 下装；袜子、鞋子、各饰品与妆发按概率出现；
   * - 随机数生成器可注入，测试里传确定序列即可得到确定结果。
   */
  function randomizeOutfit(random: () => number = Math.random): OutfitSnapshot {
    const clothing: string[] = [];
    const makeupChoices: Record<MakeupKind, MakeupChoice | null> = { hair: null, brow: null, eye: null };
    const bySlot = new Map<ClothingSlot, WearableClothingItem[]>();
    for (const item of allWearableClothing.value) {
      const slot = getClothingSlot(item);
      const list = bySlot.get(slot);
      if (list === undefined) bySlot.set(slot, [item]);
      else list.push(item);
    }
    const take = (slot: ClothingSlot): WearableClothingItem | undefined => {
      const list = bySlot.get(slot);
      return list === undefined || list.length === 0 ? undefined : list[randomIndex(list.length, random)];
    };
    const push = (slot: ClothingSlot): void => {
      const item = take(slot);
      if (item !== undefined) clothing.push(item.id);
    };

    const onepieceList = bySlot.get('onepiece');
    if (onepieceList !== undefined && onepieceList.length > 0 && random() < 0.3) {
      push('onepiece');
    } else {
      push('top');
      push('bottom');
    }
    if (random() < 0.78) push('socks');
    if (random() < 0.78) push('shoes');

    const accessoryChance: Readonly<Record<AccessorySlot, number>> = {
      head: 0.55,
      face: 0.45,
      ear: 0.5,
      back: 0.45,
      hand: 0.45,
      held: 0.45,
    };
    for (const slot of Object.keys(accessoryChance) as AccessorySlot[]) {
      if (random() < accessoryChance[slot]) push(`accessory:${slot}`);
    }

    for (const kind of MAKEUP_KINDS) {
      const list = makeupList(kind);
      if (list.length === 0 || random() < 0.25) continue;
      const item = list[randomIndex(list.length, random)];
      if (item === undefined) continue;
      const paletteIds = colorList(kind).map((color) => color.id);
      const colors = item.availableColorIds.filter((id) => paletteIds.includes(id));
      if (colors.length === 0) continue;
      const colorId = colors[randomIndex(colors.length, random)];
      if (colorId !== undefined) makeupChoices[kind] = { itemId: item.id, colorId };
    }

    const snapshot: OutfitSnapshot = {
      clothing,
      hair: makeupChoices.hair,
      brow: makeupChoices.brow,
      eye: makeupChoices.eye,
    };
    applySnapshotInternal(snapshot, false);
    return snapshot;
  }

  /** 把当前搭配保存成一套自定义套装（空搭配不能保存；最多 MAX_CUSTOM_SUITS 套） */
  function saveCustomSuit(name: string): CustomSuit {
    const snapshot = outfitSnapshot.value;
    if (snapshot.clothing.length === 0 && snapshot.hair === null && snapshot.brow === null && snapshot.eye === null) {
      throw new Error('当前搭配还是空的，先挑几件喜欢的再存为自定义套装');
    }
    if (customSuits.value.length >= MAX_CUSTOM_SUITS) {
      throw new Error(`自定义套装最多保存 ${MAX_CUSTOM_SUITS} 套，先删掉一些吧`);
    }
    const trimmed = name.trim();
    const suit: CustomSuit = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed.length > 0 ? trimmed : `我的套装 ${customSuits.value.length + 1}`,
      createdAt: Date.now(),
      snapshot: {
        clothing: [...snapshot.clothing],
        hair: snapshot.hair === null ? null : { ...snapshot.hair },
        brow: snapshot.brow === null ? null : { ...snapshot.brow },
        eye: snapshot.eye === null ? null : { ...snapshot.eye },
      },
    };
    customSuits.value = [...customSuits.value, suit];
    writeCustomSuits(customSuits.value);
    return suit;
  }

  /** 穿上自定义套装：把当时保存的整份快照写回当前搭配（宽容模式，失效项会被丢弃） */
  function applyCustomSuit(id: string): void {
    const suit = customSuits.value.find((candidate) => candidate.id === id);
    if (suit === undefined) throw new Error('找不到这套自定义套装，可能已经被删除了');
    applySnapshotInternal(suit.snapshot, false);
  }

  /** 重命名自定义套装（空名字会被忽略） */
  function renameCustomSuit(id: string, name: string): void {
    const trimmed = name.trim();
    if (trimmed.length === 0) return;
    customSuits.value = customSuits.value.map((suit) => (suit.id === id ? { ...suit, name: trimmed } : suit));
    writeCustomSuits(customSuits.value);
  }

  /** 删除一套自定义套装（不影响当前搭配，即使正穿着它） */
  function removeCustomSuit(id: string): void {
    customSuits.value = customSuits.value.filter((suit) => suit.id !== id);
    writeCustomSuits(customSuits.value);
  }

  /**
   * 把一套自定义套装编码成可复制的导出码（XGYSUIT1. 开头，自带版本号与校验值）。
   * 编码时会重新核对快照里的物品是否都在当前数据中；失效的旧套装会给出明确错误。
   */
  function exportCustomSuit(id: string): string {
    const suit = customSuits.value.find((candidate) => candidate.id === id);
    if (suit === undefined) throw new Error('找不到这套自定义套装，可能已经被删除了');
    const { issues } = buildSnapshotSelections(suit.snapshot);
    if (issues.length > 0) {
      throw new Error(`这套自定义套装里有当前数据不认识的物品，暂时无法导出：${issues.join('；')}`);
    }
    try {
      return encodeSuitCode(suit.name, suit.snapshot);
    } catch (error) {
      throw new Error(error instanceof Error ? `导出失败：${error.message}` : '导出失败，请稍后再试');
    }
  }

  /**
   * 从导出码导入一套自定义套装（只加入套装列表，不会改动当前搭配）。
   * 版本 / 校验值 / 内层分享码 / 物品与颜色有效性全部通过才会保存。
   */
  function importCustomSuit(code: string): CustomSuit {
    let decoded: ReturnType<typeof decodeSuitCode>;
    try {
      decoded = decodeSuitCode(code);
    } catch (error) {
      throw new Error(error instanceof Error ? `无法导入自定义套装：${error.message}` : '无法导入自定义套装：套装码格式不正确');
    }
    if (customSuits.value.length >= MAX_CUSTOM_SUITS) {
      throw new Error(`自定义套装最多保存 ${MAX_CUSTOM_SUITS} 套，先删掉一些吧`);
    }
    const { issues } = buildSnapshotSelections(decoded.snapshot);
    if (issues.length > 0) {
      throw new Error(`无法导入这套自定义套装：${issues.join('；')}`);
    }
    const trimmed = decoded.name.trim();
    const suit: CustomSuit = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed.length > 0 ? trimmed : `我的套装 ${customSuits.value.length + 1}`,
      createdAt: Date.now(),
      snapshot: {
        clothing: [...decoded.snapshot.clothing],
        hair: decoded.snapshot.hair === null ? null : { ...decoded.snapshot.hair },
        brow: decoded.snapshot.brow === null ? null : { ...decoded.snapshot.brow },
        eye: decoded.snapshot.eye === null ? null : { ...decoded.snapshot.eye },
      },
    };
    customSuits.value = [...customSuits.value, suit];
    writeCustomSuits(customSuits.value);
    return suit;
  }

  // =========================================================================
  // actions：生成搭配方案
  // =========================================================================

  /**
 * 生成当前搭配的分享码（星谷衣橱 v2 紧凑协议：XGYG2.<base64url(二进制载荷 + 校验值)>）。
 * 编码逻辑独立在 src/lib/shareCode.ts；旧版 XGYG1 分享码仍可被 decodeShareCode 读取。
   */
  function generateShareCode(): string {
    return encodeShareCode(outfitSnapshot.value);
  }

  return {
    // state
    data,
    status,
    error,
    filters,
    keyword,
    categoryTab,
    accessoryFilter,
    colorFilter,
    ownedFilter,
    ownedIds,
    selectedClothing,
    makeupSelection,
    customSuits,
    // getters
    allClothing,
    allSuits,
    allWearableClothing,
    palette,
    hairItems,
    browItems,
    eyeItems,
    allMakeupItems,
    clothingIndex,
    categoryCounts,
    tabItems,
    isLoading,
    isReady,
    filteredClothing,
    hasActiveFilters,
    ownableIdSet,
    validOwnedIds,
    ownedIdSet,
    ownedCount,
    unownedCount,
    selectedClothingIds,
    selectedClothingItems,
    selectedHair,
    selectedBrow,
    selectedEye,
    selectedHairColor,
    selectedBrowColor,
    selectedEyeColor,
    outfitSnapshot,
    hasAnySelection,
    // actions
    loadWardrobe,
    toggleFilterValue,
    resetFilters,
    setKeyword,
    setCategoryTab,
    setAccessoryFilter,
    setColorFilter,
    toggleColorFilter,
    setOwnedFilter,
    isOwned,
    setOwned,
    toggleOwned,
    setOwnedMany,
    suitOwnedIds,
    suitOwnedInfo,
    generateOwnedCode,
    importOwned,
    clearOwned,
    selectClothing,
    toggleClothing,
    clearClothingSlot,
    clearOutfit,
    applySnapshot,
    resolveSuitParts,
    suitPartInfo,
    applySuit,
    removeSuit,
    toggleSuit,
    selectMakeup,
    toggleMakeup,
    setMakeupColor,
    randomizeOutfit,
    saveCustomSuit,
    applyCustomSuit,
    renameCustomSuit,
    removeCustomSuit,
    exportCustomSuit,
    importCustomSuit,
    generateShareCode,
  };
});
