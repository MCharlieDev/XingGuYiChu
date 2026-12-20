<script lang="ts">
/**
 * 已经加载完成的图片地址：放在模块作用域，跨组件实例共享。
 * 虚拟列表会把滚出视口的卡片卸载、滚回来再重建（新实例），
 * 记住「这张图之前已经加载好」就能直接显示，不再重走占位与淡入，避免来回滚动时闪。
 */
const loadedImages = new Set<string>();
</script>

<script setup lang="ts">
/**
 * 物品小图缩略块（只负责“图”，旁边的文字由调用方排版）：
 * - 数据里填了 item.image 就显示真实图片，加载中显示流光占位，加载失败时回退到占位插画；
 * - 没有图片时显示按风格 / 妆发系统着色的 ItemGlyph 占位插画（统一当小图用）；
 * - size：sm = 34px（搭配槽位行）、md = 46px（妆发物品卡）、fill = 撑满父容器的方形（展示卡拼贴）。
 */
import { computed, ref, watch } from 'vue';
import type { ClothingItem, MakeupItem } from '../types';
import { glyphKindForItem, tintForItem } from '../lib/tints';
import ItemGlyph from './ItemGlyph.vue';

const props = withDefaults(
  defineProps<{ item: ClothingItem | MakeupItem; size?: 'sm' | 'md' | 'fill' }>(),
  { size: 'sm' },
);

const glyphKind = computed(() => glyphKindForItem(props.item));
const tint = computed(() => tintForItem(props.item));
const imageSrc = computed(() => (typeof props.item.image === 'string' ? props.item.image : ''));

/** 记录图片是否加载失败；换了一件物品就重置 */
const imageFailed = ref(false);
/** 图片是否已经加载完成（用于占位流光与淡入） */
const imageLoaded = ref(imageSrc.value !== '' && loadedImages.has(imageSrc.value));
watch(
  () => props.item.image,
  (value) => {
    imageFailed.value = false;
    imageLoaded.value = typeof value === 'string' && value !== '' && loadedImages.has(value);
  },
);
const showImage = computed(() => typeof props.item.image === 'string' && props.item.image.length > 0 && !imageFailed.value);

function onImageLoad(): void {
  if (imageSrc.value !== '') loadedImages.add(imageSrc.value);
  imageLoaded.value = true;
}
</script>

<template>
  <span
    class="thumb"
    :class="[`thumb--${size}`, `thumb--${tint}`, { 'is-loading': showImage && !imageLoaded, 'is-loaded': showImage && imageLoaded }]"
  >
    <!-- 图片还没到 / 失败了：先用线稿占位，避免出现一整块纯色方块 -->
    <span
      v-if="!showImage || !imageLoaded"
      class="thumb__glyph"
      :class="{ 'thumb__glyph--ghost': showImage }"
      aria-hidden="true"
    ><ItemGlyph :kind="glyphKind" /></span>
    <img
      v-if="showImage"
      class="thumb__img"
      :src="item.image"
      alt=""
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      draggable="false"
      @load="onImageLoad"
      @error="imageFailed = true"
    />
  </span>
</template>

<style scoped>
.thumb {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  overflow: hidden;
}

.thumb.is-loading::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    100deg,
    transparent 20%,
    color-mix(in srgb, var(--card) 60%, transparent) 50%,
    transparent 80%
  );
  background-size: 220% 100%;
  animation: thumb-shimmer 1.15s linear infinite;
  pointer-events: none;
}

@keyframes thumb-shimmer {
  from {
    background-position: 180% 0;
  }

  to {
    background-position: -40% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .thumb.is-loading::after {
    animation: none;
  }
}

/* 手机端缩略图加载占位只留静态底色：快速滚动时避免一屏十几个流光动画同时重绘 */
@media (max-width: 859px) {
  .thumb.is-loading::after {
    animation: none;
    background: none;
  }
}

.thumb--sm {
  width: 34px;
  height: 34px;
  border-radius: 10px;
}

.thumb--md {
  width: 46px;
  height: 46px;
  border-radius: 13px;
}

.thumb--fill {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 16px;
}

.thumb--honey {
  background: var(--tint-honey-bg);
  color: var(--tint-honey-ink);
}

.thumb--clay {
  background: var(--tint-clay-bg);
  color: var(--tint-clay-ink);
}

.thumb--green {
  background: var(--tint-green-bg);
  color: var(--tint-green-ink);
}

.thumb--lake {
  background: var(--tint-lake-bg);
  color: var(--tint-lake-ink);
}

.thumb--violet {
  background: var(--tint-violet-bg);
  color: var(--tint-violet-ink);
}

.thumb__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 0.22s ease;
}

.thumb.is-loaded .thumb__img {
  opacity: 1;
}

/* 手机端不做淡入过渡：加载完成直接显示，滚动时少一层合成 */
@media (max-width: 859px) {
  .thumb__img {
    transition: none;
  }
}

.thumb__glyph {
  display: block;
  width: 100%;
  height: 100%;
}

/* 有图但还在加载时，线稿只做若隐若现的占位（不是最终内容） */
.thumb__glyph--ghost {
  opacity: 0.42;
}

.thumb--sm .thumb__glyph {
  padding: 5px;
}

.thumb--md .thumb__glyph {
  padding: 7px;
}

.thumb--fill .thumb__glyph {
  padding: 15%;
}
</style>
