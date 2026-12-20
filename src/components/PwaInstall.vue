<script setup lang="ts">
/**
 * 「安装到桌面」入口（只在首页露脸）：
 * - Chromium 系浏览器会派发 beforeinstallprompt，先拦下来，点按钮时再弹系统确认框；
 * - iOS Safari 没有这个事件，改为显示一行「分享 → 添加到主屏幕」的提示；
 * - 已经以独立窗口运行（装过了）就不显示。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null);
const standalone = ref(false);
const isIos = ref(false);
const justInstalled = ref(false);
let promptListenerReady = false;

const showInstallButton = computed(() => !standalone.value && !justInstalled.value && deferredPrompt.value !== null);
const showIosHint = computed(() => !standalone.value && !justInstalled.value && isIos.value && deferredPrompt.value === null);

function onBeforeInstallPrompt(event: Event): void {
  // 拦下浏览器自己的小横幅，等用户主动点「安装到桌面」再弹
  event.preventDefault();
  deferredPrompt.value = event as BeforeInstallPromptEvent;
}

function onInstalled(): void {
  justInstalled.value = true;
  deferredPrompt.value = null;
}

async function install(): Promise<void> {
  const promptEvent = deferredPrompt.value;
  if (!promptEvent) return;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') justInstalled.value = true;
  } catch {
    // 浏览器拒绝弹框时不做任何处理，按钮保留
  } finally {
    deferredPrompt.value = null;
  }
}

onMounted(() => {
  const nav = navigator as Navigator & { standalone?: boolean };
  standalone.value =
    window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: minimal-ui)').matches || nav.standalone === true;
  isIos.value = /iphone|ipad|ipod/i.test(nav.userAgent) && !/crios|fxios|edgios/i.test(nav.userAgent);

  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  window.addEventListener('appinstalled', onInstalled);
  promptListenerReady = true;
});

onBeforeUnmount(() => {
  if (!promptListenerReady) return;
  window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  window.removeEventListener('appinstalled', onInstalled);
});
</script>

<template>
  <div class="pwa-install-wrap">
    <button v-if="showInstallButton" type="button" class="pwa-install" @click="install">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
        <path d="M5 19.5h14" />
      </svg>
      <span>安装到桌面</span>
    </button>
    <p v-else-if="showIosHint" class="pwa-install-hint">
      添加到主屏幕：点 Safari 的「分享」，再选「添加到主屏幕」
    </p>
  </div>
</template>

<style scoped>
.pwa-install-wrap {
  display: flex;
  justify-content: center;
  min-height: 0;
}

.pwa-install {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: color-mix(in srgb, var(--card) 72%, transparent);
  color: var(--ink-soft);
  font-size: var(--fs-sm);
  font-weight: 600;
  line-height: 1;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background-color 0.2s ease;
}

.pwa-install:hover {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--card);
}

.pwa-install:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.pwa-install-hint {
  max-width: 300px;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--muted);
  text-align: center;
}
</style>
