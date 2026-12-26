<script setup lang="ts">
/**
 * 试衣间（搭配展示页）：
 * 舞台占主位——把当前搭配摊成一张手帐风拼贴（小图 + 部位标签 + 名称，妆发再带所选颜色）；
 * 右边（窄屏为下方）是可随时换装的「衣橱」抽屉：选大类 → 选部位 → 点一件就换上 / 取下，
 * 妆发还能当场换固定色盘里的颜色。两边共用 wardrobe store，所以和工作区、搭配码始终同步。
 *
 * 以后：舞台会先换成 2D 部件图层拼搭（图层顺序见 lib/lookStage.ts），再往后换成 3D 建模展示；
 * 2D / 3D 切换按钮就在舞台卡头右侧，3D 目前是「即将开放」的禁用入口。
 * 卡头右侧还能把当前展示卡直接导出成 PNG 图片（html-to-image 按需加载，失败有 Toast 提示）。
 * 图片统一交给 ItemThumb：数据里填了 image 就显示真实图片，没有则显示占位插画。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import SiteHeader from '../components/SiteHeader.vue';
import ItemThumb from '../components/ItemThumb.vue';
import ItemGlyph from '../components/ItemGlyph.vue';
import WardrobeRail from '../components/WardrobeRail.vue';
import ModalDialog from '../components/ModalDialog.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { useTheme } from '../composables/useTheme';
import { useToast } from '../composables/useToast';
import { useMediaQuery } from '../composables/useMediaQuery';
import { copyText } from '../lib/clipboard';
import { encodeShareCode } from '../lib/shareCode';
import {
  buildPosterFileName,
  canShareImageFile,
  decideDownloadOutcome,
  supportsDownloadAttribute,
} from '../lib/posterExport';
import { DEMO_CODE, DEMO_SNAPSHOT } from '../lib/demoLook';
import type { LookSlotKey } from '../lib/lookStage';
import {
  CLOTHING_SLOT_ORDER,
  CLOTHING_SLOT_LABEL,
  MAKEUP_KINDS,
  MAKEUP_KIND_LABEL,
  STYLE_LABEL,
  type ClothingSlot,
  type ColorSwatch,
  type MakeupItem,
  type MakeupKind,
  type OutfitSnapshot,
  type StyleTag,
  type WearableClothingItem,
} from '../types';
import { xingguangStationLinkFor } from '../lib/xingguangStation';

type PieceGroup = 'primary' | 'accent' | 'minor';

interface LookPiece {
  /** 可编辑部位：服饰槽位或妆发类别，点台上的单品时用它定位衣橱 */
  key: LookSlotKey;
  group: PieceGroup;
  /** 小标签：服饰用槽位名（上装 / 头饰…），妆发用系统名（头发 / 眉毛 / 眼睛） */
  label: string;
  item: WearableClothingItem | MakeupItem;
  /** 仅妆发：当前选中的颜色（名字 + 色值）；服饰固定颜色已在图鉴里说明，这里不重复贴色点 */
  color: ColorSwatch | null;
}

interface MakeupColorRow {
  kind: MakeupKind;
  label: string;
  color: ColorSwatch;
}

/** 「本套服装」列表的一行：已选服饰 + 可能出现的星光小站搜索链接 */
interface OutfitListRow {
  slot: ClothingSlot;
  label: string;
  item: WearableClothingItem;
  /** 非格连商店 / 受限宿主 / 名称为空时为 null，行尾不渲染跳转按钮 */
  stationUrl: string | null;
}

const store = useWardrobeStore();
const toast = useToast();
const { theme } = useTheme();
const route = useRoute();

/**
 * 示例模式：URL 带 ?demo=1 时读取内置示例快照（lib/demoLook.ts）。
 * 在衣橱里第一次动手就退出示例并转为真实搭配；如果玩家还没有自己的搭配，
 * 衣橱会先把示例整套落成真实搭配，再执行这次换上 / 取下 / 换色（见 WardrobeRail）。
 */
const isDemo = ref(route.query.demo === '1');
watch(
  () => route.query.demo,
  (value) => {
    isDemo.value = value === '1';
  },
);

/** 展示卡读取的快照：默认是当前搭配；示例模式读取内置示例 */
const snapshot = computed<OutfitSnapshot>(() =>
  isDemo.value ? DEMO_SNAPSHOT : store.outfitSnapshot,
);

/** 上装 / 下装 / 连体衣在拼贴里当主件（最大），饰品与头发当次件，眉眼袜鞋最小 */
const PRIMARY_SLOTS: readonly ClothingSlot[] = ['top', 'bottom', 'onepiece'];
const ACCENT_SLOTS: readonly ClothingSlot[] = [
  'accessory:head',
  'accessory:face',
  'accessory:ear',
  'accessory:back',
  'accessory:hand',
  'accessory:held',
];

/**
 * 服饰在拼贴里的阅读顺序：先头饰 / 面饰 / 耳饰，再上身、下身，然后袜子、鞋子，最后背饰、手饰、手持物。
 * 妆发（头发 / 眉毛 / 眼睛）统一排在服饰前面，所以这里不包含连体衣之前的空档说明。
 */
const LOOK_SLOT_ORDER: readonly ClothingSlot[] = [
  'accessory:head',
  'accessory:face',
  'accessory:ear',
  'top',
  'bottom',
  'onepiece',
  'socks',
  'shoes',
  'accessory:back',
  'accessory:hand',
  'accessory:held',
];

function makeupItemOf(kind: MakeupKind): MakeupItem | null {
  const choice = snapshot.value[kind];
  if (choice === null) return null;
  return (
    store.allMakeupItems.find((item) => item.kind === kind && item.id === choice.itemId) ?? null
  );
}

function makeupColorOf(kind: MakeupKind): ColorSwatch | null {
  const choice = snapshot.value[kind];
  const palette = store.palette;
  if (choice === null || palette === null) return null;
  const list: readonly ColorSwatch[] = palette[kind];
  return list.find((color) => color.id === choice.colorId) ?? null;
}

/** 把当前搭配摊平成拼贴清单：先妆发（头发 → 眉毛 → 眼睛），再按 LOOK_SLOT_ORDER 排服饰 */
const pieces = computed<LookPiece[]>(() => {
  const list: LookPiece[] = [];

  for (const kind of MAKEUP_KINDS) {
    const item = makeupItemOf(kind);
    if (item === null) continue;
    list.push({
      key: kind,
      group: kind === 'hair' ? 'accent' : 'minor',
      label: MAKEUP_KIND_LABEL[kind],
      item,
      color: makeupColorOf(kind),
    });
  }

  // 按快照里的服饰 ID 找回物品并归位到槽位（示例快照也走同一条查表路径）
  const bySlot = new Map<ClothingSlot, WearableClothingItem>();
  for (const id of snapshot.value.clothing) {
    const item = store.clothingIndex.get(id);
    if (item === undefined || item.category === 'suit') continue;
    const slot: ClothingSlot =
      item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category;
    if (!bySlot.has(slot)) bySlot.set(slot, item);
  }

  for (const slot of LOOK_SLOT_ORDER) {
    const item = bySlot.get(slot);
    if (item === undefined) continue;
    const group: PieceGroup = PRIMARY_SLOTS.includes(slot)
      ? 'primary'
      : ACCENT_SLOTS.includes(slot)
        ? 'accent'
        : 'minor';
    list.push({ key: slot, group, label: CLOTHING_SLOT_LABEL[slot], item, color: null });
  }

  return list;
});

const clothingCount = computed(() => snapshot.value.clothing.length);

/** 「本套服装」清单弹窗是否打开（点衣橱标题旁的「服装列表」） */
const outfitListOpen = ref(false);

/**
 * 本套服装清单：只列已选服饰（不含妆发），按固定槽位顺序排列；
 * 数据来自当前展示快照（含示例模式），所以台上看到什么，清单就是什么。
 */
const outfitListRows = computed<OutfitListRow[]>(() => {
  const bySlot = new Map<ClothingSlot, WearableClothingItem>();
  for (const id of snapshot.value.clothing) {
    const item = store.clothingIndex.get(id);
    if (item === undefined || item.category === 'suit') continue;
    const slot: ClothingSlot =
      item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category;
    if (!bySlot.has(slot)) bySlot.set(slot, item);
  }
  const rows: OutfitListRow[] = [];
  for (const slot of CLOTHING_SLOT_ORDER) {
    const item = bySlot.get(slot);
    if (item === undefined) continue;
    rows.push({
      slot,
      label: CLOTHING_SLOT_LABEL[slot],
      item,
      stationUrl: xingguangStationLinkFor(item),
    });
  }
  return rows;
});

/** 已选妆发 + 当前颜色（用于「妆发配色」区块，只列真正选中的） */
const makeupRows = computed<MakeupColorRow[]>(() => {
  const rows: MakeupColorRow[] = [];
  for (const kind of MAKEUP_KINDS) {
    const item = makeupItemOf(kind);
    const color = makeupColorOf(kind);
    if (item !== null && color !== null) rows.push({ kind, label: MAKEUP_KIND_LABEL[kind], color });
  }
  return rows;
});

const makeupCount = computed(() => makeupRows.value.length);
const hasOutfit = computed(() => pieces.value.length > 0);

/** 已选服饰的风格标签并集（按服饰槽位顺序去重） */
const styleLabels = computed<string[]>(() => {
  const seen = new Set<StyleTag>();
  for (const id of snapshot.value.clothing) {
    const item = store.clothingIndex.get(id);
    if (item === undefined) continue;
    for (const tag of item.styles) seen.add(tag);
  }
  return [...seen].map((tag) => STYLE_LABEL[tag]);
});

const shareCode = computed(() => {
  if (isDemo.value) return DEMO_CODE;
  return hasOutfit.value ? encodeShareCode(snapshot.value) : '';
});
const themeLabel = computed(() => (theme.value === 'night' ? '星夜衣橱' : '晨光衣帽间'));

/** 衣橱当前停留的部位；点台上的单品时同步过去 */
const activeSlot = ref<LookSlotKey>('top');
const isWide = useMediaQuery('(min-width: 1100px)');

/** 窄屏在衣橱里换完一件后浮出的「回台上看看」胶囊 */
const peekVisible = ref(false);
let peekTimer: ReturnType<typeof setTimeout> | null = null;

function scrollToRail(): void {
  document.getElementById('wardrobe-rail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToStage(): void {
  document.getElementById('display-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** 点台上的单品（或它的部位标签）：衣橱切到对应部位；窄屏顺手把衣橱滚进视野 */
function pickSlot(key: LookSlotKey): void {
  activeSlot.value = key;
  if (!isWide.value) nextTick(scrollToRail);
}

/** 衣橱里穿 / 脱 / 换色之后：示例模式立即退出（搭配已写进真实 store），窄屏浮出「回台上看看」 */
function handleRailChange(): void {
  if (isDemo.value) {
    isDemo.value = false;
    toast.show('已退出示例，现在可以按自己的喜好继续换装');
  }
  if (isWide.value) return;
  peekVisible.value = true;
  if (peekTimer !== null) clearTimeout(peekTimer);
  peekTimer = setTimeout(() => {
    peekVisible.value = false;
    peekTimer = null;
  }, 5000);
}

function backToStage(): void {
  peekVisible.value = false;
  if (peekTimer !== null) {
    clearTimeout(peekTimer);
    peekTimer = null;
  }
  scrollToStage();
}

const copied = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | null = null;
/** 展示卡元素：保存图片时以它作为截图范围 */
const posterRef = ref<HTMLElement | null>(null);
const savingImage = ref(false);
/** 海报底部的搭配码平时折叠；展开可查看，保存图片时会临时展开并拍进图片 */
const posterCodeOpen = ref(false);

/** 生成好的 PNG 预览：blob URL 只在预览层打开期间有效 */
interface PosterPreview {
  url: string;
  fileName: string;
  /** 用于系统分享的文件；个别环境没有 File 构造器时为 null */
  file: File | null;
  /** 是否显示「分享」按钮（Web Share 能分享文件时才显示） */
  shareSupported: boolean;
  /** 下载 / 分享都不可用时的截图兜底态 */
  fallback: boolean;
}

const preview = shallowRef<PosterPreview | null>(null);

/** 关掉预览层并释放 blob URL（点遮罩、点 ✕、按 Esc 都走这里） */
function closePreview(): void {
  if (preview.value !== null) {
    URL.revokeObjectURL(preview.value.url);
    preview.value = null;
  }
}

async function copyCode(): Promise<void> {
  if (!hasOutfit.value) return;
  const ok = await copyText(shareCode.value);
  if (!ok) {
    toast.error('复制失败，请手动复制搭配码');
    return;
  }
  copied.value = true;
  toast.success('搭配码已复制');
  if (copyTimer !== null) clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copied.value = false;
    copyTimer = null;
  }, 2000);
}

/**
 * 把展示卡导出成 PNG 并打开预览层（V1.1 起不再直接触发下载）：
 * - 截图前给卡片加 is-exporting，临时隐藏模式切换、操作提示、选中描边，成品更干净；
 * - html-to-image 按需动态加载，不拖慢首屏；外链图片（patchwiki 带 CORS *）会被内联进 SVG；
 * - 用 toBlob 生成 Blob（底层是 canvas.toBlob），再在预览层里用真实 <img> 展示，
 *   这样手机上才能长按复制 / 保存到相册；「分享」「下载」都作用于同一份 Blob；
 * - 失败时清掉临时类并提示「导出失败，请刷新后重试」，不让按钮卡在「生成中」。
 */
async function savePosterImage(): Promise<void> {
  if (!hasOutfit.value || savingImage.value) return;
  const poster = posterRef.value;
  if (poster === null) return;
  savingImage.value = true;
  const wasCodeOpen = posterCodeOpen.value;
  posterCodeOpen.value = true;
  poster.classList.add('is-exporting');
  try {
    await nextTick();
    if (document.fonts !== undefined) await document.fonts.ready;
    const { toBlob } = await import('html-to-image');
    const blob = await toBlob(poster, { pixelRatio: 2, cacheBust: true });
    if (blob === null) throw new Error('图片生成失败');
    const fileName = buildPosterFileName(new Date());
    const file = typeof File === 'undefined' ? null : new File([blob], fileName, { type: 'image/png' });
    closePreview();
    preview.value = {
      url: URL.createObjectURL(blob),
      fileName,
      file,
      shareSupported: canShareImageFile(file),
      fallback: false,
    };
  } catch {
    toast.error('导出失败，请刷新后重试');
  } finally {
    posterCodeOpen.value = wasCodeOpen;
    poster.classList.remove('is-exporting');
    savingImage.value = false;
  }
}

/** 系统分享：把生成好的 PNG 作为文件分享出去；取消分享不算失败 */
async function sharePreview(): Promise<void> {
  const current = preview.value;
  if (current === null || current.file === null) return;
  try {
    await navigator.share({
      files: [current.file],
      title: '星谷衣橱 · 搭配卡',
      text: '今天的搭配，这样穿。',
    });
  } catch (caught) {
    if (caught instanceof DOMException && caught.name === 'AbortError') return;
    toast.error('分享没有完成，可以先下载图片再发送');
  }
}

/**
 * 下载：支持 a[download] 就直接保存；否则依次尝试新窗口看图 / 系统分享，
 * 都不行时把预览层切到「截图保存」兜底提示。
 */
function downloadPreview(): void {
  const current = preview.value;
  if (current === null) return;
  const canDownload = supportsDownloadAttribute();

  let popupOpened = false;
  if (!canDownload) {
    try {
      // 不能传 noopener：带 noopener 时 window.open 恒返回 null，无法判断是否被拦截
      const opened = window.open(current.url, '_blank');
      if (opened !== null) {
        opened.opener = null;
        popupOpened = true;
      }
    } catch {
      popupOpened = false;
    }
  }

  const outcome = decideDownloadOutcome({
    canDownload,
    popupOpened,
    canShare: current.shareSupported,
  });

  if (outcome === 'download') {
    const link = document.createElement('a');
    link.href = current.url;
    link.download = current.fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success('图片已开始下载');
    return;
  }
  if (outcome === 'popup') {
    toast.success('已在新窗口打开图片，长按图片就能保存');
    return;
  }
  if (outcome === 'share') {
    void sharePreview();
    return;
  }
  preview.value = { ...current, fallback: true };
}

onMounted(() => {
  // 直接打开 / 刷新 /display 时数据还没加载，这里兜底拉一次
  if (store.status === 'idle') void store.loadWardrobe();
});

onBeforeUnmount(() => {
  if (copyTimer !== null) clearTimeout(copyTimer);
  if (peekTimer !== null) clearTimeout(peekTimer);
  closePreview();
});
</script>

<template>
  <div class="display-page">
    <SiteHeader />

    <main class="display">
      <header class="display__head">
        <div class="display__intro">
          <p class="display__eyebrow">DRESSING ROOM</p>
          <h1 class="display__title">试衣间</h1>
          <p class="display__lead">点选衣橱里的单品，台上立刻换装。</p>
        </div>

        <div class="display__actions">
          <RouterLink v-if="isDemo" class="btn btn-soft display__mine" to="/display">
            看我的搭配
          </RouterLink>
          <RouterLink class="btn btn-paper display__back" to="/wardrobe">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14.5 6l-6 6 6 6" />
            </svg>
            返回搭配工作区
          </RouterLink>
          <button
            type="button"
            class="btn btn-primary display__copy"
            :disabled="!hasOutfit"
            @click="copyCode"
          >
            <svg v-if="!copied" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="8.5" y="8.5" width="11" height="12" rx="2.5" />
              <path d="M15.5 8.5V6a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" />
            </svg>
            <svg v-else viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4.5 10.5l3.6 3.6 7.4-8" />
            </svg>
            {{ copied ? '已复制' : '复制搭配码' }}
          </button>
          <button
            type="button"
            class="btn btn-paper display__save"
            :disabled="!hasOutfit || savingImage"
            @click="savePosterImage"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
            </svg>
            {{ savingImage ? '正在生成…' : '保存图片' }}
          </button>
        </div>
      </header>

      <div class="room">
        <div id="display-stage" class="room__stage">
          <article ref="posterRef" class="poster card" aria-label="试衣台">
            <!-- 舞台卡头：标题在左，主题印章 + 2D / 3D 模式在右 -->
            <header class="poster__top">
              <div class="poster__heading-wrap">
                <p class="poster__kicker">TODAY'S OUTFIT</p>
                <h2 class="poster__heading">今天，这样穿。</h2>
                <ul v-if="styleLabels.length > 0" class="poster__tags" aria-label="风格标签">
                  <li v-for="label in styleLabels" :key="label" class="poster__tag">{{ label }}</li>
                </ul>
              </div>
              <div class="poster__tools">
                <span class="poster__stamp">{{ isDemo ? '示例搭配' : themeLabel }}</span>
                <div class="modes" role="group" aria-label="展示方式">
                  <button type="button" class="modes__btn is-active" aria-pressed="true">2D 拼搭</button>
                  <button type="button" class="modes__btn" disabled title="3D 建模展示即将开放">3D 建模<span class="modes__soon">即将开放</span></button>
                </div>
              </div>
            </header>

        <!-- 加载失败 -->
        <div v-if="store.status === 'error'" class="poster__state" role="alert">
          <p class="poster__state-title">搭配数据没有加载成功</p>
          <p class="poster__state-text">{{ store.error }}</p>
          <button type="button" class="btn btn-primary" @click="store.loadWardrobe()">重新加载</button>
        </div>

        <!-- 加载中 -->
        <div v-else-if="!store.isReady" class="poster__state poster__loading" role="status" aria-live="polite">
          <span class="poster__spinner" aria-hidden="true"></span>
          <p class="poster__state-text">正在整理你的搭配…</p>
        </div>

        <!-- 空搭配 -->
        <div v-else-if="!hasOutfit" class="poster__empty">
          <div class="poster__empty-art" aria-hidden="true"><ItemGlyph kind="top" /></div>
          <h2 class="poster__empty-title">这件还没开始搭</h2>
          <p class="poster__empty-text">从衣橱里点一件服饰或妆发，台上立刻就有样子；也可以先去搭配工作区慢慢挑。</p>
          <div class="poster__empty-actions">
            <RouterLink class="btn btn-primary" to="/wardrobe">
              去搭配工作区
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h13M13 7l5 5-5 5" />
              </svg>
            </RouterLink>
            <RouterLink class="btn btn-paper" :to="{ path: '/display', query: { demo: '1' } }">
              看看示例效果
            </RouterLink>
          </div>
        </div>

        <!-- 有搭配：舞台拼贴 + 妆发配色 + 搭配码 -->
        <template v-else>
          <section class="poster__stage" :class="{ 'is-sparse': pieces.length <= 3 }" aria-label="穿搭舞台">
            <span class="poster__tape" aria-hidden="true"></span>
            <svg class="poster__spark poster__spark--a" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2c.7 5.4 3.9 8.6 9.3 9.3-5.4.7-8.6 3.9-9.3 9.4-.7-5.5-3.9-8.7-9.3-9.4C8.1 10.6 11.3 7.4 12 2Z" fill="currentColor" />
            </svg>
            <svg class="poster__spark poster__spark--b" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2c.7 5.4 3.9 8.6 9.3 9.3-5.4.7-8.6 3.9-9.3 9.4-.7-5.5-3.9-8.7-9.3-9.4C8.1 10.6 11.3 7.4 12 2Z" fill="currentColor" />
            </svg>

            <ul class="look" aria-label="已穿上的单品">
              <li v-for="piece in pieces" :key="piece.key" class="look-piece" :class="'look-piece--' + piece.group">
                <button
                  type="button"
                  class="look-piece__inner"
                  :class="{ 'is-active': activeSlot === piece.key }"
                  :aria-label="`换一件：${piece.label} ${piece.item.name}`"
                  @click="pickSlot(piece.key)"
                >
                  <span class="look-piece__art">
                    <ItemThumb :item="piece.item" size="fill" />
                    <span class="look-piece__tag">{{ piece.label }}</span>
                  </span>
                  <span class="look-piece__cap">
                    <span class="look-piece__name">{{ piece.item.name }}</span>
                    <span v-if="piece.color !== null" class="look-piece__color">
                      <i :style="{ backgroundColor: piece.color.hex }" aria-hidden="true"></i>{{ piece.color.name }}
                    </span>
                  </span>
                </button>
              </li>
            </ul>
            <p class="poster__stage-hint">点一下台上的单品，衣橱会跳到对应部位</p>
          </section>

          <section v-if="makeupRows.length > 0" class="poster__palette" aria-label="妆发配色">
            <h3 class="poster__label">妆发配色</h3>
            <ul class="palette-chips">
              <li v-for="row in makeupRows" :key="row.kind" class="palette-chip">
                <i :style="{ backgroundColor: row.color.hex }" aria-hidden="true"></i>
                <span class="palette-chip__name">{{ row.color.name }}</span>
                <em>{{ row.label }}</em>
              </li>
            </ul>
          </section>

          <footer class="poster__foot">
            <div class="poster__foot-row">
              <h3 class="poster__label">搭配码</h3>
              <span class="poster__count">{{ clothingCount }} 件服饰 · {{ makeupCount }} 项妆发</span>
            </div>
            <button
              type="button"
              class="poster__code-toggle"
              :aria-expanded="posterCodeOpen"
              aria-controls="poster-code"
              @click="posterCodeOpen = !posterCodeOpen"
            >
              <span>{{ posterCodeOpen ? '收起搭配码' : '查看搭配码' }}</span>
              <svg
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                :class="{ 'is-open': posterCodeOpen }"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <p v-show="posterCodeOpen" id="poster-code" class="poster__code mono" aria-label="搭配码">{{ shareCode }}</p>
            <p class="poster__disclaimer">星谷衣橱 · 玩家自制非官方工具 ｜ 分享码仅在本工具内还原</p>
          </footer>
        </template>
          </article>
        </div>

        <WardrobeRail
          id="wardrobe-rail"
          v-model="activeSlot"
          :demo="isDemo"
          class="room__rail"
          @change="handleRailChange"
          @open-outfit-list="outfitListOpen = true"
        />
      </div>
    </main>

    <Transition name="peek">
      <button v-if="peekVisible && !isWide" type="button" class="peek" @click="backToStage">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 19V6M6 12l6-6 6 6" />
        </svg>
        回台上看看
      </button>
    </Transition>

    <!-- V1.2 本套服装清单：只列已选服饰；格连商店购买的条目才带星光小站搜索入口 -->
    <ModalDialog
      v-if="outfitListOpen"
      title="本套服装"
      wide
      :sheet="!isWide"
      sticky-foot
      @close="outfitListOpen = false"
    >
      <div class="outfit-list">
        <p class="outfit-list__lead">
          已选 {{ outfitListRows.length }} 件服饰
          <span v-if="makeupCount > 0"> · 妆发 {{ makeupCount }} 项不在清单里</span>
        </p>
        <ul v-if="outfitListRows.length > 0" class="outfit-list__rows" aria-label="已选服饰清单">
          <li v-for="row in outfitListRows" :key="row.slot" class="outfit-list__row">
            <span class="outfit-list__slot">{{ row.label }}</span>
            <span class="outfit-list__thumb" aria-hidden="true">
              <ItemThumb :item="row.item" size="sm" />
            </span>
            <span class="outfit-list__name">{{ row.item.name }}</span>
            <a
              v-if="row.stationUrl"
              class="outfit-list__station"
              :href="row.stationUrl"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="`在星光小站搜索「${row.item.name}」`"
            >
              去星光小站搜
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 16 16 8M9 8h7v7" />
              </svg>
            </a>
          </li>
        </ul>
        <div v-else class="outfit-list__empty">
          <p class="outfit-list__empty-title">这套还没选上服饰</p>
          <p class="outfit-list__empty-text">先去搭配工作区挑几件，或者到衣橱里点一件换上。</p>
          <RouterLink class="btn btn-primary outfit-list__empty-btn" :to="{ name: 'wardrobe' }">
            去搭配工作区
          </RouterLink>
        </div>
        <p class="outfit-list__note">星光小站入口只在获取途径为「格连商店购买」的服饰上出现。</p>
      </div>
      <template #footer>
        <button type="button" class="btn btn-paper outfit-list__close" @click="outfitListOpen = false">关闭</button>
      </template>
    </ModalDialog>

    <!-- V1.1 搭配卡预览层：先看图，再让玩家自己选择分享 / 下载 / 长按保存 -->
    <ModalDialog v-if="preview !== null" title="搭配卡预览" wide sticky-foot @close="closePreview">
      <div class="preview">
        <p v-if="preview.fallback" class="preview__fallback" role="status">
          当前浏览器不支持下载或分享图片，请直接截屏保存下面这张搭配卡。
        </p>
        <div class="preview__frame">
          <img
            :src="preview.url"
            :alt="`星谷衣橱搭配卡预览：${styleLabels.join('、') || '今日搭配'}`"
            class="preview__img"
          />
        </div>
        <p class="preview__hint">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 11V6.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V10m0-1a1.5 1.5 0 0 1 3 0v5.2c0 3.2-2.2 5.8-5.6 5.8H12c-2 0-3.3-.8-4.4-2.6L5 13.2a1.5 1.5 0 0 1 2.4-1.8L9 13" />
          </svg>
          长按图片可复制或保存到相册
        </p>
      </div>

      <template #footer>
        <template v-if="!preview.fallback">
          <button
            v-if="preview.shareSupported"
            type="button"
            class="btn btn-primary preview__share"
            @click="sharePreview"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="18" cy="5" r="2.5" />
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="19" r="2.5" />
              <path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6" />
            </svg>
            分享
          </button>
          <button type="button" class="btn btn-soft preview__download" @click="downloadPreview">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
            </svg>
            下载
          </button>
        </template>
        <button v-else type="button" class="btn btn-primary preview__fallback-close" @click="closePreview">
          知道了，关闭预览
        </button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.display-page {
  min-height: 100dvh;
  background-color: var(--bg);
}

.display {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: clamp(18px, 2.4vw, 28px) calc(clamp(16px, 2.8vw, 32px) + var(--safe-right))
    calc(56px + var(--safe-bottom)) calc(clamp(16px, 2.8vw, 32px) + var(--safe-left));
}

.display__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 20px;
}

.display__intro {
  min-width: 0;
}

.display__eyebrow {
  margin-bottom: 5px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.24em;
  color: var(--muted);
}

.display__title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(26px, 2.8vw, 34px);
  line-height: 1.2;
  letter-spacing: 0.05em;
  color: var(--ink);
}

.display__lead {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.65;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.display__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.display__actions .btn {
  min-height: 44px;
  padding: 0 18px;
  font-size: 13px;
}

.display__actions .btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* ---------- 试衣间两栏：舞台 + 衣橱 ---------- */
.room {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 344px;
  align-items: start;
  gap: 20px;
  margin-top: 20px;
}

.room__stage {
  min-width: 0;
  scroll-margin-top: calc(var(--header-total) + 10px);
}

.room__rail {
  position: sticky;
  top: calc(var(--header-total) + 16px);
  max-height: calc(100dvh - var(--header-total) - 32px);
  scroll-margin-top: calc(var(--header-total) + 12px);
}

.peek {
  position: fixed;
  left: 50%;
  bottom: calc(18px + var(--safe-bottom));
  z-index: 30;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 18px;
  border-radius: var(--r-pill);
  background: var(--primary);
  color: var(--on-primary);
  box-shadow: var(--shadow-float);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  transform: translateX(-50%);
}

.peek-enter-active,
.peek-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.peek-enter-from,
.peek-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

/* ---------- 试衣台本体 ---------- */
.poster {
  position: relative;
  margin: 0;
  padding: 26px clamp(18px, 3vw, 38px) 24px;
  overflow: hidden;
  border-radius: var(--r-xl);
  background: var(--card);
  box-shadow: var(--shadow-float);
}

/* 导出图片时临时隐藏交互元素与选中描边，成品更干净（截图后即移除） */
.poster.is-exporting .modes,
.poster.is-exporting .poster__stage-hint,
.poster.is-exporting .poster__code-toggle {
  display: none;
}

.poster.is-exporting .look-piece__inner,
.poster.is-exporting .look-piece__inner.is-active {
  border-color: var(--line);
  box-shadow: 0 10px 24px -18px rgba(0, 0, 0, 0.35);
}

.poster.is-exporting .look-piece:nth-child(odd),
.poster.is-exporting .look-piece:nth-child(even) {
  transform: none;
}

.poster__top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 18px;
}

.poster__heading-wrap {
  display: flex;
  /* 占满剩余宽度：风格标签在导出（html-to-image）时也按整行排版，不会因 shrink-to-fit 被挤成两行 */
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.poster__tools {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.modes {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--surface-2);
}

.modes__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 12px;
  border-radius: var(--r-pill);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.02em;
  color: var(--muted);
  white-space: nowrap;
}

.modes__btn.is-active {
  background: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-xs);
}

.modes__btn:disabled {
  cursor: not-allowed;
}

.modes__soon {
  padding: 2px 6px;
  border-radius: var(--r-pill);
  background: var(--accent-soft);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.poster__stamp {
  flex: none;
  padding: 5px 12px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--surface-2);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  white-space: nowrap;
}

/* ---------- 舞台标题 ---------- */
.poster__kicker {
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.24em;
  /* 白底上 --accent 对比度只有 2.5:1，这里压深一档；夜间再交回浅粉 accent 保证可读。 */
  color: #b25a1f;
}

:global(html[data-theme='night'] .poster__kicker) {
  color: var(--accent);
}

.poster__heading {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(26px, 3vw, 36px);
  line-height: 1.25;
  letter-spacing: 0.06em;
  color: var(--ink);
}

.poster__tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  /* 撑满标题区宽度：导出（html-to-image）克隆时文字度量有细微差异，
     若宽度等于 fit-content，第三个标签会被挤到第二行并被舞台盖住 */
  align-self: stretch;
  gap: 7px;
  margin-top: 9px;
}

.poster__tag {
  padding: 3px 11px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--ink-soft);
}

/* ---------- 单品拼贴舞台 ---------- */
.poster__stage {
  position: relative;
  margin: 16px 0 0;
  padding: 34px 20px 26px;
  overflow: hidden;
  border-radius: 24px;
  background:
    radial-gradient(120% 90% at 15% 0%, var(--tint-honey-bg), transparent 60%),
    radial-gradient(100% 90% at 95% 100%, var(--tint-clay-bg), transparent 62%),
    var(--surface-2);
}

/* 舞台中央的一扇虚线拱窗：把拼贴收拢成「橱窗」的构图 */
.poster__stage::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(72%, 440px);
  height: 86%;
  transform: translate(-50%, -50%);
  border: 1.5px dashed var(--line-strong);
  border-radius: 999px 999px 28px 28px / 62% 62% 28px 28px;
  opacity: 0.55;
  pointer-events: none;
}

.poster__tape {
  position: absolute;
  top: 7px;
  left: 50%;
  width: 96px;
  height: 22px;
  transform: translateX(-50%) rotate(-2.5deg);
  border-radius: 3px;
  background: color-mix(in srgb, var(--glow) 72%, transparent);
  opacity: 0.7;
  pointer-events: none;
}

.poster__spark {
  position: absolute;
  width: 18px;
  height: 18px;
  pointer-events: none;
}

.poster__spark--a {
  top: 28px;
  left: 9%;
  color: var(--accent);
  opacity: 0.8;
  transform: rotate(12deg);
}

.poster__spark--b {
  right: 8%;
  bottom: 30px;
  width: 14px;
  height: 14px;
  color: var(--primary);
  opacity: 0.5;
  transform: rotate(-10deg);
}

.look {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 16px 14px;
}

.look-piece {
  --w: 124px;
  flex: none;
  width: var(--w);
}

.look-piece--primary {
  --w: 184px;
}

.look-piece--accent {
  --w: 124px;
}

.look-piece--minor {
  --w: 104px;
}

.poster__stage.is-sparse .look-piece--primary {
  --w: 220px;
}

.poster__stage.is-sparse .look-piece--accent {
  --w: 156px;
}

.poster__stage.is-sparse .look-piece--minor {
  --w: 126px;
}

.look-piece:nth-child(odd) {
  transform: rotate(-1.4deg);
}

.look-piece:nth-child(even) {
  transform: rotate(1.6deg);
}

.look-piece__inner {
  display: block;
  width: 100%;
  margin: 0;
  padding: 6px 6px 10px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--bg-elevated);
  box-shadow: 0 10px 24px -18px rgba(0, 0, 0, 0.35);
  color: inherit;
  font: inherit;
  text-align: center;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.look-piece__inner:hover {
  border-color: var(--line-strong);
  box-shadow: 0 16px 30px -18px rgba(0, 0, 0, 0.4);
  transform: translateY(-2px);
}

.look-piece__inner.is-active {
  border-color: var(--primary);
  box-shadow:
    0 0 0 2px var(--primary),
    0 14px 26px -18px rgba(0, 0, 0, 0.4);
}

.look-piece__art {
  position: relative;
  display: block;
}

.look-piece__tag {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 2px 8px;
  border-radius: var(--r-pill);
  /* 直接铺实色：舞台上有十来张卡片，每张角标都做 backdrop-filter 会让手机滚动时逐帧重算模糊 */
  background: var(--bg-elevated);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.6;
  white-space: nowrap;
}

.look-piece__cap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  padding: 0 2px;
  text-align: center;
}

.look-piece__name {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.look-piece--primary .look-piece__name {
  font-size: 13px;
}

.look-piece__color {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.look-piece__color i {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--line-strong);
}

.poster__stage-hint {
  position: relative;
  z-index: 1;
  margin-top: 14px;
  text-align: center;
  font-size: 12px;
  line-height: 1.6;
  letter-spacing: 0.02em;
  color: var(--muted);
}

/* ---------- 妆发配色 ---------- */
.poster__label {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  line-height: 1.4;
  color: var(--muted);
}

.poster__palette {
  margin-top: 20px;
}

.palette-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 9px;
}

.palette-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px 5px 8px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ink-soft);
}

.palette-chip i {
  flex: none;
  width: 14px;
  height: 14px;
  border: 1.5px solid var(--card);
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--line-strong);
}

.palette-chip em {
  font-style: normal;
  font-weight: 500;
  font-size: 12px;
  color: var(--muted);
}

/* ---------- 页脚：搭配码 ---------- */
.poster__foot {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px dashed var(--line);
}

.poster__foot-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.poster__count {
  font-size: 12px;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.poster__code-toggle {
  display: inline-flex;
  align-items: center;
  align-self: center;
  gap: 4px;
  min-height: 28px;
  padding: 0 12px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  transition: background 0.18s ease, color 0.18s ease;
}

.poster__code-toggle:hover {
  background: var(--primary-soft);
  color: var(--primary);
}

.poster__code-toggle svg {
  transition: transform 0.18s ease;
}

.poster__code-toggle svg.is-open {
  transform: rotate(180deg);
}

.poster__code {
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  line-height: 1.7;
  letter-spacing: 0.01em;
  word-break: break-all;
  overflow-wrap: anywhere;
}

.poster__disclaimer {
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
  text-align: center;
  opacity: 0.9;
}

/* ---------- 加载 / 失败 / 空搭配 ---------- */
.poster__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 52px 16px 46px;
  text-align: center;
}

.poster__state-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
}

.poster__state-text {
  max-width: 380px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.poster__spinner {
  width: 26px;
  height: 26px;
  border: 2.5px solid var(--line-strong);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: poster-spin 0.9s linear infinite;
}

@keyframes poster-spin {
  to {
    transform: rotate(1turn);
  }
}

.poster__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 42px 16px 34px;
  text-align: center;
}

.poster__empty-art {
  width: 128px;
  height: 128px;
  padding: 26px;
  border: 1.5px dashed var(--line-strong);
  border-radius: 30px;
  background: var(--surface-2);
  color: var(--muted);
  opacity: 0.8;
  transform: rotate(-3deg);
}

.poster__empty-title {
  margin-top: 20px;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(22px, 2.6vw, 28px);
  letter-spacing: 0.05em;
  color: var(--ink);
}

.poster__empty-text {
  max-width: 340px;
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.75;
  color: var(--muted);
}

.poster__empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.poster__empty-actions .btn {
  min-height: 44px;
  padding: 0 22px;
}

@media (prefers-reduced-motion: reduce) {
  .poster__spinner {
    animation-duration: 2.6s;
  }

  .look-piece__inner {
    transition: none;
  }

  .look-piece__inner:hover {
    transform: none;
  }
}

/* ---------- 窄屏：舞台在上、衣橱在下 ---------- */
@media (max-width: 1099px) {
  .display {
    max-width: 940px;
  }

  .room {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-top: 16px;
  }

  .room__stage,
  .room__rail {
    width: 100%;
  }

  .room__rail {
    position: static;
    max-height: none;
  }
}

/* ---------- 小屏 ---------- */
@media (max-width: 640px) {
  .display {
    padding: 18px calc(16px + var(--safe-right)) calc(44px + var(--safe-bottom)) calc(16px + var(--safe-left));
  }

  .display__actions {
    width: 100%;
  }

  .display__actions .btn {
    flex: 1 1 150px;
    justify-content: center;
    padding: 0 12px;
    font-size: 13px;
  }

  .poster {
    margin-top: 18px;
    padding: 22px 14px 20px;
    border-radius: var(--r-lg);
  }

  .poster__top {
    gap: 10px;
  }

  .poster__heading {
    font-size: clamp(25px, 7vw, 31px);
  }

  .poster__tools {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .modes__btn {
    min-height: 28px;
    padding: 0 10px;
    font-size: 12px;
  }

  .poster__stamp {
    padding: 4px 10px;
    font-size: 12px;
  }

  .poster__stage {
    margin: 14px 0 0;
    padding: 28px 12px 20px;
    border-radius: 20px;
  }

  .poster__stage-hint {
    margin-top: 12px;
    font-size: 12px;
  }

  .look {
    gap: 12px 10px;
  }

  .look-piece--primary,
  .poster__stage.is-sparse .look-piece--primary {
    --w: 148px;
  }

  .look-piece--accent,
  .poster__stage.is-sparse .look-piece--accent {
    --w: 106px;
  }

  .look-piece--minor,
  .poster__stage.is-sparse .look-piece--minor {
    --w: 92px;
  }

  .look-piece__inner {
    padding: 5px 5px 8px;
    border-radius: 17px;
  }

  .look-piece__name {
    font-size: 12px;
  }

  .look-piece--primary .look-piece__name {
    font-size: 13px;
  }

  .look-piece__tag {
    top: 6px;
    left: 6px;
    padding: 1px 7px;
    font-size: 12px;
  }

  .poster__tape {
    width: 76px;
    height: 18px;
  }

  .poster__palette {
    margin-top: 18px;
  }

  .poster__code {
    font-size: 12px;
  }
}

/* 手机/窄屏：回到 V1.7 的视觉尺寸（顶部按钮 42px、2D/3D 开关 28px），热区用伪元素撑到 44px */
@media (max-width: 859px) {
  .display__actions .btn {
    position: relative;
    min-height: 42px;
  }

  .display__actions .btn::after {
    content: '';
    position: absolute;
    inset: -1px -2px;
    border-radius: inherit;
  }

  .modes__btn {
    position: relative;
  }

  .modes__btn::after {
    content: '';
    position: absolute;
    inset: -8px -2px;
    border-radius: 999px;
  }
}

/* ---------- 搭配卡预览层（V1.1）：真实 <img> 才能长按保存 ---------- */
.preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview__frame {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
}

.preview__img {
  display: block;
  width: 100%;
  height: auto;
}

.preview__hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--muted);
  text-align: center;
}

.preview__fallback {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--ink);
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.preview__share,
.preview__download,
.preview__fallback-close {
  flex: 1 1 140px;
  min-height: 44px;
}

/* ---------- 本套服装清单（V1.2） ---------- */
.outfit-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.outfit-list__lead {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
}

.outfit-list__rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.outfit-list__row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 7px 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: color-mix(in srgb, var(--surface-2) 55%, var(--card));
}

.outfit-list__slot {
  flex: none;
  min-width: 44px;
  padding: 3px 8px;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
  white-space: nowrap;
}

.outfit-list__thumb {
  flex: none;
  display: block;
  width: 44px;
  height: 44px;
  overflow: hidden;
  border-radius: 10px;
}

.outfit-list__name {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.outfit-list__station {
  flex: none;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.outfit-list__station::after {
  content: '';
  position: absolute;
  inset: -4px 0;
}

.outfit-list__station:hover {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.outfit-list__station:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.outfit-list__station svg {
  flex: none;
  width: 12px;
  height: 12px;
}

.outfit-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 28px 16px 24px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-lg);
  text-align: center;
}

.outfit-list__empty-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  color: var(--ink);
}

.outfit-list__empty-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
}

.outfit-list__empty-btn {
  margin-top: 8px;
  min-height: 44px;
}

.outfit-list__note {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

.outfit-list__close {
  width: 100%;
  min-height: 44px;
}

@media (max-width: 480px) {
  .outfit-list__row {
    flex-wrap: wrap;
    gap: 6px 8px;
  }

  .outfit-list__name {
    flex-basis: calc(100% - 110px);
  }

  .outfit-list__station {
    margin-left: auto;
  }
}
</style>
