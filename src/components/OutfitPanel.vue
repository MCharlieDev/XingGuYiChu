<script setup lang="ts">
/**
 * 当前搭配面板（桌面右侧栏 / 手机底部抽屉共用）：
 * 只罗列「已经选上」的服饰槽位（按 CLOTHING_SLOT_ORDER 排序，小图 + 名称，可单件取下），
 * 没选的空白槽位不占位置；妆发区只显示当前在用的妆发并可换色 / 更换；
 * 标题与底部操作区固定，中间内容在桌面端独立滚动（.outfit__body）；
 * 底部主操作是「去试衣间」（空搭配时置灰），其次「生成搭配码」「随机一套」；
 * 「清空搭配」是独立的危险操作。操作栏只在面板底部，中间内容滚动时不会跟着走。
 */
import { computed } from 'vue';
import { CLOTHING_SLOT_LABEL, CLOTHING_SLOT_ORDER, MAKEUP_KINDS } from '../types';
import { useWardrobeStore } from '../stores/wardrobe';
import { useToast } from '../composables/useToast';
import ItemThumb from './ItemThumb.vue';
import MakeupPicker from './MakeupPicker.vue';

withDefaults(defineProps<{ inSheet?: boolean }>(), { inSheet: false });

const emit = defineEmits<{ generate: []; clear: []; toDisplay: [] }>();

const store = useWardrobeStore();
const toast = useToast();

const filledSlotRows = computed(() =>
  CLOTHING_SLOT_ORDER.flatMap((slot) => {
    const id = store.selectedClothing[slot];
    const item = id === null ? undefined : store.clothingIndex.get(id);
    if (item === undefined) return [];
    return [{ slot, label: CLOTHING_SLOT_LABEL[slot], item }];
  }),
);

const makeupCount = computed(
  () => MAKEUP_KINDS.filter((kind) => store.makeupSelection[kind] !== null).length,
);

const totalSelected = computed(() => store.selectedClothingIds.length + makeupCount.value);

/** 随机换上一整套（含妆发与颜色），已选内容整体替换 */
function randomizeOutfit(): void {
  if (!store.isReady) return;
  store.randomizeOutfit();
  toast.success('随机换了一套新搭配');
}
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

    <div class="outfit__body">
      <section class="outfit__section" aria-label="已选服饰">
        <h3 class="outfit__sub">服饰</h3>
        <ul v-if="filledSlotRows.length > 0" class="slots">
          <li v-for="row in filledSlotRows" :key="row.slot" class="slot">
            <span class="slot__label">{{ row.label }}</span>
            <ItemThumb :item="row.item" size="sm" />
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
          </li>
        </ul>
        <p v-else class="outfit__empty-hint">还没有选上服饰，去左侧挑一件吧。</p>
      </section>

      <section class="outfit__section outfit__section--makeup" aria-label="妆发">
        <h3 class="outfit__sub">妆发 <span>颜色可换</span></h3>
        <MakeupPicker />
      </section>
    </div>

    <div class="outfit__actions">
      <button
        type="button"
        class="btn btn-primary outfit__try-on"
        :disabled="totalSelected === 0"
        @click="emit('toDisplay')"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 4.5a2 2 0 0 1 2 2c0 1.4-2 1.7-2 3.2" />
          <path d="M12 9.7 4 14.5a1.8 1.8 0 0 0 1 3.3h14a1.8 1.8 0 0 0 1-3.3l-8-4.8Z" />
        </svg>
        去试衣间
      </button>
      <button type="button" class="btn btn-soft outfit__generate" :disabled="totalSelected === 0" @click="emit('generate')">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9.5 8.5 5 4a1.5 1.5 0 0 0-2 2l4.5 4.5M9.5 8.5 15 3l6 6-5.5 5.5M9.5 8.5l6 6M15 15l4.5 4.5a1.5 1.5 0 1 0 2-2L17 13M6 18l3-3" />
        </svg>
        生成搭配码
      </button>
      <div class="outfit__row">
        <button type="button" class="btn btn-paper outfit__random" :disabled="!store.isReady" @click="randomizeOutfit">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 7h3.2c4.2 0 5.4 10 9.6 10H20M4 17h3.2c1.4 0 2.5-1.1 3.5-2.7M14.2 9.7c.9-1.5 1.7-2.7 2.6-2.7H20M17 4l3 3-3 3M17 14l3 3-3 3" />
          </svg>
          随机一套
        </button>
        <button type="button" class="btn btn-danger-outline outfit__clear" :disabled="totalSelected === 0" @click="emit('clear')">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />
          </svg>
          清空搭配
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.outfit {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.outfit__body {
  display: flex;
  flex-direction: column;
  gap: 15px;
  min-height: 0;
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

.slot {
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

.slot .slot__label {
  color: var(--ink-soft);
  font-weight: 600;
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

.outfit__empty-hint {
  padding: 10px 2px 2px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--muted);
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

.outfit__try-on {
  width: 100%;
  height: 46px;
  padding: 0 16px;
  font-size: 14.5px;
}

.outfit__generate {
  width: 100%;
  height: 42px;
  padding: 0 16px;
  font-size: 13.5px;
}

.outfit__row {
  display: flex;
  gap: 8px;
}

.outfit__row > .btn {
  flex: 1 1 0;
  min-width: 0;
  width: auto;
  height: 40px;
  padding: 0 10px;
  font-size: 12.5px;
}

.outfit__clear {
  color: var(--danger);
}

.outfit.is-sheet {
  gap: 14px;
}

.outfit.is-sheet .outfit__body {
  gap: 14px;
}
</style>
