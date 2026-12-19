/**
 * 星谷衣橱 · 搭配存档（localStorage）
 *
 * 只持久化「当前搭配」本身：已选服饰 ID 列表 + 三套妆发（物品 + 颜色）。
 * 筛选条件、关键字、主题偏好、图鉴浏览状态都不在这里保存。
 *
 * - 读取时做严格的形状校验：损坏的存档直接忽略，绝不让页面崩掉；
 * - 写入失败（隐私模式 / 配额已满）静默降级为「不持久化」，不影响当前会话；
 * - 空搭配视为「没有存档」，写入时直接移除 key，对应「清空搭配」清掉存档的语义。
 */
import type { MakeupChoice, OutfitSnapshot } from '../types';

/** localStorage key：带数据结构版本号，将来结构变化时可平滑升级 */
export const OUTFIT_STORAGE_KEY = 'xgyc.wardrobe.outfit.v1';

/** 只依赖最小存储接口，方便在 Node 测试中注入替身 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** 存储里的外层包装：version 用于未来迁移 */
interface StoredOutfit {
  version: 1;
  snapshot: OutfitSnapshot;
}

/** 取浏览器 localStorage；不存在或不可访问（隐私模式）时返回 null */
export function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isMakeupChoice(value: unknown): value is MakeupChoice {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['itemId'] === 'string' &&
    candidate['itemId'].length > 0 &&
    typeof candidate['colorId'] === 'string' &&
    candidate['colorId'].length > 0
  );
}

/** 判断任意值是否“长得像”一份搭配快照（只校验形状，不校验数据里是否存在） */
export function isOutfitSnapshotShape(value: unknown): value is OutfitSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const clothing = candidate['clothing'];
  if (!Array.isArray(clothing) || !clothing.every((id): id is string => typeof id === 'string' && id.length > 0)) {
    return false;
  }
  for (const key of ['hair', 'brow', 'eye'] as const) {
    const choice = candidate[key];
    if (choice !== null && !isMakeupChoice(choice)) return false;
  }
  return true;
}

/** 空搭配（没有选任何服饰，也没有选任何妆发） */
export function isEmptyOutfit(snapshot: OutfitSnapshot): boolean {
  return (
    snapshot.clothing.length === 0 &&
    snapshot.hair === null &&
    snapshot.brow === null &&
    snapshot.eye === null
  );
}

/** 深拷贝一份快照，避免外部修改影响已读出的对象 */
function cloneSnapshot(snapshot: OutfitSnapshot): OutfitSnapshot {
  const cloneChoice = (choice: MakeupChoice | null): MakeupChoice | null =>
    choice === null ? null : { itemId: choice.itemId, colorId: choice.colorId };
  return {
    clothing: [...snapshot.clothing],
    hair: cloneChoice(snapshot.hair),
    brow: cloneChoice(snapshot.brow),
    eye: cloneChoice(snapshot.eye),
  };
}

/**
 * 读取存档。任何异常（JSON 损坏、结构不对、版本不认识、存储不可用）都返回 null。
 * 返回的对象是新的拷贝；里面引用的物品是否还存在由 store 进一步核对。
 */
export function readStoredOutfit(storage: StorageLike | null): OutfitSnapshot | null {
  if (storage === null) return null;
  let parsed: unknown;
  try {
    const raw = storage.getItem(OUTFIT_STORAGE_KEY);
    if (raw === null || raw === '') return null;
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const wrapper = parsed as Record<string, unknown>;
  if (wrapper['version'] !== 1) return null;
  const snapshot = wrapper['snapshot'];
  if (!isOutfitSnapshotShape(snapshot)) return null;
  return cloneSnapshot(snapshot);
}

/**
 * 写入存档：空搭配 = 移除存档；非空 = 存为 { version: 1, snapshot }。
 * 返回是否成功；存储不可用或配额满时返回 false（不抛错）。
 */
export function writeStoredOutfit(storage: StorageLike | null, snapshot: OutfitSnapshot): boolean {
  if (storage === null) return false;
  try {
    if (isEmptyOutfit(snapshot)) {
      storage.removeItem(OUTFIT_STORAGE_KEY);
    } else {
      const payload: StoredOutfit = { version: 1, snapshot: cloneSnapshot(snapshot) };
      storage.setItem(OUTFIT_STORAGE_KEY, JSON.stringify(payload));
    }
    return true;
  } catch {
    return false;
  }
}
