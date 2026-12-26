<script setup lang="ts">
/**
 * 搭配工作区的服饰卡片：
 * - 正面：部位、名称、固定风格标签与全部固定颜色；已拥有时右上角加「已拥有」布标；
 * - 点右下角的翻面图标翻到背面：背面只有「查看详情」「标记已拥有 / 取消已拥有」两个动作，
 *   不展示任何词条字段；翻面状态只存在组件本地，虚拟滚动回收 / 出屏后会回到正面；
 * - 可选中模式下正面是切换按钮（aria-pressed），选中时高亮并出现对勾；
 * - 图鉴等浏览场景把 selectable 设为 false，仅作为「查看详情」按钮。
 */
import { computed, ref, watch } from 'vue';
import ItemGlyph from './ItemGlyph.vue';
import {
  ACCESSORY_SLOT_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  STYLE_LABEL,
  type WearableClothingItem,
} from '../types';
import { getClothingSlot } from '../stores/wardrobe';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import { tintForStyle, type TintName } from '../lib/tints';
import { xingguangStationLinkFor } from '../lib/xingguangStation';

const props = withDefaults(
  defineProps<{
    item: WearableClothingItem;
    selected?: boolean;
    /** 是否显示为可勾选的搭配按钮；false 时为普通浏览按钮 */
    selectable?: boolean;
    /** 可选的顶部配色主题；不传则按第一个风格标签自动取色 */
    tint?: TintName;
    /** 这件散件是否已标记为已拥有 */
    owned?: boolean;
  }>(),
  { selected: false, selectable: true, tint: undefined, owned: false },
);

const emit = defineEmits<{ activate: []; openDetail: []; toggleOwned: [] }>();

/** 卡片是否翻到了背面（组件本地状态；卸载 / 回收后自动回到正面） */
const flipped = ref(false);

// 虚拟列表复用同一个组件实例渲染不同物品时，把翻面状态收回来
watch(
  () => props.item.id,
  () => {
    flipped.value = false;
  },
);

const tintName = computed<TintName>(() => props.tint ?? tintForStyle(props.item.styles[0]));

const slot = computed(() => getClothingSlot(props.item));

const categoryLabel = computed(() =>
  props.item.category === 'accessory'
    ? `饰品 · ${ACCESSORY_SLOT_LABEL[props.item.accessorySlot]}`
    : CLOTHING_CATEGORY_LABEL[props.item.category],
);

const colorText = computed(() => {
  const labels = props.item.colors.map((color) => CLOTHING_COLOR_LABEL[color]);
  return labels.length > 0 ? labels.join(' / ') : '未标注';
});

const colorDot = computed(() => CLOTHING_COLOR_HEX[props.item.colors[0] ?? 'grey']);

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

/**
 * 去星光小站搜：只有「格连商店购买」的散件才有这个入口；
 * TapTap / 受限内置浏览器里整个入口不渲染（见 lib/xingguangStation.ts）。
 */
const stationLink = computed(() => xingguangStationLinkFor(props.item));

function toggleFlip(): void {
  flipped.value = !flipped.value;
}
</script>

<template>
  <div
    class="item-card"
    :class="{
      'is-selected': selected && !flipped,
      'is-browse': !selectable,
      'is-owned': owned,
      'is-flipped': flipped,
    }"
    :style="{
      '--tint-bg': `var(--tint-${tintName}-bg)`,
      '--tint-ink': `var(--tint-${tintName}-ink)`,
      '--dot': colorDot,
    }"
  >
    <div class="item-card__stack">
      <!-- 正面 -->
      <button
        type="button"
        class="item-card__front"
        :inert="flipped"
        :aria-hidden="flipped ? 'true' : undefined"
        :aria-pressed="selectable ? selected : undefined"
        @click="emit('activate')"
      >
        <span class="item-card__art" :class="{ 'is-image-loading': showImage && !imageLoaded }">
          <span class="item-card__cat">{{ categoryLabel }}</span>
          <span class="item-card__ring" aria-hidden="true"></span>
          <span class="item-card__glyph" :class="{ 'has-image': showImage }">
            <img
              v-if="showImage"
              class="item-card__img"
              :class="{ 'is-loaded': imageLoaded }"
              :src="item.image"
              alt=""
              loading="lazy"
              decoding="async"
              draggable="false"
              @load="imageLoaded = true"
              @error="imageFailed = true"
            />
            <ItemGlyph v-else :kind="slot" />
          </span>
          <span class="item-card__corner">
            <span v-if="owned" class="item-card__owned">已拥有</span>
            <span v-if="selected" class="item-card__check" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4.5 10.5l3.6 3.6 7.4-8" />
              </svg>
            </span>
          </span>
        </span>

        <span class="item-card__info">
          <span class="item-card__name">{{ item.name }}</span>
          <span class="item-card__tags">
            <span v-for="style in item.styles" :key="style" class="mini-tag">{{ STYLE_LABEL[style] }}</span>
          </span>
          <span class="item-card__meta">
            <span class="item-card__color" :title="`固定颜色：${colorText}`">
              <i aria-hidden="true"></i>
              <span class="item-card__color-text">{{ colorText }}</span>
            </span>
          </span>
        </span>
      </button>

      <!-- 背面：只有两个动作，不展示词条 -->
      <div
        class="item-card__back"
        :inert="!flipped"
        :aria-hidden="!flipped ? 'true' : undefined"
      >
        <span class="item-card__back-label">{{ categoryLabel }}</span>
        <p class="item-card__back-name">{{ item.name }}</p>
        <span class="item-card__back-state" :class="{ 'is-owned': owned }">
          {{ owned ? '已拥有' : '未拥有' }}
        </span>
        <div class="item-card__back-actions">
          <button type="button" class="item-card__back-btn" @click="emit('openDetail')">
            查看详情
          </button>
          <button
            type="button"
            class="item-card__back-btn item-card__back-btn--main"
            @click="emit('toggleOwned')"
          >{{ owned ? '取消已拥有' : '标记已拥有' }}</button>
          <a
            v-if="stationLink"
            class="item-card__back-station"
            :href="stationLink"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="`在星光小站搜索「${item.name}」`"
          >
            去星光小站搜
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M8 16 16 8M9 8h7v7" />
            </svg>
          </a>
        </div>
      </div>
    </div>

    <!-- 翻面按钮：44×44 点击区，右下角；翻面后位置不变，再点即翻回 -->
    <button
      type="button"
      class="item-card__flip"
      :class="{ 'is-flipped': flipped }"
      :aria-pressed="flipped"
      :aria-label="flipped ? '翻回正面' : '翻面，查看详情与拥有标记'"
      :title="flipped ? '翻回正面' : '翻面'"
      @click="toggleFlip"
    >
      <span class="item-card__flip-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8" />
          <path d="M20 4v4h-4" />
          <path d="M20 12a8 8 0 0 1-13.66 5.66L4 16" />
          <path d="M4 20v-4h4" />
        </svg>
      </span>
    </button>
  </div>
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

.item-card__stack {
  position: relative;
  display: grid;
  width: 100%;
  flex: 1 1 auto;
}

.item-card__front,
.item-card__back {
  grid-area: 1 / 1;
  min-width: 0;
}

.item-card__front {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: opacity 0.18s ease;
}

.item-card.is-flipped .item-card__front,
.item-card:not(.is-flipped) .item-card__back {
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
}

/*
 * 背面的内容（含星光小站链接）可能比正面高。未翻面时把它移出网格流，
 * 避免它把每一行撑高——否则只有格连商店卡片变高，虚拟列表的文档高度会随滚动漂移。
 * 翻面后才回到网格里，按背面自身高度撑开卡片。
 */
.item-card:not(.is-flipped) .item-card__back {
  position: absolute;
  inset: 0;
}

.item-card__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  /*
   * 顶部留出角标条：分类角标（如「饰品 · 手持物」）与右上角的已拥有 / 选中标记
   * 都在最上面一行，物品图只能占用它下方的区域，不能再和角标重叠。
   */
  aspect-ratio: 16 / 11.6;
  padding: 38px 0 2px;
  overflow: hidden;
  background: var(--tint-bg);
}

.item-card__art.is-image-loading::after {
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
  animation: card-shimmer 1.15s linear infinite;
  pointer-events: none;
}

@keyframes card-shimmer {
  from {
    background-position: 180% 0;
  }

  to {
    background-position: -40% 0;
  }
}

.item-card__ring {
  position: absolute;
  width: 50%;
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
  z-index: 2;
  display: block;
  width: 44%;
  height: 70%;
  color: var(--tint-ink);
  transition: transform 0.25s var(--ease-out);
}

.item-card:hover .item-card__glyph {
  transform: scale(1.06) rotate(-2deg);
}

.item-card__glyph.has-image {
  width: 56%;
  height: 100%;
}

.item-card__img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 12px rgba(40, 30, 20, 0.16));
  opacity: 0;
  transition: opacity 0.22s ease;
}

.item-card__img.is-loaded {
  opacity: 1;
}

.item-card__cat {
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

/* 右上角：已拥有布标 + 选中勾并排，互不遮挡 */
.item-card__corner {
  position: absolute;
  top: 9px;
  right: 9px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 5px;
}

.item-card__owned {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--r-pill);
  background: var(--primary);
  color: var(--on-primary);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.03em;
  white-space: nowrap;
  box-shadow: 0 3px 8px -4px color-mix(in srgb, var(--primary) 70%, transparent);
}

.item-card__check {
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
  font-size: 16px;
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
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.item-card__meta {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-top: 1px;
  /* 给右下角的翻面按钮留位，颜色文字不被压住 */
  padding-right: 34px;
  font-size: 12px;
  color: var(--muted);
}

.item-card__color {
  display: flex;
  flex: 0 1 auto;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
  line-height: 1.6;
}

.item-card__color i {
  flex: none;
  width: 10px;
  height: 10px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--dot);
  box-shadow: 0 0 0 1px var(--line-strong);
}

/* 多色全部列出：色点对齐首行，色名换行继续排 */
.item-card__color-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* 背面：只放两个动作 */
.item-card__back {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  padding: 14px 14px 46px;
  background: color-mix(in srgb, var(--surface-2) 62%, var(--card));
  transition: opacity 0.18s ease;
}

.item-card__back-label {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.6;
}

.item-card__back-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.item-card__back-state {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
}

.item-card__back-state.is-owned {
  border-color: transparent;
  background: var(--primary);
  color: var(--on-primary);
}

.item-card__back-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  margin-top: 2px;
}

.item-card__back-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 36px;
  padding: 0 10px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.item-card__back-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.item-card__back-btn--main {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
}

.item-card__back-btn--main:hover {
  color: var(--on-primary);
  filter: brightness(1.05);
}

/* 去星光小站搜：低强调文本链接，视觉约 30px 高，::after 把点击区扩到 44px */
.item-card__back-station {
  position: relative;
  align-self: center;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 30px;
  padding: 4px 2px 0;
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
}

.item-card__back-station::after {
  content: '';
  position: absolute;
  inset: -7px 0;
}

.item-card__back-station svg {
  flex: none;
  width: 12px;
  height: 12px;
}

.item-card__back-station:hover {
  text-decoration-thickness: 2px;
}

.item-card__back-station:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
  border-radius: 4px;
}

/* 翻面按钮：44×44 点击区，视觉上是一枚 30px 的小圆片，避开右上角角标 */
.item-card__flip {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 5;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.item-card__flip-mark {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--card);
  box-shadow: var(--shadow-xs);
  transition: color 0.16s ease, border-color 0.16s ease, transform 0.2s var(--ease-out);
}

.item-card__flip:hover .item-card__flip-mark {
  color: var(--primary);
  border-color: var(--line-strong);
  transform: rotate(-25deg);
}

.item-card__flip-mark svg {
  width: 15px;
  height: 15px;
}

@media (max-width: 600px) {
  .item-card__art {
    aspect-ratio: 4 / 3.35;
    padding: 32px 0 4px;
  }

  .item-card__glyph {
    width: 42%;
    height: 62%;
  }

  .item-card__glyph.has-image {
    width: 54%;
    height: 96%;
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
    font-size: 12px;
  }

  .item-card__corner {
    top: 7px;
    right: 7px;
    gap: 4px;
  }

  .item-card__owned {
    height: 22px;
    padding: 0 6px;
    font-size: 11px;
  }

  .item-card__check {
    width: 23px;
    height: 23px;
  }

  .item-card__meta {
    padding-right: 30px;
  }
}

/* 手机端图片加载占位用静态底色，不再让流光动画在快速滚动时持续重绘 */
@media (max-width: 859px) {
  .item-card__art.is-image-loading::after {
    animation: none;
  }
}
</style>
