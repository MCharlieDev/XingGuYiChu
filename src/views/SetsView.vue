<script setup lang="ts">
/**
 * 套装页 /wardrobe/sets：
 * - 套装不是一件可以直接穿进槽位的服饰，而是「多件散件拼在一起」的整套方案；
 *   这里只负责成套挑选：点「整套穿上」后由 store.toggleSuit 把下面的散件逐件带进搭配；
 * - 页面结构与散件页一致：页头（散件 / 套装 页签）+ 搜索 + 套装卡片列表 + 右侧「我的搭配」/手机底部 dock；
 * - 妆发不算服装：不出现在这页的列表与筛选里，只在「我的搭配」/ 试衣间妆发页签里切换。
 */
import { computed, onMounted, ref, watch } from 'vue';
import SiteHeader from '../components/SiteHeader.vue';
import WardrobeTabs from '../components/WardrobeTabs.vue';
import SuitCard from '../components/SuitCard.vue';
import OutfitPanel from '../components/OutfitPanel.vue';
import ShareCodeDialog from '../components/ShareCodeDialog.vue';
import ModalDialog from '../components/ModalDialog.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { matchesSuitKeyword } from '../stores/wiki';
import { useMediaQuery } from '../composables/useMediaQuery';
import { useToast } from '../composables/useToast';
import { MAKEUP_KINDS } from '../types';

const store = useWardrobeStore();
const toast = useToast();
const isWide = useMediaQuery('(min-width: 1100px)');

const sheetOpen = ref(false);
const shareOpen = ref(false);
const clearOpen = ref(false);
const keyword = ref('');

/** 套装首屏 12 套，底部「加载更多」增量追加 */
const PAGE_SIZE = 12;
const visibleCount = ref(PAGE_SIZE);

const trimmedKeyword = computed(() => keyword.value.trim());
const filteredSuits = computed(() => {
  if (trimmedKeyword.value === '') return store.allSuits;
  return store.allSuits.filter((suit) => matchesSuitKeyword(suit, keyword.value));
});
const visibleSuits = computed(() => filteredSuits.value.slice(0, visibleCount.value));
const remainingCount = computed(() => Math.max(0, filteredSuits.value.length - visibleCount.value));

watch(filteredSuits, () => {
  visibleCount.value = PAGE_SIZE;
});

function showMoreSuits(): void {
  visibleCount.value += PAGE_SIZE;
}

function clearKeyword(): void {
  keyword.value = '';
}

const makeupCount = computed(
  () => MAKEUP_KINDS.filter((kind) => store.makeupSelection[kind] !== null).length,
);
const selectedCount = computed(() => store.selectedClothingIds.length + makeupCount.value);
const selectedSummary = computed(() => {
  if (selectedCount.value === 0) return '还没有选择，点开挑一挑';
  const clothing = `已选 ${store.selectedClothingIds.length} 件服饰`;
  if (makeupCount.value === 0) return clothing;
  return `${clothing} · ${makeupCount.value} 项妆发`;
});

const emptyTitle = computed(() => {
  if (store.allSuits.length === 0) return '还没有导入套装数据';
  if (trimmedKeyword.value !== '') return '没有找到匹配的套装';
  return '还没有可穿的套装';
});

const emptyText = computed(() => {
  if (store.allSuits.length === 0) return '导入套装后，这里会按整套列出来，一点就能把组件逐件穿上。';
  if (trimmedKeyword.value !== '') return '搜套装名、编号，或者组件里某一件散件的名字试试。';
  return '换个关键词再找找。';
});

function openShare(): void {
  sheetOpen.value = false;
  shareOpen.value = true;
}

function openClear(): void {
  sheetOpen.value = false;
  clearOpen.value = true;
}

function confirmClear(): void {
  store.clearOutfit();
  clearOpen.value = false;
  sheetOpen.value = false;
  toast.success('已清空当前搭配');
}

watch(isWide, (wide) => {
  if (wide) sheetOpen.value = false;
});

onMounted(() => {
  if (store.status === 'idle') void store.loadWardrobe();
});
</script>

<template>
  <div class="wardrobe-page">
    <SiteHeader />

    <main class="workspace">
      <header class="workspace__head">
        <div class="workspace__titles">
          <p class="workspace__eyebrow">WARDROBE · SETS</p>
          <h1 class="workspace__title">套装</h1>
          <p class="workspace__lead">
            套装是「多件散件拼在一起」的整套方案：穿上会把下面每件散件分别带进搭配，边上的「我的搭配」里还能单独换掉任意一件。
          </p>
          <WardrobeTabs />
        </div>

        <label class="search">
          <span class="sr-only">搜索套装</span>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="keyword"
            class="search__input"
            type="search"
            placeholder="搜索套装名、编号或组件名"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            :disabled="!store.isReady"
          />
          <button
            v-if="keyword !== ''"
            type="button"
            class="search__clear"
            aria-label="清空搜索"
            @click="clearKeyword"
          >
            <svg viewBox="0 0 20 20" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15" />
            </svg>
          </button>
        </label>
      </header>

      <!-- 加载中 / 加载失败 -->
      <div
        v-if="store.status === 'loading' || store.status === 'idle'"
        class="workspace__state card"
        role="status"
        aria-live="polite"
      >
        <span class="spinner" aria-hidden="true"></span>
        <p class="workspace__state-title">正在打开衣橱…</p>
        <p class="workspace__state-text">服饰和色盘马上就来。</p>
      </div>

      <div v-else-if="store.status === 'error'" class="workspace__state card" role="alert">
        <span class="workspace__state-art" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4l8.5 15h-17L12 4Z" />
            <path d="M12 10v4M12 16.6v.2" />
          </svg>
        </span>
        <p class="workspace__state-title">衣橱打不开了</p>
        <p class="workspace__state-text">{{ store.error ?? '请检查网络后再试一次。' }}</p>
        <button type="button" class="btn btn-soft workspace__retry" @click="store.loadWardrobe()">重新加载</button>
      </div>

      <div v-else class="workspace__layout">
        <section class="workspace__main" aria-label="套装列表">
          <div class="workspace__summary">
            <p class="workspace__count-line">
              <span class="workspace__count">
                <template v-if="trimmedKeyword !== ''">
                  找到 <strong>{{ filteredSuits.length }}</strong> 套
                  <span class="workspace__count-total">/ 共 {{ store.allSuits.length }} 套</span>
                </template>
                <template v-else>
                  全部 <strong>{{ store.allSuits.length }}</strong> 套套装
                </template>
              </span>
            </p>
            <button
              v-if="trimmedKeyword !== ''"
              type="button"
              class="workspace__reset"
              @click="clearKeyword"
            >重置全部</button>
          </div>

          <div v-if="filteredSuits.length > 0" class="suit-list">
            <SuitCard v-for="suit in visibleSuits" :key="suit.id" :suit="suit" />
          </div>

          <div v-if="remainingCount > 0" class="load-more">
            <button type="button" class="btn btn-soft load-more__btn" @click="showMoreSuits">
              加载更多（还有 {{ remainingCount }} 套）
            </button>
            <span class="load-more__meta">已显示 {{ visibleSuits.length }} / {{ filteredSuits.length }} 套</span>
          </div>

          <div v-else-if="filteredSuits.length === 0" class="workspace__empty card">
            <span class="workspace__empty-art" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
                <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
              </svg>
            </span>
            <p class="workspace__empty-title">{{ emptyTitle }}</p>
            <p class="workspace__empty-text">{{ emptyText }}</p>
            <button
              v-if="trimmedKeyword !== ''"
              type="button"
              class="btn btn-soft workspace__empty-btn"
              @click="clearKeyword"
            >清空搜索</button>
          </div>
        </section>

        <aside class="workspace__outfit card" aria-label="当前搭配">
          <OutfitPanel @generate="openShare" @clear="openClear" />
        </aside>
      </div>
    </main>

    <!-- 手机底部操作栏 -->
    <div v-if="store.isReady" class="dock" role="region" aria-label="搭配操作栏">
      <button type="button" class="dock__main" @click="sheetOpen = true">
        <span class="dock__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
            <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
          </svg>
        </span>
        <span class="dock__text">
          <strong>我的搭配</strong>
          <small>{{ selectedSummary }}</small>
        </span>
        <span class="dock__badge" :class="{ 'is-empty': selectedCount === 0 }">
          {{ selectedCount === 0 ? '空' : selectedCount }}
        </span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
    </div>

    <!-- 手机搭配抽屉 -->
    <ModalDialog v-if="sheetOpen" title="当前搭配" sheet @close="sheetOpen = false">
      <OutfitPanel in-sheet @generate="openShare" @clear="openClear" />
    </ModalDialog>

    <!-- 分享码 -->
    <ShareCodeDialog v-if="shareOpen" @close="shareOpen = false" />

    <!-- 清空确认 -->
    <ModalDialog v-if="clearOpen" title="清空当前搭配？" @close="clearOpen = false">
      <div class="confirm">
        <p>
          将移除已选的 <strong>{{ store.selectedClothingIds.length }}</strong> 件服饰（包含整套穿上的散件），并重置已选的妆发与颜色。
        </p>
        <p>清空后无法恢复；主题和图鉴不受影响。</p>
      </div>
      <template #footer>
        <button type="button" class="btn btn-quiet confirm__cancel" data-autofocus @click="clearOpen = false">取消</button>
        <button type="button" class="btn btn-danger confirm__ok" @click="confirmClear">确认清空</button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.wardrobe-page {
  min-height: 100dvh;
  background-color: var(--bg);
}

.workspace {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: clamp(18px, 2.4vw, 28px) calc(clamp(16px, 2.8vw, 32px) + var(--safe-right))
    calc(48px + var(--safe-bottom)) calc(clamp(16px, 2.8vw, 32px) + var(--safe-left));
}

/* ---------- 页头 ---------- */
.workspace__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 20px;
  margin-bottom: clamp(14px, 1.8vw, 20px);
}

.workspace__titles {
  min-width: 0;
  max-width: 720px;
}

.workspace__eyebrow {
  margin-bottom: 5px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.24em;
  color: var(--muted);
}

.workspace__title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(26px, 2.8vw, 34px);
  line-height: 1.2;
  letter-spacing: 0.05em;
  color: var(--ink);
}

.workspace__lead {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.7;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.search {
  position: relative;
  display: flex;
  flex: 0 1 320px;
  align-items: center;
  gap: 8px;
  width: min(100%, 320px);
  height: 46px;
  padding: 0 12px 0 16px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.search:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent);
}

.search > svg {
  flex: none;
  color: var(--muted);
}

.search__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--ink);
  font-size: 13.5px;
}

.search__input:focus-visible {
  outline: none;
}

.search__input::placeholder {
  color: var(--muted);
}

.search__input::-webkit-search-cancel-button {
  display: none;
}

.search__clear {
  display: grid;
  place-items: center;
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--muted);
}

.search__clear:hover {
  color: var(--ink);
}

/* ---------- 两栏：套装列表 + 我的搭配 ---------- */
.workspace__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 308px;
  gap: clamp(16px, 1.8vw, 24px);
  align-items: start;
}

.workspace__outfit {
  position: sticky;
  top: calc(var(--header-total) + 16px);
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--header-total) - 32px);
  min-height: 380px;
  padding: 17px 15px 16px;
  overflow: hidden;
}

/* 面板独立滚动：先让 .outfit 根节点收缩进固定高度的侧栏，再只滚它的中间内容，页面不跟着动 */
.workspace__outfit :deep(.outfit) {
  flex: 1 1 auto;
  min-height: 0;
}

.workspace__outfit :deep(.outfit__body) {
  flex: 1 1 auto;
  min-height: 0;
  margin-right: -5px;
  padding-right: 5px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.workspace__main {
  min-width: 0;
}

.workspace__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  margin-bottom: 10px;
}

.workspace__count-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.workspace__count {
  font-size: 13px;
  color: var(--muted);
  letter-spacing: 0.01em;
}

.workspace__count strong {
  margin: 0 2px;
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}

.workspace__count-total {
  opacity: 0.78;
}

.workspace__reset {
  flex: none;
  padding: 4px 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.suit-list {
  display: flex;
  flex-direction: column;
  gap: clamp(10px, 1.2vw, 14px);
}

.load-more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 14px 0 4px;
}

.load-more__btn {
  min-width: 220px;
}

.load-more__meta {
  font-size: 12px;
  color: var(--muted);
}

/* ---------- 加载 / 错误 / 空态 ---------- */
.workspace__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 320px;
  padding: 40px 24px;
  text-align: center;
  border: 1px solid var(--line);
  border-radius: var(--r-xl);
  background: var(--card);
}

.workspace__state-art {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  margin-bottom: 6px;
  border-radius: 22px;
  background: var(--danger-soft);
  color: var(--danger);
}

.workspace__state-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.workspace__state-text {
  max-width: 380px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.workspace__retry {
  height: 40px;
  margin-top: 8px;
  padding: 0 22px;
  font-size: 13px;
}

.spinner {
  width: 30px;
  height: 30px;
  margin-bottom: 6px;
  border: 3px solid var(--surface-3);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.workspace__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 44px 24px;
  text-align: center;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-xl);
  background: var(--card);
}

.workspace__empty-art {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 6px;
  border-radius: 22px;
  background: var(--tint-honey-bg);
  color: var(--tint-honey-ink);
}

.workspace__empty-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.workspace__empty-text {
  max-width: 400px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.workspace__empty-btn {
  height: 40px;
  margin-top: 8px;
  padding: 0 20px;
  font-size: 13px;
}

/* ---------- 手机 dock ---------- */
.dock {
  display: none;
}

/* ---------- 对话框内补充 ---------- */
.confirm {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--ink-soft);
}

.confirm strong {
  font-weight: 700;
  color: var(--ink);
}

.confirm__cancel {
  height: 42px;
  padding: 0 20px;
  font-size: 13.5px;
}

.confirm__ok {
  height: 42px;
  padding: 0 22px;
  font-size: 13.5px;
}

/* ---------- 响应式 ---------- */
@media (max-width: 1099px) {
  .workspace__layout {
    grid-template-columns: minmax(0, 1fr) 300px;
  }
}

@media (max-width: 859px) {
  .workspace {
    padding-bottom: calc(112px + var(--safe-bottom));
  }

  .workspace__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .workspace__outfit {
    display: none;
  }

  .dock {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 40;
    display: block;
    padding: 10px calc(14px + var(--safe-right)) calc(10px + var(--safe-bottom)) calc(14px + var(--safe-left));
    border-top: 1px solid var(--line);
    background: color-mix(in srgb, var(--bg) 86%, transparent);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
  }

  .dock__main {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 56px;
    padding: 0 14px 0 8px;
    text-align: left;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-pill);
    background: var(--card);
    box-shadow: var(--shadow-float);
  }

  .dock__icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--primary-soft);
    color: var(--primary);
  }

  .dock__text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .dock__text strong {
    font-size: 14px;
    font-weight: 700;
    color: var(--ink);
  }

  .dock__text small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11.5px;
    color: var(--muted);
  }

  .dock__badge {
    display: grid;
    place-items: center;
    flex: none;
    min-width: 26px;
    height: 26px;
    padding: 0 8px;
    border-radius: var(--r-pill);
    background: var(--primary);
    color: var(--on-primary);
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .dock__badge.is-empty {
    background: var(--surface-2);
    color: var(--muted);
  }

  .dock__main > svg {
    flex: none;
    color: var(--muted);
  }
}

@media (max-width: 560px) {
  .workspace__head {
    align-items: flex-start;
    gap: 12px;
  }

  .search {
    flex: 1 1 100%;
    width: 100%;
  }

  .workspace__lead {
    font-size: 12.5px;
  }
}
</style>
