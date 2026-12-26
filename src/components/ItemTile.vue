<script setup lang="ts">
/**
 * 图鉴卡片（浏览用，不是勾选按钮）：
 * - 服饰：展示部位、名称、固定风格标签与全部固定颜色（多色时换行全部列出，不做「主色 +N」折叠）；
 *   友邻尺码不在图鉴卡片上展示，只在点击进入的图鉴详情页里给出；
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
  STYLE_LABEL,
  type ClothingItem,
  type ColorSwatch,
  type MakeupItem,
} from '../types';

const props = defineProps<{ item: ClothingItem | MakeupItem }>();

const store = useWardrobeStore();

const isClothing = computed(() => 'category' in props.item);

/** 已拥有标记：直接读共享 store，任何地方切换拥有状态都会即时反映到卡片角标 */
const owned = computed(() => store.isOwned(props.item.id));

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
/** 真实图是否已加载完成（加载中显示流光占位并淡入） */
const imageLoaded = ref(false);
watch(
  () => props.item.image,
  () => {
    imageFailed.value = false;
    imageLoaded.value = false;
  },
);
const showImage = computed(() => Boolean(props.item.image) && !imageFailed.value);

const colorText = computed(() => {
  const colors = clothing.value?.colors ?? [];
  return colors.length > 0 ? colors.map((color) => CLOTHING_COLOR_LABEL[color]).join(' / ') : '未标注';
});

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
    <span class="wiki-tile__art" :class="{ 'is-image-loading': showImage && !imageLoaded, 'has-owned': owned }">
      <span class="wiki-tile__cat">{{ kindLabel }}</span>
      <span class="wiki-tile__ring" aria-hidden="true"></span>
      <span class="wiki-tile__glyph" :class="{ 'has-image': showImage }">
        <img
          v-if="showImage"
          class="wiki-tile__img"
          :class="{ 'is-loaded': imageLoaded }"
          :src="item.image"
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          @load="imageLoaded = true"
          @error="imageFailed = true"
        />
        <ItemGlyph v-else :kind="glyphKind" />
      </span>
      <span v-if="suitPartCount > 0" class="wiki-tile__badge">{{ suitPartCount }} 件套</span>
      <span v-else-if="!isClothing" class="wiki-tile__badge">可换色</span>
      <span v-if="owned" class="wiki-tile__owned">已拥有</span>
    </span>

    <span class="wiki-tile__info">
      <span class="wiki-tile__name">{{ item.name }}</span>

      <template v-if="isClothing">
        <span class="wiki-tile__tags">
          <span v-for="label in styleLabels" :key="label" class="mini-tag">{{ label }}</span>
        </span>
        <span class="wiki-tile__meta">
          <span class="wiki-tile__color" :title="`固定颜色：${colorText}`">
            <i aria-hidden="true"></i>
            <span class="wiki-tile__color-text">{{ colorText }}</span>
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
  /* 顶部角标条（分类 / 已拥有 / 可换色）不参与图片居中，避免长角标被图片压住 */
  aspect-ratio: 16 / 11.6;
  padding: 38px 0 2px;
  overflow: hidden;
  background: var(--tint-bg);
}

.wiki-tile__art.is-image-loading::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    100deg,
    transparent 20%,
    color-mix(in srgb, var(--card) 58%, transparent) 50%,
    transparent 80%
  );
  background-size: 220% 100%;
  animation: tile-shimmer 1.15s linear infinite;
  pointer-events: none;
}

@keyframes tile-shimmer {
  from {
    background-position: 180% 0;
  }

  to {
    background-position: -40% 0;
  }
}

.wiki-tile__ring {
  position: absolute;
  width: 50%;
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
  z-index: 2;
  display: block;
  width: 44%;
  height: 70%;
  color: var(--tint-ink);
  transition: transform 0.25s var(--ease-out);
}

.wiki-tile:hover .wiki-tile__glyph {
  transform: scale(1.06) rotate(-2deg);
}

.wiki-tile__glyph.has-image {
  width: 58%;
  height: 100%;
}

.wiki-tile__img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 12px rgba(40, 30, 20, 0.16));
  opacity: 0;
  transition: opacity 0.22s ease;
}

.wiki-tile__img.is-loaded {
  opacity: 1;
}

.wiki-tile__cat {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;
  padding: 3px 9px;
  border-radius: var(--r-pill);
  /* 不透明底：卡片很多，角标不再用 backdrop-filter，滚动时省掉大量模糊合成 */
  background: var(--card);
  color: var(--tint-ink);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.04em;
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
  font-size: 12px;
  font-weight: 700;
  line-height: 1.5;
  box-shadow: var(--shadow-xs);
}

.wiki-tile__art.has-owned .wiki-tile__badge {
  top: 40px;
}

.wiki-tile__owned {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  padding: 3px 9px;
  border-radius: var(--r-pill);
  background: var(--primary);
  color: var(--on-primary);
  font-size: 12px;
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
  font-size: 16px;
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
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.wiki-tile__meta {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-top: 1px;
  font-size: 12px;
  color: var(--muted);
}

.wiki-tile__color {
  display: flex;
  flex: 0 1 auto;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
  line-height: 1.6;
}

.wiki-tile__color i {
  flex: none;
  width: 10px;
  height: 10px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--dot);
  box-shadow: 0 0 0 1px var(--line-strong);
}

/* 多色全部列出：色点对齐首行，色名换行继续排 */
.wiki-tile__color-text {
  min-width: 0;
  overflow-wrap: anywhere;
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
  font-size: 12px;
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
    aspect-ratio: 4 / 3.35;
    padding: 32px 0 4px;
  }

  .wiki-tile__glyph {
    width: 42%;
    height: 62%;
  }

  .wiki-tile__glyph.has-image {
    width: 54%;
    height: 96%;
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
    font-size: 12px;
  }

  .wiki-tile__badge {
    top: 8px;
    right: 8px;
    padding: 2px 7px;
    font-size: 12px;
  }
}

/* 手机端图片加载占位用静态底色，不再让流光动画在快速滚动时持续重绘 */
@media (max-width: 859px) {
  .wiki-tile__art.is-image-loading::after {
    animation: none;
  }
}
</style>
