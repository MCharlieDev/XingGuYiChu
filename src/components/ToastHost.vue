<script setup lang="ts">
/** 全局 Toast 渲染宿主：固定在底部居中，自动消失，可手动关闭 */
import { useToast } from '../composables/useToast';

const { toasts, dismiss } = useToast();
</script>

<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite" aria-atomic="false">
      <TransitionGroup name="toast">
        <div v-for="toast in toasts" :key="toast.id" class="toast" :class="`is-${toast.tone}`" role="status">
          <span class="toast__dot" aria-hidden="true"></span>
          <span class="toast__text">{{ toast.message }}</span>
          <button class="toast__close" type="button" aria-label="关闭提示" @click="dismiss(toast.id)">
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: 50%;
  bottom: calc(28px + var(--safe-bottom));
  transform: translateX(-50%);
  z-index: 300;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(92vw, 480px);
  pointer-events: none;
}

.toast {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  max-width: 100%;
  padding: 10px 10px 10px 16px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.4;
  box-shadow: var(--shadow-float);
  pointer-events: auto;
  animation: toast-in 0.26s var(--ease-out);
}

.toast__dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);


}

.toast.is-success .toast__dot {
  background: #8fd0a0;
}

.toast.is-error .toast__dot {
  background: #ff8f7a;
}

.toast__text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.toast__close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  color: inherit;
  opacity: 0.65;
  transition:
    opacity 0.2s ease,
    background-color 0.2s ease;
}

.toast__close:hover {
  opacity: 1;
  background: color-mix(in srgb, var(--bg) 16%, transparent);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s var(--ease-out);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.96);
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 1099px) {
  .toast-host {
    /* 手机端：抬到「我的搭配」悬浮栏上方，再叠加底部安全区 */
    bottom: calc(92px + var(--safe-bottom));
  }
}
</style>
