<script setup lang="ts">
/**
 * 衣橱抽屉（试衣间右侧 / 窄屏下方）：
 * 两级切换——先选「服饰 / 妆发」，再选具体部位，下面只列该部位的可选单品。
 * 点一件就调用 wardrobe store 的 toggle：换上 / 取下与工作区完全同一套规则，台上实时更新；
 * 妆发部位还会带出固定色盘，已经穿上的妆发可以当场换色（服饰颜色材质固定，不可改）。
 */
import { computed } from 'vue';
import { useWardrobeStore } from '../stores/wardrobe';
import {
  CLOTHING_SLOT_LABEL,
  CLOTHING_SLOT_ORDER,
  MAKEUP_KINDS,
  MAKEUP_KIND_LABEL,
  STYLE_LABEL,
  type ClothingItem,
  type ClothingSlot,
  type ColorSwatch,
  type MakeupItem,
  type MakeupKind,
  type OutfitSnapshot,
} from '../types';
import { isMakeupKey, type LookSlotKey } from '../lib/lookStage';
import { DEMO_SNAPSHOT } from '../lib/demoLook';
import { useMediaQuery } from '../composables/useMediaQuery';
import ItemGlyph from './ItemGlyph.vue';
import ItemThumb from './ItemThumb.vue';
import VirtualGrid from './VirtualGrid.vue';

const props = defineProps<{ modelValue: LookSlotKey; demo?: boolean }>();
const emit = defineEmits<{
  (event: 'update:modelValue', value: LookSlotKey): void;
  /** 已经对搭配做了改动（换 / 脱 / 换色），供试衣间退出示例模式、浮出「回台上看看」 */
  (event: 'change'): void;
  /** 点标题旁的「服装列表」：让试衣间打开当前已选服饰的清单 */
  (event: 'openOutfitList'): void;
}>();

const store = useWardrobeStore();
/**
 * 宽屏时衣橱是固定高度的独立滚动面板（内容在 .rail__body 里滚），沿用普通列表；
 * 窄屏时衣橱排在展示卡下方、跟着整页滚动，候选多达上百件——改用窗口虚拟列表，只渲染视口附近的行。
 */
const isWide = useMediaQuery('(min-width: 1100px)');

/**
 * 试衣间处于示例模式（props.demo）时，衣橱里的「已穿着 / 当前颜色」也跟着示例快照走，
 * 这样台上展示的示例单品和衣橱里的勾选是一致的；平时一律读当前真实搭配。
 */
const viewSnapshot = computed<OutfitSnapshot>(() =>
  props.demo === true ? DEMO_SNAPSHOT : store.outfitSnapshot,
);
const viewedClothingIds = computed<ReadonlySet<string>>(() => new Set(viewSnapshot.value.clothing));

function viewedMakeup(kind: MakeupKind): OutfitSnapshot[MakeupKind] {
  return viewSnapshot.value[kind];
}

/** 当前穿着（示例模式下为示例所穿）的服饰占了哪些槽位，用于给部位 chip 点小圆点 */
const wornClothingSlots = computed<ReadonlySet<ClothingSlot>>(() => {
  const slots = new Set<ClothingSlot>();
  for (const id of viewSnapshot.value.clothing) {
    const item = store.clothingIndex.get(id);
    if (item !== undefined) {
      const slot = clothingSlotOf(item);
      if (slot !== null) slots.add(slot);
    }
  }
  return slots;
});

interface SlotTab {
  key: LookSlotKey;
  label: string;
  worn: boolean;
}

interface Candidate {
  id: string;
  name: string;
  item: ClothingItem | MakeupItem;
  worn: boolean;
  meta: string;
}

interface SwatchView {
  id: string;
  name: string;
  hex: string;
  active: boolean;
  supported: boolean;
}

const isMakeup = computed(() => isMakeupKey(props.modelValue));

const clothingTabs = computed<SlotTab[]>(() =>
  CLOTHING_SLOT_ORDER.map((slot) => ({
    key: slot,
    label: CLOTHING_SLOT_LABEL[slot],
    worn: wornClothingSlots.value.has(slot),
  })),
);

const makeupTabs = computed<SlotTab[]>(() =>
  MAKEUP_KINDS.map((kind) => ({
    key: kind,
    label: MAKEUP_KIND_LABEL[kind],
    worn: viewedMakeup(kind) !== null,
  })),
);

const tabs = computed<SlotTab[]>(() => (isMakeup.value ? makeupTabs.value : clothingTabs.value));

const activeLabel = computed(() => {
  const key = props.modelValue;
  return isMakeupKey(key) ? MAKEUP_KIND_LABEL[key] : CLOTHING_SLOT_LABEL[key];
});

/** 切换大类时落到该大类里已经穿着的部位，没有就落到第一个部位 */
function setGroup(group: 'clothing' | 'makeup'): void {
  if ((group === 'makeup') === isMakeup.value) return;
  const target: LookSlotKey =
    group === 'makeup'
      ? (makeupTabs.value.find((tab) => tab.worn)?.key ?? 'hair')
      : (clothingTabs.value.find((tab) => tab.worn)?.key ?? 'top');
  emit('update:modelValue', target);
}

function clothingSlotOf(item: ClothingItem): ClothingSlot | null {
  if (item.category === 'suit') return null;
  return item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category;
}

const candidates = computed<Candidate[]>(() => {
  const key = props.modelValue;
  if (isMakeupKey(key)) {
    const list: readonly MakeupItem[] =
      key === 'hair' ? store.hairItems : key === 'brow' ? store.browItems : store.eyeItems;
    return list.map((item) => ({
      id: item.id,
      name: item.name,
      item,
      worn: viewedMakeup(key)?.itemId === item.id,
      meta: `可选 ${item.availableColorIds.length} 种固定颜色`,
    }));
  }
  return store.allWearableClothing
    .filter((item) => clothingSlotOf(item) === key)
    .map((item) => ({
      id: item.id,
      name: item.name,
      item,
      worn: viewedClothingIds.value.has(item.id),
      meta: item.styles.map((tag) => STYLE_LABEL[tag]).join(' · '),
    }));
});

function selectedMakeupItem(kind: MakeupKind): MakeupItem | null {
  const choice = viewedMakeup(kind);
  if (choice === null) return null;
  const list: readonly MakeupItem[] =
    kind === 'hair' ? store.hairItems : kind === 'brow' ? store.browItems : store.eyeItems;
  return list.find((item) => item.id === choice.itemId) ?? null;
}

/** 当前妆发部位对应的固定色盘：不支持的色号置灰，已选中的加圈 */
const swatchViews = computed<SwatchView[]>(() => {
  const key = props.modelValue;
  if (!isMakeupKey(key)) return [];
  const palette = store.palette;
  const choice = viewedMakeup(key);
  const item = selectedMakeupItem(key);
  if (palette === null || choice === null || item === null) return [];
  const list: readonly ColorSwatch[] = palette[key];
  return list.map((color) => ({
    id: color.id,
    name: color.name,
    hex: color.hex,
    active: choice.colorId === color.id,
    supported: item.availableColorIds.includes(color.id),
  }));
});

function swatchTitle(swatch: SwatchView): string {
  return swatch.supported ? swatch.name : `${swatch.name}（当前物品不支持）`;
}

/** 点候选：已穿着的再点一次就是取下；未穿着的则换上（槽位冲突由 store 处理） */
function pickItem(candidate: Candidate): void {
  const key = props.modelValue;
  // 示例模式下第一次动手：如果玩家还没有自己的搭配，先把示例整套落成真实搭配，
  // 再执行这次换上 / 取下——这样点「暮色工装马甲」只是把上装换掉，其余示例单品会保留下来。
  if (props.demo === true && !store.hasAnySelection) store.applySnapshot(DEMO_SNAPSHOT);
  if (isMakeupKey(key)) store.toggleMakeup(key, candidate.id);
  else store.toggleClothing(candidate.id);
  emit('change');
}

function pickColor(colorId: string): void {
  const key = props.modelValue;
  if (!isMakeupKey(key)) return;
  if (props.demo === true && !store.hasAnySelection) store.applySnapshot(DEMO_SNAPSHOT);
  store.setMakeupColor(key, colorId);
  emit('change');
}
</script>

<template>
  <aside class="rail card" aria-label="衣橱换装">
    <header class="rail__head">
      <div class="rail__title-row">
        <h2 class="rail__title">衣橱</h2>
        <button type="button" class="rail__list-btn" @click="emit('openOutfitList')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M8 6h12M8 12h12M8 18h12" />
            <circle cx="4" cy="6" r="1" />
            <circle cx="4" cy="12" r="1" />
            <circle cx="4" cy="18" r="1" />
          </svg>
          服装列表
        </button>
      </div>
      <p class="rail__hint">点一件换上，台上的你会立刻更新</p>
    </header>

    <!-- 一级：服饰 / 妆发 -->
    <div class="rail__groups" role="group" aria-label="衣橱大类">
      <button
        type="button"
        class="rail__group"
        :class="{ 'is-active': !isMakeup }"
        :aria-pressed="!isMakeup"
        @click="setGroup('clothing')"
      >
        <span class="rail__group-icon" aria-hidden="true"><ItemGlyph kind="top" /></span>
        服饰
      </button>
      <button
        type="button"
        class="rail__group"
        :class="{ 'is-active': isMakeup }"
        :aria-pressed="isMakeup"
        @click="setGroup('makeup')"
      >
        <span class="rail__group-icon" aria-hidden="true"><ItemGlyph kind="hair" /></span>
        妆发
      </button>
    </div>

    <!-- 二级：部位 chips，已穿着的部位带一个小圆点 -->
    <div class="rail__slots" role="group" :aria-label="isMakeup ? '妆发部位' : '服饰部位'">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="slot-chip"
        :class="{ 'is-active': modelValue === tab.key }"
        :aria-pressed="modelValue === tab.key"
        @click="emit('update:modelValue', tab.key)"
      >
        {{ tab.label }}
        <span v-if="tab.worn" class="slot-chip__dot" aria-hidden="true"></span>
      </button>
    </div>

    <div class="rail__body">
      <!-- 数据还没好 -->
      <p v-if="!store.isReady" class="rail__empty">
        {{ store.status === 'error' ? '衣橱暂时打不开，重新加载数据后再来挑。' : '衣橱正在整理…' }}
      </p>

      <template v-else>
        <div class="rail__subhead">
          <h3 class="rail__subtitle">{{ activeLabel }}</h3>
          <span class="rail__count">{{ candidates.length }} 件可选</span>
        </div>

        <!-- 妆发：颜色在款式前面。已穿上时展开固定色盘，换款后颜色会重置为新款默认色 -->
        <div v-if="swatchViews.length > 0" class="rail__colors">
          <p class="rail__colors-title">换色 · {{ activeLabel }}</p>
          <div class="swatches" role="group" :aria-label="`${activeLabel}颜色`">
            <button
              v-for="swatch in swatchViews"
              :key="swatch.id"
              type="button"
              class="swatch"
              :class="{ 'is-active': swatch.active }"
              :style="{ '--swatch': swatch.hex }"
              :disabled="!swatch.supported"
              :aria-pressed="swatch.active"
              :aria-label="swatch.supported ? swatch.name : `${swatch.name}（当前物品不支持）`"
              :title="swatchTitle(swatch)"
              @click="pickColor(swatch.id)"
            >
              <svg v-if="swatch.active" viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4.5 10.5l3.6 3.6 7.4-8" />
              </svg>
            </button>
          </div>
        </div>
        <p v-else-if="isMakeup" class="rail__colors-hint">先选一款{{ activeLabel }}，再回来换颜色。</p>

        <!-- 窄屏：窗口虚拟列表，避免一次渲染上百个候选（手机页面变得又长又卡） -->
        <VirtualGrid
          v-if="candidates.length > 0 && !isWide"
          class="rail-vgrid"
          :items="candidates"
          single-column
          :gap="7"
          :row-gap="7"
          :estimate-size="60"
          :reset-on-items-change="false"
        >
          <template #default="{ item: candidate }">
            <button
              type="button"
              class="rail-item"
              :class="{ 'is-worn': candidate.worn }"
              :aria-pressed="candidate.worn"
              :aria-label="`${candidate.worn ? '取下' : '换上'}：${candidate.name}`"
              @click="pickItem(candidate)"
            >
              <ItemThumb :item="candidate.item" size="md" />
              <span class="rail-item__text">
                <span class="rail-item__name">{{ candidate.name }}</span>
                <span class="rail-item__meta">{{ candidate.meta }}</span>
              </span>
              <span class="rail-item__check" aria-hidden="true">
                <svg v-if="candidate.worn" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4.5 10.5l3.6 3.6 7.4-8" />
                </svg>
              </span>
            </button>
          </template>
        </VirtualGrid>
        <ul v-else-if="candidates.length > 0" class="rail-list">
          <li v-for="candidate in candidates" :key="candidate.id">
            <button
              type="button"
              class="rail-item"
              :class="{ 'is-worn': candidate.worn }"
              :aria-pressed="candidate.worn"
              :aria-label="`${candidate.worn ? '取下' : '换上'}：${candidate.name}`"
              @click="pickItem(candidate)"
            >
              <ItemThumb :item="candidate.item" size="md" />
              <span class="rail-item__text">
                <span class="rail-item__name">{{ candidate.name }}</span>
                <span class="rail-item__meta">{{ candidate.meta }}</span>
              </span>
              <span class="rail-item__check" aria-hidden="true">
                <svg v-if="candidate.worn" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4.5 10.5l3.6 3.6 7.4-8" />
                </svg>
              </span>
            </button>
          </li>
        </ul>
        <p v-else class="rail__empty">这个部位还没有可选的单品，等数据补全后会出现在这里。</p>

        <p class="rail__note">妆发先挑颜色再挑款式，换款会回到新款默认色；服饰的颜色、材质由游戏固定。</p>
      </template>
    </div>
  </aside>
</template>

<style scoped>
.rail {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: var(--card);
}

.rail__head {
  flex: none;
  padding: 18px 18px 0;
}

.rail__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.rail__list-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.rail__list-btn svg {
  width: 14px;
  height: 14px;
}

.rail__list-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.rail__list-btn:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.rail__title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 22px;
  line-height: 1.2;
  letter-spacing: 0.06em;
  color: var(--ink);
}

.rail__hint {
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.6;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.rail__groups {
  flex: none;
  display: flex;
  gap: 6px;
  margin: 14px 18px 0;
  padding: 4px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
}

.rail__group {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  border-radius: var(--r-pill);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--muted);
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.rail__group:hover {
  color: var(--ink);
}

.rail__group.is-active {
  background: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-xs);
}

.rail__group-icon {
  flex: none;
  width: 16px;
  height: 16px;
}

.rail__slots {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 12px 18px 0;
}

.slot-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  color: var(--ink-soft);
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.slot-chip:hover {
  background: var(--surface-2);
  color: var(--ink);
}

.slot-chip.is-active {
  border-color: color-mix(in srgb, var(--primary) 45%, transparent);
  background: var(--primary-soft);
  color: var(--primary);
}

.slot-chip__dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.rail__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 18px 18px;
}

.rail__subhead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 9px;
}

.rail__subtitle {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--muted);
}

.rail__count {
  font-size: 12px;
  letter-spacing: 0.02em;
  color: var(--muted);
  white-space: nowrap;
}

.rail-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.rail-item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 6px 10px 6px 7px;
  border: 1px solid transparent;
  border-radius: 15px;
  background: var(--surface-2);
  text-align: left;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.rail-item:hover {
  background: var(--surface-3);
}

.rail-item.is-worn {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.rail-item__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.rail-item__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ink);
}

.rail-item.is-worn .rail-item__name {
  color: var(--primary);
}

.rail-item__meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.rail-item__check {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid var(--line-strong);
  border-radius: 50%;
  color: var(--muted);
}

.rail-item.is-worn .rail-item__check {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
}

.rail-item__check svg {
  width: 12px;
  height: 12px;
}

.rail__empty {
  padding: 12px;
  border: 1px dashed var(--line);
  border-radius: var(--r-sm);
  font-size: 12px;
  line-height: 1.7;
  color: var(--muted);
}

.rail__colors {
  margin-bottom: 12px;
  padding: 10px 11px 11px;
  border: 1px dashed var(--line);
  border-radius: 14px;
  background: var(--surface-2);
}

.rail__colors-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-soft);
}

.rail__colors-hint {
  margin-bottom: 10px;
  padding: 8px 10px;
  border: 1px dashed var(--line);
  border-radius: 12px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 9px;
  padding-left: 2px;
}

.swatch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 2px solid var(--card);
  border-radius: 50%;
  background: var(--swatch);
  box-shadow: 0 0 0 1px var(--line-strong);
  color: #fff;
}

.swatch:disabled {
  opacity: 0.26;
  cursor: not-allowed;
}

.swatch.is-active {
  box-shadow:
    0 0 0 2px var(--primary),
    0 0 0 4px var(--card);
}

.swatch svg {
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45));
}

.rail__note {
  margin-top: 12px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
}

/* 平板宽度（单列布局）：候选清单排成两列，少滚一点 */
@media (min-width: 640px) and (max-width: 1099px) {
  .rail-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}

@media (max-width: 640px) {
  .rail__head {
    padding: 15px 14px 0;
  }

  .rail__title {
    font-size: 22px;
  }

  .rail__groups {
    margin: 12px 14px 0;
  }

  .rail__slots {
    padding: 10px 14px 0;
    gap: 4px 2px;
  }

  .slot-chip {
    padding: 0 9px;
    font-size: 12px;
  }

  .rail__body {
    padding: 12px 14px 16px;
  }
}
</style>
