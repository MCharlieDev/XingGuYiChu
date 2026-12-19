/**
 * 图鉴查询状态（只读浏览）：关键字、入口 tab（全部 / 服饰 / 妆发）与六个服饰维度筛选。
 * 与搭配 store 分开：图鉴里的筛选不会影响工作区的筛选，也不会改动搭配。
 * 这里的状态不持久化，刷新后回到默认。
 */
import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useWardrobeStore } from './wardrobe';
import type {
  AcquisitionChannel,
  ClothingCategory,
  ClothingColor,
  ClothingItem,
  MakeupItem,
  Material,
  Size,
  StyleTag,
} from '../types';

export type WikiKindFilter = 'all' | 'clothing' | 'makeup';

export type WikiFilterDimension = 'categories' | 'styles' | 'materials' | 'colors' | 'sources' | 'sizes';

export interface WikiFilters {
  categories: ClothingCategory[];
  styles: StyleTag[];
  materials: Material[];
  colors: ClothingColor[];
  sources: AcquisitionChannel[];
  sizes: Size[];
}

export type WikiFilterValueMap = {
  categories: ClothingCategory;
  styles: StyleTag;
  materials: Material;
  colors: ClothingColor;
  sources: AcquisitionChannel;
  sizes: Size;
};

export type WikiEntry =
  | { key: string; type: 'clothing'; item: ClothingItem }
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

/** 关键字匹配：服饰 / 妆发都按「名称」或「编号」忽略大小写包含匹配 */
export function matchesKeyword(name: string, id: string, keyword: string): boolean {
  const kw = keyword.trim().toLowerCase();
  if (kw === '') return true;
  return name.toLowerCase().includes(kw) || id.toLowerCase().includes(kw);
}

/** 图鉴用的服饰匹配：比工作区多「材质」「颜色」两个维度；规则同样是维度内 OR、跨维度 AND */
export function matchesWikiFilters(item: ClothingItem, filters: WikiFilters): boolean {
  const categoryOk = filters.categories.length === 0 || filters.categories.includes(item.category);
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
  }

  const hasClothingFilters = computed(() =>
    WIKI_FILTER_DIMENSIONS.some((dimension) => filters.value[dimension].length > 0),
  );

  const hasAnyCondition = computed(
    () => hasClothingFilters.value || keyword.value.trim() !== '' || kind.value !== 'all',
  );

  const matchedClothing = computed<readonly ClothingItem[]>(() =>
    wardrobe.allClothing.filter(
      (item) =>
        matchesKeyword(item.name, item.id, keyword.value) && matchesWikiFilters(item, filters.value),
    ),
  );

  const matchedMakeup = computed<readonly MakeupItem[]>(() =>
    wardrobe.allMakeupItems.filter((item) => matchesKeyword(item.name, item.id, keyword.value)),
  );

  /**
   * 最终列表：
   * - tab = clothing：只列服饰，应用六个服饰维度；
   * - tab = makeup：只列妆发，只应用关键字（服饰维度与妆发无关，不参与）；
   * - tab = all：列服饰 + 妆发；一旦选了任何服饰维度，妆发因不具备这些属性而不出现。
   */
  const entries = computed<readonly WikiEntry[]>(() => {
    const result: WikiEntry[] = [];
    if (kind.value !== 'makeup') {
      for (const item of matchedClothing.value) {
        result.push({ key: `clothing:${item.id}`, type: 'clothing', item });
      }
    }
    if (kind.value !== 'clothing' && (kind.value === 'makeup' || !hasClothingFilters.value)) {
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
    hasClothingFilters,
    hasAnyCondition,
    matchedClothing,
    matchedMakeup,
    entries,
    totalCount,
    toggleWikiFilterValue,
    resetWikiFilters,
  };
});
