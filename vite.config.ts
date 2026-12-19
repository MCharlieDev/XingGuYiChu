import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    watch: {
      // 补丁工具会在被改文件旁生成隐藏的 *.tmpdir 临时目录，开发服务器不必监听它们，
      // 否则 Windows 上可能因 EBUSY 让文件监听直接退出；截图脚本 / npm 缓存 / 构建产物同理忽略
      ignored: [
        '**/.*.tmpdir/**',
        '**/*.tmpdir/**',
        '**/.research/**',
        '**/.npm-cache/**',
        '**/dist/**',
      ],
    },
  },
  build: {
    // 关闭小资源内联：打包后 mock/data.json 仍作为独立静态 JSON 输出，
    // 由前端 fetch 异步加载，而不是变成打进 JS 的 data URL
    assetsInlineLimit: 0,
  },
  test: {
    // store 与编解码都是纯 TS 逻辑，不需要 DOM 环境
    environment: 'node',
    include: ['src/__tests__/**/*.spec.ts'],
  },
});
