/**
 * 星谷衣橱 · 自定义套装的本地存档（localStorage）。
 * 从 stores/wardrobe.ts 拆出；store 继续 re-export 类型与常量，旧引用路径不变。
 */
import { getBrowserStorage, isOutfitSnapshotShape } from './outfitStorage';
import type { OutfitSnapshot } from '../types';

/** 玩家手动保存的自定义套装（名称 + 当时的完整搭配快照） */
export interface CustomSuit {
  readonly id: string;
  readonly name: string;
  readonly createdAt: number;
  readonly snapshot: OutfitSnapshot;
}

/** 自定义套装的本地存档 key（与当前搭配存档分开，互不影响） */
export const CUSTOM_SUITS_STORAGE_KEY = 'xgyc.customsuits.v1';

/** 自定义套装数量上限，避免本地存档无限增长 */
export const MAX_CUSTOM_SUITS = 30;

export function isCustomSuitShape(value: unknown): value is CustomSuit {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    candidate['id'].length > 0 &&
    typeof candidate['name'] === 'string' &&
    typeof candidate['createdAt'] === 'number' &&
    isOutfitSnapshotShape(candidate['snapshot'])
  );
}

/** 从 localStorage 读取自定义套装；损坏或不可用时返回空数组，绝不让页面崩掉 */
export function readCustomSuits(): CustomSuit[] {
  const storage = getBrowserStorage();
  if (storage === null) return [];
  try {
    const raw = storage.getItem(CUSTOM_SUITS_STORAGE_KEY);
    if (raw === null || raw === '') return [];
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return [];
    const wrapper = parsed as Record<string, unknown>;
    if (wrapper['version'] !== 1 || !Array.isArray(wrapper['suits'])) return [];
    return (wrapper['suits'] as unknown[]).filter(isCustomSuitShape).slice(0, MAX_CUSTOM_SUITS);
  } catch {
    return [];
  }
}

export function writeCustomSuits(list: readonly CustomSuit[]): void {
  const storage = getBrowserStorage();
  if (storage === null) return;
  try {
    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, JSON.stringify({ version: 1, suits: list }));
  } catch {
    // 存储不可用 / 配额已满时静默降级，不影响当前会话
  }
}
