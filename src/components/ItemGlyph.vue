<script setup lang="ts">
/**
 * 物品矢量小图标（无图片资源时的统一占位插画）：
 * - 服饰按槽位（ClothingSlot）画：上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 六类饰品；套装有独立的 suit 图标（仅作占位，不可佩戴）；
 * - 妆发按 kind 画：头发 / 眉毛 / 眼睛。
 * 纯线条、currentColor，随主题与底色自适应。仅作装饰，aria-hidden。
 */
import type { ClothingSlot, MakeupKind } from '../types';

defineProps<{ kind: ClothingSlot | MakeupKind | 'suit' }>();
</script>

<template>
  <svg
    class="glyph"
    viewBox="0 0 48 48"
    fill="none"
    stroke="currentColor"
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- 上装：T 恤 -->
    <template v-if="kind === 'top'">
      <path d="M17 10 L10 13.5 L6 21 L12 25 L16 21 V38 H32 V21 L36 25 L42 21 L38 13.5 L31 10 C29 14.5 19 14.5 17 10 Z" />
    </template>

    <!-- 下装：长裤 -->
    <template v-else-if="kind === 'bottom'">
      <path d="M15 9 H33 L35.5 39 H27 L24 23 L21 39 H12.5 Z" />
      <path d="M15 14.5 H33" />
      <path d="M24 23 V18" />
    </template>

    <!-- 连体衣：连衣裙 -->
    <template v-else-if="kind === 'onepiece'">
      <path d="M18 8 L23 12 H25 L30 8 L33 14 L29 19 L36 40 H12 L19 19 L15 14 Z" />
      <path d="M19 19 H29" />
      <path d="M24 24 V36" />
    </template>

    <!-- 套装：西装外套 -->
    <template v-else-if="kind === 'suit'">
      <path d="M17 9 L24 15 L31 9 L39 13 V39 H30 V24 L24 30 L18 24 V39 H9 V13 Z" />
      <path d="M24 15 L20 21 M24 15 L28 21" />
      <path d="M24 30 V39" />
    </template>

    <!-- 袜子 -->
    <template v-else-if="kind === 'socks'">
      <path d="M17 8 H29 V25 C29 33 27 37.5 20 39.5 L13.5 41 L10 35 L17 32 Z" />
      <path d="M17 13.5 H29" />
      <path d="M14 36 L17 32" />
    </template>

    <!-- 鞋子 -->
    <template v-else-if="kind === 'shoes'">
      <path d="M10 19 H20 L25 27 C30 29.5 38 28.5 41 33.5 V39 H9 V19 Z" />
      <path d="M9 34.5 H41" />
      <path d="M24 29 L21 33" />
    </template>

    <!-- 饰品 · 头：贝雷帽 -->
    <template v-else-if="kind === 'accessory:head'">
      <path d="M10 28 C10 13.5 38 13.5 38 28 Z" />
      <path d="M6.5 28 H41.5 V32.5 H6.5 Z" />
      <path d="M24 15 V11.5" />
    </template>

    <!-- 饰品 · 面：眼镜 -->
    <template v-else-if="kind === 'accessory:face'">
      <circle cx="15" cy="26" r="7" />
      <circle cx="33" cy="26" r="7" />
      <path d="M22 25.5 Q24 22.5 26 25.5" />
      <path d="M8 24 L4 21 M40 24 L44 21" />
    </template>

    <!-- 饰品 · 耳：耳坠 -->
    <template v-else-if="kind === 'accessory:ear'">
      <circle cx="14" cy="16" r="4" />
      <path d="M14 20 L10.5 28.5 L14 37 L17.5 28.5 Z" />
      <circle cx="34" cy="16" r="4" />
      <path d="M34 20 L30.5 28.5 L34 37 L37.5 28.5 Z" />
    </template>

    <!-- 饰品 · 背：小背包 -->
    <template v-else-if="kind === 'accessory:back'">
      <path d="M14 18 C14 10 34 10 34 18 V39 H14 Z" />
      <path d="M20 12 V10.5 C20 6.5 28 6.5 28 10.5 V12" />
      <path d="M17 27 H31 V35 H17 Z" />
      <path d="M14 24 H34" />
    </template>

    <!-- 饰品 · 手持：星杖 -->
    <template v-else-if="kind === 'accessory:held'">
      <path d="M10 39 L29 20" />
      <path d="M35 5 L38 11 L44 12 L39 16 L40 23 L35 19 L30 23 L31 16 L26 12 L32 11 Z" />
    </template>

    <!-- 饰品 · 手：手套（一双手套叠在一起） -->
    <template v-else-if="kind === 'accessory:hand'">
      <path d="M14 15 L11 24 L8 29 C7 32 9 34.5 12 34.5 L20 34.5 C23 34.5 24.5 32.5 24.5 30 L24.5 16 C24.5 13.5 21.5 13.5 21.5 16 V22 L20.5 10 C20.3 7.3 17 7.3 16.8 10 L16.4 20 L15.6 9 C15.4 6.3 12 6.3 11.9 9 L12 20 Z" />
      <path d="M28 25 L30 11 C30.5 8 34 8 33.8 11 L33 24" />
      <path d="M8 29 L25 29" />
    </template>

    <!-- 妆发 · 头发 -->
    <template v-else-if="kind === 'hair'">
      <path
        d="M11 40 C9 28 9 14 24 9 C39 14 39 28 37 40 L33 37.5 C34 32 33 27 32 24 C27 28.5 21 28.5 16 24 C15 27 14 32 15 37.5 Z"
      />
      <path d="M17 25 C20 31 28 31 31 25" />
    </template>

    <!-- 妆发 · 眉毛 -->
    <template v-else-if="kind === 'brow'">
      <path d="M7 29 C12 20.5 20 20.5 23 26.5" />
      <path d="M25 26.5 C28 20.5 36 20.5 41 29" />
    </template>

    <!-- 妆发 · 眼睛 -->
    <template v-else>
      <path d="M6 26 C14 13.5 34 13.5 42 26 C34 38.5 14 38.5 6 26 Z" />
      <circle cx="24" cy="26" r="6" />
      <circle cx="26" cy="24" r="1.4" fill="currentColor" stroke="none" />
    </template>
  </svg>
</template>

<style scoped>
.glyph {
  width: 100%;
  height: 100%;
}
</style>
