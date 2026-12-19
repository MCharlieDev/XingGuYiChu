import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router';
import { WARDROBE_APP_NAME } from './lib/appMeta';

/**
 * 路由表（hash 模式：静态托管刷新任意页面都不会 404）：
 * - /            首页（品牌海报）
 * - /wardrobe    搭配工作区
 * - /wardrobe/sets 套装（多件散件拼成的整套，与散件分区展示）
 * - /wiki        图鉴查询
 * - /wiki/:id    图鉴条目详情
 * - /display     试衣间（展示：舞台 + 衣橱联动换装）
 * 视图全部按需加载，首屏只下载首页所需代码。
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('./views/HomeView.vue'),
    meta: { title: `${WARDROBE_APP_NAME} · 星布谷地搭配手帐` },
  },
  {
    path: '/wardrobe',
    name: 'wardrobe',
    component: () => import('./views/WardrobeView.vue'),
    meta: { title: `搭配工作区 · ${WARDROBE_APP_NAME}` },
  },
  {
    path: '/wardrobe/sets',
    name: 'wardrobe-sets',
    component: () => import('./views/SetsView.vue'),
    meta: { title: `套装 · ${WARDROBE_APP_NAME}` },
  },
  {
    path: '/wiki',
    name: 'wiki',
    component: () => import('./views/WikiView.vue'),
    meta: { title: `图鉴查询 · ${WARDROBE_APP_NAME}` },
  },
  {
    path: '/wiki/:id',
    name: 'wiki-item',
    component: () => import('./views/WikiDetailView.vue'),
    meta: { title: `条目详情 · ${WARDROBE_APP_NAME}` },
  },
  {
    path: '/display',
    name: 'display',
    component: () => import('./views/DisplayView.vue'),
    meta: { title: `试衣间 · ${WARDROBE_APP_NAME}` },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

router.afterEach((to) => {
  const title = to.meta.title;
  if (typeof title === 'string') document.title = title;
});

export default router;
