/**
 * 星光小站（xbgd.sanha2333.cn）格连商店搜索入口。
 *
 * 入口出现的条件（两个同时成立才渲染）：
 * 1. 这件服饰的获取途径是「格连商店」：source === 'gelianShop'；
 * 2. 当前浏览器可以打开外链：不是 TapTap 宿主，也不是已知会拦截新窗口的内置浏览器。
 *
 * 环境识别依据：
 * - TapTap H5 小游戏 / 宿主 Web 容器会在页面加载阶段注入全局 window.tap（TapTap 官方 H5 适配文档），
 *   这是比 UA 更可靠的信号；TapTap App 内置浏览器里 UA、hostname、referrer 也可能出现 taptap。
 * - 微信、QQ、微博、抖音等 App 的内置 WebView 通常会拦截 target=_blank / window.open，识别到后
 *   同样不渲染入口。普通手机浏览器 / 桌面浏览器不受影响。
 */
import type { ClothingItem } from '../types';

export const XINGGUANG_STATION_ORIGIN = 'https://xbgd.sanha2333.cn';
export const XINGGUANG_STATION_SHOP_PATH = '/trade/shop';

/** 外链开关依赖的宿主环境快照（可注入，方便单元测试） */
export interface ExternalNavEnvironment {
  userAgent: string;
  hostname: string;
  referrer: string;
  /** TapTap H5 宿主注入的全局对象（window.tap）是否存在 */
  hasTapGlobal: boolean;
}

export type ExternalNavRestriction =
  | 'taptap'
  | 'wechat'
  | 'qq'
  | 'weibo'
  | 'douyin'
  | 'alipay'
  | 'dingtalk'
  | 'feishu'
  | 'xiaohongshu'
  | 'baidu'
  | 'kuaishou'
  | 'bilibili';

/** 已知会拦新窗口的内置浏览器 UA 特征（TapTap 另有 window.tap / 域名 / referrer 三条信号） */
const UA_RESTRICTIONS: ReadonlyArray<{ id: ExternalNavRestriction; pattern: RegExp }> = [
  { id: 'taptap', pattern: /taptap/i },
  { id: 'wechat', pattern: /MicroMessenger/i },
  // QQ App 的 UA 里带「 QQ/9.x」；QQ 浏览器（MQQBrowser）本身能开新标签，不在此列
  { id: 'qq', pattern: /(?:^|[\s;])QQ\/\d/i },
  { id: 'weibo', pattern: /\bWeibo/i },
  { id: 'douyin', pattern: /(?:aweme|BytedanceWebview|musical_ly|TikTok)/i },
  { id: 'alipay', pattern: /(?:AlipayClient|AliApp\(AP)/i },
  { id: 'dingtalk', pattern: /DingTalk/i },
  { id: 'feishu', pattern: /(?:Lark\/|Feishu)/i },
  { id: 'xiaohongshu', pattern: /(?:xhs|XiaoHongShu)/i },
  { id: 'baidu', pattern: /baiduboxapp/i },
  { id: 'kuaishou', pattern: /(?:Kwai|Kuaishou)/i },
  { id: 'bilibili', pattern: /(?:BiliApp|bili-app)/i },
];

const TAPTAP_HOST = /(?:^|\.)taptap\.(?:cn|com|io)$/i;
const TAPTAP_TEXT = /taptap\.(?:cn|com|io)/i;

/** 读取当前页面的宿主环境快照（SSR / Node 环境下返回空快照） */
export function readExternalNavEnvironment(): ExternalNavEnvironment {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { userAgent: '', hostname: '', referrer: '', hasTapGlobal: false };
  }
  const host = window as Window & { tap?: unknown };
  return {
    userAgent: navigator.userAgent ?? '',
    hostname: window.location?.hostname ?? '',
    referrer: typeof document === 'undefined' ? '' : (document.referrer ?? ''),
    hasTapGlobal: typeof host.tap !== 'undefined' && host.tap !== null,
  };
}

/**
 * 是否是 TapTap 环境（TapTap H5 宿主 / TapTap App 内置浏览器）。
 * window.tap 是 TapTap 官方约定的 H5 宿主注入对象；UA / 域名 / referrer 作为补充。
 */
export function isTapTapEnvironment(env: ExternalNavEnvironment = readExternalNavEnvironment()): boolean {
  return (
    env.hasTapGlobal ||
    TAPTAP_HOST.test(env.hostname) ||
    TAPTAP_TEXT.test(env.referrer) ||
    /taptap/i.test(env.userAgent)
  );
}

/**
 * 当前环境是否会限制打开外链；返回被识别出的宿主（null 表示可以正常开新窗口）。
 * 不读取任何用户数据，只看 UA / 域名 / referrer / 全局 tap 对象。
 */
export function detectExternalNavRestriction(
  env: ExternalNavEnvironment = readExternalNavEnvironment(),
): ExternalNavRestriction | null {
  if (isTapTapEnvironment(env)) return 'taptap';
  for (const rule of UA_RESTRICTIONS) {
    if (rule.pattern.test(env.userAgent)) return rule.id;
  }
  return null;
}

/** 当前浏览器是否可以打开外部链接（TapTap / 受限内置 WebView 一律隐藏入口） */
export function canOpenExternalLinks(env: ExternalNavEnvironment = readExternalNavEnvironment()): boolean {
  return detectExternalNavRestriction(env) === null;
}

/**
 * 生成星光小站「格连商店」的搜索链接：
 *   https://xbgd.sanha2333.cn/trade/shop?q=<encodeURIComponent(商品名)>
 * 名称是空串时返回 null。
 */
export function xingguangStationSearchUrl(itemName: string): string | null {
  const keyword = itemName.trim();
  if (keyword === '') return null;
  return `${XINGGUANG_STATION_ORIGIN}${XINGGUANG_STATION_SHOP_PATH}?q=${encodeURIComponent(keyword)}`;
}

/** 这件服饰的获取途径是不是格连商店（只有它们才配「去星光小站搜」入口） */
export function isGelianShopSource(item: { source?: ClothingItem['source'] | null }): boolean {
  return item.source === 'gelianShop';
}

/**
 * 某个条目的星光小站搜索链接；不满足条件（非格连商店 / 当前环境不能开外链 / 名称为空）返回 null。
 * 返回 null 时，调用方不应该渲染入口按钮。
 */
export function xingguangStationLinkFor(
  item: { name?: string; source?: ClothingItem['source'] | null },
  env: ExternalNavEnvironment = readExternalNavEnvironment(),
): string | null {
  if (!isGelianShopSource(item)) return null;
  if (!canOpenExternalLinks(env)) return null;
  return xingguangStationSearchUrl(item.name ?? '');
}
