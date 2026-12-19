<script setup lang="ts">
/**
 * 多维筛选面板（桌面侧栏与窄屏底部抽屉共用）：
 * 品类 / 风格 / 获取途径 / 友邻尺码；同一维度内多选取「或」，维度之间取「且」。
 * 直接读写 wardrobe store，因此侧栏与抽屉的状态天然一致。
 */
import { computed } from 'vue';
import { useWardrobeStore } from '../stores/wardrobe';
import {
  ACQUISITION_CHANNEL_LABEL,
  CLOTHING_CATEGORY_LABEL,
  SIZE_LABEL,
  STYLE_LABEL,
  type AcquisitionChannel,
  type ClothingCategory,
  type Size,
  type StyleTag,
} from '../types';

const store = useWardrobeStore();

/** 在底部抽屉里使用时隐藏面板自带的标题行（抽屉 footer 已有重置按钮） */
withDefaults(defineProps<{ hideHead?: boolean }>(), { hideHead: false });

const CATEGORY_OPTIONS = Object.entries(CLOTHING_CATEGORY_LABEL).map(([value, label]) => ({
  value: value as ClothingCategory,
  label,
}));

const STYLE_OPTIONS = Object.entries(STYLE_LABEL).map(([value, label]) => ({
  value: value as StyleTag,
  label,
}));

const SOURCE_OPTIONS = Object.entries(ACQUISITION_CHANNEL_LABEL).map(([value, label]) => ({
  value: value as AcquisitionChannel,
  label,
}));

const SIZE_OPTIONS: readonly Size[] = ['S', 'M', 'L'];

const activeCount = computed(
  () =>
    store.filters.categories.length +
    store.filters.styles.length +
    store.filters.sources.length +
    store.filters.sizes.length,
);

function toggleCategory(value: ClothingCategory): void {
  store.toggleFilterValue('categories', value);
}

function toggleStyle(value: StyleTag): void {
  store.toggleFilterValue('styles', value);
}

function toggleSource(value: AcquisitionChannel): void {
  store.toggleFilterValue('sources', value);
}

function toggleSize(value: Size): void {
  store.toggleFilterValue('sizes', value);
}
</script>

<template>
  <div class="filters" :class="{ 'filters--embedded': hideHead }">
    <div v-if="!hideHead" class="filters__head">
      <h2 class="filters__title">筛选 <span v-if="activeCount > 0" class="filters__badge">{{ activeCount }}</span></h2>
      <button
        type="button"
        class="filters__reset"
        :disabled="!store.hasActiveFilters"
        @click="store.resetFilters()"
      >重置全部</button>
    </div>

    <fieldset class="filter-group">
      <legend class="filter-group__legend">品类</legend>
      <div class="filter-chips">
        <button
          v-for="option in CATEGORY_OPTIONS"
          :key="option.value"
          type="button"
          class="filter-chip"
          :class="{ 'is-active': store.filters.categories.includes(option.value) }"
          :aria-pressed="store.filters.categories.includes(option.value)"
          @click="toggleCategory(option.value)"
        >{{ option.label }}</button>
      </div>
    </fieldset>

    <fieldset class="filter-group">
      <legend class="filter-group__legend">风格</legend>
      <div class="filter-chips">
        <button
          v-for="option in STYLE_OPTIONS"
          :key="option.value"
          type="button"
          class="filter-chip"
          :class="{ 'is-active': store.filters.styles.includes(option.value) }"
          :aria-pressed="store.filters.styles.includes(option.value)"
          @click="toggleStyle(option.value)"
        >{{ option.label }}</button>
      </div>
    </fieldset>

    <fieldset class="filter-group">
      <legend class="filter-group__legend">获取途径</legend>
      <div class="filter-chips">
        <button
          v-for="option in SOURCE_OPTIONS"
          :key="option.value"
          type="button"
          class="filter-chip"
          :class="{ 'is-active': store.filters.sources.includes(option.value) }"
          :aria-pressed="store.filters.sources.includes(option.value)"
          @click="toggleSource(option.value)"
        >{{ option.label }}</button>
      </div>
    </fieldset>

    <fieldset class="filter-group">
      <legend class="filter-group__legend">友邻尺码</legend>
      <div class="filter-chips">
        <button
          v-for="size in SIZE_OPTIONS"
          :key="size"
          type="button"
          class="filter-chip"
          :class="{ 'is-active': store.filters.sizes.includes(size) }"
          :aria-pressed="store.filters.sizes.includes(size)"
          @click="toggleSize(size)"
        >{{ SIZE_LABEL[size] }}</button>
      </div>
      <p class="filter-group__hint">任意一个所选尺码能穿就会显示；服饰的固定颜色和材质不参与筛选。</p>
    </fieldset>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.filters__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.filters__title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.filters__badge {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: var(--r-pill);
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.filters__reset {
  padding: 4px 2px;
  font-size: 12px;
  font-weight: 600;
  color: var(--primary);
  transition: opacity 0.18s ease;
}

.filters__reset:disabled {
  opacity: 0.45;
  color: var(--muted);
  cursor: default;
}

.filter-group {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.filter-group + .filter-group {
  border-top: 1px dashed var(--line);
  padding-top: 14px;
}

.filter-group__legend {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 9px;
  padding: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.filter-group__legend::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-chip {
  height: 30px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease;
}

.filter-chip:hover {
  background: var(--surface-3);
  color: var(--ink);
}

.filter-chip.is-active {
  border-color: color-mix(in srgb, var(--primary) 45%, transparent);
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}

.filter-group__hint {
  margin-top: 9px;
  font-size: 11.5px;
  line-height: 1.65;
  color: var(--muted);
}
</style>
