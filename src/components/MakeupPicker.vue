<script setup lang="ts">
/**
 * 妆发区（「我的搭配」/ 试衣间抽屉里共用）：
 * - 只展示「当前正在使用」的头发 / 眉毛 / 眼睛（小图 + 名称 + 当前颜色），未选的类别整行都不显示；
 * - 还没选的类别只在底部留一个小小的「添加」按钮（有候选可挑时才出现），点开切换面板挑选；
 * - 面板里只保留「小图 + 名称 + 当前颜色 + 更换」，不放色盘；
 * - 换款与换色都在「更换」弹窗里完成：色盘在前（滚动时吸顶），候选款式在后；
 * - 点候选款式立即生效、弹窗不关闭，顶部色盘随之切到新款式支持的颜色；
 * - 颜色全部来自 ColorPalette 的固定枚举，物品不支持的色号置灰不可点，没有连续调色盘。
 * 试衣间右侧的「衣橱」里还有单独的妆发页签，也可以在那里随时换。
 */
import { computed, ref } from 'vue';
import {
  HAIR_COLOR_FAMILY_LABEL,
  MAKEUP_KINDS,
  MAKEUP_KIND_LABEL,
  type HairColorOption,
  type MakeupItem,
  type MakeupKind,
} from '../types';
import { useWardrobeStore } from '../stores/wardrobe';
import ItemGlyph from './ItemGlyph.vue';
import ItemThumb from './ItemThumb.vue';
import ModalDialog from './ModalDialog.vue';

const store = useWardrobeStore();

interface SwatchView {
  id: string;
  name: string;
  hex: string;
  familyLabel: string | null;
  supported: boolean;
}

interface KindRow {
  kind: MakeupKind;
  label: string;
  /** 当前正在使用的妆发（未选为 null） */
  item: MakeupItem | null;
  /** 所有候选：只在点开「更换」面板时展示 */
  candidates: readonly MakeupItem[];
  choiceId: string | null;
  choiceColorId: string | null;
  colorName: string | null;
  swatches: SwatchView[];
}

/** 正在挑选的妆发类别（null = 没有打开切换面板） */
const pickingKind = ref<MakeupKind | null>(null);

/** 当前为妆发系统正在使用的物品（未选返回 null） */
function selectedItemOf(kind: MakeupKind): MakeupItem | null {
  switch (kind) {
    case 'hair':
      return store.selectedHair;
    case 'brow':
      return store.selectedBrow;
    case 'eye':
      return store.selectedEye;
  }
}

function candidatesOf(kind: MakeupKind): readonly MakeupItem[] {
  return kind === 'hair' ? store.hairItems : kind === 'brow' ? store.browItems : store.eyeItems;
}

const rows = computed<KindRow[]>(() =>
  MAKEUP_KINDS.map((kind) => {
    const choice = store.makeupSelection[kind];
    const selectedItem = selectedItemOf(kind);
    const palette = store.palette;
    const colors = palette === null ? [] : kind === 'hair' ? palette.hair : kind === 'brow' ? palette.brow : palette.eye;
    const currentColor = kind === 'hair' ? store.selectedHairColor : kind === 'brow' ? store.selectedBrowColor : store.selectedEyeColor;

    return {
      kind,
      label: MAKEUP_KIND_LABEL[kind],
      item: selectedItem,
      candidates: candidatesOf(kind),
      choiceId: choice?.itemId ?? null,
      choiceColorId: choice?.colorId ?? null,
      colorName: currentColor?.name ?? null,
      swatches: colors.map((color): SwatchView => ({
        id: color.id,
        name: color.name,
        hex: color.hex,
        familyLabel: 'family' in color ? HAIR_COLOR_FAMILY_LABEL[(color as HairColorOption).family] : null,
        supported: selectedItem !== null && selectedItem.availableColorIds.includes(color.id),
      })),
    };
  }),
);

const pickingRow = computed<KindRow | null>(
  () => rows.value.find((row) => row.kind === pickingKind.value) ?? null,
);

/** 只显示已经在用的妆发；未选的类别不占空白行，收在底部的小添加按钮里 */
const wornRows = computed<KindRow[]>(() => rows.value.filter((row) => row.item !== null));
/** 还没选、但数据里有候选的类别 → 底部「添加」按钮 */
const addableRows = computed<KindRow[]>(() =>
  rows.value.filter((row) => row.item === null && row.candidates.length > 0),
);

function swatchTitle(row: KindRow, swatch: SwatchView): string {
  const name = swatch.familyLabel === null ? swatch.name : `${swatch.familyLabel} · ${swatch.name}`;
  return swatch.supported ? name : `${name}（当前${row.label}物品不支持）`;
}

/** 当前选中颜色对应的小圆点底色（没有选中颜色时返回空样式） */
function currentColorStyle(row: KindRow): Record<string, string> {
  const swatch = row.swatches.find((item) => item.id === row.choiceColorId);
  return swatch === undefined ? {} : { '--swatch': swatch.hex };
}

function openPicker(kind: MakeupKind): void {
  pickingKind.value = kind;
}

function closePicker(): void {
  pickingKind.value = null;
}

/** 在切换面板里点中一件：立即换上但不关闭弹窗，顶部色盘随之切到新款式支持的颜色（同款再点不重置颜色） */
function choose(row: KindRow, item: MakeupItem): void {
  if (row.choiceId !== item.id) store.selectMakeup(row.kind, item.id);
}

/** 在弹窗的固定色盘里换色：立即生效，弹窗保持打开 */
function pickColor(row: KindRow, swatch: SwatchView): void {
  if (row.item === null || !swatch.supported) return;
  store.setMakeupColor(row.kind, swatch.id);
}

/** 取下当前妆发：弹窗不关闭，色盘回到「先选一款」的禁用态 */
function unequip(row: KindRow): void {
  if (row.item !== null) store.toggleMakeup(row.kind, row.item.id);
}
</script>

<template>
  <div class="makeup">
    <div v-for="row in wornRows" :key="row.kind" class="makeup-kind">
      <div class="makeup-kind__head">
        <span class="makeup-kind__label">
          <span class="makeup-kind__icon" aria-hidden="true"><ItemGlyph :kind="row.kind" /></span>{{ row.label }}
        </span>
        <span v-if="row.colorName !== null" class="makeup-kind__color">{{ row.colorName }}</span>
      </div>

      <!-- 当前正在使用的一件：小图 + 名称 + 更换入口 -->
      <button
        v-if="row.item !== null"
        type="button"
        class="makeup-item is-worn"
        :aria-label="`更换${row.label}：当前 ${row.item.name}`"
        @click="openPicker(row.kind)"
      >
        <ItemThumb :item="row.item" size="md" />
        <span class="makeup-item__name" :title="row.item.name">{{ row.item.name }}</span>
        <span class="makeup-item__action" aria-hidden="true">更换</span>
      </button>

    </div>

    <!-- 还没选的类别：只给一个小小的添加入口，未选行本身不显示 -->
    <div v-if="addableRows.length > 0" class="makeup-add">
      <span class="makeup-add__label">添加</span>
      <button
        v-for="row in addableRows"
        :key="row.kind"
        type="button"
        class="makeup-add__chip"
        :aria-label="`选择${row.label}`"
        @click="openPicker(row.kind)"
      >
        <span class="makeup-add__icon" aria-hidden="true"><ItemGlyph :kind="row.kind" /></span>
        <span>{{ row.label }}</span>
        <span class="makeup-add__plus" aria-hidden="true">＋</span>
      </button>
    </div>
    <p v-else-if="wornRows.length === 0" class="makeup__hint">还没有选上妆发，当前也没有可选的妆发数据。</p>

    <!-- 切换面板：色盘在前（吸顶），候选款式在后；换款换色都立即生效，点「选好了」关闭 -->
    <ModalDialog
      v-if="pickingRow !== null"
      :title="`切换${pickingRow.label}`"
      wide
      sticky-foot
      @close="closePicker"
    >
      <div class="picker">
        <!-- 固定色盘：颜色在前；还没选款式时先禁用，选一款后才会亮起来 -->
        <section
          class="picker__tone"
          :class="{ 'is-disabled': pickingRow.item === null }"
          :aria-label="`${pickingRow.label}颜色`"
        >
          <div class="picker__tone-head">
            <span class="picker__tone-title">换颜色</span>
            <span v-if="pickingRow.item !== null" class="picker__tone-current">
              <strong>{{ pickingRow.item.name }}</strong>
              <span
                v-if="pickingRow.colorName !== null"
                class="picker__tone-dot"
                :style="currentColorStyle(pickingRow)"
                aria-hidden="true"
              ></span>
              {{ pickingRow.colorName ?? '未选颜色' }}
            </span>
            <span v-else class="picker__tone-current">先选一款{{ pickingRow.label }}，再挑颜色</span>
          </div>
          <div class="swatches" role="group" :aria-label="`${pickingRow.label}颜色`">
            <button
              v-for="swatch in pickingRow.swatches"
              :key="swatch.id"
              type="button"
              class="swatch"
              :class="{ 'is-active': pickingRow.choiceColorId === swatch.id }"
              :style="{ '--swatch': swatch.hex }"
              :disabled="!swatch.supported"
              :aria-pressed="pickingRow.choiceColorId === swatch.id"
              :aria-label="`${swatch.name}${swatch.supported ? '' : '（当前物品不支持）'}`"
              :title="swatchTitle(pickingRow, swatch)"
              @click="pickColor(pickingRow, swatch)"
            >
              <svg
                v-if="pickingRow.choiceColorId === swatch.id"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="2.6"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M4.5 10.5l3.6 3.6 7.4-8" />
              </svg>
            </button>
          </div>
        </section>

        <p class="picker__hint">
          先在上面挑颜色，再在下面挑款式；点一款{{ pickingRow.label }}立即生效，颜色会跟着更新。选好后点「选好了」。
        </p>

        <h3 class="picker__label">挑款式 · {{ pickingRow.candidates.length }} 款</h3>
        <ul v-if="pickingRow.candidates.length > 0" class="picker__list">
          <li v-for="item in pickingRow.candidates" :key="item.id">
            <button
              type="button"
              class="picker-item"
              :class="{ 'is-selected': pickingRow.choiceId === item.id }"
              :aria-pressed="pickingRow.choiceId === item.id"
              @click="choose(pickingRow, item)"
            >
              <ItemThumb :item="item" size="md" />
              <span class="picker-item__name" :title="item.name">{{ item.name }}</span>
              <span class="picker-item__count">{{ item.availableColorIds.length }} 色</span>
              <span class="picker-item__check" aria-hidden="true">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M4.5 10.5l3.6 3.6 7.4-8" />
                </svg>
              </span>
            </button>
          </li>
        </ul>
        <p v-else class="picker__empty">暂无{{ pickingRow.label }}数据</p>
      </div>

      <template #footer>
        <button
          v-if="pickingRow.item !== null"
          type="button"
          class="btn btn-danger-outline picker__unequip"
          @click="unequip(pickingRow)"
        >取下当前{{ pickingRow.label }}</button>
        <button type="button" class="btn btn-primary picker__close" @click="closePicker">选好了</button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.makeup {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.makeup-kind + .makeup-kind {
  border-top: 1px dashed var(--line);
  padding-top: 13px;
}

.makeup-kind__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.makeup-kind__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.makeup-kind__icon {
  display: inline-block;
  width: 16px;
  height: 16px;
  color: var(--ink-soft);
}

.makeup-kind__color {
  padding: 1.5px 9px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 11.5px;
  font-weight: 600;
}

.makeup-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 58px;
  padding: 6px 10px 6px 7px;
  border: 1px solid var(--line);
  border-radius: 15px;
  background: var(--surface-2);
  color: var(--ink);
  text-align: left;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.16s var(--ease-out);
}

.makeup-item:hover {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.makeup-item:active {
  transform: scale(0.99);
}

.makeup-item__name {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.makeup-item__action {
  flex: none;
  padding: 3px 10px;
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: 0 0 0 1px var(--line-strong);
  color: var(--primary);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.4;
}

.makeup-item:hover .makeup-item__action {
  box-shadow: 0 0 0 1px var(--primary);
}

/* 未选妆发的「小添加按钮」 */
.makeup-add {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.makeup-add__label {
  margin-right: 2px;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.makeup-add__chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 10px 0 8px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-pill);
  background: transparent;
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease;
}

.makeup-add__chip:hover {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary);
}

.makeup-add__icon {
  display: inline-block;
  width: 15px;
  height: 15px;
  color: var(--muted);
}

.makeup-add__plus {
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
}

.makeup__hint {
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 10px;
  padding-left: 2px;
}

.swatch {
  position: relative;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 2px solid var(--card);
  border-radius: 50%;
  background: var(--swatch);
  color: #fff;
  box-shadow: 0 0 0 1px var(--line-strong);
  transition:
    transform 0.16s var(--ease-out),
    box-shadow 0.18s ease,
    opacity 0.18s ease;
}

.swatch:hover:not(:disabled) {
  transform: scale(1.1);
}

.swatch.is-active {
  box-shadow:
    0 0 0 2px var(--primary),
    0 0 0 4px var(--card);
}

.swatch:disabled {
  opacity: 0.26;
  cursor: not-allowed;
}

.swatch svg {
  width: 13px;
  height: 13px;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45));
}

/* —— 切换面板 —— */
.picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.picker__tone {
  position: sticky;
  top: 0;
  z-index: 3;
  margin: 0 -4px;
  padding: 10px 6px 11px;
  border-radius: 16px;
  background: var(--card);
  box-shadow: 0 1px 0 var(--line);
}

.picker__tone.is-disabled .swatch {
  cursor: not-allowed;
}

.picker__tone-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
}

.picker__tone-title {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.picker__tone-current {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink-soft);
}

.picker__tone-current strong {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 700;
  color: var(--ink);
}

.picker__tone-dot {
  flex: none;
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--swatch);
  box-shadow: 0 0 0 1px var(--line-strong);
}

.picker__tone .swatches {
  margin-top: 9px;
  padding-left: 0;
}

.picker__label {
  margin: 2px 0 0;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.picker__hint {
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--ink-soft);
}

.picker__hint strong {
  font-weight: 700;
  color: var(--ink);
}

.picker__list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.picker-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 56px;
  padding: 6px 10px 6px 7px;
  border: 1px solid transparent;
  border-radius: 15px;
  background: var(--surface-2);
  color: var(--ink-soft);
  text-align: left;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    transform 0.16s var(--ease-out);
}

.picker-item:hover {
  background: var(--surface-3);
  color: var(--ink);
}

.picker-item:active {
  transform: scale(0.99);
}

.picker-item.is-selected {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary);
}

.picker-item__name {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.picker-item__count {
  flex: none;
  padding: 2px 8px;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.picker-item__check {
  display: grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  color: transparent;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.picker-item.is-selected .picker-item__check {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
}

.picker-item__check svg {
  width: 12px;
  height: 12px;
}

.picker__empty {
  padding: 14px 12px;
  border: 1px dashed var(--line);
  border-radius: var(--r-sm);
  font-size: 12.5px;
  color: var(--muted);
  text-align: center;
}

.picker__unequip {
  margin-right: auto;
}
</style>
