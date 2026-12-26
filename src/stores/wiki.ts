/**
 * 图鉴查询状态（只读浏览）：关键字、入口 tab（全部 / 散件 / 套装 / 妆发）与六个服饰维度筛选。
 * - 散件 = 可单独穿戴的服饰（上装、下装、连体衣、袜子、鞋子、饰品）；
 * - 套装单独成类，不参与服饰维度筛选，只按关键字（套装名 / 编号 / 组件名）搜索；
 * - 妆发也不是服装，只有「妆发」tab 或「全部」且没加任何服饰筛选时才会出现。
 * 与搭配 store 分开：图鉴里的筛选不会影响工作区的筛选，也不会改动搭配。
 * 这里的状态不持久化，刷新后回到默认。
 */
import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { normalizeComponentName, useWardrobeStore } from './wardrobe';
import type { OwnedFilterMode } from '../lib/ownedStorage';
import type {
  AcquisitionChannel,
  ClothingColor,
  ClothingTab,
  MakeupItem,
  Material,
  Size,
  StyleTag,
  SuitItem,
  WearableClothingItem,
} from '../types';

export type WikiKindFilter = 'all' | 'clothing' | 'suit' | 'makeup';

export type WikiFilterDimension = 'categories' | 'styles' | 'materials' | 'colors' | 'sources' | 'sizes';

export interface WikiFilters {
  /** 散件的细分页签：上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品（不含套装） */
  categories: ClothingTab[];
  styles: StyleTag[];
  materials: Material[];
  colors: ClothingColor[];
  sources: AcquisitionChannel[];
  sizes: Size[];
}

export type WikiFilterValueMap = {
  categories: ClothingTab;
  styles: StyleTag;
  materials: Material;
  colors: ClothingColor;
  sources: AcquisitionChannel;
  sizes: Size;
};

export type WikiEntry =
  | { key: string; type: 'clothing'; item: WearableClothingItem }
  | { key: string; type: 'suit'; item: SuitItem }
  | { key: string; type: 'makeup'; item: MakeupItem };

export const WIKI_FILTER_DIMENSIONS: readonly WikiFilterDimension[] = [
  'categories',
  'styles',
  'materials',
  'colors',
  'sources',
  'sizes',
];

export function createEmptyWikiFilters(): WikiFilters {
  return { categories: [], styles: [], materials: [], colors: [], sources: [], sizes: [] };
}

/** 关键字匹配：名称或编号，忽略大小写包含匹配 */
export function matchesKeyword(name: string, id: string, keyword: string): boolean {
  const kw = keyword.trim().toLowerCase();
  if (kw === '') return true;
  return name.toLowerCase().includes(kw) || id.toLowerCase().includes(kw);
}

/** 套装关键字：套装名 / 编号 / 任一组件名（组件名去掉「发型：」这类前缀再比） */
export function matchesSuitKeyword(suit: SuitItem, keyword: string): boolean {
  if (matchesKeyword(suit.name, suit.id, keyword)) return true;
  const kw = keyword.trim().toLowerCase();
  if (kw === '') return true;
  return suit.components.some((name) => normalizeComponentName(name).toLowerCase().includes(kw));
}

/** 图鉴用的散件匹配：比工作区多「细分类别」「材质」「颜色」三个维度；规则同样是维度内 OR、跨维度 AND */
export function matchesWikiFilters(item: WearableClothingItem, filters: WikiFilters): boolean {
  const tab = item.category === 'accessory' ? 'accessory' : item.category;
  const categoryOk = filters.categories.length === 0 || filters.categories.includes(tab);
  const styleOk = filters.styles.length === 0 || item.styles.some((style) => filters.styles.includes(style));
  const materialOk =
    filters.materials.length === 0 || item.materials.some((material) => filters.materials.includes(material));
  const colorOk = filters.colors.length === 0 || item.colors.some((color) => filters.colors.includes(color));
  const sourceOk = filters.sources.length === 0 || filters.sources.includes(item.source);
  const sizeOk =
    filters.sizes.length === 0 || item.availableSizes.some((size) => filters.sizes.includes(size));
  return categoryOk && styleOk && materialOk && colorOk && sourceOk && sizeOk;
}

export const useWikiStore = defineStore('wiki', () => {
  const wardrobe = useWardrobeStore();

  const keyword = ref('');
  const kind = ref<WikiKindFilter>('all');
  const filters = ref<WikiFilters>(createEmptyWikiFilters());
  /** 拥有筛选（全部 / 已拥有 / 未拥有）：独立于工作区筛选，作用在散件、套装、妆发三类上 */
  const ownedFilter = ref<OwnedFilterMode>('all');

  /** 单品（散件 / 妆发）的拥有状态是否通过当前拥有筛选 */
  function matchesOwned(id: string): boolean {
    if (ownedFilter.value === 'all') return true;
    const owned = wardrobe.isOwned(id);
    return ownedFilter.value === 'owned' ? owned : !owned;
  }

  /** 套装的拥有状态：所有组件（含妆发）都拥有才算「已拥有」，部分拥有也计入「未拥有」 */
  function matchesSuitOwned(suit: SuitItem): boolean {
    if (ownedFilter.value === 'all') return true;
    const complete = wardrobe.suitOwnedInfo(suit).complete;
    return ownedFilter.value === 'owned' ? complete : !complete;
  }

  function toggleWikiFilterValue<D extends WikiFilterDimension>(dimension: D, value: WikiFilterValueMap[D]): void {
    const list = filters.value[dimension] as unknown as WikiFilterValueMap[D][];
    const index = list.indexOf(value);
    if (index === -1) {
      list.push(value);
    } else {
      list.splice(index, 1);
    }
  }

  /** 重置图鉴的全部条件（关键字 + tab + 六个维度） */
  function resetWikiFilters(): void {
    keyword.value = '';
    kind.value = 'all';
    filters.value = createEmptyWikiFilters();
    ownedFilter.value = 'all';
  }

  function setOwnedFilter(filter: OwnedFilterMode): void {
    ownedFilter.value = filter;
  }

  const hasClothingFilters = computed(() =>
    WIKI_FILTER_DIMENSIONS.some((dimension) => filters.value[dimension].length > 0),
  );

  const hasAnyCondition = computed(
    () =>
      hasClothingFilters.value ||
      keyword.value.trim() !== '' ||
      kind.value !== 'all' ||
      ownedFilter.value !== 'all',
  );

  /** 散件：可单独穿戴的服饰，接受六个散件维度筛选 */
  const matchedClothing = computed<readonly WearableClothingItem[]>(() =>
    wardrobe.allWearableClothing.filter(
      (item) =>
        matchesKeyword(item.name, item.id, keyword.value) &&
        matchesWikiFilters(item, filters.value) &&
        matchesOwned(item.id),
    ),
  );

  /** 套装：不是散件，不参与维度筛选，只按关键字（含组件名）过滤 */
  const matchedSuits = computed<readonly SuitItem[]>(() =>
    wardrobe.allSuits.filter(
      (suit) => matchesSuitKeyword(suit, keyword.value) && matchesSuitOwned(suit),
    ),
  );

  const matchedMakeup = computed<readonly MakeupItem[]>(() =>
    wardrobe.allMakeupItems.filter(
      (item) => matchesKeyword(item.name, item.id, keyword.value) && matchesOwned(item.id),
    ),
  );

  /**
   * 最终列表：
   * - tab = clothing：只列散件，应用六个散件维度；
   * - tab = suit：只列套装，只应用关键字；
   * - tab = makeup：只列妆发，只应用关键字（服饰维度与妆发无关，不参与）；
   * - tab = all：列散件 + 套装 + 妆发；一旦选了任何散件维度，套装与妆发因不具备这些属性而不出现。
   */
  const entries = computed<readonly WikiEntry[]>(() => {
    const result: WikiEntry[] = [];
    if (kind.value !== 'makeup' && kind.value !== 'suit') {
      for (const item of matchedClothing.value) {
        result.push({ key: `clothing:${item.id}`, type: 'clothing', item });
      }
    }
    if (kind.value === 'all' || kind.value === 'suit') {
      if (kind.value === 'suit' || !hasClothingFilters.value) {
        for (const suit of matchedSuits.value) {
          result.push({ key: `suit:${suit.id}`, type: 'suit', item: suit });
        }
        if (kind.value === 'all' && !hasClothingFilters.value) {
          for (const item of matchedMakeup.value) {
            result.push({ key: `makeup:${item.id}`, type: 'makeup', item });
          }
        }
      }
    }
    if (kind.value === 'makeup') {
      for (const item of matchedMakeup.value) {
        result.push({ key: `makeup:${item.id}`, type: 'makeup', item });
      }
    }
    return result;
  });

  const totalCount = computed(() => wardrobe.allClothing.length + wardrobe.allMakeupItems.length);

  return {
    keyword,
    kind,
    filters,
    ownedFilter,
    hasClothingFilters,
    hasAnyCondition,
    matchedClothing,
    matchedSuits,
    matchedMakeup,
    entries,
    totalCount,
    toggleWikiFilterValue,
    resetWikiFilters,
    setOwnedFilter,
  };
});
