/**
 * 主题：晨光（day）/ 星夜（night）
 * - 界面默认固定为「晨光」，不随浏览器明暗变化；
 *   只有用户明确选择「跟随浏览器」（auto）时，才按系统 prefers-color-scheme 切换；
 * - 首选主题由 index.html 里的内联脚本在首屏渲染前写入 <html data-theme>，避免闪白；
 * - 用户偏好 day / night / auto 写入 localStorage；旧版保存的 day / night 仍然有效。
 */
import { readonly, ref } from 'vue';
import { THEME_STORAGE_KEY } from '../lib/appMeta';

export type ThemeName = 'day' | 'night';
/** 用户可选的界面主题偏好：晨光 / 星夜 / 跟随浏览器 */
export type ThemePreference = ThemeName | 'auto';

/** 当前实际呈现的主题（永远是解析后的 day / night） */
const theme = ref<ThemeName>('day');
/** 用户选择的偏好（含 auto） */
const preference = ref<ThemePreference>('day');
let initialized = false;

function isThemeName(value: unknown): value is ThemeName {
  return value === 'day' || value === 'night';
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'auto' || isThemeName(value);
}

function readStoredTheme(): ThemePreference | null {
  try {
    if (typeof window === 'undefined') return null;
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : null;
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

function resolveTheme(value: ThemePreference): ThemeName {
  return value === 'auto' ? systemTheme() : value;
}

function applyTheme(value: ThemeName): void {
  theme.value = value;
  if (typeof document === 'undefined') return;
  document.documentElement.dataset['theme'] = value;
  // 晨光必须声明成 `only light`（不能只是 `light`）：这是向浏览器表明「浅色是有意设计的」，
  // 用来退出 Chrome Android Auto Dark / force-dark 等自动深色；否则系统深色 + 晨光时
  // 浏览器会把暖纸底色算法压暗成棕色，出现主题串色。
  const scheme = value === 'night' ? 'dark' : 'only light';
  document.documentElement.style.colorScheme = scheme;
  const schemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (schemeMeta) schemeMeta.content = scheme;
  // 让浏览器地址栏 / PWA 状态栏的颜色也跟随晨光 / 星夜
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = value === 'night' ? '#14122b' : '#fbf5ea';
}

function applyPreference(value: ThemePreference): void {
  preference.value = value;
  applyTheme(resolveTheme(value));
}

/** 在根组件 setup 时调用一次：恢复偏好并同步 <html data-theme>，仅 auto 时监听系统主题变化 */
export function initTheme(): void {
  if (initialized) return;
  initialized = true;
  // 只认本地保存的偏好：没存过 → 固定晨光（不再读取系统主题作默认）
  const initial: ThemePreference = readStoredTheme() ?? 'day';
  applyPreference(initial);
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener?.('change', (event) => {
      // 只有用户明确选了「跟随浏览器」时才随系统切换；显式选过的晨光 / 星夜不受影响
      if (preference.value === 'auto') applyTheme(event.matches ? 'night' : 'day');
    });
  }
}

/** 显式选择主题偏好（day / night / auto）并记住用户的选择 */
export function setTheme(value: ThemePreference): void {
  applyPreference(value);
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {
    // 存储不可用时只影响记忆，不影响本次切换
  }
}

export function useTheme() {
  return {
    theme: readonly(theme),
    preference: readonly(preference),
    setTheme,
    toggleTheme: (): void => setTheme(theme.value === 'day' ? 'night' : 'day'),
  };
}
