/**
 * 星谷衣橱分享码（v2，正式协议）。
 *
 * 文本格式：`XGYG2.<base64url(二进制载荷 + 4 字节 FNV-1a 校验)>`
 *
 * 二进制载荷（多字节字段均为大端序）：
 *   1 字节       已选服饰件数 n
 *   n × 2 字节   每件服饰：[类别序号, 物品序号]
 *   3 × 2 字节   头发 / 眉毛 / 眼睛：[颜色序号 + 1, 物品序号]，未选用写 0, 0
 *   4 字节       以上数据的 FNV-1a 32 位校验值
 *
 * 为什么短：物品 ID 形如 `top-001` / `acc-head-012`，颜色 ID 形如 `hair-pink`，
 * 都可以还原成「固定枚举序号」——每件服饰只占 2 字节、每类妆发只占 2 字节，
 * 不再把 JSON 字段名和整串 ID 写进编码。
 *
 * 升级到 v2 后，v1 的 JSON + Base64URL 码（XGYG1）仍可被 decodeShareCode 读取（只读兼容），
 * 新生成的分享码一律是 XGYG2. 开头。协议只负责「编码 / 校验 / 解码」，物品是否存在、
 * 颜色是否被该物品支持由 store.applySnapshot 对照当前数据严格校验。
 *
 * ⚠️ 这是「星谷衣橱」自己的分享码，不是《星布谷地》游戏内的星空码 / 跳转链接格式。
 */
import type { MakeupChoice, OutfitSnapshot } from '../types';

/** 协议前缀 */
export const SHARE_CODE_PREFIX = 'XGYG';

/** 当前协议版本（正式生成的分享码版本） */
export const SHARE_CODE_VERSION = 2;

/** 旧版分享码版本（仅保留解码兼容，不再生成） */
export const LEGACY_SHARE_CODE_VERSION = 1;

/** v1 载荷类型（仅兼容解码旧分享码时使用） */
export interface ShareCodePayload {
  v: typeof LEGACY_SHARE_CODE_VERSION;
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
 * v2 中服饰类别序号 → ID 前缀（顺序就是编码格式的一部分，绝不要调整或插入新项）。
 * 序号占 1 字节，物品序号占 1 字节（1..255）。
 */
const CLOTHING_ID_PREFIXES = [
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
] as const;

/** 妆发固定色盘（枚举顺序就是编码格式的一部分）：分享码里只存颜色序号 */
const MAKEUP_SLOTS = [
  {
    kind: 'hair',
    label: '头发',
    colors: ['hair-black', 'hair-brown', 'hair-blonde', 'hair-red', 'hair-pink', 'hair-blue', 'hair-purple'],
  },
  {
    kind: 'brow',
    label: '眉毛',
    colors: ['brow-black', 'brow-deep-brown', 'brow-light-brown', 'brow-grey'],
  },
  {
    kind: 'eye',
    label: '眼睛',
    colors: ['eye-amber', 'eye-blue', 'eye-green', 'eye-violet', 'eye-red'],
  },
] as const;

/** 物品编号：固定三位数字，000 非法；1..255 均在 1 字节内 */
const SERIAL_RE = /^\d{3}$/;
/** 服饰 ID 的通用形态（用于快速过滤明显不合法的输入） */
const CLOTHING_CODE_RE = /^([a-z]+(?:-[a-z]+)*)-(\d{3})$/;

// ---------------------------------------------------------------------------
// 哈希 / Base64URL 小工具
// ---------------------------------------------------------------------------

/** FNV-1a 32 位哈希（对文本的 UTF-8 字节计算），返回 8 位小写十六进制字符串 */
export function fnv1a32(input: string): string {
  return fnv1a32Bytes(new TextEncoder().encode(input)).toString(16).padStart(8, '0');
}

/** FNV-1a 32 位哈希（对字节数组计算），返回无符号 32 位整数 */
export function fnv1a32Bytes(bytes: Uint8Array): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < bytes.length; index += 1) {
    hash ^= bytes[index]!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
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

// ---------------------------------------------------------------------------
// v2：紧凑二进制编解码
// ---------------------------------------------------------------------------

/** 分享码只接受「标准三位编号」的物品 ID；返回 [类别序号, 物品序号] */
function parseClothingCode(id: string): [number, number] {
  const match = CLOTHING_CODE_RE.exec(id);
  if (match !== null && SERIAL_RE.test(match[2]!)) {
    const kindIndex = (CLOTHING_ID_PREFIXES as readonly string[]).indexOf(match[1]!);
    const serial = Number(match[2]!);
    if (kindIndex >= 0 && serial >= 1 && serial <= 255) {
      return [kindIndex, serial];
    }
  }
  throw new ShareCodeError(
    'INVALID_PAYLOAD',
    `服饰 "${id}" 无法编入分享码：只支持标准服饰编号（如 top-001、acc-head-012）`,
  );
}

/** 从 `hair-004` 这类 ID 中取出物品序号（1..255），不匹配返回 null */
function parseSerial(kind: string, id: string, label: string): number {
  const prefix = `${kind}-`;
  const serial = id.startsWith(prefix) ? id.slice(prefix.length) : '';
  if (SERIAL_RE.test(serial)) {
    const value = Number(serial);
    if (value >= 1 && value <= 255) return value;
  }
  throw new ShareCodeError('INVALID_PAYLOAD', `${label}物品 "${id}" 无法编入分享码：应为 ${kind}-001 这样的编号`);
}

/**
 * 把搭配快照编码为正式分享码（XGYG2，紧凑二进制 + 校验）。
 * 编码是纯函数且结果确定：同一份快照总是得到同一个分享码。
 * 快照里出现非标准编号 / 未知颜色时抛 ShareCodeError（正常 store 状态不会出现）。
 */
export function encodeShareCode(snapshot: OutfitSnapshot): string {
  const clothingIds = snapshot.clothing;
  if (clothingIds.length > 255) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码最多容纳 255 件服饰');
  }

  const data: number[] = [clothingIds.length];
  const seen = new Set<string>();
  for (const id of clothingIds) {
    if (seen.has(id)) {
      throw new ShareCodeError('INVALID_PAYLOAD', '分享码中的服饰列表存在重复项');
    }
    seen.add(id);
    const [kindIndex, serial] = parseClothingCode(id);
    data.push(kindIndex, serial);
  }

  for (const slot of MAKEUP_SLOTS) {
    const choice = snapshot[slot.kind];
    if (choice === null) {
      data.push(0, 0);
      continue;
    }
    const colorIndex = (slot.colors as readonly string[]).indexOf(choice.colorId);
    if (colorIndex < 0) {
      throw new ShareCodeError('INVALID_PAYLOAD', `${slot.label}颜色 "${choice.colorId}" 无法编入分享码`);
    }
    const serial = parseSerial(slot.kind, choice.itemId, slot.label);
    data.push(colorIndex + 1, serial);
  }

  const payload = new Uint8Array(data);
  const checksum = fnv1a32Bytes(payload);
  const bytes = new Uint8Array(payload.length + 4);
  bytes.set(payload);
  const offset = payload.length;
  bytes[offset] = (checksum >>> 24) & 0xff;
  bytes[offset + 1] = (checksum >>> 16) & 0xff;
  bytes[offset + 2] = (checksum >>> 8) & 0xff;
  bytes[offset + 3] = checksum & 0xff;

  return `${SHARE_CODE_PREFIX}${SHARE_CODE_VERSION}.${bytesToBase64Url(bytes)}`;
}

/** 校验并解析 v2 二进制载荷（不含末尾 4 字节校验） */
function decodeV2Payload(data: Uint8Array): OutfitSnapshot {
  if (data.length < 7) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷长度不合法');
  }
  const count = data[0]!;
  if (data.length !== 1 + count * 2 + MAKEUP_SLOTS.length * 2) {
    throw new ShareCodeError('INVALID_PAYLOAD', '分享码载荷长度与内容不匹配');
  }

  let cursor = 1;
  const clothing: string[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < count; index += 1) {
    const kindIndex = data[cursor]!;
    const serial = data[cursor + 1]!;
    cursor += 2;
    if (kindIndex >= CLOTHING_ID_PREFIXES.length) {
      throw new ShareCodeError('INVALID_PAYLOAD', `分享码中的服饰类别序号超出范围：${kindIndex}`);
    }
    if (serial === 0) {
      throw new ShareCodeError('INVALID_PAYLOAD', '分享码中的服饰物品序号不能为 0');
    }
    const id = `${CLOTHING_ID_PREFIXES[kindIndex]!}-${String(serial).padStart(3, '0')}`;
    if (seen.has(id)) {
      throw new ShareCodeError('INVALID_PAYLOAD', '分享码中的服饰列表存在重复项');
    }
    seen.add(id);
    clothing.push(id);
  }

  const makeup: Record<'hair' | 'brow' | 'eye', MakeupChoice | null> = { hair: null, brow: null, eye: null };
  for (const slot of MAKEUP_SLOTS) {
    const colorNumber = data[cursor]!;
    const serial = data[cursor + 1]!;
    cursor += 2;
    if (colorNumber === 0 && serial === 0) continue;
    if (colorNumber === 0 || serial === 0) {
      throw new ShareCodeError('INVALID_PAYLOAD', `分享码中的${slot.label}字段不完整`);
    }
    if (colorNumber > slot.colors.length) {
      throw new ShareCodeError('INVALID_PAYLOAD', `分享码中的${slot.label}颜色序号超出范围：${colorNumber - 1}`);
    }
    makeup[slot.kind] = {
      itemId: `${slot.kind}-${String(serial).padStart(3, '0')}`,
      colorId: slot.colors[colorNumber - 1]!,
    };
  }

  return { clothing, hair: makeup.hair, brow: makeup.brow, eye: makeup.eye };
}

/** 解析并校验 XGYG2.<base64url> 的数据段 */
function decodeV2Body(body: string): OutfitSnapshot {
  if (!BASE64URL_RE.test(body)) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段包含非法字符');
  }
  const bytes = base64UrlToBytes(body);
  if (bytes.length < 11) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码数据段过短');
  }
  const payload = bytes.subarray(0, bytes.length - 4);
  const offset = bytes.length - 4;
  const stored =
    ((bytes[offset]! << 24) | (bytes[offset + 1]! << 16) | (bytes[offset + 2]! << 8) | bytes[offset + 3]!) >>> 0;
  if (stored !== fnv1a32Bytes(payload)) {
    throw new ShareCodeError('CHECKSUM_MISMATCH', '分享码校验失败：内容可能被篡改或不完整');
  }
  return decodeV2Payload(payload);
}

// ---------------------------------------------------------------------------
// v1：旧分享码（JSON + Base64URL）只读兼容
// ---------------------------------------------------------------------------

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 校验并把旧分享码载荷中的一个妆发字段还原为 MakeupChoice | null */
function parseLegacyChoice(value: unknown, field: 'h' | 'b' | 'e'): MakeupChoice | null {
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

/** 严格校验旧版 JSON 载荷，并还原为 OutfitSnapshot */
function legacyPayloadToSnapshot(raw: unknown): OutfitSnapshot {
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
  if (raw.v !== LEGACY_SHARE_CODE_VERSION) {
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
    hair: parseLegacyChoice(raw.h, 'h'),
    brow: parseLegacyChoice(raw.b, 'b'),
    eye: parseLegacyChoice(raw.e, 'e'),
  };
}

/** 解码旧版 XGYG1.<base64url(JSON)>.<8 位十六进制校验> 分享码（只读兼容） */
function decodeLegacyCode(parts: string[]): OutfitSnapshot {
  const [tag, body, checksum] = parts;
  if (parts.length !== 3 || tag === undefined || body === undefined || checksum === undefined) {
    throw new ShareCodeError('INVALID_FORMAT', '旧版分享码格式应为 XGYG1.<数据>.<校验值>');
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
  return legacyPayloadToSnapshot(raw);
}

// ---------------------------------------------------------------------------
// 对外入口
// ---------------------------------------------------------------------------

export type DecodedShareCode = {
  snapshot: OutfitSnapshot;
  /** 分享码协议版本：2=当前正式版，1=旧的只读兼容码 */
  version: 1 | 2;
};

/**
 * 把分享码还原为搭配快照。
 *
 * 校验顺序：整体格式 → 版本 → Base64URL → 校验值 → 二进制 / JSON 载荷结构与取值。
 * 任何一步失败都会抛出带 code 的 ShareCodeError；函数不访问 store，也不校验物品 ID 是否存在于当前数据。
 * 支持当前 XGYG2 正式分享码，以及旧版 XGYG1 分享码（只读兼容）。
 */
export function decodeShareCode(code: string): OutfitSnapshot {
  if (typeof code !== 'string') {
    throw new ShareCodeError('INVALID_FORMAT', '分享码必须是字符串');
  }
  const parts = code.trim().split('.');
  const tag = parts[0];
  if (tag === undefined) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码格式不正确');
  }
  const tagMatch = TAG_RE.exec(tag);
  if (tagMatch === null) {
    throw new ShareCodeError('INVALID_FORMAT', '分享码格式不正确：应以 XGYG<版本> 开头');
  }
  const version = Number(tagMatch[1]);

  if (version === SHARE_CODE_VERSION) {
    if (parts.length !== 2 || parts[1] === undefined || parts[1] === '') {
      throw new ShareCodeError('INVALID_FORMAT', '分享码格式应为 XGYG2.<数据>');
    }
    return decodeV2Body(parts[1]);
  }
  if (version === LEGACY_SHARE_CODE_VERSION) {
    return decodeLegacyCode(parts);
  }
  throw new ShareCodeError('UNSUPPORTED_VERSION', `不支持的分享码版本：${version}`);
}
