<script setup lang="ts">
/**
 * 导入拥有码的确认弹窗：
 * - 第一步显示「识别到 N 件，本机当前 M 件（重叠 K 件）」；
 * - 合并 = 并集写入；替换 = 以拥有码为准（再确认一次后才写入）；
 * - 只接受当前衣橱数据里存在的 ID，写完后立即 toast 并关闭。
 */
import { computed, ref } from 'vue';
import ModalDialog from './ModalDialog.vue';
import { useWardrobeStore } from '../stores/wardrobe';
import { useToast } from '../composables/useToast';

const props = defineProps<{ ids: readonly string[] }>();
const emit = defineEmits<{ close: []; imported: [mode: 'merge' | 'replace'] }>();

const store = useWardrobeStore();
const toast = useToast();

const stage = ref<'confirm' | 'replace'>('confirm');

/** 拥有码里能在当前数据中找到去重后的 ID */
const incoming = computed(() => {
  const valid = store.ownableIdSet;
  return [...new Set(props.ids)].filter((id) => valid.has(id));
});
const rawCount = computed(() => new Set(props.ids).size);
const total = computed(() => incoming.value.length);
const ignored = computed(() => Math.max(0, rawCount.value - total.value));
const localCount = computed(() => store.ownedCount);
const overlap = computed(() => incoming.value.filter((id) => store.ownedIdSet.has(id)).length);
const localOnly = computed(() => Math.max(0, localCount.value - overlap.value));

function merge(): void {
  const before = store.ownedCount;
  store.importOwned(incoming.value, 'merge');
  const added = Math.max(0, store.ownedCount - before);
  toast.success(`已合并导入：新增 ${added} 件，现共拥有 ${store.ownedCount} 件`);
  emit('imported', 'merge');
}

function replace(): void {
  store.importOwned(incoming.value, 'replace');
  toast.success(`已替换本机拥有清单，现共拥有 ${store.ownedCount} 件`);
  emit('imported', 'replace');
}
</script>

<template>
  <ModalDialog
    :title="stage === 'confirm' ? '导入拥有清单' : '替换本机拥有清单？'"
    wide
    @close="emit('close')"
  >
    <template v-if="stage === 'confirm'">
      <p class="owned-import__summary">
        识别到 <strong>{{ total }}</strong> 件，本机当前 <strong>{{ localCount }}</strong> 件（重叠
        <strong>{{ overlap }}</strong> 件）。
      </p>
      <p class="owned-import__hint">
        「合并」会在本机已有标记上补齐这份清单；「替换」会丢弃本机独有的
        <strong>{{ localOnly }}</strong> 件标记，并再确认一次。
      </p>
      <p v-if="ignored > 0" class="owned-import__hint">
        这份拥有码里有 {{ ignored }} 件不在当前衣橱数据中，导入时会被忽略。
      </p>
    </template>

    <template v-else>
      <p class="owned-import__summary">
        将用这份清单（<strong>{{ total }}</strong> 件）替换本机现有的
        <strong>{{ localCount }}</strong> 件标记。
      </p>
      <p class="owned-import__hint">
        本机有、但清单里没有的 <strong>{{ localOnly }}</strong> 件会被清除；保存后无法撤销，若有需要请先复制备份本机的拥有码。
      </p>
    </template>

    <template #footer>
      <template v-if="stage === 'confirm'">
        <button type="button" class="btn btn-quiet" @click="emit('close')">取消</button>
        <button type="button" class="btn btn-soft" @click="stage = 'replace'">替换</button>
        <button type="button" class="btn btn-primary" data-autofocus @click="merge">合并</button>
      </template>
      <template v-else>
        <button type="button" class="btn btn-quiet" @click="stage = 'confirm'">返回</button>
        <button type="button" class="btn btn-danger" data-autofocus @click="replace">确认替换</button>
      </template>
    </template>
  </ModalDialog>
</template>

<style scoped>
.owned-import__summary {
  margin: 0 0 8px;
  font-size: 15px;
  line-height: 1.8;
  color: var(--ink);
}

.owned-import__summary strong {
  margin: 0 2px;
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--primary);
}

.owned-import__hint {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--muted);
}

.owned-import__hint strong {
  font-weight: 700;
  color: var(--ink-soft);
}
</style>
