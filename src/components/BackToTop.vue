<script setup lang="ts">
/**
 * 回到顶部：页面往下滚过一段距离后，在右下角浮出一个圆形向上箭头。
 * - 只监听 window 的 scroll（passive），不拦截其它逻辑，也不自动改页面滚动位置；
 * - 工作区 / 套装页在手机上有一条固定的底部 dock，按钮要抬到 dock 上方，不能压在它身上；
 * - 点击后用平滑滚动回去；系统开启「减少动态效果」时改为瞬时回到顶部。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps<{
  /** 当前页面在窄屏下是否存在固定底栏（手机 dock）：存在时按钮整体抬高 */
  aboveDock?: boolean;
}>();

/** 页面够长时，滚动超过这个距离才出现：避免刚打开页面、只滑一点点就挡住内容 */
const SHOW_AFTER = 480;
/** 页面本身只比一屏多一点点（比如桌面端试衣间）时的最低门槛：滚到后半段也能出现 */
const MIN_THRESHOLD = 120;

const visible = ref(false);

function syncVisibility(): void {
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  // 长页面用 480px；短页面按可滚动距离的 40% 放宽，但不低于 120px、不高于 480px
  const threshold = Math.min(SHOW_AFTER, Math.max(MIN_THRESHOLD, maxScroll * 0.4));
  visible.value = window.scrollY > threshold;
}

function scrollToTop(): void {
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

onMounted(() => {
  syncVisibility();
  window.addEventListener('scroll', syncVisibility, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', syncVisibility);
});
</script>

<template>
  <Transition name="back-top">
    <button
      v-if="visible"
      type="button"
      class="back-top"
      :class="{ 'back-top--above-dock': aboveDock }"
      aria-label="回到顶部"
      title="回到顶部"
      @click="scrollToTop"
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
      </svg>
    </button>
  </Transition>
</template>

<style scoped>
.back-top {
  position: fixed;
  right: calc(18px + var(--safe-right));
  bottom: calc(22px + var(--safe-bottom));
  z-index: 30;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-float);
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.back-top:hover {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
  transform: translateY(-2px);
}

.back-top:active {
  transform: translateY(0);
}

.back-top:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}

.back-top-enter-active,
.back-top-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.back-top-enter-from,
.back-top-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

/* 手机上工作区 / 套装页有固定底栏（总高 76px + 安全区），让按钮停在底栏上方留出间距 */
@media (max-width: 859px) {
  .back-top--above-dock {
    bottom: calc(96px + var(--safe-bottom));
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-top,
  .back-top-enter-active,
  .back-top-leave-active {
    transition: none;
  }

  .back-top:hover {
    transform: none;
  }
}
</style>
