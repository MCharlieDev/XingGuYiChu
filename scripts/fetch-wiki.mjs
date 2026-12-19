#!/usr/bin/env node
/**
 * 抓取星布谷地 bwiki 的「服饰筛选」与「服饰套装」两个原始页面，存到 .cache/wiki/。
 * 之后的 scripts/build-data.mjs 会离线解析这两份 HTML，生成 src/data/wardrobe.json。
 *
 * 用法：
 *   node scripts/fetch-wiki.mjs            # 缓存已存在且够大就跳过
 *   node scripts/fetch-wiki.mjs --force    # 强制重新抓取
 *
 * bwiki 在国内网络下可能需要代理；Node 24 可这样运行：
 *   NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:7897 node scripts/fetch-wiki.mjs --force
 *
 * 注意：bwiki 前面有 EdgeOne WAF，短时间高频请求明细页会被拦截；这里只抓两个列表页，
 * 每次运行最多两次请求，被拦截时保留旧缓存并报错退出。
 */
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_DIR = resolve(ROOT, '.cache/wiki');
const WIKI_BASE = 'https://wiki.biligame.com/xbgd/';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MIN_HTML_SIZE = 200_000;

/** 要缓存的列表页：文件名 -> wiki 页面名（也是筛选表的标记，用于确认拿到的不是 WAF 拦截页） */
const PAGES = [
  { file: 'clothing.html', page: '服饰筛选', marker: 'xbgd-ftable' },
  { file: 'suits.html', page: '服饰套装', marker: 'divsort' },
];

const force = process.argv.includes('--force');

async function cachedOk(target) {
  try {
    const info = await stat(target);
    return info.size >= MIN_HTML_SIZE;
  } catch {
    return false;
  }
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });
  for (const { file, page, marker } of PAGES) {
    const target = resolve(CACHE_DIR, file);
    if (!force && (await cachedOk(target))) {
      const info = await stat(target);
      console.log(`[skip] ${file} 已缓存（${info.size} 字节）；加 --force 可重新抓取`);
      continue;
    }
    const url = WIKI_BASE + encodeURIComponent(page);
    console.log(`[fetch] ${page} …`);
    let res;
    try {
      res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'zh-CN,zh;q=0.9' },
      });
    } catch (error) {
      console.error(`抓取失败（网络 / 代理问题）：${error instanceof Error ? error.message : error}`);
      console.error('可尝试：NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:7897 node scripts/fetch-wiki.mjs --force');
      process.exitCode = 1;
      continue;
    }
    if (!res.ok) {
      console.error(`抓取 ${page} 失败：HTTP ${res.status}`);
      process.exitCode = 1;
      continue;
    }
    const html = await res.text();
    // WAF 拦截页只有几 KB，正常列表页有一两百 KB 以上，并带筛选表格标记
    if (html.length < MIN_HTML_SIZE || !html.includes(marker)) {
      console.error(
        `抓取 ${page} 返回的内容不像正常列表页（${html.length} 字符，缺少 "${marker}"），可能被 WAF 拦截；旧缓存未改动。`,
      );
      process.exitCode = 1;
      continue;
    }
    await writeFile(target, html, 'utf8');
    console.log(`  -> ${file}（${html.length} 字符）`);
  }
}

await main();
