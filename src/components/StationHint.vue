<script setup lang="ts">
/**
 * 「本套服装」清单里的一句星光小站说明（V1.2 起）。
 * TapTap 特调构建会把它 alias 到 StationHint.taptap.vue，整段文案不进入产物。
 */
</script>

<template>
  <p class="station-hint outfit-list__note">
    星光小站入口只在获取途径为「格连商店购买」的服饰上出现。
  </p>
</template>

<style scoped>
.station-hint {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}
</style>
