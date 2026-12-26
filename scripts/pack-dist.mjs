#!/usr/bin/env node
/**
 * 发布打包：只把「构建产物 dist/」打成 zip，zip 根目录直接是 index.html + assets/（TapTap 等平台的上传要求）。
 *
 * 注意：不要直接打包仓库根目录 —— 仓库根的 index.html 是 Vite 开发入口，引用的是 /src/main.ts，
 * 被平台当作静态站点入口时会白屏并报「资源加载失败：…/src/main.ts」。
 *
 * 用法：
 *   npm run build
 *   npm run pack:dist                          → release/xinggu-yichu-<version>.zip
 *   npm run pack:dist -- --out release/xinggu-yichu-<version>-debug.zip
 *   npm run build:taptap && npm run pack:taptap → release/xinggu-yichu-<version>-taptap.zip（星光小站入口整体不进入产物）
 */
import { zipSync } from 'fflate';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (name) => {
  const idx = args.indexOf(name);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : null;
};
const distName = argValue('--dist') ?? 'dist';
const distDir = resolve(root, distName);

if (!existsSync(join(distDir, 'index.html'))) {
  console.error(`✗ 找不到 ${distName}/index.html：请先执行对应的构建命令。`);
  process.exit(1);
}

const outIdx = args.indexOf('--out');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const flavor = distName === 'dist-taptap' ? '-taptap' : '';
const defaultOut = join(root, 'release', `xinggu-yichu-v${pkg.version}${flavor}.zip`);
const outFile = resolve(root, outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1] : defaultOut);

/** 递归收集 dist 下的文件，压缩包内路径相对 dist 根目录 */
const files = {};
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      const rel = relative(distDir, full).split(sep).join('/');
      files[rel] = new Uint8Array(readFileSync(full));
    }
  }
})(distDir);

// 安全阀：如果 dist/index.html 里还引用着 Vite 开发入口 /src/main.ts，说明这不是构建产物，拒绝打包
const indexHtml = new TextDecoder('utf-8').decode(files['index.html']);
if (indexHtml.includes('/src/main.ts')) {
  console.error('✗ dist/index.html 还在引用 /src/main.ts，这不是有效构建产物。');
  process.exit(1);
}
if (!files['index.html'] || !Object.keys(files).some((p) => p.startsWith('assets/'))) {
  console.error('✗ dist/ 内容不像完整的构建产物（缺 index.html 或 assets/）。');
  process.exit(1);
}

const zipped = zipSync(files, { level: 9 });
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, zipped);

const names = Object.keys(files);
console.log(`✓ ${relative(root, outFile)}`);
console.log(`  ${names.length} 个文件 · ${(zipped.length / 1024).toFixed(1)} KB · ${(statSync(outFile).size / 1024).toFixed(1)} KB 磁盘占用`);
console.log('  压缩包根目录：index.html, assets/, manifest.webmanifest, sw.js, …（只含 dist 构建产物，无源码）');
