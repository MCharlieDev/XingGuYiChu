/**
 * 分享码编解码（V1 自定义协议）。
 *
 * 文本格式：`XGYG1.<base64url(JSON 载荷) 无填充>.<FNV-1a 32 位校验，8 位小写十六进制>`
 * 校验对象：校验值是对「base64url(JSON 载荷)」这段文本计算的 FNV-1a 哈希。
 *
 * ⚠️ 这是星谷衣橱 V1 自定义的占位协议，用于打通“生成搭配方案 → 分享 → 还原”的本地闭环，
 * 并不代表《星布谷地》游戏内真实的星穹码 / 跳转链接格式。
 * 后续接入官方方案时，只需要替换本文件的 encode / decode 实现，store 与界面不受影响。
 */
import type { MakeupChoice, OutfitSnapshot } from '../types';

/** 协议前缀 */
export const SHARE_CODE_PREFIX = 'XGYG';

/** 协议版本（与载荷里的 v 字段保持一致） */
export const SHARE_CODE_VERSION = 1;

/** 分享码 JSON 载荷：字段名尽量短，以控制分享码长度 */
export interface ShareCodePayload {
  v: typeof SHARE_CODE_VERSION;
  /** 选中的服饰 ID，按槽位固定顺序排列 */
  c: string[];
  /** [物品 ID, 颜色 ID] | null */
  h: [string, string] | null;
  b: [string, string] | null;
  e: [string, string] | null;
}

/** 分享码校验失败的类别 */
export type ShareCodeErrorCode =
  | 'INVALID_FORMAT'
  | 'UNSUPPORTED_VERSION'
  | 'CHECKSUM_MISMATCH'
  | 'INVALID_PAYLOAD';

/** 分享码校验失败时抛出的错误，code 便于调用方区分失败原因 */
export class ShareCodeError extends Error {
  readonly code: ShareCodeErrorCode;

  constructor(code: ShareCodeErrorCode, message: string) {
    super(message);
    this.name = 'ShareCodeError';
    this.code = code;
  }
}

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const CHECKSUM_RE = /^[0-9a-f]{8}$/;
const TAG_RE = /^XGYG(\d+)$/;
const PAYLOAD_KEYS = ['v', 'c', 'h', 'b', 'e'] as const;

/**
 * FNV-1a 32 位哈希（对文本的 UTF-8 字节计算），返回 8 位小写十六进制字符串。
 * 纯 JS 实现，浏览器与 Node 均可运行。
 */
export function fnv1a32(input: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(input)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** 把「每个字符都是 0-255 的二进制字符串」编码为无填充 Base64URL */
function base64UrlFromBinary(binary: string): string {
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return base64UrlFromBinary(binary);
}

/** 严格解析无填充 Base64URL；非法字符、非法长度、非规范写法一律拒绝 */
function base64UrlToBytes(encoded: string): Uint8Array {
  if (!BASE64URL_RE.test(encoded)) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段包含非法字符');
  }
  const remainder = encoded.length % 4;
  if (remainder === 1) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段长度不合法');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - remainder) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段不是合法的 Base64URL 编码');
  }
  // 重新编码必须与原文本完全一致，拒绝带填充或末尾多余位的非规范写法
  if (base64UrlFromBinary(binary) !== encoded) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段不是规范的 Base64URL 编码');
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段不是合法的 UTF-8 文本');
  }
}

function toTuple(choice: MakeupChoice | null): [string, string] | null {
  return choice === null ? null : [choice.itemId, choice.colorId];
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 校验并把分享码载荷中的一个妆发字段还原为 MakeupChoice | null */
function parseChoice(value: unknown, field: 'h' | 'b' | 'e'): MakeupChoice | null {
  if (value === null) return null;
  if (!Array.isArray(value) || value.length !== 2) {
    throw new ShareCodeError('INVALID_PAYLOAD', `分享码载荷字段 ${field} 应为 [物品ID, 颜色ID] 或 null`);
  }
  const [itemId, colorId] = value as unknown[];
  if (!isNonEmptyString(itemId) || !isNonEmptyString(colorId)) {
    throw new ShareCodeError('INVALID_PAYLOAD', `分享码载荷字段 ${field} 的物品 ID 与颜色 ID 必须是非空字符串`);
  }
  return { itemId, colorId };
}

/** 严格校验解码后的 JSON，并还原为 OutfitSnapshot */
function payloadToSnapshot(raw: unknown): OutfitSnapshot {
  if (!isRecord(raw)) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷必须是 JSON 对象');
  }
  const keys = Object.keys(raw);
  if (keys.length !== PAYLOAD_KEYS.length || keys.some((key) => !(PAYLOAD_KEYS as readonly string[]).includes(key))) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷字段不符合 V1 结构');
  }
  if (typeof raw.v !== 'number') {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷缺少数字类型的版本号 v');
  }
  if (raw.v !== SHARE_CODE_VERSION) {
    throw new ShareCodeError('UNSUPPORTED_VERSION', `不支持的分享码载荷版本：${raw.v}`);
  }
  if (!Array.isArray(raw.c) || raw.c.some((id) => !isNonEmptyString(id))) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷中的服饰列表 c 必须是非空字符串数组');
  }
  const clothingIds = raw.c as string[];
  if (new Set(clothingIds).size !== clothingIds.length) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷中的服饰列表存在重复项');
  }
  return {
    clothing: [...clothingIds],
    hair: parseChoice(raw.h, 'h'),
    brow: parseChoice(raw.b, 'b'),
    eye: parseChoice(raw.e, 'e'),
  };
}

/**
 * 把搭配快照编码为分享码。
 * 编码是纯函数且结果确定：同一份快照总是得到同一个分享码。
 */
export function encodeShareCode(snapshot: OutfitSnapshot): string {
  const payload: ShareCodePayload = {
    v: SHARE_CODE_VERSION,
    c: [...snapshot.clothing],
    h: toTuple(snapshot.hair),
    b: toTuple(snapshot.brow),
    e: toTuple(snapshot.eye),
  };
  const json = JSON.stringify(payload);
  const body = bytesToBase64Url(new TextEncoder().encode(json));
  const checksum = fnv1a32(body);
  return `${SHARE_CODE_PREFIX}${SHARE_CODE_VERSION}.${body}.${checksum}`;
}

/**
 * 把分享码还原为搭配快照。
 *
 * 校验顺序：整体格式 → 版本（前缀）→ 校验值格式 → 校验和 → Base64URL / UTF-8 → JSON → 载荷结构与取值。
 * 任何一步失败都会抛出带 code 的 ShareCodeError；函数不访问 store，也不校验物品 ID 是否存在于当前数据。
 */
export function decodeShareCode(code: string): OutfitSnapshot {
  if (typeof code !== 'string') {
    throw new ShareCodeError('INVALID_FORMAT', '分享码必须是字符串');
  }
  const parts = code.trim().split('.');
  const [tag, body, checksum] = parts;
  if (parts.length !== 3 || tag === undefined || body === undefined || checksum === undefined) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码格式应为 XGYG<版本>.<数据>.<校验值>');
  }

  const tagMatch = TAG_RE.exec(tag);
  if (tagMatch === null) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码前缀应为 XGYG<版本>');
  }
  const version = Number(tagMatch[1]);
  if (version !== SHARE_CODE_VERSION) {
    throw new ShareCodeError('UNSUPPORTED_VERSION', `不支持的分享码版本：${version}`);
  }
  if (!BASE64URL_RE.test(body)) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段包含非法字符');
  }
  if (!CHECKSUM_RE.test(checksum)) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码校验值应为 8 位小写十六进制');
  }
  if (fnv1a32(body) !== checksum) {
    throw new ShareCodeError('CHECKSUM_MISMATCH', '分享码校验失败：内容可能被篡改或不完整');
  }

  const json = decodeUtf8(base64UrlToBytes(body));
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码中的数据不是合法的 JSON');
  }
  return payloadToSnapshot(raw);
}
