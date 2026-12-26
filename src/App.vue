<script setup lang="ts">
/**
 * 应用外壳：主题初始化 → 路由视图（带轻微淡入淡出）→ 全局轻提示。
 * 衣橱数据在这里只加载一次；之后首页 / 工作区 / 图鉴共享同一份 Pinia 状态。
 */
import { onMounted, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import ToastHost from './components/ToastHost.vue';
import PwaUpdateToast from './components/PwaUpdateToast.vue';
import BackToTop from './components/BackToTop.vue';
import { initTheme } from './composables/useTheme';
import { useWardrobeStore } from './stores/wardrobe';

initTheme();

const store = useWardrobeStore();
const route = useRoute();

onMounted(() => {
  // status 可能已是 loading / ready（例如 HMR 或测试环境预置），只有 idle 时才发起加载
  if (store.status === 'idle') {
    void store.loadWardrobe();
  }
});

// hash 路由切换时回到页面顶部（浏览器对 hash 变化的滚动恢复并不可靠）
watch(
  () => route.fullPath,
  () => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  },
);
</script>

<template>
  <RouterView v-slot="{ Component }">
    <Transition name="page-fade" mode="out-in">
      <component
        :is="Component"
        :key="route.name === 'wiki-item' ? route.fullPath : String(route.name ?? 'home')"
      />
    </Transition>
  </RouterView>
  <BackToTop :above-dock="route.name === 'wardrobe' || route.name === 'wardrobe-sets'" />
  <ToastHost />
  <PwaUpdateToast />
</template>
