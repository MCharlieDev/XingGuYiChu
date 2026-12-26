/**
 * 横向滑动条的通用交互：
 * - 左 / 右还有被裁掉的内容时给出渐隐提示（hasLeft / hasMore）；
 * - 鼠标滚轮 / 触控板纵向滚动落在条上时转成横向滚动，到两端后放行给页面；
 * - 用 ResizeObserver 跟随容器 / 字体变化重新测量。
 * 键盘切换（方向键 / Home / End）与具体筛选选项仍留在调用方。
 */
import { onBeforeUnmount, ref, type Ref } from 'vue';

export interface FadeScroll {
  /** 右侧还有内容（应显示右缘渐隐） */
  hasMore: Ref<boolean>;
  /** 左侧还有内容（应显示左缘渐隐） */
  hasLeft: Ref<boolean>;
  /** 重新量一次滚动位置 */
  update: () => void;
  /** 绑定（或重绑）ResizeObserver 并立刻量一次；元素不存在时安全空转 */
  observe: () => void;
  /** 传给滚动容器的 @wheel 处理 */
  onWheel: (event: WheelEvent) => void;
}

export function useFadeScroll(el: Ref<HTMLElement | null>): FadeScroll {
  const hasMore = ref(false);
  const hasLeft = ref(false);
  let observer: ResizeObserver | null = null;

  function update(): void {
    const target = el.value;
    if (target === null) {
      hasMore.value = false;
      hasLeft.value = false;
      return;
    }
    hasMore.value = target.scrollWidth - target.clientWidth - target.scrollLeft > 2;
    hasLeft.value = target.scrollLeft > 2;
  }

  function observe(): void {
    observer?.disconnect();
    observer = null;
    if (typeof ResizeObserver !== 'undefined' && el.value !== null) {
      observer = new ResizeObserver(() => update());
      observer.observe(el.value);
    }
    update();
  }

  function onWheel(event: WheelEvent): void {
    const target = el.value;
    if (target === null || target.scrollWidth - target.clientWidth <= 2) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const delta = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
    const before = target.scrollLeft;
    target.scrollLeft = before + delta;
    // 只有确实还能滚（没有到边）才拦截，避免把页面滚动困在页签条里
    if (target.scrollLeft !== before) event.preventDefault();
  }

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
  });

  return { hasMore, hasLeft, update, observe, onWheel };
}
