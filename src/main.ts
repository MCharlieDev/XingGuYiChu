import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import './styles/global.css';

/**
 * 仅开发环境（设计工作台预览用）：模拟真机安全区，方便直接肉眼验收顶部 / 底部避让。
 * 在地址的 hash 查询里带 `safe=1`（竖屏刘海机型：顶 47 / 底 34）或 `safe=landscape`
 * （横屏：左右 47 / 底 21），就会用同名 CSS 变量覆盖 `env(safe-area-inset-*)`；
 * 生产构建不会包含这段逻辑，普通地址也不受影响。用法示例：`/#/wardrobe?safe=1`。
 */
if (import.meta.env.DEV) {
  const safe = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('safe');
  const previews: Record<string, string> = {
    '1': '--safe-top:47px;--safe-bottom:34px',
    landscape: '--safe-right:47px;--safe-left:47px;--safe-bottom:21px',
  };
  const vars = safe === null ? undefined : previews[safe];
  if (vars !== undefined) {
    const style = document.createElement('style');
    style.dataset.preview = 'safe-area';
    style.textContent = `:root:root{${vars}}`;
    document.head.append(style);
  }
}

// 纯前端 SPA 入口：注册 Pinia 与路由后挂载根组件；静态数据由 store 经 fetch 异步加载
createApp(App).use(createPinia()).use(router).mount('#app');
