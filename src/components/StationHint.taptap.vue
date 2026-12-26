<script setup lang="ts">
/**
 * TapTap 特调版：不显示任何星光小站相关说明。
 * 由 vite.config.ts 在 `--mode taptap` 构建时 alias 替换 StationHint.vue。
 */
defineProps<{ class?: string }>();
</script>

<template>
  <span v-if="false" />
</template>
