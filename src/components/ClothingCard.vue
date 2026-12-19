<script setup lang="ts">
/**
 * 服饰卡片：
 * - 展示部位、名称、固定风格标签、固定颜色与友邻尺码（S/M/L，可穿为实心小方块）；
 * - 可选中模式下是一个切换按钮（aria-pressed），选中时高亮并出现对勾；
 * - 图鉴等浏览场景把 selectable 设为 false，仅作为「查看详情」按钮。
 */
import { computed } from 'vue';
import ItemGlyph from './ItemGlyph.vue';
import {
  ACCESSORY_SLOT_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  STYLE_LABEL,
  type ClothingItem,
} from '../types';
import { getClothingSlot } from '../stores/wardrobe';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import { tintForStyle, type TintName } from '../lib/tints';

const props = withDefaults(
  defineProps<{
    item: ClothingItem;
    selected?: boolean;
    /** 是否显示为可勾选的搭配按钮；false 时为普通浏览按钮 */
    selectable?: boolean;
    /** 可选的顶部配色主题；不传则按第一个风格标签自动取色 */
    tint?: TintName;
  }>(),
  { selected: false, selectable: true, tint: undefined },
);

const emit = defineEmits<{ activate: [] }>();

const ALL_SIZES = ['S', 'M', 'L'] as const;

const tintName = computed<TintName>(() => props.tint ?? tintForStyle(props.item.styles[0]));

const slot = computed(() => getClothingSlot(props.item));

const categoryLabel = computed(() =>
  props.item.category === 'accessory'
    ? `饰品 · ${ACCESSORY_SLOT_LABEL[props.item.accessorySlot]}`
    : CLOTHING_CATEGORY_LABEL[props.item.category],
);

const colorText = computed(() =>
  props.item.colors.map((color) => CLOTHING_COLOR_LABEL[color]).join(' / '),
);

const colorDot = computed(() => CLOTHING_COLOR_HEX[props.item.colors[0] ?? 'beige']);
</script>

<template>
  <button
    type="button"
    class="item-card"
    :class="{ 'is-selected': selected, 'is-browse': !selectable }"
    :style="{
      '--tint-bg': `var(--tint-${tintName}-bg)`,
      '--tint-ink': `var(--tint-${tintName}-ink)`,
      '--dot': colorDot,
    }"
    :aria-pressed="selectable ? selected : undefined"
    @click="emit('activate')"
  >
    <span class="item-card__art">
      <span class="item-card__cat">{{ categoryLabel }}</span>
      <span class="item-card__ring" aria-hidden="true"></span>
      <span class="item-card__glyph"><ItemGlyph :kind="slot" /></span>
      <span v-if="selected" class="item-card__check" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4.5 10.5l3.6 3.6 7.4-8" />
        </svg>
      </span>
    </span>

    <span class="item-card__info">
      <span class="item-card__name">{{ item.name }}</span>
      <span class="item-card__tags">
        <span v-for="style in item.styles" :key="style" class="mini-tag">{{ STYLE_LABEL[style] }}</span>
      </span>
      <span class="item-card__meta">
        <span class="item-card__color" :title="`固定颜色：${colorText}`">
          <i aria-hidden="true"></i>{{ colorText }}
        </span>
        <span class="item-card__sizes" :aria-label="`可穿尺码：${item.availableSizes.join('、')}`">
          <span
            v-for="size in ALL_SIZES"
            :key="size"
            class="size-dot"
            :class="{ 'is-on': item.availableSizes.includes(size) }"
            aria-hidden="true"
          >{{ size }}</span>
        </span>
      </span>
    </span>
  </button>
</template>

<style scoped>
.item-card {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  overflow: hidden;
  text-align: left;
  color: var(--ink);
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-xs);
  transition:
    transform 0.18s var(--ease-out),
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.item-card:hover {
  transform: translateY(-3px);
  border-color: var(--line-strong);
  box-shadow: var(--shadow-card);
}

.item-card:active {
  transform: translateY(-1px) scale(0.992);
}

.item-card.is-selected {
  border-color: var(--primary);
  box-shadow:
    0 0 0 2px var(--primary),
    var(--shadow-card);
}

.item-card__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--tint-bg);
}

.item-card__ring {
  position: absolute;
  width: 58%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px dashed var(--tint-ink);
  opacity: 0.28;
  transition: transform 0.5s var(--ease-out);
}

.item-card:hover .item-card__ring {
  transform: rotate(24deg) scale(1.04);
}

.item-card__glyph {
  position: relative;
  display: block;
  width: 44%;
  height: 56%;
  color: var(--tint-ink);
  transition: transform 0.25s var(--ease-out);
}

.item-card:hover .item-card__glyph {
  transform: scale(1.06) rotate(-2deg);
}

.item-card__cat {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1;
  padding: 3px 9px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--card) 72%, transparent);
  color: var(--tint-ink);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.04em;
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.item-card__check {
  position: absolute;
  top: 9px;
  right: 9px;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: var(--primary);
  color: var(--on-primary);
  box-shadow: 0 4px 10px -4px color-mix(in srgb, var(--primary) 80%, transparent);
}

.item-card__check svg {
  width: 14px;
  height: 14px;
}

.item-card__info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 13px 13px;
}

.item-card__name {
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.01em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  min-height: 20px;
}

.mini-tag {
  padding: 1.5px 8px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
}

.item-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 1px;
  font-size: 11.5px;
  color: var(--muted);
}

.item-card__color {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-card__color i {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--dot);
  box-shadow: 0 0 0 1px var(--line-strong);
}

.item-card__sizes {
  display: inline-flex;
  flex: none;
  gap: 3px;
}

.size-dot {
  display: grid;
  place-items: center;
  width: 17px;
  height: 17px;
  border-radius: 6px;
  border: 1px solid transparent;
  color: var(--muted);
  opacity: 0.42;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1;
}

.size-dot.is-on {
  opacity: 1;
  color: var(--ink-soft);
  background: var(--surface-2);
  border-color: var(--line);
}

@media (max-width: 600px) {
  .item-card__art {
    aspect-ratio: 4 / 3;
  }

  .item-card__glyph {
    width: 42%;
    height: 52%;
  }

  .item-card__info {
    gap: 7px;
    padding: 10px 11px 11px;
  }

  .item-card__name {
    font-size: 14px;
  }

  .item-card__cat {
    top: 8px;
    left: 8px;
    padding: 2px 7px;
    font-size: 10px;
  }

  .item-card__check {
    top: 7px;
    right: 7px;
    width: 23px;
    height: 23px;
  }
}
</style>
