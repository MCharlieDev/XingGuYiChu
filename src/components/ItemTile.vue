<script setup lang="ts">
/**
 * 图鉴卡片（浏览用，不是勾选按钮）：
 * - 服饰：展示部位、名称、固定风格标签、固定颜色与可穿尺码；
 * - 妆发：展示类别、名称、可换颜色的色点与可选数量，并标出「可换色」。
 * 整张卡是一个 RouterLink，点击进入 /wiki/:id 详情页。
 */
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import ItemGlyph from './ItemGlyph.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import { glyphKindForItem, tintForStyle, type GlyphKind, type TintName } from '../lib/tints';
import {
  ACCESSORY_SLOT_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  MAKEUP_KIND_LABEL,
  SIZE_LABEL,
  STYLE_LABEL,
  type ClothingItem,
  type ColorSwatch,
  type MakeupItem,
  type Size,
} from '../types';

const props = defineProps<{ item: ClothingItem | MakeupItem }>();

const store = useWardrobeStore();

const ALL_SIZES: readonly Size[] = ['S', 'M', 'L'];

const isClothing = computed(() => 'category' in props.item);

const clothing = computed<ClothingItem | null>(() => (isClothing.value ? (props.item as ClothingItem) : null));
const makeup = computed<MakeupItem | null>(() => (isClothing.value ? null : (props.item as MakeupItem)));

const tintName = computed<TintName>(() => {
  if (clothing.value) return tintForStyle(clothing.value.styles[0]);
  const kind = makeup.value?.kind;
  if (kind === 'hair') return 'clay';
  if (kind === 'eye') return 'violet';
  return 'honey';
});

/** 卡面左上角的小标签：服饰给部位，妆发给类别 */
const kindLabel = computed(() => {
  const c = clothing.value;
  if (c) {
    return c.category === 'accessory'
      ? `饰品 · ${ACCESSORY_SLOT_LABEL[c.accessorySlot]}`
      : CLOTHING_CATEGORY_LABEL[c.category];
  }
  return makeup.value ? MAKEUP_KIND_LABEL[makeup.value.kind] : '';
});

const glyphKind = computed<GlyphKind>(() => glyphKindForItem(props.item));

/** 套装卡片右上角的徽标数字：包含几件组件；散件与妆发为 0 */
const suitPartCount = computed(() => {
  const c = clothing.value;
  return c !== null && c.category === 'suit' ? c.components.length : 0;
});

const styleLabels = computed<string[]>(() =>
  clothing.value ? clothing.value.styles.map((style) => STYLE_LABEL[style]) : [],
);

const colorDot = computed(() => CLOTHING_COLOR_HEX[clothing.value?.colors[0] ?? 'grey']);

/** 真实物品图：有 image 就显示，加载失败时自动回退到占位字形 */
const imageFailed = ref(false);
watch(
  () => props.item.image,
  () => {
    imageFailed.value = false;
  },
);
const showImage = computed(() => Boolean(props.item.image) && !imageFailed.value);

const colorText = computed(() => {
  const colors = clothing.value?.colors ?? [];
  return colors.length > 0 ? colors.map((color) => CLOTHING_COLOR_LABEL[color]).join(' / ') : '未标注';
});

/** 图鉴卡片上的短色名（多色时「主色 +N」），完整色名放在 title 里 */
const colorShort = computed(() => {
  const colors = clothing.value?.colors ?? [];
  const [lead] = colors;
  if (lead === undefined) return '未标注';
  const leadLabel = CLOTHING_COLOR_LABEL[lead];
  return colors.length > 1 ? `${leadLabel} +${colors.length - 1}` : leadLabel;
});

const sizeFlags = computed<{ size: Size; on: boolean; label: string }[]>(() =>
  ALL_SIZES.map((size) => ({
    size,
    on: clothing.value ? clothing.value.availableSizes.includes(size) : false,
    label: SIZE_LABEL[size],
  })),
);

const sizeAria = computed(() =>
  clothing.value ? `可穿尺码：${clothing.value.availableSizes.join('、')}` : '',
);

/** 妆发：只取当前物品 supported 的固定色盘色号 */
const swatches = computed<{ id: string; name: string; hex: string }[]>(() => {
  const m = makeup.value;
  const colors = store.palette;
  if (!m || colors === null) return [];
  const palette: readonly ColorSwatch[] = colors[m.kind];
  return palette
    .filter((color) => m.availableColorIds.includes(color.id))
    .map((color) => ({ id: color.id, name: color.name, hex: color.hex }));
});

const swatchAria = computed(() => {
  if (!makeup.value) return '';
  return `可选颜色：${swatches.value.map((swatch) => swatch.name).join('、')}`;
});
</script>

<template>
  <RouterLink
    class="wiki-tile"
    :to="{ name: 'wiki-item', params: { id: item.id } }"
    :style="{
      '--tint-bg': `var(--tint-${tintName}-bg)`,
      '--tint-ink': `var(--tint-${tintName}-ink)`,
      '--dot': colorDot,
    }"
  >
    <span class="wiki-tile__art">
      <span class="wiki-tile__cat">{{ kindLabel }}</span>
      <span class="wiki-tile__ring" aria-hidden="true"></span>
      <span class="wiki-tile__glyph" :class="{ 'has-image': showImage }">
        <img
          v-if="showImage"
          class="wiki-tile__img"
          :src="item.image"
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          @error="imageFailed = true"
        />
        <ItemGlyph v-else :kind="glyphKind" />
      </span>
      <span v-if="suitPartCount > 0" class="wiki-tile__badge">{{ suitPartCount }} 件套</span>
      <span v-else-if="!isClothing" class="wiki-tile__badge">可换色</span>
    </span>

    <span class="wiki-tile__info">
      <span class="wiki-tile__name">{{ item.name }}</span>

      <template v-if="isClothing">
        <span class="wiki-tile__tags">
          <span v-for="label in styleLabels" :key="label" class="mini-tag">{{ label }}</span>
        </span>
        <span class="wiki-tile__meta">
          <span class="wiki-tile__color" :title="`固定颜色：${colorText}`">
            <i aria-hidden="true"></i>{{ colorShort }}
          </span>
          <span v-if="(clothing?.availableSizes.length ?? 0) > 0" class="wiki-tile__sizes" :aria-label="sizeAria">
            <span
              v-for="flag in sizeFlags"
              :key="flag.size"
              class="size-dot"
              :class="{ 'is-on': flag.on }"
              aria-hidden="true"
            >{{ flag.size }}</span>
          </span>
        </span>
      </template>

      <template v-else>
        <span class="wiki-tile__swatches" role="img" :aria-label="swatchAria">
          <i
            v-for="swatch in swatches"
            :key="swatch.id"
            :style="{ background: swatch.hex }"
            :title="swatch.name"
            aria-hidden="true"
          ></i>
          <span v-if="swatches.length === 0" class="wiki-tile__swatches-empty">暂无可用色号</span>
        </span>
        <span class="wiki-tile__meta">
          <span>可选 {{ swatches.length }} 种颜色</span>
          <span class="wiki-tile__more" aria-hidden="true">查看
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </span>
        </span>
      </template>
    </span>
  </RouterLink>
</template>

<style scoped>
.wiki-tile {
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

.wiki-tile:hover {
  transform: translateY(-3px);
  border-color: var(--line-strong);
  box-shadow: var(--shadow-card);
}

.wiki-tile:active {
  transform: translateY(-1px) scale(0.992);
}

.wiki-tile__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--tint-bg);
}

.wiki-tile__ring {
  position: absolute;
  width: 58%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px dashed var(--tint-ink);
  opacity: 0.28;
  transition: transform 0.5s var(--ease-out);
}

.wiki-tile:hover .wiki-tile__ring {
  transform: rotate(24deg) scale(1.04);
}

.wiki-tile__glyph {
  position: relative;
  display: block;
  width: 44%;
  height: 56%;
  color: var(--tint-ink);
  transition: transform 0.25s var(--ease-out);
}

.wiki-tile:hover .wiki-tile__glyph {
  transform: scale(1.06) rotate(-2deg);
}

.wiki-tile__glyph.has-image {
  width: 58%;
  height: 84%;
}

.wiki-tile__img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 12px rgba(40, 30, 20, 0.16));
}

.wiki-tile__cat {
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

.wiki-tile__badge {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  padding: 3px 9px;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--primary);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.5;
  box-shadow: var(--shadow-xs);
}

.wiki-tile__info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 13px 13px;
}

.wiki-tile__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.01em;
}

.wiki-tile__tags {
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

.wiki-tile__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 1px;
  font-size: 11.5px;
  color: var(--muted);
}

.wiki-tile__color {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wiki-tile__color i {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--dot);
  box-shadow: 0 0 0 1px var(--line-strong);
}

.wiki-tile__sizes {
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

.wiki-tile__swatches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-height: 20px;
}

.wiki-tile__swatches i {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  box-shadow:
    0 0 0 1px var(--line-strong),
    inset 0 0 0 2px color-mix(in srgb, var(--card) 26%, transparent);
}

.wiki-tile__swatches-empty {
  font-size: 11px;
  color: var(--muted);
}

.wiki-tile__more {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  color: var(--tint-ink);
  font-weight: 600;
}

@media (max-width: 600px) {
  .wiki-tile__art {
    aspect-ratio: 4 / 3;
  }

  .wiki-tile__glyph {
    width: 42%;
    height: 52%;
  }

  .wiki-tile__glyph.has-image {
    width: 54%;
    height: 80%;
  }

  .wiki-tile__info {
    gap: 7px;
    padding: 10px 11px 11px;
  }

  .wiki-tile__name {
    font-size: 14px;
  }

  .wiki-tile__cat {
    top: 8px;
    left: 8px;
    padding: 2px 7px;
    font-size: 10px;
  }

  .wiki-tile__badge {
    top: 8px;
    right: 8px;
    padding: 2px 7px;
    font-size: 10px;
  }
}
</style>
