<script setup lang="ts">
/**
 * 当前搭配面板（桌面右侧栏 / 手机底部抽屉共用）：
 * 服饰按 CLOTHING_SLOT_ORDER 逐槽位列出：每一项都是「小图 + 文字」（未选槽位显示占位空图 + 未选），
 * 妆发物品同样带小图，选中的妆发可换色；
 * 底部是「生成搭配码」主操作与独立的「清空搭配」危险操作（两者在空搭配时置灰）。
 */
import { computed } from 'vue';
import { CLOTHING_SLOT_LABEL, CLOTHING_SLOT_ORDER, MAKEUP_KINDS } from '../types';
import { useWardrobeStore } from '../stores/wardrobe';
import ItemGlyph from './ItemGlyph.vue';
import ItemThumb from './ItemThumb.vue';
import MakeupPicker from './MakeupPicker.vue';

withDefaults(defineProps<{ inSheet?: boolean }>(), { inSheet: false });

const emit = defineEmits<{ generate: []; clear: [] }>();

const store = useWardrobeStore();

const slotRows = computed(() =>
  CLOTHING_SLOT_ORDER.map((slot) => {
    const id = store.selectedClothing[slot];
    const item = id === null ? null : (store.clothingIndex.get(id) ?? null);
    return { slot, label: CLOTHING_SLOT_LABEL[slot], item };
  }),
);

const makeupCount = computed(
  () => MAKEUP_KINDS.filter((kind) => store.makeupSelection[kind] !== null).length,
);

const totalSelected = computed(() => store.selectedClothingIds.length + makeupCount.value);
</script>

<template>
  <div class="outfit" :class="{ 'is-sheet': inSheet }">
    <div v-if="!inSheet" class="outfit__head">
      <div>
        <p class="outfit__eyebrow">OUTFIT</p>
        <h2 class="outfit__title">当前搭配</h2>
      </div>
      <span class="outfit__count" :class="{ 'is-empty': totalSelected === 0 }">
        {{ totalSelected === 0 ? '还空着' : `已选 ${totalSelected} 项` }}
      </span>
    </div>

    <section class="outfit__section" aria-label="服饰槽位">
      <h3 class="outfit__sub">服饰</h3>
      <ul class="slots">
        <li v-for="row in slotRows" :key="row.slot" class="slot" :class="{ 'is-filled': row.item !== null }">
          <span class="slot__label">{{ row.label }}</span>
          <ItemThumb v-if="row.item !== null" :item="row.item" size="sm" />
          <span v-else class="slot__ghost" aria-hidden="true"><ItemGlyph :kind="row.slot" /></span>
          <template v-if="row.item !== null">
            <span class="slot__name" :title="row.item.name">{{ row.item.name }}</span>
            <button
              type="button"
              class="slot__remove"
              :aria-label="`取下${row.item.name}`"
              title="取下"
              @click="store.clearClothingSlot(row.slot)"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
              </svg>
            </button>
          </template>
          <span v-else class="slot__empty">未选</span>
        </li>
      </ul>
    </section>

    <section class="outfit__section outfit__section--makeup" aria-label="妆发">
      <h3 class="outfit__sub">妆发 <span>颜色可换</span></h3>
      <MakeupPicker />
    </section>

    <div class="outfit__actions">
      <button type="button" class="btn btn-primary outfit__generate" :disabled="totalSelected === 0" @click="emit('generate')">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9.5 8.5 5 4a1.5 1.5 0 0 0-2 2l4.5 4.5M9.5 8.5 15 3l6 6-5.5 5.5M9.5 8.5l6 6M15 15l4.5 4.5a1.5 1.5 0 1 0 2-2L17 13M6 18l3-3" />
        </svg>
        生成搭配码
      </button>
      <button type="button" class="btn btn-danger-outline outfit__clear" :disabled="totalSelected === 0" @click="emit('clear')">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />
        </svg>
        清空搭配
      </button>
    </div>
  </div>
</template>

<style scoped>
.outfit {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.outfit__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.outfit__eyebrow {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.24em;
  color: var(--muted);
}

.outfit__title {
  margin-top: 3px;
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 400;
  line-height: 1.25;
  letter-spacing: 0.05em;
  color: var(--ink);
}

.outfit__count {
  flex: none;
  margin-top: 2px;
  padding: 4px 10px;
  border-radius: var(--r-pill);
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.5;
  white-space: nowrap;
}

.outfit__count.is-empty {
  background: var(--surface-2);
  color: var(--muted);
  font-weight: 600;
}

.outfit__sub {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--muted);
}

.outfit__sub span {
  margin-left: 4px;
  font-weight: 400;
  letter-spacing: 0.04em;
  opacity: 0.82;
}

.slots {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.slot {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 4px 6px 4px 8px;
  border-radius: 12px;
}

.slot.is-filled {
  background: var(--surface-2);
}

.slot__label {
  flex: none;
  width: 34px;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: var(--muted);
  white-space: nowrap;
}

.slot.is-filled .slot__label {
  color: var(--ink-soft);
  font-weight: 600;
}

.slot__ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 34px;
  height: 34px;
  padding: 6px;
  border: 1px dashed var(--line-strong);
  border-radius: 10px;
  color: var(--muted);
  opacity: 0.55;
}

.slot__name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
}

.slot__remove {
  display: grid;
  place-items: center;
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: var(--muted);
  transition:
    background-color 0.18s ease,
    color 0.18s ease;
}

.slot__remove:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

.slot__remove svg {
  width: 12px;
  height: 12px;
}

.slot__empty {
  font-size: 11.5px;
  color: var(--muted);
  opacity: 0.6;
}

.outfit__section--makeup {
  border-top: 1px dashed var(--line);
  padding-top: 14px;
}

.outfit__actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-top: 1px dashed var(--line);
  padding-top: 14px;
}

.outfit__generate {
  width: 100%;
  height: 46px;
  padding: 0 16px;
  font-size: 14.5px;
}

.outfit__clear {
  width: 100%;
  height: 40px;
  padding: 0 16px;
  font-size: 13px;
}

.outfit.is-sheet {
  gap: 14px;
}
</style>
