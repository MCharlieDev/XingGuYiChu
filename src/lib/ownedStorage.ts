/**
 * 星谷衣橱 · 「已拥有」清单的本地存档（localStorage）
 *
 * 结构：{ version: 1, ids: string[], updatedAt: number }
 * - ids 只存单品 ID，不存名称等展示字段；
 * - 读取时做形状校验，存储损坏 / 不可用一律当作空清单，不让页面崩掉；
 * - 不在这里过滤「当前数据里是否还有这件物品」——由 wardrobe store 在数据加载后核对。
 */
import { getBrowserStorage, type StorageLike } from './outfitStorage';

/** localStorage key（只给已拥有清单使用，不与其他数据混写） */
export const OWNED_STORAGE_KEY = 'xgyc.wardrobe.owned.v1';

/** 拥有状态筛选：全部 / 已拥有 / 未拥有 */
export type OwnedFilterMode = 'all' | 'owned' | 'unowned';

interface StoredOwned {
  version: 1;
  ids: string[];
  updatedAt: number;
}

/** 读出一份形状合法的已拥有 ID 列表（去重）；任何异常都返回空数组 */
export function readOwnedIds(storage: StorageLike | null = getBrowserStorage()): string[] {
  if (storage === null) return [];
  try {
    const raw = storage.getItem(OWNED_STORAGE_KEY);
    if (raw === null || raw === '') return [];
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return [];
    const wrapper = parsed as Record<string, unknown>;
    if (wrapper['version'] !== 1 || !Array.isArray(wrapper['ids'])) return [];
    const ids = (wrapper['ids'] as unknown[]).filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    );
    return [...new Set(ids)];
  } catch {
    return [];
  }
}

/** 写入已拥有清单；返回是否成功（存储不可用 / 配额满时返回 false，不抛错） */
export function writeOwnedIds(
  storage: StorageLike | null = getBrowserStorage(),
  ids: readonly string[],
): boolean {
  if (storage === null) return false;
  try {
    if (ids.length === 0) {
      storage.removeItem(OWNED_STORAGE_KEY);
    } else {
      const payload: StoredOwned = { version: 1, ids: [...new Set(ids)], updatedAt: Date.now() };
      storage.setItem(OWNED_STORAGE_KEY, JSON.stringify(payload));
    }
    return true;
  } catch {
    return false;
  }
}
