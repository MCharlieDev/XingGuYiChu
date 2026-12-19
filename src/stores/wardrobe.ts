/**
 * 星谷衣橱 · 当前搭配状态（Pinia setup store）
 *
 * 职责：
 * 1. 异步加载 + 校验静态数据（默认 fetch src/data/wardrobe.json 经 Vite 暴露的 URL；bwiki 全量数据由 scripts/build-data.mjs 生成）；
 * 2. 管理左侧筛选条件，并按「同维度 OR、跨维度 AND」过滤服饰；
 * 3. 管理服饰选择（按槽位单选，套装/连体衣与上装/下装互斥，饰品按子部位独立）；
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
import { parseWardrobeData } from '../lib/wardrobeData';
import {
  getBrowserStorage,
  isOutfitSnapshotShape,
  readStoredOutfit,
  writeStoredOutfit,
} from '../lib/outfitStorage';
import {
  CLOTHING_SLOT_ORDER,
  MAKEUP_KINDS,
  MAKEUP_KIND_LABEL,
  type BrowItem,
  type ClothingItem,
  type ClothingSlot,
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
  type WardrobeData,
  type WardrobeFilters,
} from '../types';

/** 数据加载器：返回待校验的原始 JSON；测试中可注入替身 */
export type WardrobeLoader = () => Promise<unknown>;

/** 默认加载器：fetch 静态 JSON，HTTP 状态非 2xx 时抛出带状态码的错误 */
async function defaultLoader(): Promise<unknown> {
  const response = await fetch(wardrobeDataUrl);
  if (!response.ok) {
    throw new Error(`加载服饰数据失败：HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * 计算某件服饰落在哪个槽位。
 * 饰品按 accessorySlot 拆分为 5 个独立槽位（头 / 面 / 耳 / 背 / 手持）；其余服饰一个 category 对应一个槽位。
 */
export function getClothingSlot(item: ClothingItem): ClothingSlot {
  return item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category;
}

/**
 * 判断一件服饰是否命中当前筛选条件。
 * - 每个维度内部多选为 OR（命中任一即通过）；
 * - 维度之间为 AND（所有维度都要通过）；
 * - 某维度为空数组表示不限。
 * 风格：物品的 styles 与所选风格有交集即可；尺码：物品可穿的 availableSizes 与所选尺码有交集即可。
 */
export function matchesClothingFilters(item: ClothingItem, filters: WardrobeFilters): boolean {
  const categoryOk =
    filters.categories.length === 0 || filters.categories.includes(item.category);
  const styleOk =
    filters.styles.length === 0 || item.styles.some((style) => filters.styles.includes(style));
  const sourceOk =
    filters.sources.length === 0 || filters.sources.includes(item.source);
  const sizeOk =
    filters.sizes.length === 0 ||
    item.availableSizes.some((size) => filters.sizes.includes(size));
  return categoryOk && styleOk && sourceOk && sizeOk;
}

function createInitialFilters(): WardrobeFilters {
  return { categories: [], styles: [], sources: [], sizes: [] };
}

/** 空搭配：每个槽位都是 null，key 的顺序即 CLOTHING_SLOT_ORDER */
function createEmptyClothingSelection(): Record<ClothingSlot, string | null> {
  return {
    top: null,
    bottom: null,
    onepiece: null,
    suit: null,
    socks: null,
    shoes: null,
    'accessory:head': null,
    'accessory:face': null,
    'accessory:ear': null,
    'accessory:back': null,
    'accessory:held': null,
  };
}

function createEmptyMakeupSelection(): Record<MakeupKind, MakeupChoice | null> {
  return { hair: null, brow: null, eye: null };
}

export const useWardrobeStore = defineStore('wardrobe', () => {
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

  /** 当前服饰选择：槽位 -> 物品 ID */
  const selectedClothing = ref<Record<ClothingSlot, string | null>>(createEmptyClothingSelection());

  /** 当前妆发选择：系统 -> { 物品 ID, 颜色 ID } */
  const makeupSelection = ref<Record<MakeupKind, MakeupChoice | null>>(createEmptyMakeupSelection());

  /** 加载序号：并发 / 重复调用 loadWardrobe 时只采纳最后一次请求的结果 */
  let loadSeq = 0;

  // =========================================================================
  // getters：数据
  // =========================================================================

  const allClothing = computed<readonly ClothingItem[]>(() => data.value?.clothing ?? []);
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

  const isLoading = computed(() => status.value === 'loading');
  const isReady = computed(() => status.value === 'ready' && data.value !== null);

  // =========================================================================
  // getters：筛选
  // =========================================================================

  const filteredClothing = computed<readonly ClothingItem[]>(() =>
    allClothing.value.filter((item) => {
      if (!matchesClothingFilters(item, filters.value)) return false;
      const kw = keyword.value.trim().toLowerCase();
      if (kw === '') return true;
      return item.name.toLowerCase().includes(kw) || item.id.toLowerCase().includes(kw);
    }),
  );

  const hasActiveFilters = computed(
    () =>
      filters.value.categories.length > 0 ||
      filters.value.styles.length > 0 ||
      filters.value.sources.length > 0 ||
      filters.value.sizes.length > 0 ||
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
  }

  /** 设置列表搜索关键字（服饰名称 / 编号） */
  function setKeyword(value: string): void {
    keyword.value = value;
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

  /**
   * 槽位互斥清理规则：
   * - 上装 / 下装 与 连体衣 / 套装 互斥：选了其中一边，清掉另一边；
   * - 上装与下装可共存、袜子、鞋子、各饰品槽位彼此独立。
   */
  function clearConflictingSlots(slot: ClothingSlot): void {
    const selection = selectedClothing.value;
    if (slot === 'top' || slot === 'bottom') {
      selection.onepiece = null;
      selection.suit = null;
    } else if (slot === 'onepiece' || slot === 'suit') {
      selection.top = null;
      selection.bottom = null;
      const other = slot === 'onepiece' ? 'suit' : 'onepiece';
      selection[other] = null;
    }
  }

  /**
   * 选中一件服饰：按物品自身的槽位写入，自动清掉互斥槽位（例如选中套装会替换掉已选的上装 / 下装）。
   * 传入不存在的 ID 会抛错，不会静默失败。
   */
  function selectClothing(id: string): void {
    const item = requireClothingItem(id);
    const slot = getClothingSlot(item);
    clearConflictingSlots(slot);
    selectedClothing.value[slot] = item.id;
    persistCurrentOutfit();
  }

  /** 点击物品的切换语义：已选中则取消，否则选中（同样会处理互斥槽位） */
  function toggleClothing(id: string): void {
    const item = requireClothingItem(id);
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
  // actions：从搭配快照恢复 / 导入
  // =========================================================================

  /**
   * 用一份快照整体替换当前搭配。
   * - strict = true（页面导入）：任何失效物品、颜色或槽位冲突都会整体拒绝并抛出中文错误，原搭配保持不变；
   * - strict = false（localStorage 恢复）：丢弃失效 / 冲突项，尽量恢复其余部分。
   * 返回 true 表示存档内容被裁剪过（宽容模式）或已成功严格应用（严格模式）。
   */
  function applySnapshotInternal(snapshot: OutfitSnapshot, strict: boolean): boolean {
    const issues: string[] = [];
    const clothing = createEmptyClothingSelection();
    const index = clothingIndex.value;

    for (const id of snapshot.clothing) {
      const item = index.get(id);
      if (item === undefined) {
        issues.push(`服饰 "${id}" 不在当前衣橱数据中`);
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
      if (slot === 'onepiece' || slot === 'suit') {
        conflict = clothing.top !== null || clothing.bottom !== null;
      } else if (slot === 'top' || slot === 'bottom') {
        conflict = clothing.onepiece !== null || clothing.suit !== null;
      }
      if (conflict) {
        issues.push(`上装 / 下装不能与连体衣 / 套装同时选择（"${id}"）`);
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
  // actions：生成搭配方案
  // =========================================================================

  /**
   * 生成当前搭配的分享码（V1 自定义可逆协议：XGYG1.<base64url>.<校验值>）。
   * 编码逻辑独立在 src/lib/shareCode.ts；接入官方星穹码 / 跳转链接时只需替换那里。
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
    selectedClothing,
    makeupSelection,
    // getters
    allClothing,
    palette,
    hairItems,
    browItems,
    eyeItems,
    allMakeupItems,
    clothingIndex,
    isLoading,
    isReady,
    filteredClothing,
    hasActiveFilters,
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
    selectClothing,
    toggleClothing,
    clearClothingSlot,
    clearOutfit,
    applySnapshot,
    selectMakeup,
    toggleMakeup,
    setMakeupColor,
    generateShareCode,
  };
});
