<script setup lang="ts">
/**
 * 星光小站搜索入口（V1.2 抽成独立组件，V1.3.2 起支持 TapTap 特调构建整体替换）。
 *
 * 入口只对「格连商店购买」的单品出现，并受宿主环境限制（TapTap / 受限内置浏览器不渲染）；
 * 规则都在 lib/xingguangStation.ts。TapTap 特调版在 vite.config.ts 里把本组件 alias 到
 * StationLink.taptap.vue（空实现），因此连「星光小站」几个字与域名都不会进入那份构建产物。
 */
import { computed } from 'vue';
import type { ClothingItem } from '../types';
import { xingguangStationLinkFor } from '../lib/xingguangStation';

type StationTarget = { name?: string; source?: ClothingItem['source'] | null };

const props = withDefaults(
  defineProps<{
    item: StationTarget | null;
    /** card：工作区卡片背面的下划线文字链；detail：详情页的按钮式下划线链；pill：本套服装清单里的胶囊按钮 */
    variant?: 'card' | 'detail' | 'pill';
  }>(),
  { variant: 'detail' },
);

const stationLink = computed(() => (props.item ? xingguangStationLinkFor(props.item) : null));
</script>

<template>
  <a
    v-if="stationLink"
    class="station-link"
    :class="`station-link--${variant}`"
    :href="stationLink"
    target="_blank"
    rel="noopener noreferrer"
    :aria-label="`在星光小站搜索「${item?.name ?? ''}」`"
  >
    去星光小站搜
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 16 16 8M9 8h7v7" />
    </svg>
  </a>
</template>

<style scoped>
.station-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}

.station-link svg {
  flex: none;
}

.station-link:hover {
  text-decoration-thickness: 2px;
}

.station-link:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
  border-radius: 4px;
}

/* ---------- card：工作区卡片背面，低强调文字链 ---------- */
.station-link--card {
  align-self: center;
  gap: 4px;
  min-height: 30px;
  padding: 4px 2px 0;
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.station-link--card::after {
  content: '';
  position: absolute;
  inset: -7px 0;
}

.station-link--card svg {
  width: 12px;
  height: 12px;
}

/* ---------- detail：图鉴详情底部，48px 按钮式下划线链 ---------- */
.station-link--detail {
  justify-content: center;
  gap: 6px;
  height: 48px;
  padding: 0 20px;
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  color: var(--primary);
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: background-color 0.18s ease;
}

.station-link--detail:hover {
  background: var(--primary-soft);
}

.station-link--detail svg {
  width: 14px;
  height: 14px;
}

/* ---------- pill：本套服装清单里的胶囊按钮 ---------- */
.station-link--pill {
  flex: none;
  gap: 4px;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.station-link--pill::after {
  content: '';
  position: absolute;
  inset: -4px 0;
}

.station-link--pill:hover {
  border-color: var(--primary);
  background: var(--primary-soft);
  text-decoration-thickness: initial;
}

.station-link--pill svg {
  width: 12px;
  height: 12px;
}

@media (max-width: 560px) {
  .station-link--detail {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .station-link--pill {
    margin-left: auto;
  }
}
</style>
