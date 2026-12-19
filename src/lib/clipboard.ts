/**
 * 复制文本到剪贴板：优先 Clipboard API，失败时退回 execCommand。
 * 只返回是否成功，不抛错、不弹提示，提示文案由调用方决定。
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof window !== 'undefined' &&
      window.isSecureContext
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 权限被拒绝或剪贴板不可用：继续走旧浏览器兜底
  }
  return legacyCopy(text);
}

/** 旧浏览器 / 非安全上下文的复制兜底 */
function legacyCopy(text: string): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '0';
    helper.style.left = '0';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.focus();
    helper.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(helper);
    return ok;
  } catch {
    return false;
  }
}
