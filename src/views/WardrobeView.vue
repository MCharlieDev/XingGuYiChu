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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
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
import ItemGlyph from '../components/ItemGlyph.vue';
import { getClothingSlot, useWardrobeStore } from '../stores/wardrobe';
import { useMediaQuery } from '../composables/useMediaQuery';
import { useToast } from '../composables/useToast';
import {
  ACQUISITION_CHANNEL_LABEL,
  ACCESSORY_SLOT_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  CLOTHING_COLOR_ORDER,
  CLOTHING_TAB_ORDER,
  MAKEUP_KINDS,
  STYLE_LABEL,
  type AcquisitionChannel,
  type AccessorySlot,
  type ClothingColor,
  type ClothingSlot,
  type ClothingTab,
  type StyleTag,
  type WearableClothingItem,
} from '../types';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import type { OwnedFilterMode } from '../lib/ownedStorage';

interface ActiveChip {
  key: string;
  label: string;
  remove: () => void;
}

interface FilterRow {
  key: 'styles' | 'sources' | 'owned';
  label: string;
  options: readonly { value: string; label: string }[];
  isActive: (value: string) => boolean;
  toggle: (value: string) => void;
}

const store = useWardrobeStore();
const toast = useToast();
const router = useRouter();
const isWide = useMediaQuery('(min-width: 1100px)');

const filterOpen = ref(false);
const sheetOpen = ref(false);
const shareOpen = ref(false);
const clearOpen = ref(false);
/** 「拥有清单」面板（复制 / 导入拥有码、重置已拥有） */
const ownedOpen = ref(false);
/** 桌面端筛选条里「获取途径」默认折叠，点「更多筛选」再展开 */
const moreOpen = ref(false);

/** 搜索框：v-model 计算属性直接读写 store.keyword */
const keywordModel = computed<string>({
  get: () => store.keyword,
  set: (value) => {
    store.setKeyword(value);
  },
});

/** 外层部位页签：图标 + 名称 + 数量（仿 bwiki 的深色分类横条） */
const CAT_GLYPH: Readonly<Record<ClothingTab, ClothingSlot>> = {
  top: 'top',
  bottom: 'bottom',
  onepiece: 'onepiece',
  socks: 'socks',
  shoes: 'shoes',
  accessory: 'accessory:head',
};
const catTabs = computed(() =>
  CLOTHING_TAB_ORDER.map((tab) => ({
    tab,
    glyph: CAT_GLYPH[tab],
    label: CLOTHING_CATEGORY_LABEL[tab],
    count: store.categoryCounts[tab],
  })),
);
const currentTabLabel = computed(() => CLOTHING_CATEGORY_LABEL[store.categoryTab]);

/** 网格上方常驻的筛选条：风格常驻，获取途径折叠；品类由外层页签决定，妆发不参与 */
const styleOptions = Object.entries(STYLE_LABEL).map(([value, label]) => ({ value, label }));
const sourceOptions = Object.entries(ACQUISITION_CHANNEL_LABEL).map(([value, label]) => ({ value, label }));
/** 颜色筛选：标签原词、游戏数据原顺序；多色单品只要包含所选颜色就会显示 */
const COLOR_OPTIONS: readonly { value: ClothingColor | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  ...CLOTHING_COLOR_ORDER.map((color) => ({ value: color, label: CLOTHING_COLOR_LABEL[color] })),
];
/** 拥有状态筛选：全部 / 已拥有 / 未拥有（互斥单选） */
const OWNED_OPTIONS: readonly { value: OwnedFilterMode; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'owned', label: '已拥有' },
  { value: 'unowned', label: '未拥有' },
];

const filterRows = computed<FilterRow[]>(() => [
  {
    key: 'styles',
    label: '风格',
    options: styleOptions,
    isActive: (value) => store.filters.styles.includes(value as StyleTag),
    toggle: (value) => store.toggleFilterValue('styles', value as StyleTag),
  },
  {
    key: 'sources',
    label: '获取途径',
    options: sourceOptions,
    isActive: (value) => store.filters.sources.includes(value as AcquisitionChannel),
    toggle: (value) => store.toggleFilterValue('sources', value as AcquisitionChannel),
  },
  {
    key: 'owned',
    label: '拥有',
    options: OWNED_OPTIONS,
    isActive: (value) => store.ownedFilter === value,
    toggle: (value) => store.setOwnedFilter(value as OwnedFilterMode),
  },
]);

/** 只数筛选维度（不含关键字）；用于「筛选」按钮上的小角标 */
const filterCount = computed(
  () =>
    store.filters.styles.length +
    store.filters.sources.length +
    (store.colorFilter !== null ? 1 : 0) +
    (store.ownedFilter !== 'all' ? 1 : 0),
);

/** 折叠起来的「获取途径」「拥有」里已经选了几个，收起时在按钮上提示 */
const moreFilterCount = computed(
  () => store.filters.sources.length + (store.ownedFilter !== 'all' ? 1 : 0),
);

/** 饰品页签下的细分部位：全部 + 六类（背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物） */
const ACC_SLOT_ORDER: readonly AccessorySlot[] = ['back', 'head', 'face', 'hand', 'ear', 'held'];
const ACC_SLOT_OPTIONS: readonly { value: AccessorySlot | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  ...ACC_SLOT_ORDER.map((slot) => ({ value: slot, label: ACCESSORY_SLOT_LABEL[slot] })),
];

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

/** 颜色色点：彩色用彩虹环，其余用 UI 近似色 */
function colorDot(value: ClothingColor): string {
  return value === 'multi'
    ? 'conic-gradient(from 45deg, #c95b54, #efd27a, #84ac8e, #5fb7c6, #a78cc4, #c95b54)'
    : CLOTHING_COLOR_HEX[value];
}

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

/**
 * 窄屏下大类页签是一行横向滑动的：左右两侧还有内容时在对应边缘叠一层渐隐，
 * 提示「还能往那边滑」；滑到头或宽度足够时自动隐去。
 */
const catbarEl = ref<HTMLElement | null>(null);
const catbarHasMore = ref(false);
const catbarHasLeft = ref(false);
/** 饰品细分条在窄屏下同样单行横滑 + 两侧渐隐 */
const accbarEl = ref<HTMLElement | null>(null);
const accbarHasMore = ref(false);
const accbarHasLeft = ref(false);
/** 颜色条在窄屏下同样单行横滑 + 两侧渐隐 */
const colorbarEl = ref<HTMLElement | null>(null);
const colorbarHasMore = ref(false);
const colorbarHasLeft = ref(false);
let catbarObserver: ResizeObserver | null = null;
let accbarObserver: ResizeObserver | null = null;
let colorbarObserver: ResizeObserver | null = null;

function syncBarFade(el: HTMLElement | null, hasMore: Ref<boolean>, hasLeft: Ref<boolean>): void {
  if (el === null) {
    hasMore.value = false;
    hasLeft.value = false;
    return;
  }
  hasMore.value = el.scrollWidth - el.clientWidth - el.scrollLeft > 2;
  hasLeft.value = el.scrollLeft > 2;
}

function updateCatbarFade(): void {
  syncBarFade(catbarEl.value, catbarHasMore, catbarHasLeft);
}

function updateAccbarFade(): void {
  syncBarFade(accbarEl.value, accbarHasMore, accbarHasLeft);
}

function updateColorbarFade(): void {
  syncBarFade(colorbarEl.value, colorbarHasMore, colorbarHasLeft);
}

function updateBarsFade(): void {
  updateCatbarFade();
  updateAccbarFade();
  updateColorbarFade();
}

/** 鼠标滚轮 / 触控板纵向滚动落在横条上时，转成横向滚动；到两端后放行给页面 */
function scrollBarByWheel(el: HTMLElement | null, event: WheelEvent): void {
  if (el === null || el.scrollWidth - el.clientWidth <= 2) return;
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const delta = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
  const before = el.scrollLeft;
  el.scrollLeft = before + delta;
  // 只有确实还能滚（没有到边）才拦截，避免把页面滚动困在页签条里
  if (el.scrollLeft !== before) event.preventDefault();
}

function onCatbarWheel(event: WheelEvent): void {
  scrollBarByWheel(catbarEl.value, event);
}

function onAccbarWheel(event: WheelEvent): void {
  scrollBarByWheel(accbarEl.value, event);
}

function onColorbarWheel(event: WheelEvent): void {
  scrollBarByWheel(colorbarEl.value, event);
}

/** 颜色条：单选；再点当前选中项会回到「全部」 */
function toggleColorFilter(value: ClothingColor | 'all'): void {
  if (value === 'all') {
    store.setColorFilter(null);
    return;
  }
  store.toggleColorFilter(value);
}

function onColorbarKeydown(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  const options = COLOR_OPTIONS;
  const currentValue = store.colorFilter ?? 'all';
  const current = options.findIndex((item) => item.value === currentValue);
  if (current === -1) return;
  event.preventDefault();
  let next = current;
  if (event.key === 'ArrowLeft') next = (current - 1 + options.length) % options.length;
  if (event.key === 'ArrowRight') next = (current + 1) % options.length;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = options.length - 1;
  const target = options[next];
  if (target === undefined) return;
  toggleColorFilter(target.value);
  void nextTick(() => {
    const buttons = colorbarEl.value?.querySelectorAll<HTMLButtonElement>('.color-chip');
    buttons?.[next]?.scrollIntoView({ block: 'nearest', inline: 'center' });
    buttons?.[next]?.focus({ preventScroll: true });
    updateColorbarFade();
  });
}

/** 键盘方向键 / Home / End 切换大类页签，并把焦点带到新页签 */
function onCatbarKeydown(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  const tabs = catTabs.value;
  const current = tabs.findIndex((item) => item.tab === store.categoryTab);
  if (current === -1) return;
  event.preventDefault();
  let next = current;
  if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
  if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = tabs.length - 1;
  const target = tabs[next];
  if (target === undefined) return;
  store.setCategoryTab(target.tab);
  void nextTick(() => {
    const buttons = catbarEl.value?.querySelectorAll<HTMLButtonElement>('.cat-tab');
    buttons?.[next]?.scrollIntoView({ block: 'nearest', inline: 'center' });
    buttons?.[next]?.focus({ preventScroll: true });
    updateCatbarFade();
  });
}

/** 饰品细分条同样支持方向键 / Home / End 切换，并把焦点和滚动都带到新选项 */
function onAccbarKeydown(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  const options = ACC_SLOT_OPTIONS;
  const current = options.findIndex((item) => item.value === store.accessoryFilter);
  if (current === -1) return;
  event.preventDefault();
  let next = current;
  if (event.key === 'ArrowLeft') next = (current - 1 + options.length) % options.length;
  if (event.key === 'ArrowRight') next = (current + 1) % options.length;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = options.length - 1;
  const target = options[next];
  if (target === undefined) return;
  store.setAccessoryFilter(target.value);
  void nextTick(() => {
    const buttons = accbarEl.value?.querySelectorAll<HTMLButtonElement>('.acc-chip');
    buttons?.[next]?.scrollIntoView({ block: 'nearest', inline: 'center' });
    buttons?.[next]?.focus({ preventScroll: true });
    updateAccbarFade();
  });
}

function observeAccbar(): void {
  accbarObserver?.disconnect();
  accbarObserver = null;
  if (typeof ResizeObserver !== 'undefined' && accbarEl.value !== null) {
    accbarObserver = new ResizeObserver(() => updateAccbarFade());
    accbarObserver.observe(accbarEl.value);
  }
  updateAccbarFade();
}

function observeColorbar(): void {
  colorbarObserver?.disconnect();
  colorbarObserver = null;
  if (typeof ResizeObserver !== 'undefined' && colorbarEl.value !== null) {
    colorbarObserver = new ResizeObserver(() => updateColorbarFade());
    colorbarObserver.observe(colorbarEl.value);
  }
  updateColorbarFade();
}

watch(
  () => store.categoryTab,
  async () => {
    await nextTick();
    observeAccbar();
  },
);

watch(
  () => store.status,
  async () => {
    await nextTick();
    observeColorbar();
    updateColorbarFade();
  },
);

onMounted(() => {
  if (store.status === 'idle') void store.loadWardrobe();
  window.addEventListener('resize', updateBarsFade);
  void nextTick(updateCatbarFade);
  if (typeof ResizeObserver !== 'undefined' && catbarEl.value !== null) {
    catbarObserver = new ResizeObserver(() => updateCatbarFade());
    catbarObserver.observe(catbarEl.value);
  }
  observeAccbar();
  observeColorbar();
  restoreScrollFromDetail();
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.ready.then(() => updateBarsFade());
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateBarsFade);
  catbarObserver?.disconnect();
  catbarObserver = null;
  accbarObserver?.disconnect();
  accbarObserver = null;
  colorbarObserver?.disconnect();
  colorbarObserver = null;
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
          <!-- 外层部位页签：像 bwiki 一样摆在最上面（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品） -->
          <div class="catbar-wrap" :class="{ 'has-more': catbarHasMore, 'has-left': catbarHasLeft }">
            <div
              ref="catbarEl"
              class="catbar"
              role="group"
              aria-label="散件分类"
              @scroll.passive="updateCatbarFade"
              @wheel="onCatbarWheel"
              @keydown="onCatbarKeydown"
            >
              <button
                v-for="item in catTabs"
                :key="item.tab"
                type="button"
                class="cat-tab"
                :class="{ 'is-active': store.categoryTab === item.tab }"
                :aria-pressed="store.categoryTab === item.tab"
                @click="store.setCategoryTab(item.tab)"
              >
                <span class="cat-tab__icon" aria-hidden="true"><ItemGlyph :kind="item.glyph" /></span>
                <span class="cat-tab__label">{{ item.label }}</span>
                <span class="cat-tab__count">{{ item.count }}</span>
              </button>
            </div>
            <span class="catbar__fade catbar__fade--left" aria-hidden="true"></span>
            <span class="catbar__fade" aria-hidden="true"></span>
          </div>

          <!-- 饰品页签的细分部位：背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物 -->
          <div
            v-if="store.categoryTab === 'accessory'"
            class="accbar-wrap"
            :class="{ 'has-more': accbarHasMore, 'has-left': accbarHasLeft }"
          >
            <div
              ref="accbarEl"
              class="accbar"
              role="group"
              aria-label="饰品细分部位"
              @scroll.passive="updateAccbarFade"
              @wheel="onAccbarWheel"
              @keydown="onAccbarKeydown"
            >
              <span class="accbar__label">细分</span>
              <div class="accbar__opts">
                <button
                  v-for="option in ACC_SLOT_OPTIONS"
                  :key="option.value"
                  type="button"
                  class="acc-chip"
                  :class="{ 'is-active': store.accessoryFilter === option.value }"
                  :aria-pressed="store.accessoryFilter === option.value"
                  @click="store.setAccessoryFilter(option.value)"
                >{{ option.label }}</button>
              </div>
            </div>
            <span class="accbar__fade accbar__fade--left" aria-hidden="true"></span>
            <span class="accbar__fade" aria-hidden="true"></span>
          </div>

          <!-- 页签内筛选：桌面端风格常驻、获取途径折叠；窄屏收进「筛选」抽屉 -->
          <div class="fbar" role="group" aria-label="筛选当前页签">
            <div
              v-for="row in filterRows"
              v-show="row.key === 'styles' || moreOpen"
              :key="row.key"
              class="fbar__row"
            >
              <span class="fbar__label">{{ row.label }}</span>
              <div class="fbar__opts">
                <button
                  v-for="option in row.options"
                  :key="option.value"
                  type="button"
                  class="chip-btn"
                  :class="{ 'is-active': row.isActive(option.value) }"
                  :aria-pressed="row.isActive(option.value)"
                  @click="row.toggle(option.value)"
                >{{ option.label }}</button>
              </div>
            </div>
            <button
              type="button"
              class="fbar__toggle"
              :aria-expanded="moreOpen"
              @click="moreOpen = !moreOpen"
            >
              <span class="fbar__toggle-text">{{ moreOpen ? '收起更多筛选' : '更多筛选 · 途径 / 拥有' }}</span>
              <span v-if="!moreOpen && moreFilterCount > 0" class="fbar__toggle-count">已选 {{ moreFilterCount }}</span>
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                :class="{ 'is-open': moreOpen }"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          </div>

          <!-- 颜色筛选：一行横向滑动（标签原词、游戏数据顺序），开头是「全部」 -->
          <div class="accbar-wrap colorbar-wrap" :class="{ 'has-more': colorbarHasMore, 'has-left': colorbarHasLeft }">
            <div
              ref="colorbarEl"
              class="accbar colorbar"
              role="group"
              aria-label="按颜色筛选"
              @scroll.passive="updateColorbarFade"
              @wheel="onColorbarWheel"
              @keydown="onColorbarKeydown"
            >
              <span class="accbar__label">颜色</span>
              <div class="accbar__opts colorbar__opts">
                <button
                  v-for="option in COLOR_OPTIONS"
                  :key="option.value"
                  type="button"
                  class="acc-chip color-chip"
                  :class="{ 'is-active': (store.colorFilter ?? 'all') === option.value }"
                  :aria-pressed="(store.colorFilter ?? 'all') === option.value"
                  :style="option.value === 'all' ? undefined : { '--dot': colorDot(option.value) }"
                  @click="toggleColorFilter(option.value)"
                >
                  <span v-if="option.value !== 'all'" class="color-chip__dot" aria-hidden="true"></span>{{ option.label }}
                </button>
              </div>
            </div>
            <span class="accbar__fade accbar__fade--left" aria-hidden="true"></span>
            <span class="accbar__fade" aria-hidden="true"></span>
          </div>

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
            :estimate-size="225"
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
  margin-bottom: clamp(14px, 1.8vw, 20px);
}

.workspace__titles {
  min-width: 0;
  max-width: 720px;
}

.workspace__eyebrow {
  margin-bottom: 5px;
  font-size: 12px;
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
  line-height: 1.7;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.search {
  position: relative;
  display: flex;
  flex: 0 1 300px;
  align-items: center;
  gap: 8px;
  width: min(100%, 300px);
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
  font-size: 13px;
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

/* ---------- 两栏：列表 + 我的搭配 ---------- */
.workspace__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 308px;
  gap: clamp(16px, 1.8vw, 24px);
  align-items: start;
}

.workspace__outfit {
  position: sticky;
  top: calc(var(--header-total) + 16px);
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--header-total) - 32px);
  min-height: 380px;
  padding: 17px 15px 16px;
  overflow: hidden;
}

/* 面板独立滚动：先让 .outfit 根节点收缩进固定高度的侧栏，再只滚它的中间内容，页面不跟着动 */
.workspace__outfit :deep(.outfit) {
  flex: 1 1 auto;
  min-height: 0;
}

.workspace__outfit :deep(.outfit__body) {
  flex: 1 1 auto;
  min-height: 0;
  margin-right: -5px;
  padding-right: 5px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.workspace__main {
  min-width: 0;
}

/* ---------- 部位分类横条（仿 bwiki：深底 + 图标 + 数量 + 黄底激活） ---------- */
.catbar-wrap {
  position: relative;
  /* 深色分类条与其两侧渐隐共用的底色（星夜主题由下方 :global 覆盖） */
  --catbar-fade-color: #3b332e;
  margin-bottom: 16px;
}

.catbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 2px;
  padding: 8px 10px;
  border-radius: 22px;
  background: var(--catbar-fade-color);
  box-shadow: var(--shadow-xs);
}

/* 窄屏横向滑动时，右缘渐隐提示「右边还有页签」 */
.catbar__fade {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: block;
  width: 46px;
  border-radius: 0 22px 22px 0;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--catbar-fade-color) 0%, transparent),
    var(--catbar-fade-color) 70%
  );
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.18s ease;
}

.catbar-wrap.has-more .catbar__fade:not(.catbar__fade--left) {
  opacity: 1;
}

.catbar__fade--left {
  right: auto;
  left: 0;
  border-radius: 22px 0 0 22px;
  background: linear-gradient(
    to left,
    color-mix(in srgb, var(--catbar-fade-color) 0%, transparent),
    var(--catbar-fade-color) 70%
  );
}

.catbar-wrap.has-left .catbar__fade--left {
  opacity: 1;
}

:global(html[data-theme='night'] .catbar-wrap) {
  --catbar-fade-color: #262247;
}

:global(html[data-theme='night'] .catbar) {
  box-shadow: 0 0 0 1px var(--line);
}

.cat-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border-radius: var(--r-pill);
  color: #f3e7d5;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease;
}

.cat-tab:hover {
  background: rgba(255, 255, 255, 0.09);
}

.cat-tab__icon {
  display: inline-block;
  flex: none;
  width: 17px;
  height: 17px;
  opacity: 0.92;
}

.cat-tab__count {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

.cat-tab.is-active {
  background: #f2d27a;
  color: #3b2c14;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.24);
}

.cat-tab.is-active .cat-tab__count {
  opacity: 0.8;
}

/* ---------- 饰品细分部位条（头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物） ---------- */
.accbar-wrap {
  position: relative;
  --accbar-fade-color: color-mix(in srgb, var(--surface-2) 55%, var(--card));
  margin-bottom: 10px;
}

.accbar {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px 11px;
  border: 1px dashed var(--line-strong);
  border-radius: 18px;
  background: var(--accbar-fade-color);
}

/* 窄屏横向滑动时，两侧渐隐提示「那边还有细分选项」 */
.accbar__fade {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: block;
  width: 42px;
  border-radius: 0 18px 18px 0;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--accbar-fade-color) 0%, transparent),
    var(--accbar-fade-color) 72%
  );
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.18s ease;
}

.accbar-wrap.has-more .accbar__fade:not(.accbar__fade--left) {
  opacity: 1;
}

.accbar__fade--left {
  right: auto;
  left: 0;
  border-radius: 18px 0 0 18px;
  background: linear-gradient(
    to left,
    color-mix(in srgb, var(--accbar-fade-color) 0%, transparent),
    var(--accbar-fade-color) 72%
  );
}

.accbar-wrap.has-left .accbar__fade--left {
  opacity: 1;
}

.accbar__label {
  flex: none;
  width: 54px;
  padding-top: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.accbar__opts {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.acc-chip {
  height: 30px;
  padding: 0 13px;
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease;
}

.acc-chip:hover {
  background: var(--surface-3);
  color: var(--ink);
}

.acc-chip.is-active {
  border-color: color-mix(in srgb, var(--primary) 45%, transparent);
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}

/* ---------- 颜色筛选条（与饰品细分条同款） ---------- */
.colorbar-wrap {
  margin-top: -2px;
}

/* 颜色行在所有宽度下都只占一行、横向滑动（16 个标签不换行撑高页面） */
.colorbar {
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  padding: 8px 36px 8px 12px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.colorbar::-webkit-scrollbar {
  display: none;
}

.colorbar .accbar__label {
  width: auto;
  padding-top: 0;
}

.colorbar__opts {
  flex: 0 0 auto;
  flex-wrap: nowrap;
}

.colorbar .acc-chip {
  flex: 0 0 auto;
  position: relative;
}

.color-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 11px;
}

.color-chip__dot {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--dot);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 16%, transparent);
}

:global(html[data-theme='night'] .cat-tab) {
  color: #e6e0f7;
}

:global(html[data-theme='night'] .cat-tab:hover) {
  background: rgba(255, 255, 255, 0.08);
}

:global(html[data-theme='night'] .cat-tab.is-active) {
  background: var(--primary);
  color: var(--on-primary);
}

/* ---------- 页签内筛选条 ---------- */
.fbar {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 12px;
  padding: 11px 14px 12px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--card);
  box-shadow: var(--shadow-xs);
}

.fbar__row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.fbar__label {
  flex: none;
  width: 54px;
  padding-top: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.fbar__opts {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.chip-btn {
  height: 30px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease;
}

.chip-btn:hover {
  background: var(--surface-3);
  color: var(--ink);
}

.chip-btn.is-active {
  border-color: color-mix(in srgb, var(--primary) 45%, transparent);
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}

/* 折叠的「获取途径」：与选项文字左缘对齐的小按钮 */
.fbar__toggle {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 4px;
  height: 28px;
  margin-left: 64px;
  padding: 0;
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  transition: color 0.18s ease;
}

.fbar__toggle:hover {
  color: color-mix(in srgb, var(--primary) 78%, var(--ink));
}

.fbar__toggle svg {
  transition: transform 0.18s ease;
}

.fbar__toggle svg.is-open {
  transform: rotate(180deg);
}

.fbar__toggle-count {
  margin-left: 2px;
  padding: 2px 7px;
  border-radius: var(--r-pill);
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
}

/* ---------- 结果概览 ---------- */
.workspace__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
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
  font-size: 16px;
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
  font-size: 13px;
  font-weight: 600;
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.workspace__summary-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

/* 「拥有清单」小按钮：筛选条右侧，打开复制 / 导入拥有码与重置面板 */
.workspace__owned-entry {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 11px 0 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  transition:
    border-color 0.18s ease,
    color 0.18s ease,
    background-color 0.18s ease;
}

.workspace__owned-entry:hover {
  border-color: var(--line-strong);
  background: var(--bg-elevated);
  color: var(--ink);
}

.workspace__owned-entry:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.workspace__owned-entry svg {
  flex: none;
  color: var(--primary);
}

.workspace__owned-count {
  padding-left: 6px;
  border-left: 1px solid var(--line);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--primary);
}

.workspace__filter-trigger {
  display: none;
  align-items: center;
  gap: 5px;
  height: 44px;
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
  font-size: 12px;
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

.workspace__empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 4px;
}

.workspace__empty-actions .workspace__empty-btn {
  margin-top: 0;
}

/* ---------- 手机 dock ---------- */
.dock {
  display: none;
}

/* ---------- 对话框内补充 ---------- */
.filter-foot__reset {
  flex: 0 0 auto;
  height: 44px;
  padding: 0 18px;
  font-size: 13px;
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
  font-size: 13px;
}

.confirm__ok {
  height: 42px;
  padding: 0 22px;
  font-size: 13px;
}

/* ---------- 响应式 ---------- */
@media (max-width: 1099px) {
  .workspace__layout {
    grid-template-columns: minmax(0, 1fr) 300px;
  }
}

@media (max-width: 859px) {
  .workspace {
    padding-bottom: calc(112px + var(--safe-bottom));
  }

  /* 窄屏：大类页签只留一行，横向滑动 + 右缘渐隐 */
  .catbar {
    flex-wrap: nowrap;
    padding-right: 38px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }

  .catbar::-webkit-scrollbar {
    display: none;
  }

  /* 窄屏：饰品细分条同样只留一行、横向滑动 + 两侧渐隐 */
  .accbar {
    flex-wrap: nowrap;
    align-items: center;
    gap: 8px;
    padding: 8px 36px 8px 12px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }

  .accbar::-webkit-scrollbar {
    display: none;
  }

  .accbar__label {
    width: auto;
    padding-top: 0;
  }

  .accbar__opts {
    flex: 0 0 auto;
    flex-wrap: nowrap;
  }

  .acc-chip {
    flex: 0 0 auto;
    position: relative;
  }

  /* 窄屏：细分芯片视觉保持 30px 高，透明伪元素把热区上下扩到 44px */
  .acc-chip::after {
    content: '';
    position: absolute;
    inset: -8px -2px;
    border-radius: 999px;
  }

  .cat-tab {
    flex: 0 0 auto;
    position: relative;
  }

  /* 窄屏：页签视觉保持 36px 高，透明伪元素把热区上下扩到 44px */
  .cat-tab::after {
    content: '';
    position: absolute;
    inset: -4px -2px;
    border-radius: 999px;
  }

  .workspace__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .workspace__outfit {
    display: none;
  }

  /* 窄屏：筛选收进「筛选」按钮的抽屉，分类页签仍然摆在外面 */
  .fbar {
    display: none;
  }

  .workspace__filter-trigger {
    display: inline-flex;
    position: relative;
    height: 34px;
  }

  /* 视觉高度回到 V1.7 的 34px，热区上下各扩 5px 到 44px */
  .workspace__filter-trigger::after {
    content: '';
    position: absolute;
    inset: -6px -4px;
    border-radius: 999px;
  }

  /* 「拥有清单」视觉高度 34px，同样用透明伪元素把热区扩到 44px */
  .workspace__owned-entry::after {
    content: '';
    position: absolute;
    inset: -6px -4px;
    border-radius: 999px;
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
    /* 手机端底栏用不透明底色：滚动时避免整条底栏每帧重算模糊 */
    background: var(--bg);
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
    font-size: 12px;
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
    font-size: 13px;
  }

  .catbar {
    padding: 7px 36px 7px 8px;
    border-radius: 18px;
  }

  .cat-tab {
    height: 34px;
    gap: 5px;
    padding: 0 10px;
    font-size: 13px;
  }

  .cat-tab::after {
    inset: -5px -2px;
  }

  .cat-tab__icon {
    width: 15px;
    height: 15px;
  }

  .accbar {
    padding: 7px 34px 7px 10px;
  }

  .workspace__owned-count {
    display: none;
  }
}
</style>
