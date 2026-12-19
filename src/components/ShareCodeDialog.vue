<script setup lang="ts">
/**
 * 分享码对话框：展示当前搭配生成的搭配码，一键复制（copyText：Clipboard API + execCommand 兜底），
 * 以及直达「搭配展示卡」的入口。
 * 文案明确说明这是 V1 演示占位码（XGYG1），不是游戏内官方星空码。
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import { RouterLink } from 'vue-router';
import ModalDialog from './ModalDialog.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { MAKEUP_KINDS } from '../types';
import { useToast } from '../composables/useToast';
import { copyText } from '../lib/clipboard';

const emit = defineEmits<{ close: [] }>();

const store = useWardrobeStore();
const toast = useToast();

const code = computed(() => store.generateShareCode());
const copied = ref(false);
let resetTimer: number | null = null;

const clothingCount = computed(() => store.selectedClothingIds.length);
const makeupCount = computed(
  () => MAKEUP_KINDS.filter((kind) => store.makeupSelection[kind] !== null).length,
);

onBeforeUnmount(() => {
  if (resetTimer !== null) window.clearTimeout(resetTimer);
});

async function copyCode(): Promise<void> {
  const ok = await copyText(code.value);

  if (ok) {
    copied.value = true;
    toast.success('搭配码已复制');
    if (resetTimer !== null) window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      copied.value = false;
      resetTimer = null;
    }, 2000);
  } else {
    toast.error('复制失败，请长按选中搭配码后手动复制');
  }
}
</script>

<template>
  <ModalDialog title="搭配码" wide @close="emit('close')">
    <div class="share">
      <p class="share__lead">
        把这段搭配码发给朋友，或贴回首页的输入框，就能还原这套搭配。
        <span class="share__summary">（{{ clothingCount }} 件服饰 · {{ makeupCount }} 项妆发）</span>
      </p>

      <pre class="share__code" aria-label="搭配码" tabindex="0">{{ code }}</pre>

      <button type="button" class="btn btn-primary share__copy" data-autofocus @click="copyCode">
        <svg v-if="!copied" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="8.5" y="8.5" width="11" height="12" rx="2.5" />
          <path d="M15.5 8.5V6a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" />
        </svg>
        <svg v-else viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 10.5l3.6 3.6 7.4-8" />
        </svg>
        {{ copied ? '已复制' : '复制搭配码' }}
      </button>

      <RouterLink :to="{ name: 'display' }" class="btn btn-paper share__display" @click="emit('close')">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
          <path d="M3.5 15.5l4.6-4 3.6 3 2.7-2.3 6.1 5.3M8.2 9.6v.2" />
        </svg>
        去试衣间看看
      </RouterLink>

      <p class="share__note">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.5M12 7.5v.2" />
        </svg>
        <span>当前为 V1 演示占位码（XGYG1 协议），并非游戏内官方星空码，只用于在本工具里导入还原。</span>
      </p>
    </div>
  </ModalDialog>
</template>

<style scoped>
.share {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.share__lead {
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink-soft);
}

.share__summary {
  color: var(--muted);
  font-size: 12.5px;
  white-space: nowrap;
}

.share__code {
  max-height: 170px;
  margin: 0;
  padding: 14px 16px;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.65;
  letter-spacing: 0.02em;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-wrap: anywhere;
  user-select: all;
  -webkit-user-select: all;
}

.share__copy {
  width: 100%;
  height: 46px;
  padding: 0 16px;
  font-size: 14.5px;
}

.share__display {
  width: 100%;
  height: 46px;
  padding: 0 16px;
  font-size: 14px;
}

.share__note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
}

.share__note svg {
  flex: none;
  margin-top: 3px;
}
</style>
