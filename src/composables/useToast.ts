/**
 * 极简全局 Toast：成功 / 提示 / 错误反馈（复制成功、导入成功、操作失败等）。
 * 不引入第三方库；ToastHost 负责渲染，这里只管理队列。
 */
import { ref } from 'vue';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

const toasts = ref<ToastItem[]>([]);
let seed = 0;

function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function pushToast(message: string, tone: ToastTone = 'info', duration = 2600): number {
  const id = ++seed;
  toasts.value = [...toasts.value, { id, message, tone }];
  if (typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), duration);
  }
  return id;
}

export function useToast() {
  return {
    toasts,
    dismiss: dismissToast,
    show: pushToast,
    success: (message: string): number => pushToast(message, 'success'),
    error: (message: string): number => pushToast(message, 'error', 3800),
  };
}
