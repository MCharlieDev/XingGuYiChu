<script setup lang="ts">
/**
 * 妆发区（「我的搭配」/ 试衣间抽屉里共用）：
 * - 只展示「当前正在使用」的头发 / 眉毛 / 眼睛（小图 + 名称 + 当前颜色），未选的类别整行都不显示；
 * - 还没选的类别只在底部留一个小小的「添加」按钮（有候选可挑时才出现），点开切换面板挑选；
 * - 点当前妆发会弹出切换面板，从中挑一件新的；颜色盘只服务当前物品；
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

function openPicker(kind: MakeupKind): void {
  pickingKind.value = kind;
}

function closePicker(): void {
  pickingKind.value = null;
}

/** 在切换面板里点中一件：直接换成它（同款再点只关闭，不重置已挑好的颜色） */
function choose(row: KindRow, item: MakeupItem): void {
  if (row.choiceId !== item.id) store.selectMakeup(row.kind, item.id);
  pickingKind.value = null;
}

/** 取下当前妆发 */
function unequip(row: KindRow): void {
  if (row.item !== null) store.toggleMakeup(row.kind, row.item.id);
  pickingKind.value = null;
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

      <!-- 固定色盘：只在当前有选中物品时出现 -->
      <div v-if="row.choiceId !== null" class="swatches" role="group" :aria-label="`${row.label}颜色`">
        <button
          v-for="swatch in row.swatches"
          :key="swatch.id"
          type="button"
          class="swatch"
          :class="{ 'is-active': row.choiceColorId === swatch.id }"
          :style="{ '--swatch': swatch.hex }"
          :disabled="!swatch.supported"
          :aria-pressed="row.choiceColorId === swatch.id"
          :aria-label="`${swatch.name}${swatch.supported ? '' : '（当前物品不支持）'}`"
          :title="swatchTitle(row, swatch)"
          @click="store.setMakeupColor(row.kind, swatch.id)"
        >
          <svg
            v-if="row.choiceColorId === swatch.id"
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

    <p class="makeup__note">妆发颜色可从固定色盘里换；灰掉的色号是当前物品不支持的。</p>

    <!-- 切换面板：候选列表只在这里出现 -->
    <ModalDialog
      v-if="pickingRow !== null"
      :title="`切换${pickingRow.label}`"
      wide
      @close="closePicker"
    >
      <div class="picker">
        <p class="picker__hint">
          当前{{ pickingRow.label }}：
          <strong>{{ pickingRow.item?.name ?? '未选' }}</strong>
          。点一件就换上；换好后还可以在外面的色盘里换颜色。
        </p>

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
        <button type="button" class="btn btn-paper picker__close" @click="closePicker">选好了</button>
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

.makeup__note {
  font-size: 11px;
  line-height: 1.65;
  color: var(--muted);
  opacity: 0.92;
}

/* —— 切换面板 —— */
.picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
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
