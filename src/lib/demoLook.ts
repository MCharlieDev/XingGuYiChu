import { encodeShareCode } from './shareCode';
import type { OutfitSnapshot } from '../types';

/**
 * 试衣间「示例搭配」：奶油泡泡袖衬衫 + 星屑贝雷帽 + 微卷双马尾（樱粉）。
 * 只在地址带 ?demo=1 时用来铺一张有内容的舞台；玩家在衣橱里第一次动手时，
 * 如果自己还没有搭配，会先把这套示例完整落成真实搭配再执行这次换上 / 取下 / 换色。
 */
export const DEMO_SNAPSHOT: OutfitSnapshot = {
  clothing: ['top-001', 'accessory-001'],
  hair: { itemId: 'hair-001', colorId: 'hair-pink' },
  brow: null,
  eye: null,
};

/** 示例搭配对应的 V1 占位分享码（复制按钮在示例模式下使用） */
export const DEMO_CODE = encodeShareCode(DEMO_SNAPSHOT);
