<script setup lang="ts">
/**
 * 妆发选择器：头发 / 眉毛 / 眼睛。每件妆发物品用「小图 + 名称」的物品卡展示（不再只是文字胶囊）。
 * - 每个系统同时只能选一件（再点一次取消）；
 * - 选中后才出现固定色盘；物品不支持的色号置灰不可点（例如某款发型只支持 4 种颜色）；
 * - 颜色全部来自 ColorPalette 的固定枚举，没有连续调色盘。
 */
import { computed } from 'vue';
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
  items: readonly MakeupItem[];
  choiceId: string | null;
  choiceColorId: string | null;
  colorName: string | null;
  swatches: SwatchView[];
}

/** 当前为妆发系统正在使用的物品（未选返回 null） */
function selectedItemOf(kind: MakeupKind): { id: string; availableColorIds: readonly string[] } | null {
  switch (kind) {
    case 'hair':
      return store.selectedHair;
    case 'brow':
      return store.selectedBrow;
    case 'eye':
      return store.selectedEye;
  }
}

const rows = computed<KindRow[]>(() =>
  MAKEUP_KINDS.map((kind) => {
    const items = kind === 'hair' ? store.hairItems : kind === 'brow' ? store.browItems : store.eyeItems;
    const choice = store.makeupSelection[kind];
    const selectedItem = selectedItemOf(kind);
    const palette = store.palette;
    const colors = palette === null ? [] : kind === 'hair' ? palette.hair : kind === 'brow' ? palette.brow : palette.eye;
    const currentColor = kind === 'hair' ? store.selectedHairColor : kind === 'brow' ? store.selectedBrowColor : store.selectedEyeColor;

    return {
      kind,
      label: MAKEUP_KIND_LABEL[kind],
      items,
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

function swatchTitle(row: KindRow, swatch: SwatchView): string {
  const name = swatch.familyLabel === null ? swatch.name : `${swatch.familyLabel} · ${swatch.name}`;
  return swatch.supported ? name : `${name}（当前${row.label}物品不支持）`;
}
</script>

<template>
  <div class="makeup">
    <div v-for="row in rows" :key="row.kind" class="makeup-kind">
      <div class="makeup-kind__head">
        <span class="makeup-kind__label">
          <span class="makeup-kind__icon" aria-hidden="true"><ItemGlyph :kind="row.kind" /></span>{{ row.label }}
        </span>
        <span v-if="row.colorName !== null" class="makeup-kind__color">{{ row.colorName }}</span>
      </div>

      <div v-if="row.items.length > 0" class="makeup-kind__items">
        <button
          v-for="item in row.items"
          :key="item.id"
          type="button"
          class="makeup-item"
          :class="{ 'is-selected': row.choiceId === item.id }"
          :aria-pressed="row.choiceId === item.id"
          @click="store.toggleMakeup(row.kind, item.id)"
        >
          <ItemThumb :item="item" size="md" />
          <span class="makeup-item__name" :title="item.name">{{ item.name }}</span>
          <span class="makeup-item__check" aria-hidden="true">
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
      </div>
      <p v-else class="makeup-kind__empty">暂无{{ row.label }}数据</p>

      <template v-if="row.choiceId !== null">
        <div class="swatches" role="group" :aria-label="`${row.label}颜色`">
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
      </template>
    </div>

    <p class="makeup__note">妆发颜色可从固定色盘里换；灰掉的色号是当前物品不支持的。</p>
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

.makeup-kind__items {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.makeup-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 58px;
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

.makeup-item:hover {
  background: var(--surface-3);
  color: var(--ink);
}

.makeup-item:active {
  transform: scale(0.99);
}

.makeup-item.is-selected {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary);
}

.makeup-item__name {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.makeup-item__check {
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

.makeup-item.is-selected .makeup-item__check {
  border-color: var(--primary);
  background: var(--primary);
  color: var(--on-primary);
}

.makeup-item__check svg {
  width: 12px;
  height: 12px;
}

.makeup-kind__empty {
  padding: 9px 11px;
  border: 1px dashed var(--line);
  border-radius: var(--r-sm);
  font-size: 12px;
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
</style>
