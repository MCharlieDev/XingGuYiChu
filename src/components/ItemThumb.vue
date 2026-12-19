<script setup lang="ts">
/**
 * 物品小图缩略块（只负责“图”，旁边的文字由调用方排版）：
 * - 数据里填了 item.image 就显示真实图片，加载失败时回退到占位插画；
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

/** 记录图片是否加载失败；换了一件物品就重置 */
const imageFailed = ref(false);
watch(
  () => props.item.image,
  () => {
    imageFailed.value = false;
  },
);
const showImage = computed(() => typeof props.item.image === 'string' && props.item.image.length > 0 && !imageFailed.value);
</script>

<template>
  <span class="thumb" :class="[`thumb--${size}`, `thumb--${tint}`]">
    <img
      v-if="showImage"
      class="thumb__img"
      :src="item.image"
      alt=""
      loading="lazy"
      decoding="async"
      draggable="false"
      @error="imageFailed = true"
    />
    <span v-else class="thumb__glyph" aria-hidden="true"><ItemGlyph :kind="glyphKind" /></span>
  </span>
</template>

<style scoped>
.thumb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  overflow: hidden;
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
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.thumb__glyph {
  display: block;
  width: 100%;
  height: 100%;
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
