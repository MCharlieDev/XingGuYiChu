/**
 * 星谷衣橱 · 拥有码（XGYG3 容器）
 *
 * 文本格式：`XGYG3.<base64url([type:1 字节][数据][FNV-1a32 校验:4 字节])>`
 * 拥有清单的 type = 3。
 *
 * 数据段：固定「类别前缀 × 255 位」的位图（bitset）
 *   - 14 个可拥有类别（11 个服饰前缀 + 头发 / 眉毛 / 眼睛）各预留 255 位；
 *   - 共 14 × 255 = 3570 位 = 447 字节，按前缀顺序 + 物品序号（1..255）定位；
 *   - 位序固定在前缀与序号上，以后 bwiki 新增物品（序号不超 255）不会让旧码错位。
 *
 * 说明：
 *   - 这只是「拥有清单」的码；日常搭配码仍是 XGYG2、套装码仍是 XGYSUIT1，两者生成结果不变；
 *   - 解码只负责格式 / 校验 / 位图还原，不负责判断物品是否仍在当前数据里（由 store 过滤）。
 */
import { fnv1a32Bytes } from './shareCode';

/** 拥有码的容器前缀（只用于拥有清单） */
export const OWNED_CODE_PREFIX = 'XGYG3';

/** 载荷类型枚举：1 = 搭配码，2 = 套装码，3 = 拥有清单 */
export const OWNED_CODE_TYPE_OWNED = 3;

/** 14 个可拥有类别的 ID 前缀；顺序就是位图布局的一部分，绝不要调整 */
export const OWNED_ID_PREFIXES = [
  'onepiece',
  'top',
  'bottom',
  'socks',
  'shoes',
  'acc-head',
  'acc-face',
  'acc-ear',
  'acc-back',
  'acc-hand',
  'acc-held',
  'hair',
  'brow',
  'eye',
] as const;

/** 每个前缀预留的位数（序号 1..255） */
export const OWNED_BITS_PER_PREFIX = 255;

/** 位图总位数与字节数：14 × 255 = 3570 位，向上取整为 447 字节 */
export const OWNED_BIT_COUNT = OWNED_ID_PREFIXES.length * OWNED_BITS_PER_PREFIX;
export const OWNED_BYTES = Math.ceil(OWNED_BIT_COUNT / 8);

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const ID_RE = /^([a-z]+(?:-[a-z]+)*)-(\d{3})$/;

export type OwnedCodeErrorCode =
  | 'INVALID_FORMAT'
  | 'UNSUPPORTED_VERSION'
  | 'UNSUPPORTED_TYPE'
  | 'CHECKSUM_MISMATCH'
  | 'INVALID_PAYLOAD';

/** 拥有码校验失败时抛出的错误 */
export class OwnedCodeError extends Error {
  readonly code: OwnedCodeErrorCode;

  constructor(code: OwnedCodeErrorCode, message: string) {
    super(message);
    this.name = 'OwnedCodeError';
    this.code = code;
  }
}

/**
 * 给界面用的统一错误文案：格式不符 / 校验不过 / 载荷不对都提示同一句话，
 * 只有「类型不认识」保留专门提示（告诉玩家更新工具）。
 */
export function ownedCodeErrorMessage(error: unknown): string {
  if (error instanceof OwnedCodeError && error.code === 'UNSUPPORTED_TYPE') {
    return error.message;
  }
  return '这不是有效的拥有码';
}

function base64UrlFromBinary(binary: string): string {
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return base64UrlFromBinary(binary);
}

function base64UrlToBytes(encoded: string): Uint8Array {
  if (!BASE64URL_RE.test(encoded)) {
    throw new OwnedCodeError('INVALID_FORMAT', '拥有码数据段包含非法字符');
  }
  const remainder = encoded.length % 4;
  if (remainder === 1) {
    throw new OwnedCodeError('INVALID_FORMAT', '拥有码数据段长度不合法');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - remainder) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new OwnedCodeError('INVALID_FORMAT', '拥有码数据段不是合法的 Base64URL 编码');
  }
  if (base64UrlFromBinary(binary) !== encoded) {
    throw new OwnedCodeError('INVALID_FORMAT', '拥有码数据段不是规范的 Base64URL 编码');
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/** 把物品 ID 拆成 [前缀下标, 序号]；不是可拥有物品编号时返回 null */
function locateOwnedId(id: string): [number, number] | null {
  const match = ID_RE.exec(id);
  if (match === null) return null;
  const prefix = match[1]!;
  const kindIndex = (OWNED_ID_PREFIXES as readonly string[]).indexOf(prefix);
  const serial = Number(match[2]!);
  if (kindIndex < 0 || serial < 1 || serial > OWNED_BITS_PER_PREFIX) return null;
  return [kindIndex, serial];
}

/**
 * 把已拥有物品 ID 列表编码成拥有码。
 * - 相同 ID 只记一次；
 * - 不在 14 个类别里 / 序号越界的 ID 会被忽略（调用方传合法清单即可）。
 */
export function encodeOwnedCode(ids: Iterable<string>): string {
  const bits = new Uint8Array(OWNED_BYTES);
  for (const id of ids) {
    const located = locateOwnedId(id);
    if (located === null) continue;
    const bit = located[0] * OWNED_BITS_PER_PREFIX + (located[1] - 1);
    bits[bit >>> 3]! |= 1 << (bit & 7);
  }

  const payload = new Uint8Array(1 + OWNED_BYTES);
  payload[0] = OWNED_CODE_TYPE_OWNED;
  payload.set(bits, 1);

  const checksum = fnv1a32Bytes(payload);
  const bytes = new Uint8Array(payload.length + 4);
  bytes.set(payload);
  const offset = payload.length;
  bytes[offset] = (checksum >>> 24) & 0xff;
  bytes[offset + 1] = (checksum >>> 16) & 0xff;
  bytes[offset + 2] = (checksum >>> 8) & 0xff;
  bytes[offset + 3] = checksum & 0xff;
  return `${OWNED_CODE_PREFIX}.${bytesToBase64Url(bytes)}`;
}

/**
 * 解码拥有码，返回去重后的物品 ID 数组。
 * 校验顺序：格式 → FNV-1a 校验 → 类型（未知 type 抛 UNSUPPORTED_TYPE）→ 载荷长度 → 位图。
 */
export function decodeOwnedCode(code: string): string[] {
  const trimmed = code.trim();
  const dot = trimmed.indexOf('.');
  if (dot < 0) {
    throw new OwnedCodeError('INVALID_FORMAT', '这不是有效的拥有码');
  }
  const prefix = trimmed.slice(0, dot);
  const body = trimmed.slice(dot + 1);
  if (prefix !== OWNED_CODE_PREFIX || body.length === 0 || body.includes('.')) {
    throw new OwnedCodeError('INVALID_FORMAT', '这不是有效的拥有码');
  }

  const bytes = base64UrlToBytes(body);
  if (bytes.length < 5) {
    throw new OwnedCodeError('INVALID_FORMAT', '这不是有效的拥有码');
  }

  const payload = bytes.subarray(0, bytes.length - 4);
  const checksum =
    ((bytes[bytes.length - 4]! << 24) |
      (bytes[bytes.length - 3]! << 16) |
      (bytes[bytes.length - 2]! << 8) |
      bytes[bytes.length - 1]!) >>>
    0;
  if (fnv1a32Bytes(payload) !== checksum) {
    throw new OwnedCodeError('CHECKSUM_MISMATCH', '拥有码校验失败，可能复制不完整');
  }

  const type = payload[0];
  if (type !== OWNED_CODE_TYPE_OWNED) {
    throw new OwnedCodeError('UNSUPPORTED_TYPE', '暂不支持此码，请更新工具');
  }

  const bits = payload.subarray(1);
  if (bits.length !== OWNED_BYTES) {
    throw new OwnedCodeError('INVALID_PAYLOAD', '这不是有效的拥有码');
  }
  // 末尾 6 个填充位必须为 0，避免接受被篡改的位图
  if ((bits[OWNED_BYTES - 1]! & 0b11111100) !== 0) {
    throw new OwnedCodeError('INVALID_PAYLOAD', '这不是有效的拥有码');
  }

  const ids: string[] = [];
  for (let index = 0; index < OWNED_ID_PREFIXES.length; index += 1) {
    const prefix = OWNED_ID_PREFIXES[index]!;
    for (let serial = 1; serial <= OWNED_BITS_PER_PREFIX; serial += 1) {
      const bit = index * OWNED_BITS_PER_PREFIX + (serial - 1);
      if ((bits[bit >>> 3]! & (1 << (bit & 7))) !== 0) {
        ids.push(`${prefix}-${String(serial).padStart(3, '0')}`);
      }
    }
  }
  return ids;
}
