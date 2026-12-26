<script setup lang="ts">
/**
 * 搭配工作区 /wardrobe（散件）：
 * - 顶层只有服饰的两种形态：这里挑散件（可单独穿戴的服饰），套装在 /wardrobe/sets 单独一页；
 * - 散件再按部位分成外层页签（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）——像 bwiki 那样摆在明面上，
 *   不用去筛选里找；当前页签内再按 风格 / 获取途径 筛选（桌面端「获取途径」收在「更多筛选」里）；
 *   饰品页签下多一行细分部位（背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物）；
 *   友邻尺码不在工作区筛选、也不在卡片上显示，只在图鉴详情里展示；
 * - 妆发不算服装：不出现在页签、筛选和卡片列表里；「我的搭配」只展示当前正在使用的妆发，
 *   点它就能切换，试衣间（/display）的衣橱里也有单独的妆发页签可以换；
 * - 宽屏右侧是「我的搭配」（OutfitPanel），窄屏改用底部悬浮 dock + 抽屉；
 * - 散件网格是窗口虚拟滚动（VirtualGrid）：不再分页，只渲染视口附近的行。
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import SiteHeader from '../components/SiteHeader.vue';
import WardrobeTabs from '../components/WardrobeTabs.vue';
import FilterPanel from '../components/FilterPanel.vue';
import ClothingCard from '../components/ClothingCard.vue';
import VirtualGrid from '../components/VirtualGrid.vue';
import OutfitPanel from '../components/OutfitPanel.vue';
import ShareCodeDialog from '../components/ShareCodeDialog.vue';
import OwnedPanel from '../components/OwnedPanel.vue';
import ModalDialog from '../components/ModalDialog.vue';
import WardrobeFilterBars from '../components/WardrobeFilterBars.vue';
import { getClothingSlot, useWardrobeStore } from '../stores/wardrobe';
import { useMediaQuery } from '../composables/useMediaQuery';
import { useToast } from '../composables/useToast';
import {
  ACQUISITION_CHANNEL_LABEL,
  ACCESSORY_SLOT_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  MAKEUP_KINDS,
  STYLE_LABEL,
  type WearableClothingItem,
} from '../types';

interface ActiveChip {
  key: string;
  label: string;
  remove: () => void;
}

const store = useWardrobeStore();
const toast = useToast();
const router = useRouter();
const isWide = useMediaQuery('(min-width: 1100px)');
/** 手机两列时物品卡的实际行高（V1.3.1 加高画框后为 239.31px）；虚拟列表首屏用它估算可避免滚动后文档高度漂移 */
const narrowGrid = useMediaQuery('(max-width: 640px)');

const filterOpen = ref(false);
const sheetOpen = ref(false);
const shareOpen = ref(false);
const clearOpen = ref(false);
/** 「拥有清单」面板（复制 / 导入拥有码、重置已拥有） */
const ownedOpen = ref(false);
/** 搜索框：v-model 计算属性直接读写 store.keyword */
const keywordModel = computed<string>({
  get: () => store.keyword,
  set: (value) => {
    store.setKeyword(value);
  },
});

const currentTabLabel = computed(() => CLOTHING_CATEGORY_LABEL[store.categoryTab]);

/** 只数筛选维度（不含关键字）；用于「筛选」按钮上的小角标 */
const filterCount = computed(
  () =>
    store.filters.styles.length +
    store.filters.sources.length +
    (store.colorFilter !== null ? 1 : 0) +
    (store.ownedFilter !== 'all' ? 1 : 0),
);

const activeChips = computed<ActiveChip[]>(() => {
  const chips: ActiveChip[] = [];
  const keyword = store.keyword.trim();
  if (keyword !== '') {
    chips.push({ key: 'keyword', label: `搜索：${keyword}`, remove: () => store.setKeyword('') });
  }
  for (const value of store.filters.styles) {
    chips.push({
      key: `styles:${value}`,
      label: `风格：${STYLE_LABEL[value]}`,
      remove: () => store.toggleFilterValue('styles', value),
    });
  }
  for (const value of store.filters.sources) {
    chips.push({
      key: `sources:${value}`,
      label: `途径：${ACQUISITION_CHANNEL_LABEL[value]}`,
      remove: () => store.toggleFilterValue('sources', value),
    });
  }
  const selectedColor = store.colorFilter;
  if (selectedColor !== null) {
    chips.push({
      key: `color:${selectedColor}`,
      label: `颜色：${CLOTHING_COLOR_LABEL[selectedColor]}`,
      remove: () => store.setColorFilter(null),
    });
  }
  if (store.ownedFilter !== 'all') {
    const ownedLabel = store.ownedFilter === 'owned' ? '已拥有' : '未拥有';
    chips.push({
      key: `owned:${store.ownedFilter}`,
      label: `拥有：${ownedLabel}`,
      remove: () => store.setOwnedFilter('all'),
    });
  }
  if (store.categoryTab === 'accessory' && store.accessoryFilter !== 'all') {
    const slot = store.accessoryFilter;
    chips.push({
      key: `accessory:${slot}`,
      label: `饰品：${ACCESSORY_SLOT_LABEL[slot]}`,
      remove: () => store.setAccessoryFilter('all'),
    });
  }
  return chips;
});

const makeupCount = computed(
  () => MAKEUP_KINDS.filter((kind) => store.makeupSelection[kind] !== null).length,
);
const selectedCount = computed(() => store.selectedClothingIds.length + makeupCount.value);
const selectedSummary = computed(() => {
  if (selectedCount.value === 0) return '还没有选择，点开挑一挑';
  const clothing = `已选 ${store.selectedClothingIds.length} 件服饰`;
  if (makeupCount.value === 0) return clothing;
  return `${clothing} · ${makeupCount.value} 项妆发`;
});

const emptyTitle = computed(() => {
  if (store.tabItems.length === 0) return `「${currentTabLabel.value}」还没有收录单品`;
  if (store.ownedFilter === 'owned' && store.ownedCount === 0) return '还没有已拥有的服饰';
  if (store.ownedFilter === 'unowned' && store.unownedCount === 0) return '衣橱满员了';
  return '没有找到符合条件的散件';
});

const emptyText = computed(() => {
  if (store.tabItems.length === 0) return '换一个部位页签看看，或者稍后再来。';
  if (store.ownedFilter === 'owned' && store.ownedCount === 0) {
    return '把卡片翻到背面，点「标记已拥有」就能标。';
  }
  if (store.ownedFilter === 'unowned' && store.unownedCount === 0) {
    return '633 件散件全部拥有，衣橱满员了。';
  }
  return '把筛选放宽一点，或者换一个关键词试试。';
});

/** 服饰卡片的选中态（仅散件；套装不占槽位） */
function isSelected(item: WearableClothingItem): boolean {
  return store.selectedClothing[getClothingSlot(item)] === item.id;
}

function onCardActivate(item: WearableClothingItem): void {
  store.toggleClothing(item.id);
}

/** 「查看详情」回到工作区时要恢复的滚动位置（sessionStorage，仅本次会话） */
const WARDROBE_SCROLL_KEY = 'xgyc.wardrobe.scrollY';

/** 翻面后的「查看详情」：记住当前滚动位置，详情页据此提供「返回工作区」 */
function viewDetail(item: WearableClothingItem): void {
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(WARDROBE_SCROLL_KEY, String(window.scrollY));
    } catch {
      /* 无痕模式下存储可能不可用：只是回不到原位置，不影响跳转 */
    }
  }
  void router.push({ name: 'wiki-item', params: { id: item.id }, query: { from: 'wardrobe' } });
}

/** 翻面后的「标记已拥有 / 取消已拥有」：立即写入，保持翻面状态 */
function onToggleOwned(item: WearableClothingItem): void {
  const owned = store.toggleOwned(item.id);
  toast.success(owned ? `已标记「${item.name}」为已拥有` : `已取消「${item.name}」的已拥有标记`);
}

/** 从详情返回时把工作区滚回离开前的位置 */
function restoreScrollFromDetail(): void {
  if (typeof window === 'undefined') return;
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(WARDROBE_SCROLL_KEY);
    if (raw !== null) window.sessionStorage.removeItem(WARDROBE_SCROLL_KEY);
  } catch {
    return;
  }
  const target = Number(raw);
  if (raw === null || !Number.isFinite(target) || target <= 0) return;
  const restore = (): void => {
    // 只在页面还停在顶部时恢复，避免用户已经自己滚动后被拉回去
    if (window.scrollY < 20) window.scrollTo({ top: target, behavior: 'auto' });
  };
  void nextTick(() => {
    restore();
    window.setTimeout(restore, 80);
    window.setTimeout(restore, 260);
  });
}

function openShare(): void {
  filterOpen.value = false;
  sheetOpen.value = false;
  shareOpen.value = true;
}

function openClear(): void {
  filterOpen.value = false;
  sheetOpen.value = false;
  clearOpen.value = true;
}

/** 「去试衣间」：从当前搭配的操作区直接进入 /display */
function goDisplay(): void {
  filterOpen.value = false;
  sheetOpen.value = false;
  void router.push({ name: 'display' });
}

function confirmClear(): void {
  store.clearOutfit();
  clearOpen.value = false;
  sheetOpen.value = false;
  toast.success('已清空当前搭配');
}

watch(isWide, (wide) => {
  if (wide) {
    filterOpen.value = false;
    sheetOpen.value = false;
  }
});

onMounted(() => {
  if (store.status === 'idle') void store.loadWardrobe();
  restoreScrollFromDetail();
});
</script>

<template>
  <div class="wardrobe-page">
    <SiteHeader />

    <main class="workspace">
      <!-- 页头：标题 + 散件 / 套装 切换 + 搜索 -->
      <header class="workspace__head">
        <div class="workspace__titles">
          <p class="workspace__eyebrow">WARDROBE</p>
          <h1 class="workspace__title">搭配工作区</h1>
          <p class="workspace__lead">点选散件加入搭配；套装在「套装」页整套穿。</p>
          <WardrobeTabs />
        </div>

        <label class="search">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="keywordModel"
            class="search__input"
            type="search"
            aria-label="搜索散件服饰"
            placeholder="搜索散件名称或 ID"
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
      </header>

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
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4l8.5 15h-17L12 4Z" />
            <path d="M12 10v4M12 16.6v.2" />
          </svg>
        </span>
        <p class="workspace__state-title">衣橱打不开了</p>
        <p class="workspace__state-text">{{ store.error ?? '请检查网络后再试一次。' }}</p>
        <button type="button" class="btn btn-soft workspace__retry" @click="store.loadWardrobe()">重新加载</button>
      </div>

      <div v-else class="workspace__layout">
        <section class="workspace__main" aria-label="散件列表">
          <!-- 筛选导航区：大类页签 / 饰品细分 / 风格·途径·拥有 / 颜色 -->
          <WardrobeFilterBars />

          <!-- 结果概览 -->
          <div class="workspace__summary">
            <div class="workspace__count-line">
              <button
                type="button"
                class="workspace__filter-trigger"
                aria-haspopup="dialog"
                @click="filterOpen = true"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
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
                  <span class="workspace__count-total">/ 共 {{ store.tabItems.length }} 件{{ currentTabLabel }}</span>
                </template>
                <template v-else>
                  全部 <strong>{{ store.tabItems.length }}</strong> 件{{ currentTabLabel }}
                </template>
              </p>
            </div>

            <div class="workspace__summary-actions">
              <button
                type="button"
                class="workspace__owned-entry"
                @click="ownedOpen = true"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4.5 8.5 12 4l7.5 4.5v8L12 20l-7.5-3.5v-8Z" />
                  <path d="M4.5 8.5 12 12l7.5-3.5M12 12v8" />
                </svg>
                拥有清单
                <span class="workspace__owned-count">已拥有 {{ store.ownedCount }}</span>
              </button>
              <button
                v-if="store.hasActiveFilters"
                type="button"
                class="workspace__reset"
                @click="store.resetFilters()"
              >重置全部</button>
            </div>
          </div>

          <!-- 已选条件胶囊 -->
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

          <VirtualGrid
            v-if="store.filteredClothing.length > 0"
            :items="store.filteredClothing"
            :min-column-width="168"
            :gap="16"
            :row-gap="24"
            :estimate-size="narrowGrid ? 239 : 225"
          >
            <template #default="{ item }">
              <ClothingCard
                :item="item"
                :selected="isSelected(item)"
                :owned="store.isOwned(item.id)"
                @activate="onCardActivate(item)"
                @open-detail="viewDetail(item)"
                @toggle-owned="onToggleOwned(item)"
              />
            </template>
          </VirtualGrid>

          <div v-if="store.filteredClothing.length === 0" class="workspace__empty card">
            <span class="workspace__empty-art" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
                <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
              </svg>
            </span>
            <p class="workspace__empty-title">{{ emptyTitle }}</p>
            <p class="workspace__empty-text">{{ emptyText }}</p>
            <div v-if="store.hasActiveFilters" class="workspace__empty-actions">
              <button
                v-if="store.colorFilter !== null"
                type="button"
                class="btn btn-soft workspace__empty-btn"
                @click="store.setColorFilter(null)"
              >清除颜色筛选</button>
              <button
                type="button"
                class="btn btn-soft workspace__empty-btn"
                @click="store.resetFilters()"
              >清空筛选条件</button>
            </div>
          </div>
        </section>

        <aside class="workspace__outfit card" aria-label="当前搭配">
          <OutfitPanel @generate="openShare" @clear="openClear" @to-display="goDisplay" />
        </aside>
      </div>
    </main>

    <!-- 手机底部操作栏：窄屏才显示（CSS 控制） -->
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
    <ModalDialog v-if="filterOpen" title="筛选散件" sheet @close="filterOpen = false">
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

    <!-- 手机搭配抽屉：只展示当前在用的服饰与妆发 -->
    <ModalDialog v-if="sheetOpen" title="当前搭配" sheet @close="sheetOpen = false">
      <OutfitPanel in-sheet @generate="openShare" @clear="openClear" @to-display="goDisplay" />
    </ModalDialog>

    <!-- 分享码 -->
    <ShareCodeDialog v-if="shareOpen" @close="shareOpen = false" />

    <!-- 拥有清单（复制 / 导入拥有码、重置已拥有） -->
    <OwnedPanel v-if="ownedOpen" @close="ownedOpen = false" />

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

<style scoped src="./wardrobe/base.css"></style>
<style scoped src="./wardrobe/summary.css"></style>
<style scoped src="./wardrobe/states.css"></style>
<style scoped src="./wardrobe/dialogs.css"></style>
<style scoped src="./wardrobe/responsive.css"></style>
