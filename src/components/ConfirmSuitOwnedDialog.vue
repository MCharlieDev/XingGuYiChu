<script setup lang="ts">
/**
 * 取消整套已拥有的二次确认弹窗（从 WikiDetailView 拆出）：
 * 只负责呈现与转发「取消 / 确认」事件，是否真的清理由父页面执行。
 */
import ModalDialog from './ModalDialog.vue';

defineProps<{
  /** 套装名称 */
  suitName: string;
  /** 这一套的有效组件总数（含妆发） */
  total: number;
}>();

const emit = defineEmits<{
  cancel: [];
  confirm: [];
}>();
</script>

<template>
  <ModalDialog title="取消整套已拥有？" @close="emit('cancel')">
    <p class="confirm-owned__text">
      会把「{{ suitName }}」的 {{ total }} 件组件都改为未拥有，包括你单独标过的。
    </p>
    <template #footer>
      <button type="button" class="btn btn-soft confirm-owned__btn" @click="emit('cancel')">取消</button>
      <button type="button" class="btn btn-danger confirm-owned__btn" @click="emit('confirm')">确认取消</button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.confirm-owned__text {
  font-size: 14px;
  line-height: 1.85;
  color: var(--ink-soft);
}

.confirm-owned__btn {
  min-width: 96px;
}
</style>
