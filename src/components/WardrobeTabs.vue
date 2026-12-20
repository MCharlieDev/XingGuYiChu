<script setup lang="ts">
/**
 * 工作区顶层切换：散件 / 套装。
 * - 散件：可单独穿戴的服饰，按部位（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）再分页签，一件一件挑；
 * - 套装：由多件散件组成的整套方案，点一下把组件里的散件逐件穿上；它不占任何穿戴槽位。
 * 妆发不算服饰，不在这里出现（在工作区右侧「我的搭配」或试衣间的妆发页签里切换）。
 */
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useWardrobeStore } from '../stores/wardrobe';

const store = useWardrobeStore();
const { allWearableClothing, allSuits } = storeToRefs(store);
const route = useRoute();

const tabs = computed<
  { name: 'wardrobe' | 'wardrobe-sets'; label: string; hint: string; count: number }[]
>(() => [
  { name: 'wardrobe', label: '散件', hint: '一件一件挑', count: allWearableClothing.value.length },
  { name: 'wardrobe-sets', label: '套装', hint: '整套穿上', count: allSuits.value.length },
]);
</script>

<template>
  <nav class="wtabs" aria-label="服饰浏览方式">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.name"
      :to="{ name: tab.name }"
      class="wtabs__tab"
      :class="{ 'is-active': route.name === tab.name }"
      :aria-current="route.name === tab.name ? 'page' : undefined"
    >
      <span class="wtabs__label">{{ tab.label }}</span>
      <span class="wtabs__count">{{ tab.count }}</span>
      <small class="wtabs__hint">{{ tab.hint }}</small>
    </RouterLink>
  </nav>
</template>

<style scoped>
.wtabs {
  display: inline-flex;
  align-items: stretch;
  gap: 3px;
  margin-top: 15px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--surface-2);
}

.wtabs__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 15px;
  border-radius: 18px;
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.02em;
  text-decoration: none;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease;
}

.wtabs__tab:hover {
  color: var(--ink);
}

.wtabs__tab.is-active {
  background: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-xs);
}

.wtabs__count {
  padding: 2px 7px;
  border-radius: var(--r-pill);
  background: var(--surface-3);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.wtabs__tab.is-active .wtabs__count {
  background: var(--primary-soft);
  color: var(--primary);
}

.wtabs__hint {
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
}

.wtabs__tab.is-active .wtabs__hint {
  color: var(--primary);
  opacity: 1;
}

.wtabs__label {
  padding-block: 1px;
}

@media (max-width: 560px) {
  .wtabs {
    margin-top: 12px;
  }

  .wtabs__tab {
    min-height: 38px;
    gap: 6px;
    padding: 0 13px;
    font-size: 13px;
  }

  /* 视觉高度保持 38px，热区上下各扩 3px 到 44px */
  .wtabs__tab::after {
    content: '';
    position: absolute;
    inset: -3px -1px;
    border-radius: 18px;
  }

  .wtabs__hint {
    display: none;
  }
}
</style>
