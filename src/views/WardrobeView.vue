<script setup lang="ts">
/**
 * 搭配工作区 /wardrobe：
 * - 桌面（≥1100px）：左侧筛选栏 + 中间搜索/筛选条件/物品网格 + 右侧当前搭配；
 * - 平板（860–1099px）：筛选收进底部抽屉，其余两栏保留；
 * - 手机（<860px）：单列网格 + 底部「我的搭配」dock，点开底部抽屉看搭配、换妆发颜色、生成/清空。
 * 已选服饰、槽位、妆发颜色由 wardrobe store 持久化到 localStorage；本页不提供「取消全部选择」以外的清空入口，
 * 清空只能通过带确认弹窗的「清空搭配」按钮完成。
 */
import { computed, onMounted, ref, watch } from 'vue';
import SiteHeader from '../components/SiteHeader.vue';
import FilterPanel from '../components/FilterPanel.vue';
import ClothingCard from '../components/ClothingCard.vue';
import OutfitPanel from '../components/OutfitPanel.vue';
import ShareCodeDialog from '../components/ShareCodeDialog.vue';
import ModalDialog from '../components/ModalDialog.vue';
import { getClothingSlot, useWardrobeStore } from '../stores/wardrobe';
import { useMediaQuery } from '../composables/useMediaQuery';
import { useToast } from '../composables/useToast';
import {
  ACQUISITION_CHANNEL_LABEL,
  CLOTHING_CATEGORY_LABEL,
  MAKEUP_KINDS,
  SIZE_LABEL,
  STYLE_LABEL,
  type ClothingItem,
} from '../types';

interface ActiveChip {
  key: string;
  label: string;
  remove: () => void;
}

const store = useWardrobeStore();
const toast = useToast();

/** 宽屏时筛选栏常驻左侧；窄屏时改用底部抽屉 */
const isWide = useMediaQuery('(min-width: 1100px)');

const filterOpen = ref(false);
const sheetOpen = ref(false);
const shareOpen = ref(false);
const clearOpen = ref(false);

/** 全量数据有 670 件服饰：首屏只渲染 48 张卡，底部「加载更多」增量追加，避免一次铺开 670 个 DOM 节点 */
const PAGE_SIZE = 48;
const visibleCount = ref(PAGE_SIZE);
const visibleClothing = computed(() => store.filteredClothing.slice(0, visibleCount.value));
const remainingCount = computed(() => Math.max(0, store.filteredClothing.length - visibleCount.value));

/** 过滤条件 / 关键词 / 数据变化后，回到第一页 */
watch(
  () => store.filteredClothing,
  () => {
    visibleCount.value = PAGE_SIZE;
  },
);

function showMoreClothing(): void {
  visibleCount.value += PAGE_SIZE;
}

/** 搜索框：v-model 计算属性直接读写 store.keyword */
const keywordModel = computed<string>({
  get: () => store.keyword,
  set: (value) => store.setKeyword(value),
});

/** 左侧筛选器里已激活的条件数（不含搜索关键词） */
const filterCount = computed(
  () =>
    store.filters.categories.length +
    store.filters.styles.length +
    store.filters.sources.length +
    store.filters.sizes.length,
);

/** 当前全部生效条件（搜索 + 四维筛选），展示为可逐个移除的胶囊 */
const activeChips = computed<ActiveChip[]>(() => {
  const chips: ActiveChip[] = [];
  const keyword = store.keyword.trim();
  if (keyword !== '') {
    chips.push({ key: 'keyword', label: `搜索：${keyword}`, remove: () => store.setKeyword('') });
  }
  for (const value of store.filters.categories) {
    chips.push({
      key: `category:${value}`,
      label: CLOTHING_CATEGORY_LABEL[value],
      remove: () => store.toggleFilterValue('categories', value),
    });
  }
  for (const value of store.filters.styles) {
    chips.push({
      key: `style:${value}`,
      label: STYLE_LABEL[value],
      remove: () => store.toggleFilterValue('styles', value),
    });
  }
  for (const value of store.filters.sources) {
    chips.push({
      key: `source:${value}`,
      label: ACQUISITION_CHANNEL_LABEL[value],
      remove: () => store.toggleFilterValue('sources', value),
    });
  }
  for (const value of store.filters.sizes) {
    chips.push({
      key: `size:${value}`,
      label: `${SIZE_LABEL[value]}能穿`,
      remove: () => store.toggleFilterValue('sizes', value),
    });
  }
  return chips;
});

/** 妆发已选项数（头发 / 眉毛 / 眼睛各算一项） */
const makeupCount = computed(
  () => MAKEUP_KINDS.filter((kind) => store.makeupSelection[kind] !== null).length,
);

/** 已选总项数：服饰件数 + 妆发项数 */
const selectedCount = computed(() => store.selectedClothingIds.length + makeupCount.value);

/** 手机 dock 副标题 */
const selectedSummary = computed(() => {
  if (selectedCount.value === 0) return '还没有选择，点开挑一挑';
  const parts = [`已选 ${store.selectedClothingIds.length} 件服饰`];
  if (makeupCount.value > 0) parts.push(`${makeupCount.value} 项妆发`);
  return parts.join(' · ');
});

const emptyTitle = computed(() =>
  store.allClothing.length === 0 ? '衣橱里还没有服饰数据' : '没有符合条件的服饰',
);

const emptyText = computed(() =>
  store.allClothing.length === 0
    ? '导入一份服饰数据后，就能在这里开始搭配了。'
    : '换个关键词，或者把筛选条件放宽一点试试。',
);

function isSelected(item: ClothingItem): boolean {
  return store.selectedClothing[getClothingSlot(item)] === item.id;
}

/** 点击卡片：已选则取消，未选则选中（store 会自动处理槽位互斥） */
function onCardActivate(item: ClothingItem): void {
  store.toggleClothing(item.id);
}

/** 打开分享码弹窗：先收起手机上的抽屉，避免两个弹层叠在一起 */
function openShare(): void {
  filterOpen.value = false;
  sheetOpen.value = false;
  shareOpen.value = true;
}

/** 打开清空确认：同样先收起手机抽屉 */
function openClear(): void {
  filterOpen.value = false;
  sheetOpen.value = false;
  clearOpen.value = true;
}

/** 确认清空：只清搭配（服饰 + 妆发 + 存档），筛选条件、主题、图鉴状态都不动 */
function confirmClear(): void {
  store.clearOutfit();
  clearOpen.value = false;
  toast.success('已清空当前搭配');
}

watch(isWide, (wide) => {
  if (wide) filterOpen.value = false;
});

onMounted(() => {
  // 直接访问 /#/wardrobe 时，App 的 onMounted 尚未执行；这里兜底触发一次加载（幂等）
  if (store.status === 'idle') void store.loadWardrobe();
});
</script>

<template>
  <div class="wardrobe-page">
    <SiteHeader />

    <main class="workspace">
      <div class="workspace__head">
        <div class="workspace__titles">
          <p class="workspace__eyebrow">WARDROBE</p>
          <h1 class="workspace__title">搭配工作区</h1>
          <p class="workspace__lead">挑服饰、换妆发颜色，然后生成你的搭配码。</p>
        </div>

        <label class="search" :class="{ 'is-disabled': !store.isReady }">
          <span class="sr-only">搜索服饰</span>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="keywordModel"
            class="search__input"
            type="search"
            placeholder="搜索服饰名称或 ID"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            :disabled="!store.isReady"
          />
          <button
            v-if="keywordModel !== ''"
            type="button"
            class="search__clear"
            aria-label="清空搜索"
            @click="store.setKeyword('')"
          >
            <svg viewBox="0 0 20 20" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15" />
            </svg>
          </button>
        </label>
      </div>

      <!-- 加载中 -->
      <div
        v-if="store.status === 'loading' || store.status === 'idle'"
        class="workspace__state card"
        role="status"
        aria-live="polite"
      >
        <span class="spinner" aria-hidden="true"></span>
        <p class="workspace__state-title">正在打开衣橱…</p>
        <p class="workspace__state-text">服饰和色盘马上就来。</p>
      </div>

      <!-- 加载失败 -->
      <div v-else-if="store.status === 'error'" class="workspace__state card" role="alert">
        <span class="workspace__state-art" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3.5 21 19H3L12 3.5Z" />
            <path d="M12 9.5v4.5M12 16.6v.2" />
          </svg>
        </span>
        <p class="workspace__state-title">衣橱打不开了</p>
        <p class="workspace__state-text">{{ store.error ?? '请检查网络后再试一次。' }}</p>
        <button type="button" class="btn btn-soft workspace__retry" @click="store.loadWardrobe()">重新加载</button>
      </div>

      <!-- 数据就绪 -->
      <div v-else class="workspace__layout">
        <aside class="workspace__side card" aria-label="筛选">
          <FilterPanel />
        </aside>

        <section class="workspace__main" aria-label="服饰列表">
          <div class="workspace__summary">
            <div class="workspace__count-line">
              <button type="button" class="workspace__filter-trigger" @click="filterOpen = true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
                  <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                  <circle cx="16" cy="7" r="2" />
                  <circle cx="8" cy="17" r="2" />
                </svg>
                筛选
                <span v-if="filterCount > 0" class="badge">{{ filterCount }}</span>
              </button>

              <p class="workspace__count" aria-live="polite">
                <template v-if="store.hasActiveFilters">
                  找到 <strong>{{ store.filteredClothing.length }}</strong> 件
                  <span class="workspace__count-total">/ 共 {{ store.allClothing.length }} 件</span>
                </template>
                <template v-else>
                  全部 <strong>{{ store.allClothing.length }}</strong> 件服饰
                </template>
              </p>
            </div>
            <button
              v-if="store.hasActiveFilters"
              type="button"
              class="workspace__reset"
              @click="store.resetFilters()"
            >重置全部</button>
          </div>

          <ul v-if="activeChips.length > 0" class="chips" aria-label="当前筛选条件">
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

          <div v-if="store.filteredClothing.length > 0" class="item-grid">
            <ClothingCard
              v-for="item in visibleClothing"
              :key="item.id"
              :item="item"
              :selected="isSelected(item)"
              @activate="onCardActivate(item)"
            />
          </div>

          <div v-if="remainingCount > 0" class="load-more">
            <button type="button" class="btn btn-soft load-more__btn" @click="showMoreClothing">
              加载更多（还有 {{ remainingCount }} 件）
            </button>
            <span class="load-more__meta">已显示 {{ visibleClothing.length }} / {{ store.filteredClothing.length }} 件</span>
          </div>

          <div v-else class="workspace__empty card">
            <span class="workspace__empty-art" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
                <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
              </svg>
            </span>
            <p class="workspace__empty-title">{{ emptyTitle }}</p>
            <p class="workspace__empty-text">{{ emptyText }}</p>
            <button
              v-if="store.hasActiveFilters"
              type="button"
              class="btn btn-soft workspace__empty-btn"
              @click="store.resetFilters()"
            >清空筛选条件</button>
          </div>
        </section>

        <aside class="workspace__outfit card" aria-label="当前搭配">
          <OutfitPanel @generate="openShare" @clear="openClear" />
        </aside>
      </div>
    </main>

    <!-- 手机底部操作栏：只在窄屏显示（CSS 控制），数据就绪后出现 -->
    <div v-if="store.isReady" class="dock" role="region" aria-label="搭配操作栏">
      <button type="button" class="dock__main" @click="sheetOpen = true">
        <span class="dock__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
            <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
          </svg>
        </span>
        <span class="dock__text">
          <strong>我的搭配</strong>
          <small>{{ selectedSummary }}</small>
        </span>
        <span class="dock__badge" :class="{ 'is-empty': selectedCount === 0 }">
          {{ selectedCount === 0 ? '空' : selectedCount }}
        </span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
    </div>

    <!-- 筛选抽屉（窄屏） -->
    <ModalDialog v-if="filterOpen" title="筛选服饰" sheet @close="filterOpen = false">
      <FilterPanel hide-head />
      <template #footer>
        <button
          type="button"
          class="btn btn-quiet filter-foot__reset"
          :disabled="!store.hasActiveFilters"
          @click="store.resetFilters()"
        >重置</button>
        <button
          type="button"
          class="btn btn-primary filter-foot__done"
          data-autofocus
          @click="filterOpen = false"
        >查看 {{ store.filteredClothing.length }} 件结果</button>
      </template>
    </ModalDialog>

    <!-- 手机搭配抽屉 -->
    <ModalDialog v-if="sheetOpen" title="当前搭配" sheet @close="sheetOpen = false">
      <OutfitPanel in-sheet @generate="openShare" @clear="openClear" />
    </ModalDialog>

    <!-- 分享码 -->
    <ShareCodeDialog v-if="shareOpen" @close="shareOpen = false" />

    <!-- 清空确认 -->
    <ModalDialog v-if="clearOpen" title="清空当前搭配？" @close="clearOpen = false">
      <div class="confirm">
        <p>
          将移除已选的 <strong>{{ store.selectedClothingIds.length }}</strong> 件服饰，并重置已选的妆发与颜色。
        </p>
        <p>清空后无法恢复；筛选条件、主题和图鉴不受影响。</p>
      </div>
      <template #footer>
        <button type="button" class="btn btn-quiet confirm__cancel" data-autofocus @click="clearOpen = false">取消</button>
        <button type="button" class="btn btn-danger confirm__ok" @click="confirmClear">确认清空</button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.wardrobe-page {
  min-height: 100dvh;
  background-color: var(--bg);
}

.workspace {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: clamp(18px, 2.4vw, 28px) calc(clamp(16px, 2.8vw, 32px) + var(--safe-right))
    calc(48px + var(--safe-bottom)) calc(clamp(16px, 2.8vw, 32px) + var(--safe-left));
}

/* ---------- 页头 ---------- */
.workspace__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 20px;
  margin-bottom: clamp(16px, 2vw, 22px);
}

.workspace__eyebrow {
  margin-bottom: 5px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.24em;
  color: var(--muted);
}

.workspace__title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(26px, 2.8vw, 34px);
  line-height: 1.2;
  letter-spacing: 0.05em;
  color: var(--ink);
}

.workspace__lead {
  margin-top: 6px;
  font-size: 13px;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.search {
  position: relative;
  display: flex;
  flex: 0 1 320px;
  align-items: center;
  gap: 8px;
  width: min(100%, 320px);
  height: 46px;
  padding: 0 12px 0 16px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.search:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent);
}

.search.is-disabled {
  opacity: 0.55;
}

.search > svg {
  flex: none;
  color: var(--muted);
}

.search__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--ink);
  font-size: 13.5px;
}

.search__input:focus-visible {
  outline: none;
}

.search__input::placeholder {
  color: var(--muted);
}

.search__input::-webkit-search-cancel-button {
  display: none;
}

.search__clear {
  display: grid;
  place-items: center;
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--muted);
}

.search__clear:hover {
  color: var(--ink);
}

/* ---------- 三栏布局 ---------- */
.workspace__layout {
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr) 308px;
  gap: clamp(16px, 1.8vw, 24px);
  align-items: start;
}

.workspace__side {
  position: sticky;
  top: calc(var(--header-total) + 16px);
  padding: 16px 15px 18px;
}

.workspace__outfit {
  position: sticky;
  top: calc(var(--header-total) + 16px);
  padding: 17px 15px 16px;
}

.workspace__main {
  min-width: 0;
}

/* ---------- 结果概览 ---------- */
.workspace__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 36px;
  margin-bottom: 10px;
}

.workspace__count-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.workspace__count {
  font-size: 13px;
  color: var(--muted);
  letter-spacing: 0.01em;
}

.workspace__count strong {
  margin: 0 2px;
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}

.workspace__count-total {
  opacity: 0.78;
}

.workspace__reset {
  flex: none;
  padding: 4px 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.workspace__filter-trigger {
  display: none;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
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
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 12px;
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

.chip svg {
  flex: none;
}

/* ---------- 网格 ---------- */
.item-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: clamp(10px, 1.2vw, 16px);
}

.load-more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 14px 0 4px;
}

.load-more__btn {
  min-width: 220px;
}

.load-more__meta {
  font-size: 12px;
  color: var(--muted);
}

/* ---------- 加载 / 错误 / 空态 ---------- */
.workspace__state {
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

.workspace__state-art {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  margin-bottom: 6px;
  border-radius: 22px;
  background: var(--danger-soft);
  color: var(--danger);
}

.workspace__state-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.workspace__state-text {
  max-width: 380px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.workspace__retry {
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

.workspace__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 44px 24px;
  text-align: center;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-xl);
  background: var(--card);
}

.workspace__empty-art {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 6px;
  border-radius: 22px;
  background: var(--tint-honey-bg);
  color: var(--tint-honey-ink);
}

.workspace__empty-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.workspace__empty-text {
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.workspace__empty-btn {
  height: 40px;
  margin-top: 8px;
  padding: 0 20px;
  font-size: 13px;
}

/* ---------- 手机 dock ---------- */
.dock {
  display: none;
}

/* ---------- 对话框内的补充样式（插槽内容带本组件作用域） ---------- */
.filter-foot__reset {
  flex: 0 0 auto;
  height: 44px;
  padding: 0 18px;
  font-size: 13.5px;
}

.filter-foot__done {
  flex: 1 1 auto;
  height: 44px;
  padding: 0 18px;
  font-size: 14px;
}

.confirm {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--ink-soft);
}

.confirm strong {
  font-weight: 700;
  color: var(--ink);
}

.confirm__cancel {
  height: 42px;
  padding: 0 20px;
  font-size: 13.5px;
}

.confirm__ok {
  height: 42px;
  padding: 0 22px;
  font-size: 13.5px;
}

/* ---------- 响应式 ---------- */
@media (max-width: 1099px) {
  .workspace__layout {
    grid-template-columns: minmax(0, 1fr) 300px;
  }

  .workspace__side {
    display: none;
  }

  .workspace__filter-trigger {
    display: inline-flex;
  }
}

@media (max-width: 859px) {
  .workspace {
    /* 给手机端底部「我的搭配」悬浮栏 + 底部安全区留出空间 */
    padding-bottom: calc(112px + var(--safe-bottom));
  }

  .workspace__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .workspace__outfit {
    display: none;
  }

  .dock {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 40;
    display: block;
    padding: 10px calc(14px + var(--safe-right)) calc(10px + var(--safe-bottom)) calc(14px + var(--safe-left));
    border-top: 1px solid var(--line);
    background: color-mix(in srgb, var(--bg) 86%, transparent);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
  }

  .dock__main {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 56px;
    padding: 0 14px 0 8px;
    text-align: left;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-pill);
    background: var(--card);
    box-shadow: var(--shadow-float);
  }

  .dock__icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--primary-soft);
    color: var(--primary);
  }

  .dock__text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .dock__text strong {
    font-size: 14px;
    font-weight: 700;
    color: var(--ink);
  }

  .dock__text small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11.5px;
    color: var(--muted);
  }

  .dock__badge {
    display: grid;
    place-items: center;
    flex: none;
    min-width: 26px;
    height: 26px;
    padding: 0 8px;
    border-radius: var(--r-pill);
    background: var(--primary);
    color: var(--on-primary);
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .dock__badge.is-empty {
    background: var(--surface-2);
    color: var(--muted);
  }

  .dock__main > svg {
    flex: none;
    color: var(--muted);
  }
}

@media (max-width: 560px) {
  .workspace__head {
    align-items: flex-start;
    gap: 12px;
  }

  .search {
    flex: 1 1 100%;
    width: 100%;
  }

  .workspace__lead {
    font-size: 12.5px;
  }
}
</style>
