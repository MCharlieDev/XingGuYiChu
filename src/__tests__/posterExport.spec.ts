/**
 * 搭配卡导出能力的纯逻辑测试：
 * - 文件名格式；
 * - 能否下载 / 能否分享图片的探测（含缺能力、抛错时按「不能」处理）；
 * - 下载按钮的决策顺序；
 * - 「保存图片」入口只在下载或分享至少占一样时才出现。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildPosterFileName,
  canSavePosterImage,
  canShareImageFile,
  decideDownloadOutcome,
  supportsDownloadAttribute,
  supportsSharingImageFile,
} from '../lib/posterExport';

const probeFile = new File(['x'], 'probe.png', { type: 'image/png' });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('buildPosterFileName', () => {
  it('按本地时间的月日与时分拼出文件名', () => {
    expect(buildPosterFileName(new Date(2026, 0, 5, 9, 7))).toBe('星谷衣橱-搭配卡-0105-0907.png');
    expect(buildPosterFileName(new Date(2026, 11, 26, 23, 59))).toBe('星谷衣橱-搭配卡-1226-2359.png');
  });
});

describe('supportsDownloadAttribute', () => {
  it('没有 document 时按不支持处理', () => {
    vi.stubGlobal('document', undefined);
    expect(supportsDownloadAttribute()).toBe(false);
  });

  it('a 元素带 download 属性时返回 true，否则 false', () => {
    vi.stubGlobal('document', { createElement: () => ({ download: '' }) });
    expect(supportsDownloadAttribute()).toBe(true);

    vi.stubGlobal('document', { createElement: () => ({}) });
    expect(supportsDownloadAttribute()).toBe(false);
  });
});

describe('canShareImageFile', () => {
  it('没有文件、没有 share 或没有 canShare 时一律 false', () => {
    expect(canShareImageFile(null)).toBe(false);

    vi.stubGlobal('navigator', {});
    expect(canShareImageFile(probeFile)).toBe(false);

    vi.stubGlobal('navigator', { share: () => undefined });
    expect(canShareImageFile(probeFile)).toBe(false);
  });

  it('把整份文件交给 navigator.canShare 判定', () => {
    const canShare = vi.fn(() => true);
    vi.stubGlobal('navigator', { share: () => undefined, canShare });
    expect(canShareImageFile(probeFile)).toBe(true);
    expect(canShare).toHaveBeenCalledWith({ files: [probeFile] });

    canShare.mockReturnValue(false);
    expect(canShareImageFile(probeFile)).toBe(false);
  });

  it('canShare 抛错按不能分享处理', () => {
    vi.stubGlobal('navigator', {
      share: () => undefined,
      canShare: () => {
        throw new TypeError('no share');
      },
    });
    expect(canShareImageFile(probeFile)).toBe(false);
  });
});

describe('supportsSharingImageFile', () => {
  it('用探针图片询问 canShare：支持时 true，无能力时 false', () => {
    const canShare = vi.fn((data?: ShareData) => Array.isArray(data?.files));
    vi.stubGlobal('navigator', { share: () => undefined, canShare });
    expect(supportsSharingImageFile()).toBe(true);
    // 传给 canShare 的应是一张 image/png 的 File 探针
    const arg = canShare.mock.calls[0]?.[0];
    expect(arg?.files?.[0]).toBeInstanceOf(File);
    expect((arg?.files?.[0] as File).type).toBe('image/png');

    vi.stubGlobal('navigator', {});
    expect(supportsSharingImageFile()).toBe(false);
  });

  it('canShare 抛错时 false', () => {
    vi.stubGlobal('navigator', {
      share: () => undefined,
      canShare: () => {
        throw new Error('boom');
      },
    });
    expect(supportsSharingImageFile()).toBe(false);
  });
});

describe('canSavePosterImage', () => {
  /** 模拟浏览器能力：download 属性是否存在、Web Share 是否可用 */
  function stubCapabilities(options: { download: boolean; share: boolean }): void {
    vi.stubGlobal('document', {
      createElement: () => (options.download ? { download: '' } : {}),
    });
    vi.stubGlobal(
      'navigator',
      options.share
        ? { share: () => undefined, canShare: () => true }
        : {},
    );
  }

  it('能下载 → 显示保存入口', () => {
    stubCapabilities({ download: true, share: false });
    expect(canSavePosterImage()).toBe(true);
  });

  it('不能下载但能分享图片 → 仍然显示保存入口', () => {
    stubCapabilities({ download: false, share: true });
    expect(canSavePosterImage()).toBe(true);
  });

  it('下载与分享都不可用 → 不显示保存入口', () => {
    stubCapabilities({ download: false, share: false });
    expect(canSavePosterImage()).toBe(false);
  });

  it('下载属性在、分享探测返回 false → 靠下载仍显示', () => {
    vi.stubGlobal('document', { createElement: () => ({ download: '' }) });
    vi.stubGlobal('navigator', { share: () => undefined, canShare: () => false });
    expect(canSavePosterImage()).toBe(true);
  });
});

describe('decideDownloadOutcome', () => {
  it('下载属性可用时优先直接下载', () => {
    expect(decideDownloadOutcome({ canDownload: true, popupOpened: false, canShare: false })).toBe('download');
  });

  it('不能下载且新窗口被拦时，能分享就改走分享，否则截图兜底', () => {
    expect(decideDownloadOutcome({ canDownload: false, popupOpened: true, canShare: false })).toBe('popup');
    expect(decideDownloadOutcome({ canDownload: false, popupOpened: false, canShare: true })).toBe('share');
    expect(decideDownloadOutcome({ canDownload: false, popupOpened: false, canShare: false })).toBe('screenshot');
  });
});
