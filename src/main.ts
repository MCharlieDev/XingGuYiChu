import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import './styles/global.css';

/**
 * 仅开发环境（设计工作台预览用）：模拟真机安全区，方便直接肉眼验收顶部 / 底部避让。
 * 在地址的 hash 查询里带 `safe=1`（竖屏刘海机型：顶 47 / 底 34）或 `safe=landscape`
 * （横屏：左右 47 / 底 21），就会用同名 CSS 变量覆盖 `env(safe-area-inset-*)`。
 * 选择的模式会记在 sessionStorage 里：工作台里点导航、刷新或热更新后依然生效；
 * 地址随时改成 `safe=0`（或 `safe=1` / `safe=landscape`）即可切换或清除模拟，无需刷新。
 * 生产构建不会包含这段逻辑。用法示例：`/#/wardrobe?safe=1`。
 */
if (import.meta.env.DEV) {
  const PREVIEW_SAFE_KEY = 'xgyc.preview-safe';
  const previews: Record<string, string> = {
    '1': '--safe-top:47px;--safe-bottom:34px',
    landscape: '--safe-right:47px;--safe-left:47px;--safe-bottom:21px',
  };

  /** 读取地址参数 / sessionStorage，并按当前模式注入、更新或移除模拟样式。 */
  const applyPreviewSafeArea = (): void => {
    const requested = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('safe');
    let safe: string | null = null;
    try {
      if (requested === '0') {
        sessionStorage.removeItem(PREVIEW_SAFE_KEY);
      } else if (requested !== null) {
        if (previews[requested] !== undefined) {
          sessionStorage.setItem(PREVIEW_SAFE_KEY, requested);
          safe = requested;
        }
      } else {
        safe = sessionStorage.getItem(PREVIEW_SAFE_KEY);
      }
    } catch {
      // 无 sessionStorage 时退回仅本次地址生效
      safe = requested === '0' ? null : requested;
    }

    let style = document.head.querySelector<HTMLStyleElement>('style[data-preview="safe-area"]');
    if (safe === null || previews[safe] === undefined) {
      style?.remove();
      return;
    }
    if (style === null) {
      style = document.createElement('style');
      style.dataset.preview = 'safe-area';
      document.head.append(style);
    }
    style.textContent = `:root:root{${previews[safe]}}`;
  };

  applyPreviewSafeArea();
  // hash 路由切换（含只改查询串的导航）不会重新执行本模块，所以监听 hashchange 再应用一次
  window.addEventListener('hashchange', applyPreviewSafeArea);
}

// 纯前端 SPA 入口：注册 Pinia 与路由后挂载根组件；静态数据由 store 经 fetch 异步加载
createApp(App).use(createPinia()).use(router).mount('#app');
