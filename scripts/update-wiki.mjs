#!/usr/bin/env node
/**
 * 星谷衣橱 · bwiki 数据快速更新（MediaWiki API）
 *
 * 不再直接抓取两个列表页的整页 HTML，而是调用星布谷地 bwiki 的 MediaWiki API：
 *   api.php?action=parse&page=服饰筛选&prop=text&format=json&formatversion=2
 * 拿回已经渲染好的列表 HTML（与页面表格完全一致，含 bwiki 的 SMW #ask 结果、图片地址、data-param 词条），
 * 校验行数后写入 .cache/wiki/ 缓存，再调用 scripts/build-data.mjs 生成 src/data/wardrobe.json。
 *
 * 用法：
 *   npm run data:update                 # 抓取 → 校验 → 写缓存 → 重新构建
 *   npm run data:update -- --check      # 只抓取并校验，不写缓存、不构建
 *   npm run data:update -- --no-build   # 只更新缓存，不重新生成 wardrobe.json
 *
 * 环境变量：
 *   BWIKI_DELAY_MS       两次 API 调用之间的间隔（默认 2000ms；bwiki 有 EdgeOne WAF，别设太小）
 *   BWIKI_MAX_ATTEMPTS   单个页面的最大尝试次数（默认 4，失败后按 2 倍退避重试）
 *   BWIKI_API_URL        覆盖 API 地址（默认 https://wiki.biligame.com/xbgd/api.php）
 *   HTTPS_PROXY / NODE_USE_ENV_PROXY  网络需要代理时使用（与 fetch-wiki.mjs 相同）
 *
 * 安全策略：
 *   - 只要任一页返回内容不像正常列表页（缺标记 / 行数不足），就报错退出，旧缓存和旧数据不会被破坏；
 *   - 只有生成的 wardrobe.json 除 generatedAt 外完全一致时，保留旧 generatedAt（不产生无意义的 git diff）；
 *   - 老脚本 scripts/fetch-wiki.mjs 仍然保留，作为抓整页 HTML 的备用方式。
 */
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_DIR = resolve(ROOT, '.cache/wiki');
const DATA_FILE = resolve(ROOT, 'src/data/wardrobe.json');
const API_URL = process.env.BWIKI_API_URL ?? 'https://wiki.biligame.com/xbgd/api.php';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** 要请求的两个页面：minRows 是正常内容应至少包含的 divsort 行数（低于它视为被 WAF 拦截 / 站点改版） */
const PAGES = [
  { key: 'clothing', title: '服饰筛选', file: 'clothing.html', minRows: 600 },
  { key: 'suits', title: '服饰套装', file: 'suits.html', minRows: 30 },
];

/** 与 scripts/build-data.mjs 中的 extractRows 保持一致 */
const ROW_RE = /<tr class="divsort[^"]*"[^>]*>[\s\S]*?<\/tr>/g;
const TABLE_MARKER = 'xbgd-ftable';

const argv = new Set(process.argv.slice(2));
const checkOnly = argv.has('--check');
const skipBuild = argv.has('--no-build');
const delayMs = Math.max(0, Number(process.env.BWIKI_DELAY_MS ?? 2000));
const maxAttempts = Math.max(1, Number(process.env.BWIKI_MAX_ATTEMPTS ?? 4));

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function apiUrl(title) {
  const url = new URL(API_URL);
  url.search = new URLSearchParams({
    action: 'parse',
    page: title,
    prop: 'text',
    format: 'json',
    formatversion: '2',
    disablelimitreport: '1',
  }).toString();
  return url;
}

/** 调用 MediaWiki API 取页面渲染 HTML；被 WAF 拦截 / 网络错误时按指数退避重试 */
async function fetchPageText(page) {
  let lastError = '';
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetch(apiUrl(page.title), {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept-Language': 'zh-CN,zh;q=0.9',
          Accept: 'application/json',
        },
      });
      const raw = await res.text();
      let json = null;
      try {
        json = JSON.parse(raw);
      } catch {
        // WAF 拦截页、网关错误页等不是 JSON，下面按错误处理
      }
      if (res.ok && json?.parse?.text) return json.parse.text;
      if (json?.error?.info) {
        lastError = `${json.error.code ?? 'API_ERROR'}: ${json.error.info}`;
      } else {
        lastError = `HTTP ${res.status}（非 JSON 响应，可能是 bwiki EdgeOne WAF）`;
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    if (attempt < maxAttempts) {
      const wait = Math.min(60_000, Math.max(1000, delayMs) * 2 ** attempt);
      console.warn(`  [retry] ${page.title} 第 ${attempt} 次失败（${lastError}），${Math.round(wait / 1000)}s 后重试 …`);
      await sleep(wait);
    }
  }
  throw new Error(`${page.title} 抓取失败：${lastError}`);
}

/** 把数据文件压成便于比较的「key -> JSON字符串」映射，并返回条目统计 */
function flatten(data) {
  const map = new Map();
  for (const item of data.clothing) map.set(`服饰:${item.category}:${item.name}`, item);
  for (const kind of ['hair', 'brow', 'eye']) {
    for (const item of data.makeup?.[kind] ?? []) map.set(`妆发:${kind}:${item.name}`, item);
  }
  return map;
}

function countMakeup(data) {
  return ['hair', 'brow', 'eye'].reduce((sum, kind) => sum + (data.makeup?.[kind]?.length ?? 0), 0);
}

function previewList(names, limit = 12) {
  if (names.length === 0) return '无';
  return names.slice(0, limit).join('、') + (names.length > limit ? ` …（共 ${names.length} 个）` : '');
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });
  console.log(`[api] ${API_URL}`);

  const fetched = [];
  for (const page of PAGES) {
    process.stdout.write(`[api] ${page.title} … `);
    const text = await fetchPageText(page);
    const rows = (text.match(ROW_RE) ?? []).length;
    const hasMarker = text.includes(TABLE_MARKER);
    if (rows < page.minRows || !hasMarker) {
      throw new Error(
        `${page.title} 返回内容校验失败（divsort 行 ${rows}，标记 ${TABLE_MARKER}=${hasMarker}），可能被 WAF 拦截或站点改版；旧缓存与旧数据未改动。`,
      );
    }
    console.log(`OK（${rows} 行 / ${text.length.toLocaleString()} 字符）`);
    fetched.push({ page, text });
    if (page !== PAGES[PAGES.length - 1] && delayMs > 0) await sleep(delayMs);
  }

  if (checkOnly) {
    console.log('[check] 两页均通过校验；--check 模式不写缓存、不重新构建。');
    return;
  }

  for (const { page, text } of fetched) {
    const target = resolve(CACHE_DIR, page.file);
    const temp = `${target}.tmp`;
    await writeFile(temp, text, 'utf8');
    await rename(temp, target);
  }
  console.log('[cache] 已写入 .cache/wiki/clothing.html 与 .cache/wiki/suits.html');

  if (skipBuild) {
    console.log('[skip] --no-build：未重新生成 src/data/wardrobe.json');
    return;
  }

  const oldText = await readFile(DATA_FILE, 'utf8').catch(() => null);
  let oldData = null;
  try {
    oldData = oldText ? JSON.parse(oldText) : null;
  } catch {
    oldData = null;
  }

  execFileSync(process.execPath, [resolve(ROOT, 'scripts/build-data.mjs')], { cwd: ROOT, stdio: 'inherit' });

  const newText = await readFile(DATA_FILE, 'utf8');
  const newData = JSON.parse(newText);
  const newTotal = newData.clothing.length + countMakeup(newData);

  if (oldData) {
    const { generatedAt: oldAt, ...oldRest } = oldData;
    const { generatedAt: newAt, ...newRest } = newData;
    if (JSON.stringify(oldRest) === JSON.stringify(newRest)) {
      // 内容一致：把 generatedAt 换回旧值，避免每次检查都产生一个只有日期的 diff
      await writeFile(DATA_FILE, oldText, 'utf8');
      console.log(`[same] 数据与已有版本一致（${newTotal} 条）；保留旧 generatedAt（${oldAt}），未产生 diff。`);
      return;
    }

    const oldMap = flatten(oldData);
    const newMap = flatten(newData);
    const added = [...newMap.keys()].filter((key) => !oldMap.has(key)).map((key) => newMap.get(key).name);
    const removed = [...oldMap.keys()].filter((key) => !newMap.has(key)).map((key) => oldMap.get(key).name);
    const changed = [...newMap.keys()].filter(
      (key) => oldMap.has(key) && JSON.stringify(oldMap.get(key)) !== JSON.stringify(newMap.get(key)),
    ).map((key) => newMap.get(key).name);

    console.log(`[changed] 数据已更新（${oldData.generatedAt ?? '?'} → ${newAt ?? '?'}，共 ${newTotal} 条）`);
    console.log(`  新增 ${added.length} 条：${previewList(added)}`);
    console.log(`  移除 ${removed.length} 条：${previewList(removed)}`);
    console.log(`  字段有变化 ${changed.length} 条：${previewList(changed)}`);
  }

  console.log(`[done] 已更新 src/data/wardrobe.json（generatedAt ${newData.generatedAt}）`);
}

try {
  await main();
} catch (error) {
  console.error(`[error] ${error instanceof Error ? error.message : error}`);
  console.error('如为网络 / 代理问题，可尝试：NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:7897 npm run data:update');
  process.exitCode = 1;
}
