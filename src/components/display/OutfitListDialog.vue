<script setup lang="ts">
/**
 * 本套服装清单（从 DisplayView 拆出，V1.2）：
 * 只列已选服饰；只有获取途径为「格连商店购买」的条目才带星光小站搜索入口。
 * 空态时引导回搭配工作区。清单数据由父页面计算，这里只负责呈现与关闭事件。
 */
import { RouterLink } from 'vue-router';
import ModalDialog from '../ModalDialog.vue';
import ItemThumb from '../ItemThumb.vue';
import StationHint from '../StationHint.vue';
import StationLink from '../StationLink.vue';
import type { OutfitListRow } from '../../lib/outfitList';

defineProps<{
  rows: readonly OutfitListRow[];
  makeupCount: number;
  /** 窄屏用底部抽屉形态 */
  sheet: boolean;
}>();

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <ModalDialog title="本套服装" wide :sheet="sheet" sticky-foot @close="emit('close')">
    <div class="outfit-list">
      <p class="outfit-list__lead">
        已选 {{ rows.length }} 件服饰
        <span v-if="makeupCount > 0"> · 妆发 {{ makeupCount }} 项不在清单里</span>
      </p>
      <ul v-if="rows.length > 0" class="outfit-list__rows" aria-label="已选服饰清单">
        <li v-for="row in rows" :key="row.slot" class="outfit-list__row">
          <span class="outfit-list__slot">{{ row.label }}</span>
          <span class="outfit-list__thumb" aria-hidden="true">
            <ItemThumb :item="row.item" size="sm" />
          </span>
          <span class="outfit-list__name">{{ row.item.name }}</span>
          <StationLink class="outfit-list__station" :item="row.item" variant="pill" />
        </li>
      </ul>
      <div v-else class="outfit-list__empty">
        <p class="outfit-list__empty-title">这套还没选上服饰</p>
        <p class="outfit-list__empty-text">先去搭配工作区挑几件，或者到衣橱里点一件换上。</p>
        <RouterLink class="btn btn-primary outfit-list__empty-btn" :to="{ name: 'wardrobe' }">
          去搭配工作区
        </RouterLink>
      </div>
      <StationHint class="outfit-list__note" />
    </div>
    <template #footer>
      <button type="button" class="btn btn-paper outfit-list__close" @click="emit('close')">关闭</button>
    </template>
  </ModalDialog>
</template>

<style scoped>
/* ---------- 本套服装清单（V1.2） ---------- */
.outfit-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.outfit-list__lead {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
}

.outfit-list__rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.outfit-list__row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 7px 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: color-mix(in srgb, var(--surface-2) 55%, var(--card));
}

.outfit-list__slot {
  flex: none;
  min-width: 44px;
  padding: 3px 8px;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
  white-space: nowrap;
}

.outfit-list__thumb {
  flex: none;
  display: block;
  width: 44px;
  height: 44px;
  overflow: hidden;
  border-radius: 10px;
}

.outfit-list__name {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.outfit-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 28px 16px 24px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-lg);
  text-align: center;
}

.outfit-list__empty-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  color: var(--ink);
}

.outfit-list__empty-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
}

.outfit-list__empty-btn {
  margin-top: 8px;
  min-height: 44px;
}

.outfit-list__note {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

.outfit-list__close {
  width: 100%;
  min-height: 44px;
}

@media (max-width: 480px) {
  .outfit-list__row {
    flex-wrap: wrap;
    gap: 6px 8px;
  }

  .outfit-list__name {
    flex-basis: calc(100% - 110px);
  }

}
</style>
