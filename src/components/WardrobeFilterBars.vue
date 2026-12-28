<script setup lang="ts">
/**
 * 搭配工作区的筛选导航区（散件页签）：
 * 大类页签（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）、饰品细分条、
 * 风格 / 获取途径 / 拥有筛选、颜色单选条。
 * 直接读写 wardrobe store；窄屏横滑渐隐与滚轮横滚见 useFadeScroll。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import ItemGlyph from './ItemGlyph.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { useFadeScroll } from '../composables/useFadeScroll';
import {
  ACQUISITION_CHANNEL_LABEL,
  ACCESSORY_SLOT_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  CLOTHING_COLOR_ORDER,
  CLOTHING_TAB_ORDER,
  STYLE_LABEL,
  type AcquisitionChannel,
  type AccessorySlot,
  type ClothingColor,
  type ClothingSlot,
  type ClothingTab,
  type StyleTag,
} from '../types';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import type { OwnedFilterMode } from '../lib/ownedStorage';

interface FilterRow {
  key: 'styles' | 'sources' | 'owned';
  label: string;
  options: readonly { value: string; label: string }[];
  isActive: (value: string) => boolean;
  toggle: (value: string) => void;
}

const store = useWardrobeStore();

/** 桌面端筛选条里「获取途径」默认折叠，点「更多筛选」再展开 */
const moreOpen = ref(false);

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

/** 颜色色点：彩色用彩虹环，其余用 UI 近似色 */
function colorDot(value: ClothingColor): string {
  return value === 'multi'
    ? 'conic-gradient(from 45deg, #c95b54, #efd27a, #84ac8e, #5fb7c6, #a78cc4, #c95b54)'
    : CLOTHING_COLOR_HEX[value];
}

/**
 * 三条横向滑动条（大类页签 / 饰品细分 / 颜色）：
 * 窄屏下左右两侧还有内容时叠一层渐隐，滚轮纵向滚动转横向滚动；
 * 渐隐与测量逻辑共用 useFadeScroll，这里只保留各自的键盘切换。
 */
const catbarEl = ref<HTMLElement | null>(null);
const {
  hasMore: catbarHasMore,
  hasLeft: catbarHasLeft,
  update: updateCatbarFade,
  observe: observeCatbar,
  onWheel: onCatbarWheel,
} = useFadeScroll(catbarEl);
const accbarEl = ref<HTMLElement | null>(null);
const {
  hasMore: accbarHasMore,
  hasLeft: accbarHasLeft,
  update: updateAccbarFade,
  observe: observeAccbar,
  onWheel: onAccbarWheel,
} = useFadeScroll(accbarEl);
const colorbarEl = ref<HTMLElement | null>(null);
const {
  hasMore: colorbarHasMore,
  hasLeft: colorbarHasLeft,
  update: updateColorbarFade,
  observe: observeColorbar,
  onWheel: onColorbarWheel,
} = useFadeScroll(colorbarEl);

/** 窗口尺寸 / 字体就绪后统一重测三条横条 */
function updateBarsFade(): void {
  updateCatbarFade();
  updateAccbarFade();
  updateColorbarFade();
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
  },
);

onMounted(() => {
  window.addEventListener('resize', updateBarsFade);
  observeCatbar();
  observeAccbar();
  observeColorbar();
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.ready.then(() => updateBarsFade());
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateBarsFade);
});
</script>

<template>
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
      class="accbar accbar--line"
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
</template>

<style scoped src="../views/wardrobe/bars.css"></style>
<style scoped src="../views/wardrobe/fbar.css"></style>
<style scoped src="../views/wardrobe/bars-responsive.css"></style>
