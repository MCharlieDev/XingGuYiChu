import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * 生产构建使用相对路径 `./`：资源、manifest、Service Worker 都相对 index.html 解析，
 * 因此不管挂在 GitHub Pages 的项目子路径（/XingGuYiChu/）、自定义域名根路径，还是本地解压后的目录，
 * 都不需要改配置或传环境变量（hash 路由不依赖服务端重写）。
 * 仍保留 BASE_PATH 环境变量作为特殊部署的显式覆盖；开发 / 测试使用根路径。
 */
const BUILD_BASE = process.env.BASE_PATH ?? './';

/**
 * TapTap 特调构建（`vite build --mode taptap`）：
 * 平台内置浏览器不支持外部链接，且对 UA / window.tap 的运行期判断并不可靠，
 * 所以这里在「编译期」把星光小站入口组件整体换成一个不渲染任何内容的空实现。
 * 入口规则、链接、文案都不会出现在这份产物里（产物输出到 dist-taptap/，不影响普通包 / GitHub Pages）。
 */
export default defineConfig(({ command, mode }) => {
  const taptapBuild = command === 'build' && mode === 'taptap';
  return {
  base: command === 'build' ? BUILD_BASE : '/',
  resolve: taptapBuild
    ? {
        // alias 只在被匹配的那一段上做字符串替换：把文件名换成 *.taptap.vue（同目录），
        // 这样 './StationLink.vue' 与 '../components/StationLink.vue' 都能命中
        alias: [
          { find: /StationLink\.vue$/, replacement: 'StationLink.taptap.vue' },
          { find: /StationHint\.vue$/, replacement: 'StationHint.taptap.vue' },
        ],
      }
    : undefined,
  plugins: [
    vue(),
    VitePWA({
      // 新 SW 就绪后不自动刷新，由 PwaUpdateToast 提示用户点「立即更新」
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: './',
        name: '星谷衣橱 · 星布谷地搭配手帐',
        short_name: '星谷衣橱',
        description: '《星布谷地》玩家的搭配手帐：730 条服饰与妆发，筛选、搭配、分享码还原、展示卡保存，还支持离线使用。',
        lang: 'zh-CN',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#fbf5ea',
        background_color: '#fbf5ea',
        categories: ['lifestyle', 'entertainment'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          {
            name: '搭配工作区',
            short_name: '搭配',
            description: '挑散件、配妆发、生成分享码',
            url: './#/wardrobe',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '图鉴查询',
            short_name: '图鉴',
            description: '查颜色、材质、风格和获取途径',
            url: './#/wiki',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: '试衣间',
            short_name: '展示',
            description: '看看今天这一套，保存成图片',
            url: './#/display',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        // 应用壳 + 730 条静态数据全部预缓存：装过一次之后断网也能浏览、筛选、搭配
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,json}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // bwiki 物品图：看过一次就进缓存，之后秒开 / 断网也能显示已看过的图
            urlPattern: /^https:\/\/patchwiki\.biligame\.com\/.*\.(?:png|jpe?g|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'xgyc-bwiki-images',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        // 开发时默认不注册 SW（避免热更新被缓存干扰）；要本地调 PWA 可临时改为 true
        enabled: false,
      },
    }),
  ],
  server: {
    watch: {
      // 补丁工具会在被改文件旁生成隐藏的 *.tmpdir 临时目录，开发服务器不必监听它们，
      // 否则 Windows 上可能因 EBUSY 让文件监听直接退出；截图脚本 / npm 缓存 / 构建产物同理忽略
      ignored: [
        '**/.*.tmpdir/**',
        '**/*.tmpdir/**',
        '**/.research/**',
        '**/.npm-cache/**',
        '**/.cache/**',
        '**/dist/**',
        '**/dist-taptap/**',
        '**/release/**',
        // 以下为本地素材 / 调研 / 推广工作目录（均不在版本库、不参与应用构建）：
        // xingbu_extract 约 3.8 GB、promo 约 491 MB，Windows 上被其他程序占用的图片会让
        // Vite 的文件监听以 EBUSY 崩溃；只需监视 src / public / index.html 等应用文件。
        '**/xingbu_extract/**',
        '**/Maps/**',
        '**/promo/**',
        '**/docs/research/**',
        '**/docs/taptap-screenshots/**',
      ],
    },
  },
  build: {
    // 关闭小资源内联：打包后 mock/data.json 仍作为独立静态 JSON 输出，
    // 由前端 fetch 异步加载，而不是变成打进 JS 的 data URL
    assetsInlineLimit: 0,
    // TapTap 特调包输出到单独目录，不和 GitHub Pages 用的 dist/ 互相覆盖
    outDir: taptapBuild ? 'dist-taptap' : 'dist',
  },
  test: {
    // store 与编解码都是纯 TS 逻辑，不需要 DOM 环境
    environment: 'node',
    include: ['src/__tests__/**/*.spec.ts'],
  },
  };
});
