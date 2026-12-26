<script setup lang="ts">
/**
 * 套装页 /wardrobe/sets：
 * - 套装不是一件可以直接穿进槽位的服饰，而是「多件散件拼在一起」的整套方案；
 *   这里只负责成套挑选：点「整套穿上」后由 store.toggleSuit 把下面的散件逐件带进搭配；
 * - 页面结构与散件页一致：页头（散件 / 套装 页签）+ 搜索 + 套装卡片列表 + 右侧「我的搭配」/手机底部 dock；
 * - 套装分三个次级分类：游戏套装（bwiki 37 套）/ 社区套装（预留，暂无数据）/ 自定义套装（玩家存下的搭配）；
 * - 套装清单用 VirtualGrid 单列虚拟滚动，不再分页。
 * - 妆发不算服装：不出现在这页的列表与筛选里，只在「我的搭配」/ 试衣间妆发页签里切换。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import SiteHeader from '../components/SiteHeader.vue';
import WardrobeTabs from '../components/WardrobeTabs.vue';
import SuitCard from '../components/SuitCard.vue';
import OutfitPanel from '../components/OutfitPanel.vue';
import ItemThumb from '../components/ItemThumb.vue';
import ShareCodeDialog from '../components/ShareCodeDialog.vue';
import ModalDialog from '../components/ModalDialog.vue';
import VirtualGrid from '../components/VirtualGrid.vue';
import { useWardrobeStore, type CustomSuit } from '../stores/wardrobe';
import { matchesSuitKeyword } from '../stores/wiki';
import { useMediaQuery } from '../composables/useMediaQuery';
import { useToast } from '../composables/useToast';
import { copyText } from '../lib/clipboard';
import {
  MAKEUP_KINDS,
  SUIT_GROUP_LABEL,
  type MakeupItem,
  type SuitGroup,
  type WearableClothingItem,
} from '../types';

const store = useWardrobeStore();
const toast = useToast();
const router = useRouter();
const isWide = useMediaQuery('(min-width: 1100px)');
const narrow = useMediaQuery('(max-width: 640px)');

const sheetOpen = ref(false);
const shareOpen = ref(false);
const clearOpen = ref(false);
const keyword = ref('');

/** 套装次级分类：游戏套装 / 社区套装 / 自定义套装 */
const SUIT_GROUPS: readonly SuitGroup[] = ['game', 'community', 'custom'];
const suitGroup = ref<SuitGroup>('game');

const trimmedKeyword = computed(() => keyword.value.trim());
const filteredGameSuits = computed(() => {
  if (trimmedKeyword.value === '') return store.allSuits;
  return store.allSuits.filter((suit) => matchesSuitKeyword(suit, keyword.value));
});
const filteredCustomSuits = computed(() => {
  if (trimmedKeyword.value === '') return store.customSuits;
  const needle = trimmedKeyword.value.toLowerCase();
  return store.customSuits.filter((suit) => suit.name.toLowerCase().includes(needle));
});

const groupCounts = computed<Record<SuitGroup, number>>(() => ({
  game: store.allSuits.length,
  community: 0,
  custom: store.customSuits.length,
}));

/** 当前次级分类下（已应用搜索）的结果数 / 该分类总数 */
const currentCount = computed(() =>
  suitGroup.value === 'game'
    ? filteredGameSuits.value.length
    : suitGroup.value === 'custom'
      ? filteredCustomSuits.value.length
      : 0,
);
const currentTotal = computed(() => groupCounts.value[suitGroup.value]);

function setSuitGroup(group: SuitGroup): void {
  if (suitGroup.value === group) return;
  suitGroup.value = group;
  keyword.value = '';
}

function clearKeyword(): void {
  keyword.value = '';
}

/** 自定义套装：从快照里取出物品用于预览（最多 6 个缩略图） */
function previewItems(suit: CustomSuit): (WearableClothingItem | MakeupItem)[] {
  const items: (WearableClothingItem | MakeupItem)[] = [];
  for (const id of suit.snapshot.clothing) {
    const item = store.clothingIndex.get(id);
    if (item !== undefined && item.category !== 'suit') items.push(item);
  }
  const makeupLists: Record<'hair' | 'brow' | 'eye', readonly MakeupItem[]> = {
    hair: store.hairItems,
    brow: store.browItems,
    eye: store.eyeItems,
  };
  for (const kind of MAKEUP_KINDS) {
    const choice = suit.snapshot[kind];
    if (choice === null) continue;
    const found = makeupLists[kind].find((item) => item.id === choice.itemId);
    if (found !== undefined) items.push(found);
  }
  return items.slice(0, 6);
}

function previewRest(suit: CustomSuit): number {
  const clothing = suit.snapshot.clothing.length;
  const makeup = MAKEUP_KINDS.filter((kind) => suit.snapshot[kind] !== null).length;
  return Math.max(0, clothing + makeup - 6);
}

function makeupCountOf(suit: CustomSuit): number {
  return MAKEUP_KINDS.filter((kind) => suit.snapshot[kind] !== null).length;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// —— 自定义套装：保存 / 重命名 / 删除 ——
const saveOpen = ref(false);
const saveName = ref('');
const saveError = ref('');
const renameTarget = ref<CustomSuit | null>(null);
const renameName = ref('');
const renameError = ref('');
const deleteTarget = ref<CustomSuit | null>(null);

function openSave(): void {
  sheetOpen.value = false;
  saveName.value = `我的套装 ${store.customSuits.length + 1}`;
  saveError.value = '';
  saveOpen.value = true;
}

function confirmSave(): void {
  try {
    const suit = store.saveCustomSuit(saveName.value);
    saveOpen.value = false;
    toast.success(`已存为自定义套装「${suit.name}」`);
  } catch (error) {
    saveError.value = error instanceof Error ? error.message : '保存失败，请稍后再试';
  }
}

function openRename(suit: CustomSuit): void {
  renameTarget.value = suit;
  renameName.value = suit.name;
  renameError.value = '';
}

function confirmRename(): void {
  const suit = renameTarget.value;
  if (suit === null) return;
  if (renameName.value.trim().length === 0) {
    renameError.value = '给这套搭配起个名字吧';
    return;
  }
  store.renameCustomSuit(suit.id, renameName.value);
  renameTarget.value = null;
  toast.success('已重命名');
}

function applyCustom(suit: CustomSuit): void {
  try {
    store.applyCustomSuit(suit.id);
    toast.success(`已穿上「${suit.name}」`);
    sheetOpen.value = false;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '这套自定义套装穿不上，请重新保存一套');
  }
}

function confirmDelete(): void {
  const suit = deleteTarget.value;
  if (suit === null) return;
  store.removeCustomSuit(suit.id);
  deleteTarget.value = null;
  toast.success(`已删除「${suit.name}」`);
}

// —— 自定义套装：导出 / 导入（套装码 XGYSUIT1，自带版本号与校验值） ——
const exportTarget = ref<CustomSuit | null>(null);
const exportCode = ref('');
const exportCopied = ref(false);
const importOpen = ref(false);
const importCode = ref('');
const importError = ref('');
let exportResetTimer: number | null = null;

function openExport(suit: CustomSuit): void {
  try {
    exportCode.value = store.exportCustomSuit(suit.id);
    exportCopied.value = false;
    exportTarget.value = suit;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '这套自定义套装暂时无法导出');
  }
}

function closeExport(): void {
  exportTarget.value = null;
}

async function copyExportCode(): Promise<void> {
  const ok = await copyText(exportCode.value);
  if (!ok) {
    toast.error('复制失败，请长按选中套装码后手动复制');
    return;
  }
  exportCopied.value = true;
  toast.success('套装码已复制');
  if (exportResetTimer !== null) window.clearTimeout(exportResetTimer);
  exportResetTimer = window.setTimeout(() => {
    exportCopied.value = false;
    exportResetTimer = null;
  }, 2000);
}

function openImport(): void {
  sheetOpen.value = false;
  importCode.value = '';
  importError.value = '';
  importOpen.value = true;
}

function closeImport(): void {
  importOpen.value = false;
  importError.value = '';
}

function confirmImport(): void {
  try {
    const suit = store.importCustomSuit(importCode.value);
    importOpen.value = false;
    importError.value = '';
    toast.success(`已导入自定义套装「${suit.name}」`);
  } catch (error) {
    importError.value = error instanceof Error ? error.message : '套装码格式不正确，导入失败';
  }
}

onBeforeUnmount(() => {
  if (exportResetTimer !== null) window.clearTimeout(exportResetTimer);
});

function goDisplay(): void {
  sheetOpen.value = false;
  void router.push({ name: 'display' });
}

function goWardrobe(): void {
  void router.push({ name: 'wardrobe' });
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
  if (suitGroup.value === 'community') return '社区套装还在路上';
  if (suitGroup.value === 'custom') {
    if (trimmedKeyword.value !== '') return '没有找到匹配的自定义套装';
    return '还没有自定义套装';
  }
  if (store.allSuits.length === 0) return '还没有导入套装数据';
  if (trimmedKeyword.value !== '') return '没有找到匹配的套装';
  return '还没有可穿的套装';
});

const emptyText = computed(() => {
  if (suitGroup.value === 'community') {
    return '这里以后会放玩家分享的套装方案，目前还没有开放；现在可以先去游戏套装里整套穿上，或者把喜欢的散件搭配存成自定义套装。';
  }
  if (suitGroup.value === 'custom') {
    if (trimmedKeyword.value !== '') return '只按名称搜索自定义套装，换个关键词试试。';
    return '在散件页挑好一整套后，点上面的「存为自定义套装」保存下来，之后就能在这里一键穿上。';
  }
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
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            v-model="keyword"
            class="search__input"
            type="search"
            aria-label="搜索套装"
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
          <!-- 次级分类：游戏套装 / 社区套装 / 自定义套装 -->
          <div class="suit-groups">
            <div class="suit-groups__tabs" role="tablist" aria-label="套装分类">
              <button
                v-for="group in SUIT_GROUPS"
                :key="group"
                type="button"
                role="tab"
                class="suit-group"
                :class="{ 'is-active': suitGroup === group }"
                :aria-selected="suitGroup === group"
                @click="setSuitGroup(group)"
              >
                {{ SUIT_GROUP_LABEL[group] }}
                <span class="suit-group__count">{{ groupCounts[group] }}</span>
              </button>
            </div>
            <div v-if="suitGroup === 'custom'" class="suit-groups__actions">
              <button
                type="button"
                class="btn btn-soft suit-groups__save"
                @click="openImport"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 4v11M7.5 11.5 12 16l4.5-4.5M5 20h14" />
                </svg>
                导入套装
              </button>
              <button
                type="button"
                class="btn btn-soft suit-groups__save"
                :disabled="selectedCount === 0"
                :title="selectedCount === 0 ? '先挑几件喜欢的衣服或妆发' : '把当前这一整套存下来'"
                @click="openSave"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                存为自定义套装
              </button>
            </div>
          </div>

          <div class="workspace__summary">
            <p class="workspace__count-line">
              <span class="workspace__count">
                <template v-if="suitGroup === 'community'">
                  社区套装 <strong>0</strong> 套
                </template>
                <template v-else-if="trimmedKeyword !== ''">
                  找到 <strong>{{ currentCount }}</strong> 套
                  <span class="workspace__count-total">/ 共 {{ currentTotal }} 套{{ SUIT_GROUP_LABEL[suitGroup] }}</span>
                </template>
                <template v-else-if="suitGroup === 'custom'">
                  我的<strong>{{ store.customSuits.length }}</strong> 套自定义套装
                </template>
                <template v-else>
                  全部 <strong>{{ store.allSuits.length }}</strong> 套游戏套装
                </template>
              </span>
            </p>
            <button
              v-if="trimmedKeyword !== '' && suitGroup !== 'community'"
              type="button"
              class="workspace__reset"
              @click="clearKeyword"
            >重置全部</button>
          </div>

          <!-- 游戏套装 / 自定义套装：都走窗口虚拟滚动（单列动态行高） -->
          <VirtualGrid
            v-if="suitGroup === 'game' && filteredGameSuits.length > 0"
            :items="filteredGameSuits"
            single-column
            :gap="12"
            :row-gap="24"
            :estimate-size="narrow ? 381 : 280"
          >
            <template #default="{ item }">
              <SuitCard :suit="item" />
            </template>
          </VirtualGrid>

          <VirtualGrid
            v-else-if="suitGroup === 'custom' && filteredCustomSuits.length > 0"
            :items="filteredCustomSuits"
            single-column
            :gap="12"
            :row-gap="24"
            :estimate-size="narrow ? 250 : 190"
          >
            <template #default="{ item }">
              <article class="custom-suit">
                <div class="custom-suit__cover">
                  <div class="custom-suit__thumbs">
                    <ItemThumb v-for="item in previewItems(item)" :key="item.id" :item="item" size="md" />
                    <span v-if="previewRest(item) > 0" class="custom-suit__more">+{{ previewRest(item) }}</span>
                  </div>
                  <span class="custom-suit__count">
                    {{ item.snapshot.clothing.length }} 件服饰 · {{ makeupCountOf(item) }} 项妆发
                  </span>
                </div>
                <div class="custom-suit__main">
                  <div class="custom-suit__head">
                    <span class="custom-suit__badge">自定义套装</span>
                    <h3 class="custom-suit__name">{{ item.name }}</h3>
                    <p class="custom-suit__meta">存于 {{ formatDate(item.createdAt) }} · 只保存在这台设备</p>
                  </div>
                  <div class="custom-suit__actions">
                    <button type="button" class="btn btn-primary custom-suit__wear" @click="applyCustom(item)">穿上这套</button>
                    <button type="button" class="btn btn-paper custom-suit__btn" @click="openRename(item)">重命名</button>
                    <button type="button" class="btn btn-paper custom-suit__btn" @click="openExport(item)">导出</button>
                    <button type="button" class="btn btn-danger-outline custom-suit__btn" @click="deleteTarget = item">删除</button>
                  </div>
                </div>
              </article>
            </template>
          </VirtualGrid>

          <div v-if="currentCount === 0" class="workspace__empty card">
            <span class="workspace__empty-art" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
                <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
              </svg>
            </span>
            <p class="workspace__empty-title">{{ emptyTitle }}</p>
            <p class="workspace__empty-text">{{ emptyText }}</p>
            <button
              v-if="trimmedKeyword !== '' && suitGroup !== 'community'"
              type="button"
              class="btn btn-soft workspace__empty-btn"
              @click="clearKeyword"
            >清空搜索</button>
            <button
              v-else-if="suitGroup === 'custom' && store.customSuits.length === 0"
              type="button"
              class="btn btn-soft workspace__empty-btn"
              @click="goWardrobe"
            >去散件页挑一挑</button>
          </div>
        </section>

        <aside class="workspace__outfit card" aria-label="当前搭配">
          <OutfitPanel @generate="openShare" @clear="openClear" @to-display="goDisplay" />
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
      <OutfitPanel in-sheet @generate="openShare" @clear="openClear" @to-display="goDisplay" />
    </ModalDialog>

    <!-- 分享码 -->
    <ShareCodeDialog v-if="shareOpen" @close="shareOpen = false" />

    <!-- 存为自定义套装 -->
    <ModalDialog v-if="saveOpen" title="存为自定义套装" @close="saveOpen = false">
      <form id="save-suit-form" class="suit-form" @submit.prevent="confirmSave">
        <p class="suit-form__lead">
          把当前这一整套（{{ selectedCount }} 项：服饰与妆发、颜色）保存下来，之后可以在「自定义套装」里一键穿上。
        </p>
        <label class="suit-form__field">
          <span class="suit-form__label">套装名称</span>
          <input
            v-model="saveName"
            class="suit-form__input"
            type="text"
            maxlength="24"
            placeholder="例如：周末逛集市"
            autocomplete="off"
            data-autofocus
          />
        </label>
        <p v-if="saveError !== ''" class="suit-form__error" role="alert">{{ saveError }}</p>
        <p class="suit-form__hint">保存在这台设备的浏览器里，不会上传，也换设备不同步。</p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="saveOpen = false">取消</button>
        <button type="submit" form="save-suit-form" class="btn btn-primary">保存这套</button>
      </template>
    </ModalDialog>

    <!-- 重命名自定义套装 -->
    <ModalDialog v-if="renameTarget !== null" title="重命名自定义套装" @close="renameTarget = null">
      <form id="rename-suit-form" class="suit-form" @submit.prevent="confirmRename">
        <label class="suit-form__field">
          <span class="suit-form__label">套装名称</span>
          <input
            v-model="renameName"
            class="suit-form__input"
            type="text"
            maxlength="24"
            autocomplete="off"
            data-autofocus
          />
        </label>
        <p v-if="renameError !== ''" class="suit-form__error" role="alert">{{ renameError }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="renameTarget = null">取消</button>
        <button type="submit" form="rename-suit-form" class="btn btn-primary">保存名字</button>
      </template>
    </ModalDialog>

    <!-- 导出自定义套装（XGYSUIT1 套装码，自带版本号与校验值） -->
    <ModalDialog v-if="exportTarget !== null" title="导出自定义套装" wide @close="closeExport">
      <div class="suit-code">
        <p class="suit-code__lead">
          把这段套装码发给朋友，或在「导入套装」里粘贴，就能还原「{{ exportTarget.name }}」这一整套。
        </p>
        <pre class="suit-code__code" aria-label="套装码" tabindex="0">{{ exportCode }}</pre>
        <p class="suit-code__note">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5.5M12 7.5v.2" />
          </svg>
          <span>套装码格式为 XGYSUIT1（版本 1），自带校验值；只包含这一套的搭配，不包含任何账号信息。</span>
        </p>
      </div>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="closeExport">关闭</button>
        <button type="button" class="btn btn-primary" data-autofocus @click="copyExportCode">{{ exportCopied ? '已复制' : '复制套装码' }}</button>
      </template>
    </ModalDialog>

    <!-- 导入自定义套装 -->
    <ModalDialog v-if="importOpen" title="导入自定义套装" @close="closeImport">
      <form id="import-suit-form" class="suit-form" @submit.prevent="confirmImport">
        <p class="suit-form__lead">
          粘贴别人分享的套装码（XGYSUIT1 开头）。导入后只会加入「自定义套装」列表，不会立刻替换你当前的搭配。
        </p>
        <label class="suit-form__field">
          <span class="suit-form__label">套装码</span>
          <textarea
            v-model="importCode"
            class="suit-form__input suit-code__input"
            rows="3"
            placeholder="粘贴 XGYSUIT1. 开头的套装码"
            maxlength="4096"
            autocomplete="off"
            spellcheck="false"
            data-autofocus
          ></textarea>
        </label>
        <p v-if="importError !== ''" class="suit-form__error" role="alert">{{ importError }}</p>
        <p class="suit-form__hint">会对照当前衣橱数据检查物品与颜色；导入的套装和手动保存的一样，只存在这台设备。</p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-quiet" @click="closeImport">取消</button>
        <button type="submit" form="import-suit-form" class="btn btn-primary">导入套装</button>
      </template>
    </ModalDialog>

    <!-- 删除自定义套装确认 -->
    <ModalDialog v-if="deleteTarget !== null" title="删除这套自定义套装？" @close="deleteTarget = null">
      <div class="confirm">
        <p>将删除自定义套装 <strong>「{{ deleteTarget.name }}」</strong>。</p>
        <p>删除后无法恢复；当前穿着的搭配不受影响。</p>
      </div>
      <template #footer>
        <button type="button" class="btn btn-quiet confirm__cancel" data-autofocus @click="deleteTarget = null">取消</button>
        <button type="button" class="btn btn-danger confirm__ok" @click="confirmDelete">确认删除</button>
      </template>
    </ModalDialog>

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

<style scoped src="./sets/sets.css"></style>
