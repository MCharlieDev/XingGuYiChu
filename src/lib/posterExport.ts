/**
 * 搭配卡导出相关的小工具（纯函数，方便单测）。
 *
 * 导出流程是「先生成 PNG → 弹出预览层 → 玩家自己选保存方式」：
 * - 分享：能用 Web Share 分享文件就显示「分享」按钮；
 * - 下载：支持 a[download] 就直接下载，文件名带本地月日与时分，避免覆盖旧图；
 * - 既不支持下载也不支持分享：退化成全屏看图，请玩家自行截图。
 */

/** 把本地时间格式化成下载文件名：星谷衣橱-搭配卡-MMDD-HHmm.png */
export function buildPosterFileName(now: Date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const monthDay = `${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const hourMinute = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `星谷衣橱-搭配卡-${monthDay}-${hourMinute}.png`;
}

/** 浏览器是否支持 a[download] 属性（旧 iOS Safari 等可能不支持） */
export function supportsDownloadAttribute(): boolean {
  if (typeof document === 'undefined') return false;
  return 'download' in document.createElement('a');
}

/** 能否用 Web Share 分享这张图片文件；任何一步缺失或报错都按「不能」处理 */
export function canShareImageFile(file: File | null): boolean {
  if (file === null || typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * 用一张极小的探针文件问浏览器「能不能分享图片」。
 * 这张探针图不会真的被分享，只用来判断能力。
 */
export function supportsSharingImageFile(): boolean {
  if (typeof File === 'undefined') return false;
  try {
    const probe = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'poster-probe.png', {
      type: 'image/png',
    });
    return canShareImageFile(probe);
  } catch {
    return false;
  }
}

/**
 * 是否给玩家显示「保存图片」入口。
 * 只有「能下载」或「能分享图片」至少占一样时才显示；两样都不行的话，
 * 生成预览也没有保存手段，索性把入口藏起来。
 */
export function canSavePosterImage(): boolean {
  return supportsDownloadAttribute() || supportsSharingImageFile();
}

export type PosterDownloadOutcome = 'download' | 'popup' | 'share' | 'screenshot';

/**
 * 点击「下载」时应该走哪条路：
 * - 支持 a[download] → 直接下载；
 * - 不支持但新窗口打开成功 → 在新窗口看图，提示长按保存；
 * - 新窗口被拦但能分享 → 改走系统分享；
 * - 以上都不行 → 预览层保持打开并提示玩家截图保存。
 */
export function decideDownloadOutcome(input: {
  canDownload: boolean;
  popupOpened: boolean;
  canShare: boolean;
}): PosterDownloadOutcome {
  if (input.canDownload) return 'download';
  if (input.popupOpened) return 'popup';
  if (input.canShare) return 'share';
  return 'screenshot';
}
