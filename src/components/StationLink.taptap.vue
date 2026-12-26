<script setup lang="ts">
/**
 * TapTap 特调版的星光小站入口占位：什么都不渲染。
 * 由 vite.config.ts 在 `--mode taptap` 构建时 alias 替换 StationLink.vue。
 */
defineProps<{
  item?: unknown;
  variant?: string;
  class?: string;
}>();
</script>

<template>
  <span v-if="false" />
</template>
