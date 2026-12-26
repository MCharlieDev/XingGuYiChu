import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CUSTOM_SUITS_STORAGE_KEY,
  MAX_CUSTOM_SUITS,
  isCustomSuitShape,
  readCustomSuits,
  writeCustomSuits,
  type CustomSuit,
} from '../lib/customSuitStorage';
import type { OutfitSnapshot } from '../types';

/** 内存版 localStorage：只实现 customSuitStorage 用到的三个方法 */
function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string): string | null => map.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      map.set(key, String(value));
    },
    removeItem: (key: string): void => {
      map.delete(key);
    },
  };
}

const snapshot: OutfitSnapshot = {
  clothing: ['top-001'],
  hair: { itemId: 'hair-001', colorId: 'hair-brown' },
  brow: null,
  eye: null,
};

function suit(id: string, name = `测试套装 ${id}`): CustomSuit {
  return { id, name, createdAt: 1000, snapshot };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('customSuitStorage：读写', () => {
  it('存档 key 与数量上限保持稳定（旧存档要能被找回）', () => {
    expect(CUSTOM_SUITS_STORAGE_KEY).toBe('xgyc.customsuits.v1');
    expect(MAX_CUSTOM_SUITS).toBe(30);
  });

  it('空存档 / 无 window 时读取为空数组，写入不抛错', () => {
    vi.stubGlobal('window', { localStorage: memoryStorage() });
    expect(readCustomSuits()).toEqual([]);
    vi.unstubAllGlobals();
    // Node 测试环境没有 window：静默降级
    expect(readCustomSuits()).toEqual([]);
    expect(() => writeCustomSuits([suit('s1')])).not.toThrow();
  });

  it('写入后按 version 1 包装保存，并可原样读回', () => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    writeCustomSuits([suit('s1', '星空夜行'), suit('s2')]);
    const raw = storage.getItem(CUSTOM_SUITS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({
      version: 1,
      suits: [{ id: 's1', name: '星空夜行' }, { id: 's2' }],
    });
    expect(readCustomSuits()).toEqual([suit('s1', '星空夜行'), suit('s2')]);
  });

  it('损坏的 JSON / 版本不对 / 结构不对时返回空数组而不抛错', () => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, '{not json');
    expect(readCustomSuits()).toEqual([]);
    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, JSON.stringify({ version: 2, suits: [suit('a')] }));
    expect(readCustomSuits()).toEqual([]);
    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, JSON.stringify({ version: 1, suits: 'nope' }));
    expect(readCustomSuits()).toEqual([]);
    storage.setItem(CUSTOM_SUITS_STORAGE_KEY, JSON.stringify(null));
    expect(readCustomSuits()).toEqual([]);
  });

  it('损坏的单条记录被过滤，不影响同存档里合法的套装', () => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    storage.setItem(
      CUSTOM_SUITS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        suits: [
          suit('good'),
          { id: '', name: '空 id', createdAt: 1, snapshot },
          { id: 'bad-snapshot', name: '坏快照', createdAt: 1, snapshot: { clothing: [1], hair: null, brow: null, eye: null } },
          { id: 'bad-name', name: 42, createdAt: 1, snapshot },
          null,
        ],
      }),
    );
    expect(readCustomSuits()).toEqual([suit('good')]);
  });

  it('超过 30 套时只保留前 30 套', () => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    const many: CustomSuit[] = [];
    for (let i = 1; i <= 34; i += 1) many.push(suit(`s-${i}`));
    writeCustomSuits(many);
    const loaded = readCustomSuits();
    expect(loaded).toHaveLength(MAX_CUSTOM_SUITS);
    expect(loaded[0]?.id).toBe('s-1');
    expect(loaded[29]?.id).toBe('s-30');
  });

  it('存储配额满 / setItem 抛错时写入静默失败，不抛错', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
        removeItem: () => undefined,
      },
    });
    expect(() => writeCustomSuits([suit('a')])).not.toThrow();
  });

  it('isCustomSuitShape 校验名称与快照', () => {
    expect(isCustomSuitShape(suit('a'))).toBe(true);
    expect(isCustomSuitShape({ ...suit('a'), name: 1 })).toBe(false);
    expect(isCustomSuitShape({ ...suit('a'), createdAt: '1000' })).toBe(false);
    expect(isCustomSuitShape(null)).toBe(false);
  });
});
