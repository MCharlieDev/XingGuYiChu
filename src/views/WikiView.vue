<script setup lang="ts">
/**
 * 图鉴查询 /wiki：
 * - 只读浏览：搜索（名称/编号）+ 全部/散件/套装/妆发 四个入口 + 六个散件维度筛选（品类/风格/材质/颜色/获取途径/尺码）；
 * - 套装不是散件，不参与维度筛选（只按关键词，含组件名）；妆发同样只在「妆发」或未加筛选的「全部」里出现；
 * - 点卡片进入 /wiki/:id 详情页；图鉴里的筛选与工作区互不影响，也不会改动当前搭配；
 * - 筛选面板默认收起，保持页面像「搜索 + 卡片」那样简单；已选条件以可移除胶囊展示；
 * - 结果用窗口虚拟滚动（VirtualGrid）：不再分页，只渲染视口附近的行，筛选/搜索变化后回到结果开头。
 */
import { computed, onMounted, ref } from 'vue';
import SiteHeader from '../components/SiteHeader.vue';
import ItemTile from '../components/ItemTile.vue';
import VirtualGrid from '../components/VirtualGrid.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { useMediaQuery } from '../composables/useMediaQuery';
import {
  useWikiStore,
  WIKI_FILTER_DIMENSIONS,
  type WikiFilterDimension,
  type WikiKindFilter,
} from '../stores/wiki';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import type { OwnedFilterMode } from '../lib/ownedStorage';
import {
  ACQUISITION_CHANNEL_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  CLOTHING_TAB_ORDER,
  MATERIAL_LABEL,
  SIZE_LABEL,
  STYLE_LABEL,
  type AcquisitionChannel,
  type ClothingColor,
  type ClothingTab,
  type Material,
  type Size,
  type StyleTag,
} from '../types';

interface WikiOption {
  value: string;
  label: string;
  /** 仅「颜色」维度带色点 */
  dot?: string;
}

interface WikiGroup {
  dimension: WikiFilterDimension;
  label: string;
  options: WikiOption[];
}

interface ActiveChip {
  key: string;
  label: string;
  remove: () => void;
}

const wardrobe = useWardrobeStore();
const wiki = useWikiStore();
/** 手机两列时物品卡的实际行高；虚拟列表估算对齐实际行高，避免滚动后文档高度漂移 */
const narrowGrid = useMediaQuery('(max-width: 640px)');

const filtersOpen = ref(false);

/** 图鉴全量 730 条：首屏只渲染 48 张卡，底部「加载更多」增量追加 */
/** 把 LABEL 映射表转成选项数组（保持映射表的声明顺序） */
function toOptions<K extends string>(labels: Readonly<Record<K, string>>): { value: K; label: string }[] {
  return (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));
}

const colorOptions: WikiOption[] = toOptions(CLOTHING_COLOR_LABEL).map((option) => ({
  value: option.value,
  label: option.label,
  dot: CLOTHING_COLOR_HEX[option.value],
}));

const filterGroups: WikiGroup[] = [
  {
    dimension: 'categories',
    label: '品类',
    options: CLOTHING_TAB_ORDER.map((tab) => ({ value: tab, label: CLOTHING_CATEGORY_LABEL[tab] })),
  },
  { dimension: 'styles', label: '风格', options: toOptions(STYLE_LABEL) },
  { dimension: 'materials', label: '材质', options: toOptions(MATERIAL_LABEL) },
  { dimension: 'colors', label: '颜色', options: colorOptions },
  { dimension: 'sources', label: '获取途径', options: toOptions(ACQUISITION_CHANNEL_LABEL) },
  {
    dimension: 'sizes',
    label: '友邻尺码',
    options: toOptions(SIZE_LABEL).map((option) => ({ value: option.value, label: `${option.label} 码` })),
  },
];

/** 搜索框：v-model 计算属性直接读写 wiki.keyword */
const keywordModel = computed<string>({
  get: () => wiki.keyword,
  set: (value) => {
    wiki.keyword = value;
  },
});

const kindTabs = computed<{ key: WikiKindFilter; label: string; count: number }[]>(() => [
  { key: 'all', label: '全部', count: wiki.totalCount },
  { key: 'clothing', label: '散件', count: wardrobe.allWearableClothing.length },
  { key: 'suit', label: '套装', count: wardrobe.allSuits.length },
  { key: 'makeup', label: '妆发', count: wardrobe.allMakeupItems.length },
]);

/** 套装与妆发都没有散件的那些属性：只在「全部」「散件」入口里展示散件筛选 */
const showClothingFilters = computed(() => wiki.kind === 'all' || wiki.kind === 'clothing');

const activeFilterCount = computed(() =>
  WIKI_FILTER_DIMENSIONS.reduce((sum, dimension) => sum + wiki.filters[dimension].length, 0),
);

/** 通用分发：把字符串值收窄回对应的联合类型后调用 store 的泛型 action */
function toggleOption(dimension: WikiFilterDimension, value: string): void {
  switch (dimension) {
    case 'categories':
      wiki.toggleWikiFilterValue('categories', value as ClothingTab);
      break;
    case 'styles':
      wiki.toggleWikiFilterValue('styles', value as StyleTag);
      break;
    case 'materials':
      wiki.toggleWikiFilterValue('materials', value as Material);
      break;
    case 'colors':
      wiki.toggleWikiFilterValue('colors', value as ClothingColor);
      break;
    case 'sources':
      wiki.toggleWikiFilterValue('sources', value as AcquisitionChannel);
      break;
    case 'sizes':
      wiki.toggleWikiFilterValue('sizes', value as Size);
      break;
  }
}

function isOptionActive(dimension: WikiFilterDimension, value: string): boolean {
  return (wiki.filters[dimension] as readonly string[]).includes(value);
}

const activeChips = computed<ActiveChip[]>(() => {
  const chips: ActiveChip[] = [];
  if (showClothingFilters.value) {
    for (const group of filterGroups) {
      for (const option of group.options) {
        if (isOptionActive(group.dimension, option.value)) {
          chips.push({
            key: `${group.dimension}:${option.value}`,
            label: `${group.label}：${option.label}`,
            remove: () => toggleOption(group.dimension, option.value),
          });
        }
      }
    }
  }
  if (wiki.ownedFilter !== 'all') {
    chips.push({
      key: 'owned',
      label: wiki.ownedFilter === 'owned' ? '拥有：已拥有' : '拥有：未拥有',
      remove: () => wiki.setOwnedFilter('all'),
    });
  }
  return chips;
});

/** 拥有状态一行常驻（全部 / 已拥有 / 未拥有）：与类型页签、关键词、散件筛选同时生效 */
const ownedOptions = computed<{ value: OwnedFilterMode; label: string; count: number }[]>(() => [
  { value: 'all', label: '全部', count: wardrobe.ownableIdSet.size },
  { value: 'owned', label: '已拥有', count: wardrobe.ownedCount },
  { value: 'unowned', label: '未拥有', count: wardrobe.unownedCount },
]);

const resultCount = computed(() => wiki.entries.length);

const scopeLabel = computed(() => {
  if (wiki.kind === 'clothing') return '件散件';
  if (wiki.kind === 'suit') return '套套装';
  if (wiki.kind === 'makeup') return '款项发';
  return '条';
});

const emptyTitle = computed(() =>
  wiki.totalCount === 0
    ? '图鉴里还没有数据'
    : wiki.ownedFilter === 'owned' && wardrobe.ownedCount === 0
      ? '还没有已拥有的服饰'
      : wiki.ownedFilter === 'unowned' && wardrobe.unownedCount === 0
        ? '衣橱满员了'
        : '没有找到符合条件的条目',
);

const emptyText = computed(() =>
  wiki.totalCount === 0
    ? '导入服饰数据后，这里会自动列出全部条目。'
    : wiki.ownedFilter === 'owned' && wardrobe.ownedCount === 0
      ? '在散件卡片背面点「标记已拥有」，或在详情页标记，就能在这里看到。'
      : wiki.ownedFilter === 'unowned' && wardrobe.unownedCount === 0
        ? '633 件散件全部拥有，衣橱满员了。'
        : '换个关键词，或者把筛选条件放宽一点试试。',
);

/** 全部 tab 下选了服饰维度时，提示妆发为何消失 */
const makeupHiddenHint = computed(
  () =>
    wiki.kind === 'all' &&
    wiki.hasClothingFilters &&
    (wardrobe.allMakeupItems.length > 0 || wardrobe.allSuits.length > 0),
);

function setKind(kind: WikiKindFilter): void {
  wiki.kind = kind;
  if (kind === 'makeup' || kind === 'suit') filtersOpen.value = false;
}

function clearKeyword(): void {
  wiki.keyword = '';
}

function resetAll(): void {
  wiki.resetWikiFilters();
  filtersOpen.value = false;
}

onMounted(() => {
  if (wardrobe.status === 'idle') void wardrobe.loadWardrobe();
});
</script>

<template>
  <div class="wiki-page">
    <SiteHeader />

    <main class="wiki">
      <!-- 页头：标题 + 收录统计 -->
      <header class="wiki__hero">
        <div class="wiki__titles">
          <p class="wiki__eyebrow">ENCYCLOPEDIA</p>
          <h1 class="wiki__title">图鉴查询</h1>
          <p class="wiki__lead">查颜色、材质、风格和获取途径，看看妆发有哪些可选色号。</p>
        </div>
        <div v-if="wardrobe.isReady" class="wiki__stats card">
          <p class="wiki__stats-main">
            <strong>{{ wiki.totalCount }}</strong>
            <span>条已收录</span>
          </p>
          <p class="wiki__stats-sub">
            散件 {{ wardrobe.allWearableClothing.length }} · 套装 {{ wardrobe.allSuits.length }} · 妆发
            {{ wardrobe.allMakeupItems.length }}
          </p>
        </div>
      </header>

      <!-- 加载中 -->
      <div
        v-if="wardrobe.status === 'loading' || wardrobe.status === 'idle'"
        class="wiki__state card"
        role="status"
        aria-live="polite"
      >
        <span class="spinner" aria-hidden="true"></span>
        <p class="wiki__state-title">正在翻开图鉴…</p>
        <p class="wiki__state-text">条目和色盘马上就来。</p>
      </div>

      <!-- 加载失败 -->
      <div v-else-if="wardrobe.status === 'error'" class="wiki__state card" role="alert">
        <p class="wiki__state-title">图鉴加载失败</p>
        <p class="wiki__state-text">{{ wardrobe.error ?? '请检查网络后再试一次。' }}</p>
        <button type="button" class="btn btn-soft wiki__retry" @click="wardrobe.loadWardrobe()">重新加载</button>
      </div>

      <template v-else>
        <!-- 搜索框 -->
        <label class="wiki__search">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="keywordModel"
            class="wiki__search-input"
            type="search"
            aria-label="搜索图鉴条目"
            placeholder="搜索名称或编号，如 top-001"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
          />
          <button
            v-if="keywordModel !== ''"
            type="button"
            class="wiki__search-clear"
            aria-label="清空搜索"
            @click="clearKeyword"
          >
            <svg viewBox="0 0 20 20" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15" />
            </svg>
          </button>
        </label>

        <!-- 入口 tab + 筛选开关 + 结果数 -->
        <div class="wiki__toolbar">
          <div class="seg" role="group" aria-label="条目类型">
            <button
              v-for="tab in kindTabs"
              :key="tab.key"
              type="button"
              class="seg__btn"
              :class="{ 'is-active': wiki.kind === tab.key }"
              :aria-pressed="wiki.kind === tab.key"
              @click="setKind(tab.key)"
            >
              {{ tab.label }}
              <span class="seg__count">{{ tab.count }}</span>
            </button>
          </div>

          <div class="wiki__toolbar-right">
            <button
              v-if="showClothingFilters"
              type="button"
              class="wiki__filter-toggle"
              :class="{ 'is-open': filtersOpen }"
              :aria-expanded="filtersOpen"
              aria-controls="wiki-filter-panel"
              @click="filtersOpen = !filtersOpen"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
                <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                <circle cx="16" cy="7" r="2" />
                <circle cx="8" cy="17" r="2" />
              </svg>
              筛选条件
              <span v-if="activeFilterCount > 0" class="badge">{{ activeFilterCount }}</span>
              <svg
                class="wiki__filter-caret"
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                stroke-width="2.3"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            <p class="wiki__count" aria-live="polite">
              <template v-if="wiki.hasAnyCondition">
                找到 <strong>{{ resultCount }}</strong> {{ scopeLabel }}
              </template>
              <template v-else>
                全部 <strong>{{ resultCount }}</strong> {{ scopeLabel }}
              </template>
            </p>

            <button v-if="wiki.hasAnyCondition" type="button" class="wiki__reset" @click="resetAll">重置全部</button>
          </div>
        </div>

        <div class="wiki__owned-row" role="group" aria-label="按拥有状态筛选">
          <span class="wiki__owned-label">拥有</span>
          <button
            v-for="option in ownedOptions"
            :key="option.value"
            type="button"
            class="wiki__owned-btn"
            :class="{ 'is-active': wiki.ownedFilter === option.value }"
            :aria-pressed="wiki.ownedFilter === option.value"
            @click="wiki.setOwnedFilter(option.value)"
          >
            {{ option.label }}
            <span class="wiki__owned-count">{{ option.count }}</span>
          </button>
          <span v-if="wiki.ownedFilter === 'owned' && wardrobe.ownedCount === 0" class="wiki__owned-hint">
            还没有已拥有的服饰，点卡片翻面就能标记。
          </span>
          <span v-else-if="wiki.ownedFilter === 'unowned' && wardrobe.unownedCount === 0" class="wiki__owned-hint">
            633 件散件全部拥有，衣橱满员了。
          </span>
        </div>

        <!-- 已选条件胶囊 -->
        <ul v-if="activeChips.length > 0" class="chips" aria-label="当前图鉴筛选条件">
          <li v-for="chip in activeChips" :key="chip.key">
            <button
              type="button"
              class="chip"
              :aria-label="`移除筛选条件：${chip.label}`"
              @click="chip.remove()"
            >
              <span>{{ chip.label }}</span>
              <svg viewBox="0 0 20 20" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
                <path d="M5 5l10 10M15 5 5 15" />
              </svg>
            </button>
          </li>
        </ul>

        <p v-if="makeupHiddenHint" class="wiki__note">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 11v5M12 7.8v.2" />
          </svg>
          已选散件筛选时，套装与妆发不会出现在结果里；切到「套装」或「妆发」入口可单独查找。
        </p>
        <p v-else-if="wiki.kind === 'suit'" class="wiki__note">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 11v5M12 7.8v.2" />
          </svg>
          套装由多件散件组成，不参与材质 / 颜色等散件筛选；可按套装名、编号或组件名查找。
        </p>
        <p v-else-if="wiki.kind === 'makeup'" class="wiki__note">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 11v5M12 7.8v.2" />
          </svg>
          妆发只按关键词查找；可选颜色属于妆发自身，不参与服饰筛选。
        </p>

        <!-- 筛选面板（可收起） -->
        <section
          v-if="showClothingFilters && filtersOpen"
          id="wiki-filter-panel"
          class="wiki-filters card"
          aria-label="筛选散件"
        >
          <header class="wiki-filters__head">
            <div>
              <h2 class="wiki-filters__title">筛选散件</h2>
              <p class="wiki-filters__hint">同一组内多选为「或」，不同组之间为「且」。</p>
            </div>
            <button type="button" class="wiki-filters__close" @click="filtersOpen = false">收起</button>
          </header>

          <div
            v-for="group in filterGroups"
            :key="group.dimension"
            class="group"
            role="group"
            :aria-label="group.label"
          >
            <span class="group__label">{{ group.label }}</span>
            <div class="group__opts">
              <button
                v-for="option in group.options"
                :key="option.value"
                type="button"
                class="opt"
                :class="{ 'is-active': isOptionActive(group.dimension, option.value) }"
                :aria-pressed="isOptionActive(group.dimension, option.value)"
                @click="toggleOption(group.dimension, option.value)"
              >
                <i v-if="option.dot" class="opt__dot" :style="{ background: option.dot }" aria-hidden="true"></i>
                {{ option.label }}
              </button>
            </div>
          </div>
        </section>

        <!-- 结果：窗口虚拟滚动，不再分页 -->
        <div v-if="wiki.entries.length > 0" class="wiki-results" aria-label="图鉴条目">
          <VirtualGrid
            :items="wiki.entries"
            :min-column-width="168"
            :gap="16"
            :row-gap="24"
            :estimate-size="narrowGrid ? 239 : 225"
          >
            <template #default="{ item }">
              <ItemTile :item="item.item" />
            </template>
          </VirtualGrid>
        </div>

        <div v-else class="wiki__empty card">
          <span class="wiki__empty-art" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5M8.5 11h5" />
            </svg>
          </span>
          <p class="wiki__empty-title">{{ emptyTitle }}</p>
          <p class="wiki__empty-text">{{ emptyText }}</p>
          <button v-if="wiki.hasAnyCondition" type="button" class="btn btn-soft wiki__empty-btn" @click="resetAll">
            清空图鉴条件
          </button>
        </div>

        <p class="wiki__footnote">图鉴是只读查询，筛选不会改动你的当前搭配。</p>
      </template>
    </main>
  </div>
</template>

<style scoped>
.wiki-page {
  min-height: 100dvh;
  background-color: var(--bg);
}

.wiki {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: clamp(20px, 2.8vw, 34px) calc(clamp(16px, 2.8vw, 32px) + var(--safe-right))
    calc(56px + var(--safe-bottom)) calc(clamp(16px, 2.8vw, 32px) + var(--safe-left));
}

/* ---------- 页头 ---------- */
.wiki__hero {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 24px;
  margin-bottom: clamp(14px, 1.8vw, 20px);
}

.wiki__eyebrow {
  margin-bottom: 5px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.24em;
  color: var(--muted);
}

.wiki__title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(28px, 3.2vw, 40px);
  line-height: 1.18;
  letter-spacing: 0.05em;
  color: var(--ink);
}

.wiki__lead {
  margin-top: 7px;
  font-size: 13px;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.wiki__stats {
  flex: none;
  padding: 12px 18px 11px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--card);
  box-shadow: var(--shadow-xs);
}

.wiki__stats-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: var(--ink-soft);
  font-size: 12px;
}

.wiki__stats-main strong {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 26px;
  line-height: 1;
  color: var(--ink);
}

.wiki__stats-sub {
  margin-top: 5px;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.02em;
}

/* ---------- 搜索 ---------- */
.wiki__search {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 760px;
  height: 54px;
  padding: 0 12px 0 20px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-card);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.wiki__search:focus-within {
  border-color: var(--primary);
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent),
    var(--shadow-card);
}

.wiki__search > svg {
  flex: none;
  color: var(--muted);
}

.wiki__search-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--ink);
  font-size: 14px;
}

.wiki__search-input:focus-visible {
  outline: none;
}

.wiki__search-input::placeholder {
  color: var(--muted);
}

.wiki__search-input::-webkit-search-cancel-button {
  display: none;
}

.wiki__search-clear {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--muted);
}

.wiki__search-clear:hover {
  color: var(--ink);
}

/* ---------- 工具栏 ---------- */
.wiki__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  margin-top: 14px;
}

.seg {
  display: inline-flex;
  gap: 2px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--surface-2);
}

.seg__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 16px;
  border-radius: var(--r-pill);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease;
}

.seg__btn:hover {
  color: var(--ink);
}

.seg__btn.is-active {
  background: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-xs);
}

.seg__count {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  opacity: 0.62;
}

.seg__btn.is-active .seg__count {
  color: var(--primary);
  opacity: 1;
}

.wiki__toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.wiki__filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 14px 0 16px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.wiki__filter-toggle:hover,
.wiki__filter-toggle.is-open {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-card);
}

.wiki__filter-caret {
  margin-left: 1px;
  color: var(--muted);
  transition: transform 0.2s var(--ease-out);
}

.wiki__filter-toggle.is-open .wiki__filter-caret {
  transform: rotate(180deg);
}

.badge {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: var(--r-pill);
  background: var(--primary);
  color: var(--on-primary);
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
}

.wiki__count {
  font-size: 13px;
  color: var(--muted);
  letter-spacing: 0.01em;
}

.wiki__count strong {
  margin: 0 2px;
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}

.wiki__reset {
  padding: 4px 2px;
  font-size: 13px;
  font-weight: 600;
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ---------- 拥有状态常驻行 ---------- */
.wiki__owned-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
}

.wiki__owned-label {
  margin-right: 2px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--muted);
}

.wiki__owned-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--bg-elevated);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.wiki__owned-btn:hover {
  border-color: var(--line-strong);
}

.wiki__owned-btn.is-active {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
  font-weight: 600;
}

.wiki__owned-count {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  opacity: 0.65;
}

.wiki__owned-btn.is-active .wiki__owned-count {
  opacity: 0.9;
}

.wiki__owned-hint {
  flex-basis: 100%;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

/* ---------- 胶囊 ---------- */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px 0 12px;
  border-radius: var(--r-pill);
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  transition: background-color 0.18s ease;
}

.chip:hover {
  background: color-mix(in srgb, var(--primary) 24%, var(--primary-soft));
}

.wiki__note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 12px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.wiki__note svg {
  flex: none;
  margin-top: 3px;
}

/* ---------- 筛选面板 ---------- */
.wiki-filters {
  margin-top: 14px;
  padding: 16px 18px 18px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--card);
  box-shadow: var(--shadow-xs);
}

.wiki-filters__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.wiki-filters__title {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.wiki-filters__hint {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
}

.wiki-filters__close {
  flex: none;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
}

.wiki-filters__close:hover {
  color: var(--ink);
}

.group {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0;
  padding: 10px 0 2px;
  border-top: 1px dashed var(--line);
}

.group:first-of-type {
  border-top: 0;
}

.group:not(:first-of-type) {
  margin-top: 8px;
}

.group__label {
  flex: 0 0 74px;
  width: 74px;
  padding-top: 7px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
}

.group__opts {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.opt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--bg-elevated);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.opt:hover {
  border-color: var(--line-strong);
}

.opt.is-active {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
  font-weight: 600;
}

.opt__dot {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--line-strong);
}

/* ---------- 结果区（窗口虚拟滚动） ---------- */
.wiki-results {
  margin-top: 18px;
}

.wiki__footnote {
  margin-top: 26px;
  text-align: center;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.02em;
}

/* ---------- 加载 / 错误 / 空态 ---------- */
.wiki__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 320px;
  padding: 40px 24px;
  text-align: center;
  border: 1px solid var(--line);
  border-radius: var(--r-xl);
  background: var(--card);
}

.wiki__state-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.wiki__state-text {
  max-width: 380px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.wiki__retry {
  height: 40px;
  margin-top: 8px;
  padding: 0 22px;
  font-size: 13px;
}

.spinner {
  width: 30px;
  height: 30px;
  margin-bottom: 6px;
  border: 3px solid var(--surface-3);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.wiki__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
  padding: 48px 24px;
  text-align: center;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-xl);
  background: var(--card);
}

.wiki__empty-art {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 6px;
  border-radius: 22px;
  background: var(--tint-lake-bg);
  color: var(--tint-lake-ink);
}

.wiki__empty-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.wiki__empty-text {
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.wiki__empty-btn {
  height: 40px;
  margin-top: 8px;
  padding: 0 20px;
  font-size: 13px;
}

/* ---------- 响应式 ---------- */
@media (max-width: 720px) {
  .group {
    flex-direction: column;
    gap: 4px;
  }

  .group__label {
    flex: none;
    width: auto;
    padding-top: 0;
  }
}

@media (max-width: 600px) {
  .wiki__stats {
    display: none;
  }

  .seg {
    width: 100%;
  }

  .seg__btn {
    flex: 1 1 0;
    justify-content: center;
    padding: 0 10px;
  }

  .wiki__toolbar-right {
    width: 100%;
    justify-content: space-between;
  }

  .wiki__count {
    margin-right: auto;
  }

  .wiki__search {
    height: 50px;
    padding-left: 16px;
  }

  .wiki-filters {
    padding: 14px 14px 16px;
  }
}

/* 手机/窄屏：分段按钮/筛选按钮的视觉高度回到 V1.7，热区用透明伪元素补到 44px */
@media (max-width: 859px) {
  .seg__btn {
    position: relative;
    height: 36px;
  }

  .seg__btn::after {
    content: '';
    position: absolute;
    inset: -4px -2px;
    border-radius: 999px;
  }

  .wiki__filter-toggle {
    position: relative;
    height: 40px;
  }

  .wiki__filter-toggle::after {
    content: '';
    position: absolute;
    inset: -3px -6px;
    border-radius: 999px;
  }
}
</style>
