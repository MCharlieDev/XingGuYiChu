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
import { useWindowVirtualizer } from '@tanstack/vue-virtual';

const props = withDefaults(
  defineProps<{
    items: readonly T[];
    /** 自动列数时每列的最小宽度（px） */
    minColumnWidth?: number;
    /** 卡片之间的行列间距（px） */
    gap?: number;
    /** 单列布局（套装卡片用） */
    singleColumn?: boolean;
    /** 尚未量到真实高度时的行高估计（px） */
    estimateSize?: number;
  }>(),
  { minColumnWidth: 168, gap: 16, singleColumn: false, estimateSize: 240 },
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

const columns = computed(() => {
  if (props.singleColumn) return 1;
  if (containerWidth.value <= 0) return 1;
  return Math.max(1, Math.floor((containerWidth.value + props.gap) / (props.minColumnWidth + props.gap)));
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

const virtualizer = useWindowVirtualizer(computed(() => ({
  count: rows.value.length,
  estimateSize: () => props.estimateSize,
  overscan: 3,
  scrollMargin: scrollMargin.value,
})));

const virtualRows = computed(() => virtualizer.value.getVirtualItems());
const totalSize = computed(() => virtualizer.value.getTotalSize());
/** 占位高度只算内容本身（getTotalSize 含 scrollMargin） */
const sizerHeight = computed(() => Math.max(0, totalSize.value - scrollMargin.value));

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
    gap: `${props.gap}px`,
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
    await nextTick();
    updateScrollMargin();
    virtualizer.value.measure();
    if (window.scrollY > scrollMargin.value + 2) {
      window.scrollTo({ top: scrollMargin.value, behavior: 'auto' });
    }
  },
  { flush: 'post' },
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
