<script setup lang="ts">
/**
 * PWA 提示条（固定在底部中央，和全局 Toast 同一套视觉）：
 * - 新版本 Service Worker 已经装好（needRefresh）：提示「发现新版本」，点「立即更新」后才接管并刷新，
 *   不会在用户挑搭配挑到一半时突然自动刷新；
 * - 首次把应用壳和 730 条数据全部缓存好（offlineReady）：提示一次，几秒后自动收起；
 * - 页面长时间开着时，每小时主动向浏览器问一次有没有新版本。
 */
import { onBeforeUnmount, watch } from 'vue';
import { useRegisterSW } from 'virtual:pwa-register/vue';

let checkTimer: number | undefined;
let hideTimer: number | undefined;

const { needRefresh, offlineReady, updateServiceWorker } = useRegisterSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    checkTimer = window.setInterval(() => {
      // 离线或网络抖动时 update() 会 reject：吞掉即可，PWA 只是增强，不能影响正常使用
      void registration.update().catch(() => undefined);
    }, 60 * 60 * 1000);
  },
  onRegisterError() {
    // 不支持 Service Worker 的浏览器 / 隐私模式注册失败：静默降级为普通 SPA
  },
});

// 首次离线缓存完成：6 秒后自动关闭，不打扰
watch(offlineReady, (ready) => {
  if (!ready) return;
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    offlineReady.value = false;
  }, 6000);
});

async function applyUpdate(): Promise<void> {
  try {
    await updateServiceWorker(true);
  } catch {
    needRefresh.value = false;
  }
}

function close(): void {
  needRefresh.value = false;
  offlineReady.value = false;
}

onBeforeUnmount(() => {
  window.clearInterval(checkTimer);
  window.clearTimeout(hideTimer);
});
</script>

<template>
  <Teleport to="body">
    <div class="pwa-host" aria-live="polite">
      <Transition name="pwa-toast">
        <div v-if="needRefresh || offlineReady" class="pwa-toast" role="status">
          <span class="pwa-toast__dot" aria-hidden="true"></span>
          <span class="pwa-toast__text">{{ needRefresh ? '发现新版本' : '已缓存全部内容，断网也能用' }}</span>
          <button v-if="needRefresh" class="pwa-toast__action" type="button" @click="applyUpdate">立即更新</button>
          <button class="pwa-toast__close" type="button" aria-label="关闭提示" @click="close">
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style scoped>
.pwa-host {
  position: fixed;
  left: 50%;
  bottom: calc(28px + var(--safe-bottom));
  transform: translateX(-50%);
  z-index: 320;
  display: flex;
  justify-content: center;
  width: min(92vw, 520px);
  pointer-events: none;
}

.pwa-toast {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  max-width: 100%;
  padding: 10px 10px 10px 16px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  box-shadow: var(--shadow-float);
  pointer-events: auto;
}

.pwa-toast__dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #8fd0a0;
}

.pwa-toast__text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.pwa-toast__action {
  flex: none;
  min-height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--accent);
  color: #2b1d12;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  transition: filter 0.2s ease;
}

.pwa-toast__action:hover {
  filter: brightness(1.06);
}

.pwa-toast__close {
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

.pwa-toast__close:hover {
  opacity: 1;
  background: color-mix(in srgb, var(--bg) 16%, transparent);
}

.pwa-toast-enter-active,
.pwa-toast-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s var(--ease-out);
}

.pwa-toast-enter-from,
.pwa-toast-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.96);
}

@media (max-width: 1099px) {
  .pwa-host {
    /* 手机端：抬到「我的搭配」悬浮栏上方，再叠加底部安全区 */
    bottom: calc(92px + var(--safe-bottom));
  }
}
</style>
