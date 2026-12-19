#!/usr/bin/env node
/**
 * 星谷衣橱 · bwiki 数据构建脚本
 *
 * 输入：.cache/wiki/clothing.html（服饰筛选页）与 .cache/wiki/suits.html（服饰套装页）—— 由 scripts/fetch-wiki.mjs 抓取。
 * 输出：src/data/wardrobe.json（服饰 + 妆发 + 固定色盘 + 套装组件 + bwiki 附带资料）。
 *
 * 用法：node scripts/build-data.mjs
 *
 * 解析规则全部是「白名单映射」：遇到 map 里没有的颜色 / 材质 / 风格 / 部位会直接抛错并打印原值，
 * 宁可构建失败也不悄悄丢弃数据。bwiki 原始取值保留在 ItemMeta.subCategory / sourceText / items 里方便对照。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_DIR = resolve(ROOT, '.cache/wiki');
const MOCK_DATA = resolve(ROOT, 'src/mock/data.json');
const OUTPUT = resolve(ROOT, 'src/data/wardrobe.json');

// ---------------------------------------------------------------------------
// bwiki 中文词表 -> 前端英文枚举
// ---------------------------------------------------------------------------

/** bwiki 大类（param1）-> 前端 category / 妆发 kind；工具类（param1=工具）跳过 */
const CATEGORY_MAP = {
  连体装: 'onepiece',
  上装: 'top',
  下装: 'bottom',
  袜子: 'socks',
  鞋子: 'shoes',
  饰品: 'accessory',
};
const MAKEUP_CATEGORY_MAP = {
  头发: 'hair',
  眉毛: 'brow',
  眼睛: 'eye',
};

/** 饰品细部位（param9）-> accessorySlot：bwiki 原表把「手套」和「手持物」都列在「手持配饰」下 */
const ACCESSORY_SLOT_MAP_BY_SLOT = {
  头部饰品: 'head',
  面部饰品: 'face',
  耳部饰品: 'ear',
  手持配饰: 'held',
  背部饰品: 'back',
};
/** 先按 param2 子类细分：手套类单独归到 hand（手饰），其余再按 param9 判断 */
const ACCESSORY_SLOT_MAP_BY_SUB = {
  帽子: 'head',
  头饰: 'head',
  头盔: 'head',
  眼饰: 'face',
  嘴鼻部饰品: 'face',
  手套: 'hand',
};
/** param9 为空的饰品如果 param2 也判断不了：多半是手持物或未标注的饰品，归到「手持物」并在构建日志里提示 */
const FALLBACK_ACCESSORY_SLOT = 'held';

const COLOR_MAP = {
  白: 'white',
  黑: 'black',
  灰: 'grey',
  棕: 'brown',
  红: 'red',
  粉: 'pink',
  橙: 'orange',
  黄: 'yellow',
  绿: 'green',
  青: 'cyan',
  蓝: 'blue',
  紫: 'purple',
  银: 'silver',
  金: 'gold',
  彩: 'multi',
};

const MATERIAL_MAP = {
  布艺: 'fabric',
  牛仔布: 'denim',
  毛绒: 'plush',
  丝绸: 'silk',
  金属: 'metal',
  皮革: 'leather',
  毛线: 'knit',
  橡胶: 'rubber',
  塑料: 'plastic',
  藤草: 'rattan',
  纸制: 'paper',
};

const STYLE_MAP = {
  趣味: 'fun',
  青春: 'youthful',
  浪漫: 'romantic',
  帅气: 'handsome',
  职业: 'professional',
  古典: 'classic',
  运动: 'sporty',
  艺术: 'artistic',
};

const SIZE_ORDER = { S: 0, M: 1, L: 2 };

/** 获取途径原文 -> 归类枚举；精确原文仍写入 sourceText */
const SOURCE_RULES = [
  [/络米电视购/, 'tvShop'],
  [/格连商店/, 'gelianShop'],
  [/星海唤舟/, 'gacha'],
  [/奇物商城/, 'curioShop'],
  [/星空街市/, 'starMarket'],
  [/万礼馆/, 'wanliHouse'],
  [/初始解锁/, 'starter'],
  [/友邻|亲密度|生日事件/, 'friendship'],
  [/活动|好星友|一封信|星礼节/, 'event'],
  [/任务|备忘|配送能力|特别玩法|万象收藏|星铃兑换/, 'quest'],
];

/** 各部位在图鉴 / 衣橱里的稳定 ID 前缀 */
const ID_PREFIX = {
  suit: 'suit',
  onepiece: 'onepiece',
  top: 'top',
  bottom: 'bottom',
  socks: 'socks',
  shoes: 'shoes',
  'accessory:head': 'acc-head',
  'accessory:face': 'acc-face',
  'accessory:ear': 'acc-ear',
  'accessory:back': 'acc-back',
  'accessory:hand': 'acc-hand',
  'accessory:held': 'acc-held',
  hair: 'hair',
  brow: 'brow',
  eye: 'eye',
};

// ---------------------------------------------------------------------------
// HTML 小工具
// ---------------------------------------------------------------------------

function decodeEntities(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, '&');
}

/** 把 <tr ...> 开始标签里的属性读成对象（值已 decode） */
function readAttrs(openTag) {
  const attrs = {};
  for (const match of openTag.matchAll(/([a-zA-Z0-9-]+)="([^"]*)"/g)) {
    attrs[match[1]] = decodeEntities(match[2]);
  }
  return attrs;
}

/** 取出筛选表里所有的 <tr class="divsort"> 行 */
function extractRows(html) {
  return html.match(/<tr class="divsort[^"]*"[^>]*>[\s\S]*?<\/tr>/g) ?? [];
}

/** 把 bwiki 的颜色 / 材质 / 风格中文词（可能是逗号分隔的多值）转成英文码数组 */
function splitValues(raw) {
  return String(raw ?? '')
    .split(/[,，]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function mapValues(raw, map, what) {
  return splitValues(raw).map((word) => {
    const mapped = map[word];
    if (mapped === undefined) {
      throw new Error(`${what}出现未映射的原值「${word}」（来自「${raw}」），请先在 scripts/build-data.mjs 的白名单里补上`);
    }
    return mapped;
  });
}

function mapColors(raw) {
  return splitValues(raw).map((word) => {
    // bwiki 里颜色可能是「绿色」或简写「绿」
    const key = word.replace(/色$/, '');
    const mapped = COLOR_MAP[key];
    if (mapped === undefined) {
      throw new Error(`颜色出现未映射的原值「${word}」（来自「${raw}」）`);
    }
    return mapped;
  });
}

function classifySource(text) {
  const raw = String(text ?? '').trim();
  if (!raw) return 'other';
  for (const [pattern, channel] of SOURCE_RULES) {
    if (pattern.test(raw)) return channel;
  }
  return 'other';
}

/** bwiki 缩略图 URL：把 96px 缩略换成 192px，显示更清晰（服饰筛选页的 192px 规格实测可用） */
function thumb192(url) {
  return url.replace(/\/(96|220)px-/, '/192px-');
}

/**
 * 首屏混搭：按大类轮流取一件（套装 → 连体衣 → 上装 → 下装 → 袜子 → 鞋子 → 饰品各槽位），
 * 这样第一屏 48 张卡片里会同时出现各个品类，而不是一整屏都是套装。
 */
function interleaveByCategory(list) {
  const keyOf = (item) => (item.category === 'accessory' ? `accessory:${item.accessorySlot}` : item.category);
  const groupOrder = ['suit', 'onepiece', 'top', 'bottom', 'socks', 'shoes', 'accessory:head', 'accessory:face', 'accessory:ear', 'accessory:back', 'accessory:hand', 'accessory:held'];
  const buckets = new Map(groupOrder.map((key) => [key, []]));
  for (const item of list) {
    const key = keyOf(item);
    if (!buckets.has(key)) {
      buckets.set(key, []);
      groupOrder.push(key);
    }
    buckets.get(key).push(item);
  }
  const result = [];
  let added = true;
  while (added) {
    added = false;
    for (const key of groupOrder) {
      const bucket = buckets.get(key);
      if (bucket !== undefined && bucket.length > 0) {
        result.push(bucket.shift());
        added = true;
      }
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// 解析
// ---------------------------------------------------------------------------

async function main() {
  const clothingHtml = await readFile(resolve(CACHE_DIR, 'clothing.html'), 'utf8');
  const suitsHtml = await readFile(resolve(CACHE_DIR, 'suits.html'), 'utf8');
  const mock = JSON.parse(await readFile(MOCK_DATA, 'utf8'));
  /** 固定色盘沿用 mock 里的 V1 占位（bwiki 色号页暂被 WAF 拦截，拿到后再替换这一块即可） */
  const colors = mock.colors;

  // ---- 1) 套装（提供 套装条目 + 服饰 → 所属套组 / 组件清单） -----------------
  const suitRows = extractRows(suitsHtml);
  const componentToSuit = new Map();
  const suits = [];
  const suitCounters = {};
  for (const row of suitRows) {
    const openTagEnd = row.indexOf('>') + 1;
    const attrs = readAttrs(row.slice(0, openTagEnd));
    const cells = row.split('</td>');
    const componentsCell = cells[1] ?? '';
    const components = [...componentsCell.matchAll(/<a [^>]*title="([^"]+)"/g)].map((m) => decodeEntities(m[1]));
    for (const component of components) {
      if (!componentToSuit.has(component)) componentToSuit.set(component, attrs['data-name']);
    }
    const imgMatch = row.match(/<img[^>]+src="([^"]+)"/);
    const index = (suitCounters.suit = (suitCounters.suit ?? 0) + 1);
    const activity = attrs['data-param6']?.trim() ?? '';
    const sourceText = attrs['data-param5']?.trim() ?? '';
    suits.push({
      id: `${ID_PREFIX.suit}-${String(index).padStart(3, '0')}`,
      name: attrs['data-name'],
      // 套装页的缩略图只有 220px 规格：换成 192px 会 404（实测），所以保留原图地址
      image: imgMatch ? decodeEntities(imgMatch[1]) : undefined,
      category: 'suit',
      colors: mapColors(attrs['data-param3']),
      materials: mapValues(attrs['data-param4'], MATERIAL_MAP, '套装材质'),
      styles: mapValues(attrs['data-param2'], STYLE_MAP, '套装风格'),
      availableSizes: [],
      source: classifySource(sourceText),
      sourceText: sourceText || undefined,
      rarity: Number(attrs['data-param1']) || undefined,
      limited: activity.length > 0 || /活动|礼|一封信|星海唤舟/.test(sourceText),
      activity: activity || undefined,
      components,
    });
  }

  // ---- 2) 服饰筛选页：服饰 + 妆发 ---------------------------------------------
  const clothingRows = extractRows(clothingHtml);
  const clothing = [];
  const makeup = { hair: [], brow: [], eye: [] };
  const counters = {};
  const skipped = { tool: 0, other: 0 };
  const sourceTexts = new Map();
  const fallbackSlotNames = [];

  for (const row of clothingRows) {
    const openTagEnd = row.indexOf('>') + 1;
    const attrs = readAttrs(row.slice(0, openTagEnd));
    const name = attrs['data-name'];
    const bigCategory = attrs['data-param1'];
    const param2 = attrs['data-param2']?.trim() ?? '';
    const rarity = Number(attrs['data-param3']) || undefined;
    const sourceText = attrs['data-param7']?.trim() ?? '';
    const param8 = attrs['data-param8']?.trim() ?? '';
    const param9 = attrs['data-param9']?.trim() ?? '';
    const param10 = attrs['data-param10']?.trim() ?? '';
    const activity = attrs['data-param11']?.trim() ?? '';
    const limited = attrs['data-param12'] === '限时';

    if (bigCategory === '工具') {
      skipped.tool += 1;
      continue;
    }

    const kind = MAKEUP_CATEGORY_MAP[bigCategory];
    if (kind !== undefined) {
      // 妆发：去掉「发型：」「瞳型：」「眉型：」前缀，界面里按类别分组已经能看出来
      const displayName = name.replace(/^(发型|瞳型|眉型)[：:]\s*/, '');
      const index = (counters[kind] = (counters[kind] ?? 0) + 1);
      const imgMatch = row.match(/<img[^>]+src="([^"]+)"/);
      makeup[kind].push({
        id: `${ID_PREFIX[kind]}-${String(index).padStart(3, '0')}`,
        name: displayName,
        image: imgMatch ? thumb192(decodeEntities(imgMatch[1])) : undefined,
        kind,
        availableColorIds: colors[kind].map((swatch) => swatch.id),
        rarity,
        source: classifySource(sourceText),
        sourceText: sourceText || undefined,
        limited,
        activity: activity || undefined,
        relatedNeighbors: splitValues(param8),
      });
      continue;
    }

    const category = CATEGORY_MAP[bigCategory];
    if (category === undefined) {
      skipped.other += 1;
      console.warn(`[warn] 跳过未知大类的行：${name}（param1=${bigCategory}）`);
      continue;
    }

    let slotKey = category;
    let accessorySlot;
    if (category === 'accessory') {
      // 先看子类（手套 → 手饰），再看 bwiki 的佩戴部位（手持配饰 → 手持物）
      accessorySlot = ACCESSORY_SLOT_MAP_BY_SUB[param2] ?? ACCESSORY_SLOT_MAP_BY_SLOT[param9];
      if (accessorySlot === undefined) {
        accessorySlot = FALLBACK_ACCESSORY_SLOT;
        fallbackSlotNames.push(`${name}（param9=${param9 || '空'}，param2=${param2 || '空'}）`);
      }
      slotKey = `accessory:${accessorySlot}`;
    }

    const sizes = splitValues(param10)
      .map((size) => {
        if (SIZE_ORDER[size] === undefined) {
          throw new Error(`服饰「${name}」的尺码出现未知值「${size}」（param10=${param10}）`);
        }
        return size;
      })
      .sort((a, b) => SIZE_ORDER[a] - SIZE_ORDER[b]);

    const index = (counters[slotKey] = (counters[slotKey] ?? 0) + 1);
    const imgMatch = row.match(/<img[^>]+src="([^"]+)"/);
    const setName = componentToSuit.get(name);
    const entry = {
      id: `${ID_PREFIX[slotKey]}-${String(index).padStart(3, '0')}`,
      name,
      image: imgMatch ? thumb192(decodeEntities(imgMatch[1])) : undefined,
      category,
      ...(category === 'accessory' ? { accessorySlot } : {}),
      colors: mapColors(attrs['data-param4']),
      materials: mapValues(attrs['data-param5'], MATERIAL_MAP, '服饰材质'),
      styles: mapValues(attrs['data-param6'], STYLE_MAP, '服饰风格'),
      availableSizes: sizes,
      source: classifySource(sourceText),
      sourceText: sourceText || undefined,
      rarity,
      subCategory: param2 || undefined,
      limited,
      activity: activity || undefined,
      relatedNeighbors: splitValues(param8),
      setName: setName || undefined,
    };
    // 去掉值为 undefined 的可选字段，输出 JSON 更干净
    for (const key of Object.keys(entry)) {
      if (entry[key] === undefined) delete entry[key];
    }
    clothing.push(entry);
    sourceTexts.set(sourceText, classifySource(sourceText));
  }

  // 套装条目的可选字段清理
  for (const suit of suits) {
    for (const key of Object.keys(suit)) {
      if (suit[key] === undefined) delete suit[key];
    }
  }

  // ---- 3) 汇总输出 -----------------------------------------------------------
  const data = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString().slice(0, 10),
    source: {
      site: 'https://wiki.biligame.com/xbgd/',
      pages: ['服饰筛选', '服饰套装'],
      note: '由 scripts/build-data.mjs 从 bwiki 列表页生成；颜色 / 材质 / 风格 / 获取途径为原表词条，色盘为 V1 占位。',
    },
    colors,
    clothing: interleaveByCategory([...suits, ...clothing]),
    makeup,
  };

  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(data)}\n`, 'utf8');

  // ---- 4) 构建报告 -----------------------------------------------------------
  const countByCategory = {};
  for (const item of data.clothing) countByCategory[item.category] = (countByCategory[item.category] ?? 0) + 1;
  const accessoryBySlot = {};
  for (const item of data.clothing) {
    if (item.category === 'accessory') accessoryBySlot[`accessory:${item.accessorySlot}`] = (accessoryBySlot[`accessory:${item.accessorySlot}`] ?? 0) + 1;
  }
  console.log('=== 星谷衣橱 · bwiki 数据构建完成 ===');
  console.log(`输出：${OUTPUT}`);
  console.log(`服饰筛选页行数：${clothingRows.length}（跳过工具 ${skipped.tool}，未知 ${skipped.other}）`);
  console.log(`服饰：${data.clothing.length}（含套装 ${suits.length}）`);
  console.log('  按大类：', JSON.stringify(countByCategory));
  console.log('  饰品按槽位：', JSON.stringify(accessoryBySlot));
  console.log(`妆发：头发 ${makeup.hair.length} / 眉毛 ${makeup.brow.length} / 眼睛 ${makeup.eye.length}`);
  console.log(`套装组件匹配到套组的服饰数：${clothing.filter((item) => item.setName).length}`);
  const noSizes = clothing.filter((item) => item.availableSizes.length === 0).length;
  console.log(`无尺码标注的服饰：${noSizes}；无材质标注：${clothing.filter((item) => item.materials.length === 0).map((item) => item.name).join('、') || '无'}`);
  const unmappedSources = [...sourceTexts].filter(([, channel]) => channel === 'other' && sourceTexts.get('') === undefined);
  console.log('归类为 other 的获取途径：', [...sourceTexts].filter(([text, channel]) => text && channel === 'other').map(([text]) => text).join(' | ') || '无');
  if (fallbackSlotNames.length > 0) console.log(`按兜底槽位 held 归类的饰品（${fallbackSlotNames.length}）：${fallbackSlotNames.slice(0, 12).join('；')}${fallbackSlotNames.length > 12 ? ' …' : ''}`);
}

await main();
