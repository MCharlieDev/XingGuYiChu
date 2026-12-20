/**
 * 主题：晨光（day）/ 星夜（night）
 * - 初始值由 index.html 里的内联脚本在首屏渲染前写入 <html data-theme>，避免闪白；
 * - 用户显式切换后写入 localStorage；没写过时跟随系统 prefers-color-scheme。
 */
import { readonly, ref } from 'vue';

export type ThemeName = 'day' | 'night';

const THEME_STORAGE_KEY = 'xgyc.theme';

const theme = ref<ThemeName>('day');
let initialized = false;

function isThemeName(value: unknown): value is ThemeName {
  return value === 'day' || value === 'night';
}

function readStoredTheme(): ThemeName | null {
  try {
    if (typeof window === 'undefined') return null;
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeName(stored) ? stored : null;
  } catch {
    return null;
  }
}

function systemTheme(): ThemeName {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
  }
  return 'day';
}

function applyTheme(value: ThemeName): void {
  theme.value = value;
  if (typeof document === 'undefined') return;
  document.documentElement.dataset['theme'] = value;
  document.documentElement.style.colorScheme = value === 'night' ? 'dark' : 'light';
  // 让浏览器地址栏 / PWA 状态栏的颜色也跟随晨光 / 星夜
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = value === 'night' ? '#14122b' : '#fbf5ea';
}

/** 在根组件 setup 时调用一次：同步 <html data-theme> 并监听系统主题变化 */
export function initTheme(): void {
  if (initialized) return;
  initialized = true;
  const attribute = typeof document !== 'undefined' ? document.documentElement.dataset['theme'] : undefined;
  const initial = isThemeName(attribute) ? attribute : readStoredTheme() ?? systemTheme();
  applyTheme(initial);
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener?.('change', (event) => {
      // 用户没手动选过主题时，才跟随系统切换
      if (readStoredTheme() === null) applyTheme(event.matches ? 'night' : 'day');
    });
  }
}

/** 显式切换并记住用户的选择 */
export function setTheme(value: ThemeName): void {
  applyTheme(value);
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {
    // 存储不可用时只影响记忆，不影响本次切换
  }
}

export function useTheme() {
  return {
    theme: readonly(theme),
    setTheme,
    toggleTheme: (): void => setTheme(theme.value === 'day' ? 'night' : 'day'),
  };
}
