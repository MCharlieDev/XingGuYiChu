/**
 * 搭配展示卡导出后的预览态（试衣间预览层用）。
 * 从 DisplayView 抽出，供 PosterPreviewDialog 组件与页面共享类型。
 */
export interface PosterPreview {
  /** 生成好的 PNG 的 blob URL；只在预览层打开期间有效 */
  url: string;
  /** 建议的下载文件名（星谷衣橱-搭配卡-MMDD-HHmm.png） */
  fileName: string;
  /** 用于系统分享的文件；个别环境没有 File 构造器时为 null */
  file: File | null;
  /** 是否显示「分享」按钮（Web Share 能分享文件时才显示） */
  shareSupported: boolean;
  /** 下载 / 分享都不可用时的截图兜底态 */
  fallback: boolean;
}
