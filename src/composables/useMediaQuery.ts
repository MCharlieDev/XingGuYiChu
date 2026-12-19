import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/**
 * 响应式媒体查询（用于在桌面侧栏与底部抽屉之间切换）。
 * 没有 matchMedia 的环境（SSR / 单元测试）始终返回 false（按窄屏处理）。
 */
export function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(false);
  let mql: MediaQueryList | null = null;

  const update = (event?: MediaQueryListEvent): void => {
    matches.value = event ? event.matches : (mql?.matches ?? false);
  };

  onMounted(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    mql = window.matchMedia(query);
    matches.value = mql.matches;
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', update);
    } else {
      // 旧版 Safari 只支持 addListener
      mql.addListener(update);
    }
  });

  onBeforeUnmount(() => {
    if (mql === null) return;
    if (typeof mql.removeEventListener === 'function') {
      mql.removeEventListener('change', update);
    } else {
      mql.removeListener(update);
    }
    mql = null;
  });

  return matches;
}
