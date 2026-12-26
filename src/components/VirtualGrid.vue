<script setup lang="ts" generic="T">
/**
 * 窗口滚动虚拟列表（散件 / 套装 / 图鉴共用）：
 * - 用 @tanstack/vue-virtual 的窗口虚拟器：只渲染视口附近的行，全部结果共用一个文档滚动条，
 *   不再有「加载更多」；滚动条的占比按全部结果计算；
 * - 非单列时按容器宽度自动决定列数（与旧的 auto-fill minmax 网格视觉一致），
 *   每一行用 ResizeObserver 动态量高度（颜色换行可能让同行卡片变高）；
 * - 列表内容引用变化（切页签 / 改筛选 / 改搜索 / 换套装分组）时回到列表开头；
 * - 外层元素是普通的文档流块，上方筛选区变高 / 变矮后会在内容变化时重新对齐 scrollMargin。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  useWindowVirtualizer,
  type Key,
  type VirtualItem,
  type Virtualizer,
} from '@tanstack/vue-virtual';

const props = withDefaults(
  defineProps<{
    items: readonly T[];
    /** 自动列数时每列的最小宽度（px） */
    minColumnWidth?: number;
    /** 卡片之间的行列间距（px） */
    gap?: number;
    /** 行与行之间的间距（px）；不传时与 gap 相同 */
    rowGap?: number;
    /** 单列布局（套装卡片用） */
    singleColumn?: boolean;
    /** 尚未量到真实高度时的行高估计（px） */
    estimateSize?: number;
    /**
     * 列表内容变化时是否把页面滚回列表开头（默认 true，用于切页签 / 改筛选）。
     * 衣橱里的候选清单会因「换上一件」而变化，不应把用户滚回顶部，传 false 关闭。
     */
    resetOnItemsChange?: boolean;
  }>(),
  { minColumnWidth: 168, gap: 16, singleColumn: false, estimateSize: 240, resetOnItemsChange: true },
);

interface RowEntry {
  item: T;
  index: number;
}

interface GridRow {
  index: number;
  entries: RowEntry[];
}

const rootEl = ref<HTMLElement | null>(null);
const containerWidth = ref(0);
/** 列表顶部相对文档的偏移；窗口虚拟器用它把「文档坐标」换算成列表内坐标 */
const scrollMargin = ref(0);
/** 行距：传给虚拟器的 gap 选项，让每行的高度估算里带上行与行的间距 */
const rowGap = computed(() => props.rowGap ?? props.gap);
/**
 * 切换页签 / 筛选时列表会瞬间变短：虚拟器还拿着旧的滚动偏移做「行高修正」，
 * 会把刚回到顶部的窗口又拉回底部。重置期间先关掉这套修正，等新行测量稳定后再恢复。
 */
let suppressScrollAdjust = false;

const columns = computed(() => {
  if (props.singleColumn) return 1;
  const width = containerWidth.value;
  if (width <= 0) return 1;
  /**
   * 按容器宽度自适应列数（不依赖窗口媒体查询，100% 缩放的手机视口优先）：
   * - 窄容器（<520px）：360dp 手机 100% 缩放时内容区约 328px，旧的 floor(344/184)=1 会把卡片撑成整行；
   *   这里把窄屏卡宽按 148px 估算，并保证 320~430px 宽手机至少 2 列（320 宽时每列约 136px）。
   * - 宽容器：沿用 minColumnWidth + gap 的向下取整算法，桌面列数不变（1440 宽时 5 列）。
   */
  if (width < 520) {
    return Math.max(width >= 280 ? 2 : 1, Math.floor((width + props.gap) / (148 + props.gap)));
  }
  return Math.max(1, Math.floor((width + props.gap) / (props.minColumnWidth + props.gap)));
});

const rows = computed<GridRow[]>(() => {
  const cols = columns.value;
  const out: GridRow[] = [];
  for (let start = 0; start < props.items.length; start += cols) {
    const entries: RowEntry[] = [];
    const end = Math.min(start + cols, props.items.length);
    for (let i = start; i < end; i += 1) entries.push({ item: props.items[i] as T, index: i });
    out.push({ index: out.length, entries });
  }
  return out;
});

/** 视口外多渲染几行：手机 2 列时给到 6 行（快滑也不容易出现空白/刚挂载就卸载），宽屏保持 3 行 */
const overscanRows = computed(() => {
  if (props.singleColumn) return 4;
  return columns.value <= 2 ? 6 : 3;
});

/**
 * 行高修正规则：只有「行完整位于视口上方，且不是向上滚动」时才补行高差；
 * 重置内容、或点「回到顶部」这类向上滚动期间一律不修正，避免把用户往上滚的位移拉回去。
 */
function shouldAdjustScrollPosition(
  item: VirtualItem<Key>,
  _delta: number,
  instance: Virtualizer<Window, Element, Key>,
): boolean {
  return (
    !suppressScrollAdjust &&
    item.start + item.size <= (instance.scrollOffset ?? 0) &&
    instance.scrollDirection !== 'backward'
  );
}

const virtualizer = useWindowVirtualizer(computed(() => ({
  count: rows.value.length,
  estimateSize: () => props.estimateSize,
  // 行距交给虚拟器计算（每行实测高度 + gap），列距由 rowStyleOf 里的 columnGap 控制
  gap: rowGap.value,
  overscan: overscanRows.value,
  scrollMargin: scrollMargin.value,
  shouldAdjustScrollPositionOnItemSizeChange: shouldAdjustScrollPosition,
})));

// @tanstack/virtual-core 3.22.2 的 resizeItem 读的是实例上的 shouldAdjustScrollPositionOnItemSizeChange，
// 只在 options 里传会被静默忽略（行高首次测量会无视滚动方向照修，导致向上回顶时平滑滚动被打断）。
// 这里同时挂到实例上，新旧版本都能生效。
(virtualizer.value as unknown as {
  shouldAdjustScrollPositionOnItemSizeChange?: typeof shouldAdjustScrollPosition;
}).shouldAdjustScrollPositionOnItemSizeChange = shouldAdjustScrollPosition;

const virtualRows = computed(() => virtualizer.value.getVirtualItems());
const totalSize = computed(() => virtualizer.value.getTotalSize());
/**
 * 占位高度：这一版 @tanstack/virtual-core 的 getTotalSize() 已经包含 scrollMargin（第一行从
 * scrollMargin 开始、最后一行 end 也含它），占位块直接从列表顶部起算，所以不能再减 scrollMargin，
 * 否则列表底部的行会溢出占位块、被手机固定底栏压住。
 */
const sizerHeight = computed(() => Math.max(0, totalSize.value));

function updateScrollMargin(): void {
  const el = rootEl.value;
  if (el === null) return;
  scrollMargin.value = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
}

function measureRow(el: unknown): void {
  if (el instanceof Element) virtualizer.value.measureElement(el);
}

let resizeObserver: ResizeObserver | null = null;
/** ResizeObserver 的回调里直接改列数会再触发行高变化，浏览器可能报 "ResizeObserver loop"；推迟到下一帧再量 */
let resizeFrame = 0;

function syncWidth(): void {
  const el = rootEl.value;
  if (el === null) return;
  containerWidth.value = el.clientWidth;
  updateScrollMargin();
}

function onWindowResize(): void {
  updateScrollMargin();
}

/** 行 -> translateY（提前算好，模板里按行 index 取） */
const rowTransforms = computed(() => {
  const map = new Map<number, number>();
  for (const row of virtualRows.value) map.set(row.index, Math.round(row.start - scrollMargin.value));
  return map;
});

function rowStyleOf(index: number): Record<string, string> {
  return {
    transform: `translateY(${rowTransforms.value.get(index) ?? 0}px)`,
    gridTemplateColumns: columns.value === 1 ? 'minmax(0, 1fr)' : `repeat(${columns.value}, minmax(0, 1fr))`,
    columnGap: `${props.gap}px`,
  };
}

/** 列数变化后清掉旧行高缓存并重新对齐 */
watch(columns, async () => {
  await nextTick();
  virtualizer.value.measure();
  updateScrollMargin();
});

/** 估计行高变化时也重新测量 */
watch(
  () => props.estimateSize,
  async () => {
    await nextTick();
    virtualizer.value.measure();
  },
);

/** 列表内容引用变化：重新对齐列表顶部；若用户正滚在列表下方，回到列表开头 */
watch(
  () => props.items,
  async () => {
    // 必须是 pre（默认）：在组件用新 items 渲染、子行 ref 触发 measureElement 之前就先把修正关掉；
    // 之前用 flush:'post' 时新行已经带着旧 scrollOffset 量过一遍，会把窗口又修回底部。
    suppressScrollAdjust = true;
    await nextTick();
    updateScrollMargin();
    if (props.resetOnItemsChange && window.scrollY > scrollMargin.value + 2) {
      // 吸顶顶栏会盖住文档顶部，回列表开头时把顶栏高度让出来，让列表第一行正好露在顶栏下方
      const header = document.querySelector<HTMLElement>('.site-header');
      const headerHeight = header ? Math.round(header.getBoundingClientRect().height) : 0;
      // 走虚拟器自己的滚动命令（scrollToOffset），它会把这次滚动登记为「命令进行中」，
      // 新行测量时就不会再用旧偏移做行高修正；同时必须用 instant：
      // 全局 html 设了 scroll-behavior: smooth，'auto' 会沿用平滑滚动，列表变矮时动画会被打断回不到顶部
      virtualizer.value.scrollToOffset(Math.max(0, scrollMargin.value - headerHeight), { behavior: 'instant' });
    }
    virtualizer.value.measure();
    // 等新行的 ResizeObserver 量完（两帧）再恢复行高修正，避免用旧偏移把页面拉回去
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    suppressScrollAdjust = false;
  },
);

onMounted(() => {
  containerWidth.value = rootEl.value?.clientWidth ?? 0;
  updateScrollMargin();
  if (typeof ResizeObserver !== 'undefined' && rootEl.value !== null) {
    resizeObserver = new ResizeObserver(() => {
      if (resizeFrame !== 0) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        syncWidth();
      });
    });
    resizeObserver.observe(rootEl.value);
    // 页面上方的其他内容（如展示卡展开 / 收起搭配码）也可能改变列表的文档位置：
    // 观察 body 的尺寸变化，及时重新对齐 scrollMargin，避免虚拟行与真实点击位置错位。
    resizeObserver.observe(document.body);
  }
  window.addEventListener('resize', onWindowResize);
  void document.fonts?.ready.then(() => updateScrollMargin());
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (resizeFrame !== 0) {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
  }
  window.removeEventListener('resize', onWindowResize);
});
</script>

<template>
  <div ref="rootEl" class="vgrid">
    <div class="vgrid__sizer" :style="{ height: `${sizerHeight}px` }">
      <div
        v-for="row in virtualRows"
        :key="String(row.key)"
        :ref="measureRow"
        :data-index="row.index"
        class="vgrid__row"
        :style="rowStyleOf(row.index)"
      >
        <template v-for="entry in rows[row.index]?.entries ?? []" :key="entry.index">
          <slot :item="entry.item" :index="entry.index" />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vgrid {
  position: relative;
  width: 100%;
}

.vgrid__sizer {
  position: relative;
  width: 100%;
}

.vgrid__row {
  position: absolute;
  top: 0;
  left: 0;
  display: grid;
  align-items: stretch;
  width: 100%;
}
</style>
