<script setup lang="ts">
/**
 * 首页：一张「品牌海报」。
 * 星谷的窗 → 字标 → 副标 → 钩子 → 两个等宽大按钮（开始/继续搭配、图鉴查询）→ 导入搭配码胶囊输入框 → 收录数量 → 一行声明。
 * 不写「无需登录」；收录数量由衣橱数据动态计算。搭配由 store 持久化，本页不做任何清空操作。
 */
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import WindowScene from '../components/WindowScene.vue';
import ThemeToggle from '../components/ThemeToggle.vue';
import PwaInstall from '../components/PwaInstall.vue';
import OwnedImportDialog from '../components/OwnedImportDialog.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { ShareCodeError, decodeShareCode } from '../lib/shareCode';
import { decodeOwnedCode, ownedCodeErrorMessage } from '../lib/ownedCode';
import { useToast } from '../composables/useToast';

const router = useRouter();
const store = useWardrobeStore();
const { allSuits, allWearableClothing, status, selectedClothingIds, hasAnySelection } = storeToRefs(store);
const toast = useToast();

const code = ref('');
const importError = ref<string | null>(null);
/** 首页粘贴拥有码后，等待确认合并 / 替换的 ID（null 表示不显示确认框） */
const ownedImportIds = ref<string[] | null>(null);

/** 已收录的散件 / 套装数量（都只数服饰：妆发不算服装，也不显示在这行里） */
const clothingCount = computed(() => allWearableClothing.value.length);
const suitCount = computed(() => allSuits.value.length);

/** 主按钮文案：没选过 = 开始搭配；已有搭配 = 继续搭配（服饰件数 > 0 时带上件数） */
const primaryLabel = computed(() => {
  const count = selectedClothingIds.value.length;
  if (count > 0) return `继续搭配 · 已选 ${count} 件`;
  if (hasAnySelection.value) return '继续搭配';
  return '开始搭配';
});

const canSubmitImport = computed(() => code.value.trim() !== '' && store.isReady);

function goWardrobe(): void {
  void router.push({ name: 'wardrobe' });
}

function goWiki(): void {
  void router.push({ name: 'wiki' });
}

function onCodeInput(): void {
  if (importError.value !== null) importError.value = null;
}

/** 粘贴的是拥有码：只解码不写入，交给确认框选「合并 / 替换」 */
function submitOwnedCode(text: string): void {
  try {
    const ids = decodeOwnedCode(text);
    if (!ids.some((id) => store.ownableIdSet.has(id))) {
      importError.value = '这个拥有码里没有当前衣橱可识别的物品';
      return;
    }
    ownedImportIds.value = ids;
  } catch (caught) {
    importError.value = ownedCodeErrorMessage(caught);
  }
}

/** 拥有清单确认导入完成：清空输入并去工作区看结果（计数与筛选已即时更新） */
function onOwnedImported(): void {
  ownedImportIds.value = null;
  code.value = '';
  void router.push({ name: 'wardrobe' });
}

/**
 * 导入：按码的容器前缀自动分流。
 * - XGYG3：拥有清单 → 先解码，再打开确认框走「合并 / 替换」；
 * - XGYSUIT1：自定义套装码，首页不处理，提示去「套装」页导入；
 * - 其余（XGYG2 / 旧版 XGYG1）：搭配码 → 解出快照后整份替换当前搭配并跳转工作区。
 * 任何一步失败都只在输入框下方显示原因，不改动现有数据。
 */
function submitImport(): void {
  if (!canSubmitImport.value) return;
  importError.value = null;
  const text = code.value.trim();
  const head = text.split('.')[0];

  if (head === 'XGYG3') {
    submitOwnedCode(text);
    return;
  }
  if (head === 'XGYSUIT1') {
    importError.value = '这是自定义套装码，请到「套装」页的「导入套装」里使用';
    return;
  }

  try {
    const snapshot = decodeShareCode(text);
    store.applySnapshot(snapshot);
    code.value = '';
    toast.success('已还原这套搭配，继续调整吧');
    void router.push({ name: 'wardrobe' });
  } catch (caught) {
    if (caught instanceof ShareCodeError || caught instanceof Error) {
      importError.value = caught.message;
    } else {
      importError.value = '导入失败：搭配码无法识别';
    }
  }
}

function retryLoad(): void {
  void store.loadWardrobe();
}
</script>

<template>
  <main class="home">
    <header class="home__top">
      <ThemeToggle />
    </header>

    <section class="home__hero" aria-labelledby="home-title">
      <div class="home__scene">
        <WindowScene />
      </div>

      <h1 id="home-title" class="home__wordmark">星谷衣橱</h1>
      <p class="home__subtitle">星布谷地 · 玩家搭配手帐</p>
      <p class="home__hook">今天，想穿成什么样子？</p>

      <div class="home__actions">
        <button type="button" class="home__btn home__btn--primary" @click="goWardrobe">
          <span class="home__btn-label">{{ primaryLabel }}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4.5 12h15M13.5 6l6 6-6 6" />
          </svg>
        </button>
        <button type="button" class="home__btn home__btn--secondary" @click="goWiki">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 6.5C10.4 5.1 8.2 4.6 5 4.8v12.6c3.2-.2 5.4.3 7 1.7 1.6-1.4 3.8-1.9 7-1.7V4.8c-3.2-.2-5.4.3-7 1.7Z" />
            <path d="M12 6.5v12.6" />
          </svg>
          <span class="home__btn-label">图鉴查询</span>
        </button>
      </div>

      <form class="home__import" novalidate @submit.prevent="submitImport">
        <div class="home__import-box" :class="{ 'is-invalid': importError !== null }">
          <svg class="home__import-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10.5 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
            <path d="M13.5 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2" />
          </svg>
          <input
            id="home-share-code"
            v-model="code"
            class="home__import-input"
            type="text"
            aria-label="导入搭配码或拥有码"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            placeholder="粘贴搭配码或拥有码"
            :aria-invalid="importError !== null"
            :aria-describedby="importError !== null ? 'home-import-error' : undefined"
            @input="onCodeInput"
          />
          <button class="home__import-submit" type="submit" :disabled="!canSubmitImport">导入</button>
        </div>
        <p v-if="importError !== null" id="home-import-error" class="home__error" role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.4v.2" />
          </svg>
          <span>{{ importError }}</span>
        </p>
      </form>

      <p class="home__count" aria-live="polite">
        <template v-if="store.isReady">
          已收录 <strong>{{ clothingCount }}</strong> 件散件 · <strong>{{ suitCount }}</strong> 套套装
        </template>
        <template v-else-if="status === 'error'">
          衣橱数据没能打开，<button type="button" class="home__retry" @click="retryLoad">重新加载</button>
        </template>
        <template v-else>正在清点衣橱…</template>
      </p>

      <!-- 可安装时出现「安装到桌面」；iOS Safari 显示一行添加到主屏幕的提示 -->
      <PwaInstall class="home__pwa" />
    </section>

    <footer class="home__footer">
      <span>星谷衣橱 · 玩家自制非官方工具</span>
      <span class="home__credit">数据来自星布谷地 WIKI（CC BY-SA 4.0）· 美术版权归米哈游所有</span>
    </footer>

    <!-- 首页粘贴拥有码后的导入确认（合并 / 替换 / 取消） -->
    <OwnedImportDialog
      v-if="ownedImportIds !== null"
      :ids="ownedImportIds"
      @close="ownedImportIds = null"
      @imported="onOwnedImported"
    />
  </main>
</template>

<style scoped>
.home {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100dvh;
  /* 首页没有顶栏，直接吃满四边安全区（刘海屏顶部、横屏左右缺口、底部手势条） */
  padding: calc(clamp(14px, 2.6vw, 26px) + var(--safe-top)) calc(clamp(16px, 4vw, 32px) + var(--safe-right))
    calc(clamp(16px, 2.6vh, 24px) + var(--safe-bottom)) calc(clamp(16px, 4vw, 32px) + var(--safe-left));
  overflow: hidden;
  isolation: isolate;
}

.home::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--page-backdrop);
  pointer-events: none;
}

/* 夜晚加几点很淡的星尘，不抢内容 */
.home::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  background-image:
    radial-gradient(1.5px 1.5px at 12% 18%, rgba(255, 244, 214, 0.55), transparent 100%),
    radial-gradient(1.5px 1.5px at 86% 12%, rgba(255, 244, 214, 0.45), transparent 100%),
    radial-gradient(1px 1px at 22% 72%, rgba(255, 244, 214, 0.4), transparent 100%),
    radial-gradient(1.5px 1.5px at 78% 82%, rgba(255, 244, 214, 0.4), transparent 100%),
    radial-gradient(1px 1px at 62% 30%, rgba(255, 244, 214, 0.35), transparent 100%);
  background-size: 520px 420px;
  transition: opacity 0.3s ease;
}

:global(html[data-theme='night'] .home)::after {
  opacity: 1;
}

.home__top {
  position: relative;
  z-index: 2;
  align-self: stretch;
  display: flex;
  justify-content: flex-end;
}

.home__hero {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: min(100%, 640px);
  text-align: center;
  padding: clamp(4px, 1.6vh, 16px) 0 clamp(8px, 1.6vh, 18px);
}

.home__scene {
  width: clamp(150px, 24vh, 236px);
  margin-bottom: clamp(4px, 1.4vh, 12px);
  filter: drop-shadow(0 18px 26px rgba(59, 51, 46, 0.08));
}

.home__wordmark {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(40px, 5.4vw, 66px);
  line-height: 1.12;
  letter-spacing: 0.1em;
  padding-left: 0.1em;
  color: var(--ink);
  text-shadow: 0 2px 0 color-mix(in srgb, var(--bg) 55%, transparent);
}

.home__subtitle {
  margin-top: clamp(6px, 1.2vh, 12px);
  font-size: clamp(12px, 1.15vw, 13px);
  font-weight: 500;
  letter-spacing: 0.24em;
  padding-left: 0.24em;
  color: var(--muted);
}

.home__hook {
  margin-top: clamp(12px, 2.2vh, 22px);
  font-family: var(--font-display);
  font-size: clamp(21px, 2.5vw, 29px);
  line-height: 1.35;
  letter-spacing: 0.05em;
  color: var(--ink-soft);
}

.home__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(10px, 1.2vw, 14px);
  width: min(100%, 520px);
  margin-top: clamp(18px, 3vh, 30px);
}

.home__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: clamp(52px, 6.2vh, 58px);
  padding: 0 12px;
  border-radius: 999px;
  font-size: clamp(14.5px, 1.25vw, 16px);
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
  transition:
    transform 0.18s var(--ease-out),
    background-color 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.home__btn:hover {
  transform: translateY(-2px);
}

.home__btn:active {
  transform: translateY(0) scale(0.985);
}

.home__btn svg {
  flex: none;
  width: 18px;
  height: 18px;
}

.home__btn-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.home__btn--primary {
  background: var(--primary);
  color: var(--on-primary);
  box-shadow: 0 16px 30px -16px color-mix(in srgb, var(--primary) 90%, transparent);
}

.home__btn--primary:hover {
  background: var(--primary-strong);
  box-shadow: 0 20px 34px -16px color-mix(in srgb, var(--primary) 90%, transparent);
}

.home__btn--secondary {
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line-strong);
  box-shadow: var(--shadow-xs);
}

.home__btn--secondary:hover {
  background: var(--bg-elevated);
  box-shadow: var(--shadow-card);
}

/* ---------- 导入搭配码 ---------- */
.home__import {
  width: min(100%, 520px);
  margin-top: 14px;
}

.home__import-box {
  display: flex;
  align-items: center;
  gap: 8px;
  height: clamp(48px, 5.6vh, 54px);
  padding: 5px 5px 5px 18px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background-color 0.2s ease;
}

.home__import-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 22%, transparent);
}

.home__import-box.is-invalid {
  border-color: var(--danger);
}

.home__import-box.is-invalid:focus-within {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--danger) 22%, transparent);
}

.home__import-icon {
  flex: none;
  width: 17px;
  height: 17px;
  color: var(--muted);
}

.home__import-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  font-size: 14px;
  letter-spacing: 0.01em;
  color: var(--ink);
}

.home__import-input:focus-visible {
  outline: none;
}

.home__import-input::placeholder {
  color: var(--muted);
  opacity: 0.92;
}

.home__import-submit {
  flex: none;
  height: 100%;
  padding: 0 20px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    opacity 0.2s ease;
}

.home__import-submit:hover:not(:disabled) {
  background: var(--primary);
  color: var(--on-primary);
}

.home__import-submit:disabled {
  opacity: 0.45;
}

.home__error {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 0 12px;
  font-size: 13px;
  line-height: 1.55;
  text-align: left;
  color: var(--danger);
  overflow-wrap: anywhere;
}

.home__error svg {
  flex: none;
  width: 14px;
  height: 14px;
  margin-top: 2px;
}

/* ---------- 已收录数量 ---------- */
.home__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 20px;
  margin-top: clamp(12px, 2.2vh, 20px);
  padding-left: 0.1em;
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--muted);
}

.home__count strong {
  margin: 0 2px;
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink-soft);
}

.home__retry {
  color: var(--primary);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.home__pwa {
  margin-top: 12px;
}

.home__footer {
  position: relative;
  z-index: 1;
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-top: auto;
  padding-top: clamp(12px, 2vh, 20px);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-align: center;
  color: var(--muted);
  opacity: 0.82;
}

.home__credit {
  font-size: 11.5px;
  letter-spacing: 0.02em;
  line-height: 1.6;
}

@media (max-width: 560px) {
  .home__scene {
    width: clamp(138px, 22vh, 200px);
  }

  .home__wordmark {
    font-size: clamp(38px, 11.5vw, 48px);
  }

  .home__hook {
    font-size: clamp(19px, 5.4vw, 23px);
  }

  .home__btn {
    gap: 5px;
    font-size: 14px;
    padding: 0 8px;
    height: 52px;
  }

  .home__btn svg {
    width: 16px;
    height: 16px;
  }

  .home__import-box {
    padding-left: 15px;
    height: 50px;
  }

  .home__import-input {
    font-size: 13px;
  }

  .home__import-submit {
    padding: 0 17px;
  }
}
</style>
