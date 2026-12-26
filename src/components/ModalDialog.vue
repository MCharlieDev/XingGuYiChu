<script lang="ts">
/** 当前已打开对话框的栈（模块级）：只有最上层响应 Esc / Tab / 点遮罩，避免嵌套对话框一起关闭 */
const dialogStack: symbol[] = [];
</script>

<script setup lang="ts">
/**
 * 通用模态对话框（Teleport 到 body）：
 * - 打开时锁定页面滚动、焦点移入面板，关闭后归还焦点；
 * - Esc 关闭、Tab 焦点循环、点击遮罩关闭；
 * - sheet=true 时为底部抽屉样式（移动端用）。
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

withDefaults(defineProps<{ title: string; wide?: boolean; sheet?: boolean; stickyFoot?: boolean }>(), {
  wide: false,
  sheet: false,
  stickyFoot: false,
});

const emit = defineEmits<{ close: [] }>();

const panel = ref<HTMLElement | null>(null);
const token = Symbol('dialog');
let previousActive: HTMLElement | null = null;
let previousOverflow = '';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isTopmost(): boolean {
  return dialogStack[dialogStack.length - 1] === token;
}

function close(): void {
  emit('close');
}

function onBackdrop(): void {
  if (isTopmost()) close();
}

function onKeydown(event: KeyboardEvent): void {
  if (!isTopmost()) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    close();
    return;
  }
  if (event.key !== 'Tab' || panel.value === null) return;
  const nodes = Array.from(panel.value.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.offsetParent !== null,
  );
  if (nodes.length === 0) {
    event.preventDefault();
    panel.value.focus();
    return;
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (first === undefined || last === undefined) return;
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !panel.value.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !panel.value.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(async () => {
  dialogStack.push(token);
  previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKeydown, true);
  await nextTick();
  const target =
    panel.value?.querySelector<HTMLElement>('[data-autofocus]') ??
    panel.value?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
    panel.value;
  target?.focus({ preventScroll: true });
});

onBeforeUnmount(() => {
  const index = dialogStack.indexOf(token);
  if (index !== -1) dialogStack.splice(index, 1);
  document.removeEventListener('keydown', onKeydown, true);
  document.body.style.overflow = previousOverflow;
  previousActive?.focus?.({ preventScroll: true });
});
</script>

<template>
  <Teleport to="body">
    <div class="dialog" :class="{ 'is-sheet': sheet }" @mousedown.self="onBackdrop">
      <section
        ref="panel"
        class="dialog__panel"
        :class="{ 'is-wide': wide }"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        tabindex="-1"
      >
        <header class="dialog__head">
          <h2 class="dialog__title">{{ title }}</h2>
          <button class="icon-btn dialog__close" type="button" aria-label="关闭对话框" @click="close">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" />
            </svg>
          </button>
        </header>
        <div class="dialog__body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="dialog__foot" :class="{ 'is-sticky': stickyFoot }">
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  /* 居中的普通弹层：四边都让开安全区，避免被刘海、横屏缺口或底部手势条遮挡 */
  padding: calc(clamp(14px, 3vw, 28px) + var(--safe-top)) calc(clamp(14px, 3vw, 28px) + var(--safe-right))
    calc(clamp(14px, 3vw, 28px) + var(--safe-bottom)) calc(clamp(14px, 3vw, 28px) + var(--safe-left));
  background: var(--scrim);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  animation: dialog-scrim-in 0.2s ease both;
}

.dialog__panel {
  position: relative;
  width: min(100%, 460px);
  max-height: calc(100dvh - 32px - var(--safe-top) - var(--safe-bottom));
  overflow-y: auto;
  padding: 22px 22px 20px;
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-float);
  animation: dialog-panel-in 0.24s var(--ease-out) both;
}

.dialog__panel.is-wide {
  width: min(100%, 560px);
}

.dialog__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.dialog__title {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.01em;
  padding-top: 2px;
}

.dialog__close {
  width: 34px;
  height: 34px;
  margin: -4px -6px 0 0;
  flex: none;
}

.dialog__body {
  margin-top: 14px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink-soft);
}

.dialog__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

/* 内容较长的弹窗（如妆发款式列表）：操作按钮吸在面板底部，不用滚到最下面才能点「选好了」 */
.dialog__foot.is-sticky {
  position: sticky;
  /* 面板底部有 20px 内边距：负值让底栏盖满到面板圆角边缘，不露出滚动内容 */
  bottom: -20px;
  z-index: 4;
  margin: 20px -22px -20px;
  padding: 12px 22px 14px;
  background: var(--card);
  border-top: 1px solid var(--line);
  border-radius: 0 0 var(--r-xl) var(--r-xl);
}

/* 抽屉的左右/底部内边距与普通弹窗不同（18px + 安全区），吸底栏要用同一组数值对齐，否则会横向溢出 */
.dialog.is-sheet .dialog__foot.is-sticky {
  bottom: calc(-18px - var(--safe-bottom));
  margin: 20px calc(-18px - var(--safe-right)) calc(-18px - var(--safe-bottom)) calc(-18px - var(--safe-left));
  padding: 12px calc(18px + var(--safe-right)) 14px calc(18px + var(--safe-left));
  border-radius: 0;
}

/* ---------- 底部抽屉样式（移动端） ---------- */
.dialog.is-sheet {
  align-items: flex-end;
  padding: 0;
}

.dialog.is-sheet .dialog__panel {
  width: 100%;
  max-width: 680px;
  max-height: min(90dvh, calc(100dvh - var(--safe-top) - 12px));
  /* 底部抽屉：左右让开横屏缺口，底部让开 Home 指示条（环境变量在真机上生效） */
  padding: 20px calc(18px + var(--safe-right)) calc(18px + var(--safe-bottom)) calc(18px + var(--safe-left));
  border-radius: 26px 26px 0 0;
  border-bottom: 0;
  animation: dialog-sheet-in 0.3s var(--ease-out) both;
}

.dialog.is-sheet .dialog__panel::before {
  content: '';
  display: block;
  width: 40px;
  height: 4px;
  margin: -6px auto 14px;
  border-radius: 999px;
  background: var(--line-strong);
}

@keyframes dialog-scrim-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes dialog-panel-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes dialog-sheet-in {
  from {
    transform: translateY(46px);
    opacity: 0.6;
  }

  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
