import { describe, expect, it } from 'vitest';
import {
  XINGGUANG_STATION_ORIGIN,
  XINGGUANG_STATION_SHOP_PATH,
  canOpenExternalLinks,
  detectExternalNavRestriction,
  isGelianShopSource,
  isTapTapEnvironment,
  readExternalNavEnvironment,
  xingguangStationLinkFor,
  xingguangStationSearchUrl,
  type ExternalNavEnvironment,
} from '../lib/xingguangStation';

/** 普通桌面 Chrome：可以正常打开新标签 */
function desktopEnv(overrides: Partial<ExternalNavEnvironment> = {}): ExternalNavEnvironment {
  return {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    hostname: 'mcharliedev.github.io',
    referrer: '',
    hasTapGlobal: false,
    ...overrides,
  };
}

describe('星光小站搜索链接', () => {
  it('用格连商店搜索页 + q 参数，并做 URL 编码', () => {
    expect(xingguangStationSearchUrl('优雅春日伞裙')).toBe(
      `${XINGGUANG_STATION_ORIGIN}${XINGGUANG_STATION_SHOP_PATH}?q=${encodeURIComponent('优雅春日伞裙')}`,
    );
    expect(xingguangStationSearchUrl('优雅春日伞裙')).toContain(
      'https://xbgd.sanha2333.cn/trade/shop?q=%E4%BC%98%E9%9B%85%E6%98%A5%E6%97%A5%E4%BC%9E%E8%A3%99',
    );
  });

  it('名称前后空白会去掉，特殊字符不会破坏查询串', () => {
    expect(xingguangStationSearchUrl('  学院 绿衬衣  ')).toBe(
      `https://xbgd.sanha2333.cn/trade/shop?q=${encodeURIComponent('学院 绿衬衣')}`,
    );
    const url = xingguangStationSearchUrl('A&B?C#D/一');
    expect(url).not.toBeNull();
    const query = new URL(url as string).searchParams.get('q');
    expect(query).toBe('A&B?C#D/一');
  });

  it('名称为空或全是空白时没有链接', () => {
    expect(xingguangStationSearchUrl('')).toBeNull();
    expect(xingguangStationSearchUrl('   ')).toBeNull();
  });
});

describe('格连商店来源判定', () => {
  it('只有 source === gelianShop 才放行', () => {
    expect(isGelianShopSource({ source: 'gelianShop' })).toBe(true);
    expect(isGelianShopSource({ source: 'gacha' })).toBe(false);
    expect(isGelianShopSource({ source: 'tvShop' })).toBe(false);
    expect(isGelianShopSource({ source: 'quest' })).toBe(false);
    expect(isGelianShopSource({ source: undefined })).toBe(false);
  });

  it('普通桌面浏览器里：格连商店条目生成链接，其它来源没有', () => {
    const env = desktopEnv();
    expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, env)).toBe(
      `https://xbgd.sanha2333.cn/trade/shop?q=${encodeURIComponent('优雅蓝色风衣')}`,
    );
    expect(xingguangStationLinkFor({ name: '一起出发上衣', source: 'event' }, env)).toBeNull();
    expect(xingguangStationLinkFor({ name: '无来源服饰', source: undefined }, env)).toBeNull();
    // 妆发没有 source 字段，天然不出现
    expect(xingguangStationLinkFor({ name: '不羁短发' }, env)).toBeNull();
  });

  it('普通手机浏览器 / iOS Safari 不误伤', () => {
    const androidChrome = desktopEnv({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; 23013RK75C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    });
    const iosSafari = desktopEnv({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    });
    expect(canOpenExternalLinks(androidChrome)).toBe(true);
    expect(canOpenExternalLinks(iosSafari)).toBe(true);
    expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, androidChrome)).not.toBeNull();
    expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, iosSafari)).not.toBeNull();
    // QQ 浏览器（MQQBrowser）本身能开新标签，不算受限内置 WebView
    const qqBrowser = desktopEnv({
      userAgent:
        'Mozilla/5.0 (Linux; U; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/109.0.5414.86 MQQBrowser/14.2 Mobile Safari/537.36',
    });
    expect(canOpenExternalLinks(qqBrowser)).toBe(true);
  });
});

describe('TapTap 环境识别（重点：识别到就整体不渲染入口）', () => {
  it('window.tap 全局对象存在即视为 TapTap 宿主（不看 UA）', () => {
    const env = desktopEnv({ hasTapGlobal: true });
    expect(isTapTapEnvironment(env)).toBe(true);
    expect(detectExternalNavRestriction(env)).toBe('taptap');
    expect(canOpenExternalLinks(env)).toBe(false);
    expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, env)).toBeNull();
  });

  it('UA 带 TapTap 标识时隐藏', () => {
    const env = desktopEnv({
      userAgent:
        'Mozilla/5.0 (Linux; Android 13; 22081212C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36 TapTap/2.45.0',
    });
    expect(isTapTapEnvironment(env)).toBe(true);
    expect(canOpenExternalLinks(env)).toBe(false);
    expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, env)).toBeNull();
  });

  it('页面跑在 taptap.cn / taptap.com / taptap.io 域名下也视为 TapTap', () => {
    for (const hostname of ['www.taptap.cn', 'taptap.com', 'app.taptap.io', 'taptap.cn']) {
      const env = desktopEnv({ hostname });
      expect(isTapTapEnvironment(env), hostname).toBe(true);
      expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, env), hostname).toBeNull();
    }
    // 相似域名不误伤
    expect(isTapTapEnvironment(desktopEnv({ hostname: 'taptap.cn.example.com' }))).toBe(false);
  });

  it('referrer 来自 taptap 域名也视为 TapTap', () => {
    const env = desktopEnv({ referrer: 'https://www.taptap.cn/app/123456' });
    expect(isTapTapEnvironment(env)).toBe(true);
    expect(canOpenExternalLinks(env)).toBe(false);
    expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, env)).toBeNull();
  });
});

describe('其它受限内置 WebView：识别到也隐藏（不支持的完全隐藏）', () => {
  const cases: Array<[string, string]> = [
    ['wechat', 'Mozilla/5.0 (Linux; Android 13; 22081212C Build/TKQ1) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0 Mobile Safari/537.36 MicroMessenger/8.0.47'],
    ['qq', 'Mozilla/5.0 (Linux; Android 13; 22081212C) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0 Mobile Safari/537.36 V1_AND_SQ_8.9.68_4532_YYB_D QQ/8.9.68.13400'],
    ['weibo', 'Mozilla/5.0 (Linux; Android 13; 22081212C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Mobile Safari/537.36 Weibo (Xiaomi;23013RK75C__weibo__13.10.0__android__android13)'],
    ['douyin', 'Mozilla/5.0 (Linux; Android 13; 22081212C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36 BytedanceWebview/d8a21c6'],
    ['alipay', 'Mozilla/5.0 (Linux; U; Android 13; zh-CN) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/100.0.4896.58 UWS/3.22.2 Mobile Safari/537.36 AlipayClient/10.5.80'],
    ['dingtalk', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0 Mobile Safari/537.36 DingTalk/7.5.0'],
    ['feishu', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Lark/7.20.0'],
    ['xiaohongshu', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0 Mobile Safari/537.36 xhs/8.16.0'],
    ['baidu', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0 Mobile Safari/537.36 baiduboxapp/13.62.0'],
    ['kuaishou', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0 Mobile Safari/537.36 Kwai/11.10.40'],
    ['bilibili', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0 Mobile Safari/537.36 BiliApp/7.70.0'],
  ];

  for (const [expected, userAgent] of cases) {
    it(`${expected} 内置浏览器：隐藏入口`, () => {
      const env = desktopEnv({ userAgent });
      expect(detectExternalNavRestriction(env)).toBe(expected);
      expect(canOpenExternalLinks(env)).toBe(false);
      expect(xingguangStationLinkFor({ name: '优雅蓝色风衣', source: 'gelianShop' }, env)).toBeNull();
    });
  }

  it('受限环境里连非格连条目也不会有链接', () => {
    const env = desktopEnv({ hasTapGlobal: true });
    expect(xingguangStationLinkFor({ name: '一起出发上衣', source: 'event' }, env)).toBeNull();
  });
});

describe('环境快照读取', () => {
  it('非浏览器环境返回空快照，不外抛', () => {
    expect(readExternalNavEnvironment()).toEqual({
      userAgent: '',
      hostname: '',
      referrer: '',
      hasTapGlobal: false,
    });
    expect(canOpenExternalLinks(readExternalNavEnvironment())).toBe(true);
  });
});
