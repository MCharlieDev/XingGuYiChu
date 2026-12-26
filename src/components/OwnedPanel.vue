<script setup lang="ts">
/**
 * 「拥有清单」面板（由工作区筛选条右侧的小按钮打开）。
 * 一个弹窗里完成：查看/复制拥有码 → 粘贴导入 → 合并或替换确认；
 * 底部「重置已拥有」只提供「备份并清空」：先把当前拥有码复制到剪贴板，再清空，
 * 清空后仍会把原清单的拥有码留在弹窗里，方便手动复制恢复。
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import ModalDialog from './ModalDialog.vue';
import OwnedImportDialog from './OwnedImportDialog.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { useToast } from '../composables/useToast';
import { copyText } from '../lib/clipboard';
import { decodeOwnedCode, ownedCodeErrorMessage } from '../lib/ownedCode';

const emit = defineEmits<{ close: [] }>();

const store = useWardrobeStore();
const toast = useToast();

type Stage = 'main' | 'input' | 'reset' | 'cleared';
const stage = ref<Stage>('main');

const copied = ref(false);
let copyTimer: number | null = null;

/** 导入输入框 */
const draft = ref('');
const draftError = ref<string | null>(null);
/** 解码成功、等待确认合并 / 替换的 ID（null 表示不显示确认弹窗） */
const importIds = ref<string[] | null>(null);

/** 清空备份 */
const clearedCount = ref(0);
const backupCode = ref<string | null>(null);
const backupCopied = ref(false);
const backupCopiedLocal = ref(false);

const title = computed(() => {
  switch (stage.value) {
    case 'input':
      return '导入拥有码';
    case 'reset':
      return '重置已拥有？';
    case 'cleared':
      return '已清空已拥有标记';
    default:
      return '拥有清单';
  }
});

const code = computed(() => store.generateOwnedCode());
const ownedPercent = computed(() => {
  const total = store.ownedCount + store.unownedCount;
  if (total === 0) return 0;
  return Math.round((store.ownedCount / total) * 100);
});

onBeforeUnmount(() => {
  if (copyTimer !== null) window.clearTimeout(copyTimer);
});

function markCopied(): void {
  copied.value = true;
  if (copyTimer !== null) window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copied.value = false;
    copyTimer = null;
  }, 2000);
}

/** 复制当前清单的拥有码 */
async function copyCode(): Promise<void> {
  const ok = await copyText(code.value);
  if (ok) {
    markCopied();
    toast.success(`拥有码已复制，共 ${store.ownedCount} 件`);
  } else {
    toast.error('复制失败，请长按选中拥有码后手动复制');
  }
}

function goInput(): void {
  stage.value = 'input';
  draft.value = '';
  draftError.value = null;
}

/** 读取粘贴的拥有码：解码成功就交给确认弹窗（合并 / 替换 / 取消） */
function readDraft(): void {
  const text = draft.value.trim();
  if (text === '') {
    draftError.value = '请先粘贴拥有码';
    return;
  }
  try {
    const ids = decodeOwnedCode(text);
    const valid = store.ownableIdSet;
    if (!ids.some((id) => valid.has(id))) {
      draftError.value = '这个拥有码里没有当前衣橱可识别的物品';
      return;
    }
    draftError.value = null;
    importIds.value = ids;
  } catch (caught) {
    draftError.value = ownedCodeErrorMessage(caught);
  }
}

function onDraftInput(): void {
  if (draftError.value !== null) draftError.value = null;
}

/** 导入成功：关闭面板回到列表，计数与筛选已经即时更新 */
function onImported(): void {
  importIds.value = null;
  emit('close');
}

function askReset(): void {
  if (store.ownedCount === 0) return;
  stage.value = 'reset';
}

/** 备份并清空：先复制备份，再清空；清空后保留备份码供手动复制 */
async function confirmReset(): Promise<void> {
  if (store.ownedCount === 0) {
    stage.value = 'main';
    return;
  }
  const count = store.ownedCount;
  const backup = store.generateOwnedCode();
  const ok = await copyText(backup);
  clearedCount.value = count;
  backupCode.value = backup;
  backupCopied.value = ok;
  backupCopiedLocal.value = false;
  store.clearOwned();
  stage.value = 'cleared';
  if (ok) {
    toast.success('已清空，原清单已复制到剪贴板，可用拥有码恢复');
  } else {
    toast.error('已清空，但备份拥有码没能复制，请在弹窗里手动复制保存');
  }
}

async function copyBackup(): Promise<void> {
  if (backupCode.value === null) return;
  const ok = await copyText(backupCode.value);
  if (ok) {
    backupCopiedLocal.value = true;
    backupCopied.value = true;
    toast.success('备份拥有码已复制，妥善保存即可恢复');
  } else {
    toast.error('复制失败，请长按选中拥有码后手动复制');
  }
}

function close(): void {
  emit('close');
}
</script>

<template>
  <ModalDialog :title="title" wide @close="close">
    <!-- 主面板：统计 + 拥有码 + 复制 / 导入 + 重置入口 -->
    <div v-if="stage === 'main'" class="owned">
      <div class="owned__stats">
        <div class="owned__stat">
          <span class="owned__stat-label">已拥有</span>
          <strong class="owned__stat-num owned__stat-num--have">{{ store.ownedCount }}</strong>
        </div>
        <div class="owned__stat">
          <span class="owned__stat-label">未拥有</span>
          <strong class="owned__stat-num">{{ store.unownedCount }}</strong>
        </div>
      </div>

      <div
        class="owned__meter"
        role="progressbar"
        aria-label="已拥有比例"
        :aria-valuemin="0"
        :aria-valuemax="100"
        :aria-valuenow="ownedPercent"
        :aria-valuetext="`已拥有 ${store.ownedCount} 件，共 ${store.ownedCount + store.unownedCount} 件`"
      >
        <span class="owned__meter-fill" :style="{ width: `${ownedPercent}%` }"></span>
      </div>

      <p class="owned__lead">
        标记你已拥有的服饰与妆发：在工作区或图鉴里按「已拥有 / 未拥有」筛选，套装按整套组件计算。标记只保存在这台设备。
      </p>

      <div class="owned__code-head">
        <span class="owned__code-label">我的拥有码</span>
        <span class="owned__code-hint">只含拥有清单</span>
      </div>
      <pre class="owned__code" aria-label="拥有码" tabindex="0">{{ code }}</pre>

      <div class="owned__actions">
        <button type="button" class="btn btn-primary owned__copy" @click="copyCode">
          <svg v-if="!copied" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="8.5" y="8.5" width="11" height="12" rx="2.5" />
            <path d="M15.5 8.5V6a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" />
          </svg>
          <svg v-else viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4.5 10.5l3.6 3.6 7.4-8" />
          </svg>
          {{ copied ? '已复制' : '复制拥有码' }}
        </button>
        <button type="button" class="btn btn-paper owned__import" @click="goInput">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 4v10M8 10l4 4 4-4M5 17.5h14" />
          </svg>
          导入拥有码
        </button>
      </div>

      <p class="owned__note">
        拥有码约 600 个字符，请完整复制；它只记录这台已标记的清单，不含账号或搭配信息，旧搭配码与套装码不受影响。
      </p>

      <div class="owned__danger">
        <button
          type="button"
          class="owned__reset"
          :disabled="store.ownedCount === 0"
          @click="askReset"
        >{{ store.ownedCount === 0 ? '暂无可重置的拥有' : '重置已拥有' }}</button>
      </div>
    </div>

    <!-- 粘贴拥有码 -->
    <div v-else-if="stage === 'input'" class="owned">
      <p class="owned__lead">
        把朋友分享的拥有码（XGYG3 开头）完整粘贴到下面。读取后会让你确认「合并」或「替换」，不会立刻改写本机标记。
      </p>
      <label class="owned__field-label" for="owned-code-input">拥有码</label>
      <textarea
        id="owned-code-input"
        v-model="draft"
        class="owned__textarea"
        :class="{ 'is-invalid': draftError !== null }"
        rows="4"
        placeholder="粘贴 XGYG3 开头的拥有码"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :aria-invalid="draftError !== null"
        :aria-describedby="draftError !== null ? 'owned-code-error' : undefined"
        data-autofocus
        @input="onDraftInput"
      ></textarea>
      <p v-if="draftError !== null" id="owned-code-error" class="owned__error" role="alert">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5.5M12 16.4v.2" />
        </svg>
        <span>{{ draftError }}</span>
      </p>
      <p class="owned__note">只接受本工具生成的拥有码；搭配码、套装码或游戏内星空码都不能在这里导入。</p>
    </div>

    <!-- 重置确认：只有「备份并清空」 -->
    <div v-else-if="stage === 'reset'" class="owned">
      <p class="owned__confirm-text">
        将清除 <strong>{{ store.ownedCount }}</strong> 件已拥有标记；搭配、自定义套装和设置不受影响。
      </p>
      <p class="owned__note owned__note--spaced">
        确认后会先把当前清单生成拥有码并复制到剪贴板，再清空本机的已拥有标记；清空后仍可在弹窗里再次复制备份码。
      </p>
    </div>

    <!-- 已清空：留下备份码 -->
    <div v-else class="owned">
      <p class="owned__confirm-text">
        已清除 <strong>{{ clearedCount }}</strong> 件已拥有标记。
        <template v-if="backupCopied">
          原清单已复制到剪贴板，可用下面的拥有码恢复。
        </template>
        <template v-else>自动复制没有成功，请点下面按钮复制并妥善保存。</template>
      </p>

      <div class="owned__code-head">
        <span class="owned__code-label">清空前的备份拥有码</span>
        <span class="owned__code-hint">{{ clearedCount }} 件</span>
      </div>
      <pre v-if="backupCode !== null" class="owned__code" aria-label="备份拥有码" tabindex="0">{{ backupCode }}</pre>

      <button type="button" class="btn btn-primary owned__copy owned__copy--full" @click="copyBackup">
        {{ backupCopiedLocal ? '已复制' : '复制备份拥有码' }}
      </button>
      <p class="owned__note">
        把备份拥有码粘贴到「拥有清单 → 导入拥有码」，或在首页输入框粘贴，就能逐件恢复刚才的标记。
      </p>
    </div>

    <template #footer>
      <template v-if="stage === 'main'">
        <button type="button" class="btn btn-quiet" @click="close">关闭</button>
      </template>
      <template v-else-if="stage === 'input'">
        <button type="button" class="btn btn-quiet" @click="stage = 'main'">返回</button>
        <button type="button" class="btn btn-primary" @click="readDraft">读取拥有码</button>
      </template>
      <template v-else-if="stage === 'reset'">
        <button type="button" class="btn btn-quiet" @click="stage = 'main'">取消</button>
        <button type="button" class="btn btn-primary" data-autofocus @click="confirmReset">备份并清空</button>
      </template>
      <template v-else>
        <button type="button" class="btn btn-primary" data-autofocus @click="close">关闭</button>
      </template>
    </template>
  </ModalDialog>

  <!-- 粘贴成功后的确认弹窗（合并 / 替换 / 取消） -->
  <OwnedImportDialog
    v-if="importIds !== null"
    :ids="importIds"
    @close="importIds = null"
    @imported="onImported"
  />
</template>

<style scoped>
.owned {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.owned__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.owned__stat {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--surface-2);
}

.owned__stat-label {
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--muted);
}

.owned__stat-num {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}

.owned__stat-num--have {
  color: var(--primary);
}

.owned__meter {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--surface-3);
}

.owned__meter-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--primary);
  transition: width 0.3s var(--ease-out);
}

.owned__lead {
  margin: 2px 0 0;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--ink-soft);
}

.owned__code-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-top: 4px;
}

.owned__code-label {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--ink-soft);
}

.owned__code-hint {
  font-size: 12px;
  color: var(--muted);
}

.owned__code {
  max-height: 110px;
  margin: 0;
  padding: 11px 13px;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.65;
  letter-spacing: 0.01em;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-wrap: anywhere;
  user-select: all;
  -webkit-user-select: all;
}

.owned__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.owned__copy,
.owned__import {
  height: 44px;
  padding: 0 14px;
  font-size: 14px;
}

.owned__copy--full {
  width: 100%;
}

.owned__note {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--muted);
}

.owned__note--spaced {
  margin-top: 2px;
}

.owned__danger {
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
  text-align: center;
}

.owned__reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 6px 14px;
  border-radius: var(--r-pill);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--danger);
  text-decoration: underline;
  text-underline-offset: 4px;
  transition: background-color 0.18s ease;
}

.owned__reset:hover:not(:disabled) {
  background: color-mix(in srgb, var(--danger) 9%, transparent);
}

.owned__reset:disabled {
  color: var(--muted);
  text-decoration: none;
  cursor: default;
}

.owned__field-label {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--ink-soft);
}

.owned__textarea {
  width: 100%;
  min-height: 104px;
  padding: 11px 13px;
  resize: vertical;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-md);
  background: var(--card);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.65;
  word-break: break-all;
}

.owned__textarea:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent);
}

.owned__textarea.is-invalid {
  border-color: var(--danger);
}

.owned__textarea::placeholder {
  color: var(--muted);
  opacity: 0.9;
}

.owned__error {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--danger);
  overflow-wrap: anywhere;
}

.owned__error svg {
  flex: none;
  margin-top: 3px;
}

.owned__confirm-text {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--ink);
}

.owned__confirm-text strong {
  margin: 0 2px;
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--primary);
}

@media (max-width: 560px) {
  .owned__code {
    max-height: 92px;
    font-size: 12px;
  }

  .owned__actions {
    grid-template-columns: 1fr;
  }
}
</style>
