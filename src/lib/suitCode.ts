/**
 * 自定义套装导出码（v1）。
 *
 * 文本格式：`XGYSUIT1.<base64url(UTF-8 JSON)>.<FNV-1a 32 位校验，8 位十六进制>`
 * JSON 载荷：`{ v: 1, n: 套装名称, c: 搭配分享码（XGYG2…） }`
 *
 * - 版本号放在前缀 `XGYSUIT1` 和载荷 `v` 两处，以后升级协议时旧码仍能识别并提示；
 * - 末尾校验值可以挡住手抄漏字、复制截断；真正的搭配内容由内层 `decodeShareCode` 再校验一次；
 * - 只负责编解码，不访问 store：物品是否存在 / 颜色是否被支持由 store.importCustomSuit 严格校验；
 * - 这是「星谷衣橱」自己的套装交换码，不是《星布谷地》游戏内码。
 */
import { fnv1a32, encodeShareCode, decodeShareCode, ShareCodeError } from './shareCode';
import type { OutfitSnapshot } from '../types';

/** 套装码协议前缀与当前版本 */
export const SUIT_CODE_PREFIX = 'XGYSUIT';
export const SUIT_CODE_VERSION = 1;

/** 套装名称最长字符数（与保存弹窗的 maxlength 一致） */
export const SUIT_NAME_MAX_LENGTH = 24;

export type SuitCodeErrorCode =
  | 'INVALID_FORMAT'
  | 'UNSUPPORTED_VERSION'
  | 'CHECKSUM_MISMATCH'
  | 'INVALID_PAYLOAD';

export class SuitCodeError extends Error {
  readonly code: SuitCodeErrorCode;

  constructor(code: SuitCodeErrorCode, message: string) {
    super(message);
    this.name = 'SuitCodeError';
    this.code = code;
  }
}

export interface DecodedSuitCode {
  version: typeof SUIT_CODE_VERSION;
  name: string;
  snapshot: OutfitSnapshot;
}

const TAG_RE = /^XGYSUIT(\d+)$/;
const CHECKSUM_RE = /^[0-9a-f]{8}$/;
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const PAYLOAD_KEYS = ['v', 'n', 'c'] as const;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/** 严格解析无填充 Base64URL，拒绝带填充、非法字符或非规范写法 */
function base64UrlToBytes(encoded: string): Uint8Array {
  if (!BASE64URL_RE.test(encoded)) {
    throw new SuitCodeError('INVALID_FORMAT', '套装码数据段包含非法字符');
  }
  const remainder = encoded.length % 4;
  if (remainder === 1) {
    throw new SuitCodeError('INVALID_FORMAT', '套装码数据段长度不合法');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - remainder) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new SuitCodeError('INVALID_FORMAT', '套装码数据段不是合法的 Base64URL 编码');
  }
  const canonical = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  if (canonical !== encoded) {
    throw new SuitCodeError('INVALID_FORMAT', '套装码数据段不是规范的 Base64URL 编码');
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new SuitCodeError('INVALID_FORMAT', '套装码数据段不是合法的 UTF-8 文本');
  }
}

/** 把套装名称整理成可入库的样子：去首尾空白、限长、空名给默认值 */
export function normalizeSuitName(name: string): string {
  const trimmed = name.trim();
  const limited = Array.from(trimmed).slice(0, SUIT_NAME_MAX_LENGTH).join('');
  return limited.length > 0 ? limited : '未命名套装';
}

/**
 * 把一套自定义套装编码成可复制、可粘贴的导出码。
 * 编码是确定性的：同一套（同名 + 同一快照）总是得到同一串码。
 */
export function encodeSuitCode(name: string, snapshot: OutfitSnapshot): string {
  const payload = JSON.stringify({
    v: SUIT_CODE_VERSION,
    n: normalizeSuitName(name),
    c: encodeShareCode(snapshot),
  });
  const body = bytesToBase64Url(new TextEncoder().encode(payload));
  return `${SUIT_CODE_PREFIX}${SUIT_CODE_VERSION}.${body}.${fnv1a32(body)}`;
}

/**
 * 校验并解析套装导出码。
 * 校验顺序：整体格式 → 版本 → 校验值 → Base64URL / UTF-8 / JSON → 载荷结构 → 内层搭配分享码。
 * 失败一律抛出 SuitCodeError（中文原因）；不访问 store。
 */
export function decodeSuitCode(code: string): DecodedSuitCode {
  if (typeof code !== 'string') {
    throw new SuitCodeError('INVALID_FORMAT', '套装码必须是字符串');
  }
  const parts = code.trim().split('.');
  const [tag, body, checksum] = parts;
  const tagMatch = tag === undefined ? null : TAG_RE.exec(tag);
  if (tagMatch === null) {
    throw new SuitCodeError('INVALID_FORMAT', '套装码格式不正确：应以 XGYSUIT<版本> 开头');
  }
  const version = Number(tagMatch[1]);
  if (version !== SUIT_CODE_VERSION) {
    throw new SuitCodeError('UNSUPPORTED_VERSION', `不支持的套装码版本：${version}`);
  }
  if (parts.length !== 3 || body === undefined || body === '' || checksum === undefined) {
    throw new SuitCodeError('INVALID_FORMAT', '套装码格式应为 XGYSUIT1.<数据>.<校验值>');
  }
  if (!CHECKSUM_RE.test(checksum)) {
    throw new SuitCodeError('INVALID_FORMAT', '套装码校验值应为 8 位小写十六进制');
  }
  if (fnv1a32(body) !== checksum) {
    throw new SuitCodeError('CHECKSUM_MISMATCH', '套装码校验失败：内容可能被修改或复制不完整');
  }

  const json = decodeUtf8(base64UrlToBytes(body));
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new SuitCodeError('INVALID_PAYLOAD', '套装码中的数据不是合法的 JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new SuitCodeError('INVALID_PAYLOAD', '套装码载荷必须是 JSON 对象');
  }
  const record = raw as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== PAYLOAD_KEYS.length || keys.some((key) => !(PAYLOAD_KEYS as readonly string[]).includes(key))) {
    throw new SuitCodeError('INVALID_PAYLOAD', '套装码载荷字段不符合 V1 结构');
  }
  if (record.v !== SUIT_CODE_VERSION) {
    throw new SuitCodeError('UNSUPPORTED_VERSION', `不支持的套装码载荷版本：${String(record.v)}`);
  }
  if (typeof record.n !== 'string' || record.n.trim().length === 0 || Array.from(record.n.trim()).length > SUIT_NAME_MAX_LENGTH) {
    throw new SuitCodeError('INVALID_PAYLOAD', `套装码中的套装名称应为 1–${SUIT_NAME_MAX_LENGTH} 个字`);
  }
  if (typeof record.c !== 'string' || record.c.length === 0) {
    throw new SuitCodeError('INVALID_PAYLOAD', '套装码缺少内层搭配分享码');
  }

  let snapshot: OutfitSnapshot;
  try {
    snapshot = decodeShareCode(record.c);
  } catch (error) {
    if (error instanceof ShareCodeError) {
      throw new SuitCodeError('INVALID_PAYLOAD', `套装码里的搭配内容有问题：${error.message}`);
    }
    throw error;
  }

  return {
    version: SUIT_CODE_VERSION,
    name: record.n.trim(),
    snapshot,
  };
}
