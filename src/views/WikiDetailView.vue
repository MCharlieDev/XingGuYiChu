<script setup lang="ts">
/**
 * 图鉴详情 /wiki/:id：
 * - 服饰：展示固定颜色、固定材质、风格标签、获取途径、友邻尺码（均不可改）；
 * - 妆发：展示类别与当前物品支持的全部固定色盘色号（发色带色系）；
 * - 「用它去搭配」把条目带入当前搭配（服饰按槽位替换，妆发选中并保留已选颜色），然后跳到工作区。
 * 详情数据来自 wardrobe store 已加载的数据，不再单独请求接口。
 */
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import SiteHeader from '../components/SiteHeader.vue';
import ItemGlyph from '../components/ItemGlyph.vue';
import ModalDialog from '../components/ModalDialog.vue';
import { getClothingSlot, useWardrobeStore } from '../stores/wardrobe';
import { useToast } from '../composables/useToast';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import { glyphKindForItem, tintForStyle, type GlyphKind, type TintName } from '../lib/tints';
import { xingguangStationLinkFor } from '../lib/xingguangStation';
import {
  ACCESSORY_SLOT_LABEL,
  ACQUISITION_CHANNEL_LABEL,
  CLOTHING_CATEGORY_LABEL,
  CLOTHING_COLOR_LABEL,
  HAIR_COLOR_FAMILY_LABEL,
  MAKEUP_KIND_LABEL,
  MATERIAL_LABEL,
  SIZE_LABEL,
  STYLE_LABEL,
  type ClothingColor,
  type ClothingItem,
  type ColorSwatch,
  type HairColorOption,
  type MakeupItem,
  type Size,
  type SuitItem,
} from '../types';

interface DotView {
  label: string;
  hex: string;
}

interface FieldView {
  label: string;
  /** 纯文本值（尺码行里是「S、M 码可穿」的补充说明） */
  text?: string;
  /** 可跳转到图鉴条目的文字（如所属套装） */
  linkTo?: string;
  /** 标签胶囊值（材质、风格） */
  chips?: string[];
  /** 带色点的颜色值 */
  dots?: DotView[];
  /** 友邻尺码：S/M/L 三个小方块，on 表示可穿 */
  sizeDots?: { size: Size; on: boolean }[];
}

interface SwatchView {
  id: string;
  name: string;
  hex: string;
  /** 仅发色有：所属色系的中文名 */
  family?: string;
}

const route = useRoute();
const router = useRouter();
const store = useWardrobeStore();
const toast = useToast();

const ALL_SIZES: readonly Size[] = ['S', 'M', 'L'];

const id = computed(() => String(route.params.id ?? ''));

const clothing = computed<ClothingItem | null>(
  () => store.allClothing.find((entry) => entry.id === id.value) ?? null,
);
const makeup = computed<MakeupItem | null>(
  () => store.allMakeupItems.find((entry) => entry.id === id.value) ?? null,
);
const isClothing = computed(() => clothing.value !== null);
/** 套装：本身不是可穿戴槽位，而是多件散件组合；单独拎出来方便详情页给出「整套穿上」入口 */
const suit = computed<SuitItem | null>(() => {
  const c = clothing.value;
  return c !== null && c.category === 'suit' ? c : null;
});
const isSuit = computed(() => suit.value !== null);
const suitInfo = computed(() => (suit.value ? store.suitPartInfo(suit.value) : null));
const suitOwned = computed(() => (suit.value ? store.suitOwnedInfo(suit.value) : null));
const item = computed<ClothingItem | MakeupItem | null>(() => clothing.value ?? makeup.value);

/** 是否从工作区翻面进来（返回时回工作区并恢复滚动位置） */
const fromWardrobe = computed(() => route.query.from === 'wardrobe');
const backTo = computed(() =>
  fromWardrobe.value ? { name: 'wardrobe' } : { name: 'wiki' },
);
const backLabel = computed(() => (fromWardrobe.value ? '返回工作区' : '返回图鉴'));

/** 详情页内翻页 / 组件跳转都保留 from=wardrobe，方便一路返回工作区 */
function detailLink(itemId: string): { name: string; params: { id: string }; query?: { from: string } } {
  return {
    name: 'wiki-item',
    params: { id: itemId },
    ...(fromWardrobe.value ? { query: { from: 'wardrobe' } } : {}),
  };
}

/** 当前条目（非套装）是否已拥有 */
const owned = computed(() => (item.value ? store.isOwned(item.value.id) : false));

/** 非套装：已拥有 / 标记已拥有 */
const ownedLabel = computed(() => (owned.value ? '已拥有 · 点击取消' : '标记已拥有'));

/**
 * 单品服饰详情底部的「去星光小站搜」：
 * 只对「格连商店购买」的单品服饰出现；套装与妆发没有，TapTap / 受限 WebView 下也不渲染。
 */
const stationLink = computed(() => {
  const current = clothing.value;
  if (current === null || isSuit.value) return null;
  return xingguangStationLinkFor(current);
});

/** 套装三态按钮文案 */
const suitOwnedLabel = computed(() => {
  const info = suitOwned.value;
  if (info === null) return '';
  if (info.complete) return '整套已拥有';
  if (info.owned > 0) return `已拥有 ${info.owned}/${info.total} · 标记整套`;
  return '标记整套已拥有';
});

/** 取消整套已拥有确认弹窗 */
const cancelOwnedOpen = ref(false);

function toggleOwned(): void {
  const current = item.value;
  if (!current) return;
  const next = store.toggleOwned(current.id);
  toast.success(next ? `已标记「${current.name}」为已拥有` : `已取消「${current.name}」的已拥有标记`);
}

/** 套装拥有按钮：未全拥有 → 一键补齐；全拥有 → 弹确认再整套取消 */
function onSuitOwnedClick(): void {
  const s = suit.value;
  const info = suitOwned.value;
  if (!s || !info) return;
  if (info.complete) {
    cancelOwnedOpen.value = true;
    return;
  }
  store.setOwnedMany(store.suitOwnedIds(s), true);
  toast.success(`已把「${s.name}」的 ${info.total} 件组件标为已拥有`);
}

function confirmCancelSuitOwned(): void {
  const s = suit.value;
  const info = suitOwned.value;
  if (!s || !info) return;
  store.setOwnedMany(store.suitOwnedIds(s), false);
  cancelOwnedOpen.value = false;
  toast.success(`已取消「${s.name}」的整套已拥有标记`);
}

/** 左上角小标签 / 部位文案 */
const kindPill = computed(() => {
  const c = clothing.value;
  if (c) {
    return c.category === 'accessory'
      ? `饰品 · ${ACCESSORY_SLOT_LABEL[c.accessorySlot]}`
      : CLOTHING_CATEGORY_LABEL[c.category];
  }
  const m = makeup.value;
  return m ? `妆发 · ${MAKEUP_KIND_LABEL[m.kind]}` : '';
});

const tintName = computed<TintName>(() => {
  if (clothing.value) return tintForStyle(clothing.value.styles[0]);
  const kind = makeup.value?.kind;
  if (kind === 'hair') return 'clay';
  if (kind === 'eye') return 'violet';
  return 'honey';
});

const glyphKind = computed<GlyphKind>(() => {
  if (suit.value) return 'suit';
  const c = clothing.value;
  if (c !== null && c.category !== 'suit') return getClothingSlot(c);
  return makeup.value?.kind ?? 'hair';
});

/** bwiki 真实物品图：有 image 就显示，加载失败回退到占位字形（与列表卡同一套策略） */
const imageFailed = ref(false);
watch(
  () => item.value?.image,
  () => {
    imageFailed.value = false;
  },
);
const showImage = computed(() => Boolean(item.value?.image) && !imageFailed.value);

const leadText = computed(() => {
  if (suit.value) {
    return '套装由多件散件组成：穿上整套会把下面每一件分别带进搭配，之后在工作区也能单独换掉其中任意一件。';
  }
  return isClothing.value
    ? '颜色和材质由游戏固定，不能更换；下面是它的全部固定词条。'
    : '颜色可以在固定色盘里更换，下面是这款妆发当前支持的全部色号。';
});

/** 服饰与妆发共用的补充词条：稀有度、获取途径原文、限时活动、相关友邻、所属套装 */
function metaFieldsOf(entry: ClothingItem | MakeupItem): FieldView[] {
  const fields: FieldView[] = [];
  if (typeof entry.rarity === 'number' && entry.rarity > 0) {
    fields.push({ label: '稀有度', text: '★'.repeat(Math.min(6, entry.rarity)) });
  }
  fields.push({
    label: '获取途径',
    text: entry.sourceText ?? (entry.source ? ACQUISITION_CHANNEL_LABEL[entry.source] : '未标注'),
  });
  if (entry.activity) fields.push({ label: '活动', text: entry.activity });
  if (entry.relatedNeighbors && entry.relatedNeighbors.length > 0) {
    fields.push({ label: '相关友邻', chips: [...entry.relatedNeighbors] });
  }
  if (!('kind' in entry) && entry.category !== 'suit' && entry.setName) {
    const suit = store.allClothing.find(
      (candidate) => candidate.category === 'suit' && candidate.name === entry.setName,
    );
    fields.push({ label: '所属套装', text: entry.setName, linkTo: suit?.id });
  }
  return fields;
}

/** 服饰的固定词条（顺序：部位 → 颜色 → 材质 → 风格 → 套装组件/尺码 → 补充词条） */
const clothingFields = computed<FieldView[]>(() => {
  const c = clothing.value;
  if (!c) return [];
  const fields: FieldView[] = [{ label: '部位', text: kindPill.value }];
  // bwiki 的二级分类（如 连体裤 / 连衣裙 / 帽子），比大类更具体
  if (c.subCategory) fields.push({ label: '细分类别', text: c.subCategory });
  if (c.colors.length > 0) {
    fields.push({
      label: '固定颜色',
      dots: c.colors.map((color: ClothingColor) => ({
        label: CLOTHING_COLOR_LABEL[color],
        hex: CLOTHING_COLOR_HEX[color],
      })),
    });
  } else {
    fields.push({ label: '固定颜色', text: '未标注' });
  }
  if (c.materials.length > 0) {
    fields.push({ label: '固定材质', chips: c.materials.map((material) => MATERIAL_LABEL[material]) });
  } else {
    fields.push({ label: '固定材质', text: '未标注' });
  }
  if (c.styles.length > 0) {
    fields.push({ label: '风格标签', chips: c.styles.map((style) => STYLE_LABEL[style]) });
  } else {
    fields.push({ label: '风格标签', text: '未标注' });
  }
  // 套装本身不是一个可穿的尺码单位（尺码属于里面的每件散件），所以套装不显示尺码行
  if (c.category !== 'suit') {
    const missing = ALL_SIZES.filter((size) => !c.availableSizes.includes(size));
    if (c.availableSizes.length === 0) {
      fields.push({ label: '友邻尺码', text: '暂未标注尺码' });
    } else {
      const sizeText =
        missing.length === 0
          ? `${c.availableSizes.join('、')} 码均可穿`
          : `${c.availableSizes.join('、')} 码可穿 · ${missing.join('、')} 码不可穿`;
      fields.push({
        label: '友邻尺码',
        sizeDots: ALL_SIZES.map((size) => ({ size, on: c.availableSizes.includes(size) })),
        text: sizeText,
      });
    }
  }
  fields.push(...metaFieldsOf(c));
  return fields;
});

interface SuitPartCard {
  key: string;
  id: string | null;
  name: string;
  image: string | null;
  label: string;
  overridden: boolean;
  worn: boolean;
}

/** 套装组件卡片：缩略图 + 名称 + 槽位；可点击 / 回车进入该组件的图鉴详情 */
const suitPartCards = computed<SuitPartCard[]>(() => {
  const info = suitInfo.value;
  if (!info) return [];
  return info.parts.map((part, index) => ({
    key: `${part.item?.id ?? 'missing'}-${index}`,
    id: part.item?.id ?? null,
    name: part.item?.name ?? part.component,
    image: part.item?.image ?? null,
    label: part.label || '未识别',
    overridden: part.overridden,
    worn: part.worn,
  }));
});

/** 组件缩略图加载失败时回退到线稿字形（记住失败的 key，避免反复请求） */
const failedPartImages = ref<string[]>([]);

function partGlyphKind(card: SuitPartCard): GlyphKind {
  const part = suitInfo.value?.parts.find(
    (entry, index) => `${entry.item?.id ?? 'missing'}-${index}` === card.key,
  );
  return part?.item ? glyphKindForItem(part.item) : 'suit';
}

/** 妆发的补充词条（与服饰共用的 metaFieldsOf） */
const makeupMetaFields = computed<FieldView[]>(() =>
  makeup.value ? metaFieldsOf(makeup.value) : [],
);

/** 妆发可选色号：从固定色盘里按物品的 availableColorIds 过滤 */
const makeupSwatches = computed<SwatchView[]>(() => {
  const m = makeup.value;
  const colors = store.palette;
  if (!m || colors === null) return [];
  // palette[kind] 在 hair 时元素为 HairColorOption（带 family），brow/eye 时是普通 ColorSwatch
  const palette: readonly ColorSwatch[] = colors[m.kind];
  return palette
    .filter((color) => m.availableColorIds.includes(color.id))
    .map((color) => ({
      id: color.id,
      name: color.name,
      hex: color.hex,
      family:
        m.kind === 'hair' && 'family' in color
          ? HAIR_COLOR_FAMILY_LABEL[(color as HairColorOption).family]
          : undefined,
    }));
});

const isSelected = computed(() => {
  const c = clothing.value;
  if (c) {
    if (c.category === 'suit') return store.suitPartInfo(c).complete;
    return store.selectedClothing[getClothingSlot(c)] === c.id;
  }
  const m = makeup.value;
  return m ? store.makeupSelection[m.kind]?.itemId === m.id : false;
});

const useLabel = computed(() => {
  const info = suitInfo.value;
  if (info !== null) {
    if (info.complete) return '已整套穿上 · 去工作区';
    return info.worn > 0 ? '补全整套 · 去工作区' : '穿上整套';
  }
  return isSelected.value ? '已带入搭配 · 去工作区' : '用它去搭配';
});

/** 同类条目里的上一件 / 下一件（方便连续翻图鉴） */
const siblings = computed<readonly (ClothingItem | MakeupItem)[]>(() =>
  isClothing.value ? store.allClothing : store.allMakeupItems,
);
const currentIndex = computed(() => siblings.value.findIndex((entry) => entry.id === id.value));
const prevItem = computed<ClothingItem | MakeupItem | null>(() =>
  currentIndex.value > 0 ? siblings.value[currentIndex.value - 1] ?? null : null,
);
const nextItem = computed<ClothingItem | MakeupItem | null>(() => {
  const list = siblings.value;
  const index = currentIndex.value;
  return index >= 0 && index < list.length - 1 ? list[index + 1] ?? null : null;
});

/** 带入搭配：服饰按槽位选择（自动替换冲突部位），妆发选中具体物品；然后跳工作区 */
function useInOutfit(): void {
  const c = clothing.value;
  const m = makeup.value;
  if (c) {
    // 套装不是槽位：把它下面的散件逐件带上；散件则走原来的按槽位替换
    if (c.category === 'suit') store.applySuit(c.id);
    else store.selectClothing(c.id);
  } else if (m) {
    // 已选同一件时不再调用 selectMakeup，避免把用户挑好的颜色重置为第一个色号
    if (store.makeupSelection[m.kind]?.itemId !== m.id) store.selectMakeup(m.kind, m.id);
  } else {
    return;
  }
  toast.success(`已把「${item.value?.name ?? ''}」带入搭配`);
  void router.push({ name: 'wardrobe' });
}

onMounted(() => {
  if (store.status === 'idle') void store.loadWardrobe();
});
</script>

<template>
  <div class="detail-page">
    <SiteHeader />

    <main class="detail">
      <div class="detail__top">
        <RouterLink class="detail__back" :to="backTo">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14.5 6 8.5 12l6 6" />
          </svg>
          {{ backLabel }}
        </RouterLink>
        <nav class="detail__crumbs" aria-label="面包屑">
          <RouterLink :to="backTo">{{ fromWardrobe ? '工作区' : '图鉴' }}</RouterLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ item?.name ?? '条目详情' }}</span>
        </nav>
      </div>

      <!-- 加载中 -->
      <div
        v-if="store.status === 'loading' || store.status === 'idle'"
        class="detail__state card"
        role="status"
        aria-live="polite"
      >
        <span class="spinner" aria-hidden="true"></span>
        <p class="detail__state-title">正在翻开这一页…</p>
      </div>

      <!-- 加载失败 -->
      <div v-else-if="store.status === 'error'" class="detail__state card" role="alert">
        <p class="detail__state-title">图鉴加载失败</p>
        <p class="detail__state-text">{{ store.error ?? '请检查网络后再试一次。' }}</p>
        <button type="button" class="btn btn-soft detail__state-btn" @click="store.loadWardrobe()">重新加载</button>
      </div>

      <!-- 找到条目 -->
      <template v-else-if="item">
        <article
          class="detail__card card"
          :style="{
            '--tint-bg': `var(--tint-${tintName}-bg)`,
            '--tint-ink': `var(--tint-${tintName}-ink)`,
          }"
        >
          <div class="detail__art">
            <span class="detail__pill">{{ kindPill }}</span>
            <span class="detail__ring" aria-hidden="true"></span>
            <span class="detail__glyph" :class="{ 'has-image': showImage }">
              <img
                v-if="showImage"
                class="detail__img"
                :src="item.image"
                alt=""
                decoding="async"
                draggable="false"
                @error="imageFailed = true"
              />
              <ItemGlyph v-else :kind="glyphKind" />
            </span>
          </div>

          <div class="detail__body">
            <p class="detail__eyebrow">{{ isSuit ? '套装图鉴' : isClothing ? '服饰图鉴' : '妆发图鉴' }}</p>
            <h1 class="detail__name">{{ item.name }}</h1>
            <p class="detail__id"><span class="mono">{{ item.id }}</span></p>
            <p class="detail__lead">{{ leadText }}</p>

            <!-- 服饰：固定词条 -->
            <template v-if="isClothing">
              <dl class="fields">
                <div v-for="field in clothingFields" :key="field.label" class="field">
                  <dt class="field__label">{{ field.label }}</dt>
                  <dd class="field__value">
                    <span v-if="field.dots" class="value-dots">
                      <span v-for="dot in field.dots" :key="dot.label" class="value-dot">
                        <i :style="{ background: dot.hex }" aria-hidden="true"></i>{{ dot.label }}
                      </span>
                    </span>
                    <span v-else-if="field.chips" class="value-chips">
                      <span v-for="chip in field.chips" :key="chip" class="value-chip">{{ chip }}</span>
                    </span>
                    <template v-else-if="field.sizeDots">
                      <span class="value-sizes">
                        <span
                          v-for="flag in field.sizeDots"
                          :key="flag.size"
                          class="value-size"
                          :class="{ 'is-on': flag.on }"
                          :aria-label="`${SIZE_LABEL[flag.size]} 码${flag.on ? '可穿' : '不可穿'}`"
                        >{{ flag.size }}</span>
                      </span>
                      <span class="value-size-text">{{ field.text }}</span>
                    </template>
                    <RouterLink
                      v-else-if="field.linkTo"
                      class="field__link"
                      :to="{ name: 'wiki-item', params: { id: field.linkTo } }"
                    >
                      {{ field.text }}
                    </RouterLink>
                    <template v-else>{{ field.text }}</template>
                  </dd>
                </div>
              </dl>

              <!-- 套装：组件卡片（可点进对应组件的图鉴详情） -->
              <section v-if="isSuit && suitPartCards.length > 0" class="suit-parts" aria-label="套装组件">
                <header class="suit-parts__head">
                  <h2 class="suit-parts__title">套装组件 <span>{{ suitPartCards.length }} 件</span></h2>
                  <p class="suit-parts__hint">点一张卡片看它的固定词条；标「已穿」的是你当前正穿着的那件。</p>
                </header>
                <ul class="suit-parts__grid">
                  <li v-for="card in suitPartCards" :key="card.key">
                    <component
                      :is="card.id ? RouterLink : 'div'"
                      class="suit-part"
                      :class="{
                        'is-worn': card.worn,
                        'is-overridden': card.overridden,
                        'suit-part--static': !card.id,
                      }"
                      :to="card.id ? detailLink(card.id) : undefined"
                      :aria-label="card.id ? `查看「${card.name}」的图鉴详情` : undefined"
                    >
                      <span class="suit-part__thumb">
                        <img
                          v-if="card.image && !failedPartImages.includes(card.key)"
                          :src="card.image"
                          alt=""
                          loading="lazy"
                          decoding="async"
                          draggable="false"
                          @error="failedPartImages = [...failedPartImages, card.key]"
                        />
                        <ItemGlyph v-else :kind="partGlyphKind(card)" />
                      </span>
                      <span class="suit-part__text">
                        <span class="suit-part__name">{{ card.name }}</span>
                        <span class="suit-part__meta">
                          <span class="suit-part__slot">{{ card.label }}</span>
                          <span v-if="card.worn" class="suit-part__flag">已穿</span>
                          <span v-if="card.overridden" class="suit-part__flag suit-part__flag--muted">重复部位</span>
                          <span
                            v-if="card.id && store.isOwned(card.id)"
                            class="suit-part__flag suit-part__flag--owned"
                          >已拥有</span>
                        </span>
                      </span>
                      <svg
                        v-if="card.id"
                        class="suit-part__arrow"
                        viewBox="0 0 24 24"
                        width="14"
                        height="14"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.3"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </component>
                  </li>
                </ul>
              </section>

              <p class="detail__note">
                以上词条都是物品自带的固定属性，不能在本工具里修改；组搭配时只会按它们筛选和展示。
              </p>
            </template>

            <!-- 妆发：可选色号 -->
            <template v-else>
              <dl class="fields">
                <div class="field">
                  <dt class="field__label">类别</dt>
                  <dd class="field__value">{{ kindPill }}</dd>
                </div>
                <div class="field">
                  <dt class="field__label">可选颜色</dt>
                  <dd class="field__value">共 {{ makeupSwatches.length }} 种</dd>
                </div>
                <div v-for="field in makeupMetaFields" :key="field.label" class="field">
                  <dt class="field__label">{{ field.label }}</dt>
                  <dd class="field__value">
                    <span v-if="field.chips" class="value-chips">
                      <span v-for="chip in field.chips" :key="chip" class="value-chip">{{ chip }}</span>
                    </span>
                    <template v-else>{{ field.text }}</template>
                  </dd>
                </div>
              </dl>
              <ul v-if="makeupSwatches.length > 0" class="palette" :aria-label="`可选颜色共 ${makeupSwatches.length} 种`">
                <li v-for="swatch in makeupSwatches" :key="swatch.id" class="palette__item">
                  <i class="palette__dot" :style="{ background: swatch.hex }" aria-hidden="true"></i>
                  <span class="palette__text">
                    <strong>{{ swatch.name }}</strong>
                    <small v-if="swatch.family">{{ swatch.family }}</small>
                  </span>
                </li>
              </ul>
              <p v-else class="detail__note">这款妆发暂未配置可用色号。</p>
              <p class="detail__note">
                颜色来自固定色盘：发色按色系、眉色与瞳色按固定色号，不是连续调色盘；当前物品不支持的色号不会出现在这里。
              </p>
            </template>

            <div class="detail__actions">
              <button type="button" class="btn btn-primary detail__use" @click="useInOutfit">
                {{ useLabel }}
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 12h13M13 6.5l5.5 5.5L13 17.5" />
                </svg>
              </button>
              <button
                v-if="!isSuit"
                type="button"
                class="btn detail__owned"
                :class="{ 'is-owned': owned }"
                :aria-pressed="owned"
                @click="toggleOwned"
              >
                <svg v-if="owned" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 12.5 10 17.5 19 7" />
                </svg>
                <svg v-else viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {{ ownedLabel }}
              </button>
              <button
                v-else
                type="button"
                class="btn detail__owned"
                :class="{ 'is-owned': suitOwned?.complete }"
                :aria-pressed="suitOwned?.complete ?? false"
                @click="onSuitOwnedClick"
              >
                <svg v-if="suitOwned?.complete" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 12.5 10 17.5 19 7" />
                </svg>
                <svg v-else viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {{ suitOwnedLabel }}
              </button>
              <a
                v-if="stationLink"
                class="detail__station"
                :href="stationLink"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`在星光小站搜索「${item?.name ?? ''}」`"
              >
                去星光小站搜
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M8 16 16 8M9 8h7v7" />
                </svg>
              </a>
            </div>
            <p class="detail__hint">
              <template v-if="isSuit">
                穿上整套会把组件里的散件逐件带进搭配（每件按自己的槽位替换冲突部位）；组件里原本就是同一部位的多件，以列表里靠后的那件为准。
              </template>
              <template v-else>
                带入后只会替换冲突的部位（例如连体衣会替换上装和下装），其他已选单品保持不变。
              </template>
            </p>
          </div>
        </article>

        <!-- 同类上一条 / 下一条 -->
        <nav v-if="prevItem || nextItem" class="pager" aria-label="同类条目">
          <RouterLink
            v-if="prevItem"
            class="pager__link pager__link--prev"
            :to="detailLink(prevItem.id)"
          >
            <small>上一件</small>
            <span>{{ prevItem.name }}</span>
          </RouterLink>
          <span v-else class="pager__spacer"></span>
          <RouterLink
            v-if="nextItem"
            class="pager__link pager__link--next"
            :to="detailLink(nextItem.id)"
          >
            <small>下一件</small>
            <span>{{ nextItem.name }}</span>
          </RouterLink>
        </nav>
      </template>

      <!-- 没找到：必须紧跟在加载 / 失败 / 找到的 v-if 链之后，中间不能插入其他 v-if，否则 v-else 会挂到那个 v-if 上 -->
      <div v-else class="detail__state card">
        <span class="detail__state-art" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5M8.5 11h5" />
          </svg>
        </span>
        <p class="detail__state-title">图鉴里没有这一件</p>
        <p class="detail__state-text">编号「{{ id }}」不在当前数据里，可能已改名或尚未收录。</p>
        <RouterLink class="btn btn-soft detail__state-btn" :to="{ name: 'wiki' }">回到图鉴查询</RouterLink>
      </div>

      <!-- 取消整套已拥有：二次确认（独立的条件链，与详情状态无关） -->
      <ModalDialog
        v-if="cancelOwnedOpen && suit"
        title="取消整套已拥有？"
        @close="cancelOwnedOpen = false"
      >
        <p class="confirm-owned__text">
          会把「{{ suit.name }}」的 {{ suitOwned?.total ?? 0 }} 件组件都改为未拥有，包括你单独标过的。
        </p>
        <template #footer>
          <button type="button" class="btn btn-soft confirm-owned__btn" @click="cancelOwnedOpen = false">取消</button>
          <button type="button" class="btn btn-danger confirm-owned__btn" @click="confirmCancelSuitOwned">确认取消</button>
        </template>
      </ModalDialog>
    </main>
  </div>
</template>

<style scoped>
.detail-page {
  min-height: 100dvh;
  background-color: var(--bg);
}

.detail {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: clamp(18px, 2.4vw, 28px) calc(clamp(16px, 2.8vw, 32px) + var(--safe-right))
    calc(56px + var(--safe-bottom)) calc(clamp(16px, 2.8vw, 32px) + var(--safe-left));
}

.detail__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 18px;
  margin-bottom: 16px;
}

.detail__back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 0 14px 0 9px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 600;
  transition:
    color 0.18s ease,
    border-color 0.18s ease;
}

.detail__back:hover {
  color: var(--ink);
  border-color: var(--line-strong);
}

.detail__crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
  color: var(--muted);
}

.detail__crumbs a {
  color: var(--muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.detail__crumbs a:hover {
  color: var(--ink);
}

.detail__crumbs span[aria-current] {
  color: var(--ink-soft);
}

/* ---------- 卡片 ---------- */
.detail__card {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--r-xl);
  background: var(--card);
  box-shadow: var(--shadow-card);
}

.detail__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 420px;
  overflow: hidden;
  background: var(--tint-bg);
}

.detail__pill {
  position: absolute;
  top: 18px;
  left: 18px;
  z-index: 1;
  padding: 4px 12px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--card) 72%, transparent);
  color: var(--tint-ink);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.04em;
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.detail__ring {
  position: absolute;
  width: 64%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px dashed var(--tint-ink);
  opacity: 0.28;
}

.detail__glyph {
  position: relative;
  display: block;
  width: 46%;
  aspect-ratio: 1;
  color: var(--tint-ink);
}

.detail__glyph.has-image {
  width: 72%;
}

.detail__img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 14px 22px rgba(40, 30, 20, 0.18));
}

.field__link {
  color: var(--primary);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}

.field__link:hover {
  color: var(--primary-strong);
}

.detail__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: clamp(22px, 3.2vw, 40px) clamp(20px, 3.2vw, 42px) clamp(20px, 3vw, 34px);
}

.detail__eyebrow {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.22em;
  color: var(--muted);
}

.detail__name {
  margin-top: 8px;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(28px, 3.4vw, 40px);
  line-height: 1.2;
  letter-spacing: 0.04em;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.detail__id {
  margin-top: 8px;
  font-size: 12px;
  color: var(--muted);
}

.detail__id .mono {
  padding: 2px 8px;
  border-radius: 7px;
  background: var(--surface-2);
  color: var(--ink-soft);
  letter-spacing: 0.02em;
}

.detail__lead {
  margin-top: 14px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--ink-soft);
}

.detail__note {
  margin-top: 12px;
  font-size: 12px;
  line-height: 1.75;
  color: var(--muted);
}

/* ---------- 词条列表 ---------- */
.fields {
  margin: 18px 0 0;
  padding: 0;
}

.field {
  display: grid;
  grid-template-columns: 82px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  padding: 11px 0;
  border-top: 1px dashed var(--line);
}

.field:first-child {
  border-top-style: solid;
}

.field__label {
  padding-top: 2px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  letter-spacing: 0.02em;
}

.field__value {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin: 0;
  min-height: 24px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.value-dots {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px 14px;
}

.value-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.value-dot i {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  box-shadow:
    0 0 0 1px var(--line-strong),
    inset 0 0 0 2px color-mix(in srgb, var(--card) 24%, transparent);
}

.value-chips {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
}

.value-chip {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 11px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}

.value-sizes {
  display: inline-flex;
  gap: 5px;
}

.value-size {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 700;
  opacity: 0.5;
  line-height: 1;
}

.value-size.is-on {
  opacity: 1;
  border-color: var(--line-strong);
  background: var(--surface-2);
  color: var(--ink);
}

.value-size-text {
  font-size: 13px;
  color: var(--ink-soft);
}

/* ---------- 妆发色盘 ---------- */
.palette {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 8px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.palette__item {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--bg-elevated);
}

.palette__dot {
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  box-shadow:
    0 0 0 1px var(--line-strong),
    inset 0 0 0 3px color-mix(in srgb, var(--card) 26%, transparent);
}

.palette__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}

.palette__text strong {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}

.palette__text small {
  margin-top: 1px;
  font-size: 12px;
  color: var(--muted);
}

/* ---------- 操作 ---------- */
.detail__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}

.detail__use {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 200px;
  height: 48px;
  padding: 0 26px;
  font-size: 14px;
}

.detail__owned {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 48px;
  padding: 0 22px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--ink-soft);
  font-size: 14px;
  font-weight: 600;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease;
}

.detail__owned:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.detail__owned.is-owned {
  border-color: color-mix(in srgb, var(--primary) 42%, transparent);
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}

.detail__owned:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* 去星光小站搜：详情页底部的次级外链入口（只对格连商店购买的单品出现） */
.detail__station {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 48px;
  padding: 0 20px;
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  color: var(--primary);
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
  transition: background-color 0.18s ease;
}

.detail__station:hover {
  background: var(--primary-soft);
}

.detail__station:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.detail__station svg {
  flex: none;
  width: 14px;
  height: 14px;
}

/* ---------- 套装组件卡片 ---------- */
.suit-parts {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.suit-parts__head {
  margin-bottom: 10px;
}

.suit-parts__title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.suit-parts__title span {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.suit-parts__hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
}

.suit-parts__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.suit-part {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  height: 100%;
  padding: 8px 8px 10px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--bg-elevated);
  color: var(--ink);
  text-decoration: none;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s var(--ease-out);
}

a.suit-part:hover {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-xs);
  transform: translateY(-2px);
}

a.suit-part:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.suit-part.is-worn {
  border-color: color-mix(in srgb, var(--primary) 42%, transparent);
}

.suit-part.is-overridden {
  opacity: 0.72;
}

.suit-part--static {
  cursor: default;
}

.suit-part__thumb {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1 / 0.8;
  padding: 4px;
  overflow: hidden;
  border-radius: 11px;
  background: var(--surface-2);
  color: var(--ink-soft);
}

.suit-part__thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.suit-part__thumb :deep(svg) {
  width: 58%;
  height: auto;
}

.suit-part__text {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.suit-part__name {
  display: -webkit-box;
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.suit-part__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.suit-part__slot {
  padding: 1px 7px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.6;
  letter-spacing: 0.02em;
}

.suit-part__flag {
  padding: 1px 6px;
  border-radius: var(--r-pill);
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.6;
}

.suit-part__flag--muted {
  background: var(--surface-2);
  color: var(--muted);
}

.suit-part__flag--owned {
  background: var(--primary);
  color: var(--on-primary);
}

.suit-part__arrow {
  position: absolute;
  top: 13px;
  right: 11px;
  color: var(--muted);
}

/* ---------- 取消整套已拥有确认 ---------- */
.confirm-owned__text {
  font-size: 14px;
  line-height: 1.85;
  color: var(--ink-soft);
}

.confirm-owned__btn {
  min-width: 96px;
}

.detail__hint {
  margin-top: 10px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--muted);
}

/* ---------- 翻页 ---------- */
.pager {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 12px;
  margin-top: 18px;
}

.pager__spacer {
  flex: 0 0 auto;
}

.pager__link {
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-width: 48%;
  padding: 10px 16px;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  background: var(--card);
  box-shadow: var(--shadow-xs);
  color: var(--ink);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s var(--ease-out);
}

.pager__link:hover {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-card);
  transform: translateY(-2px);
}

.pager__link small {
  font-size: 12px;
  color: var(--muted);
}

.pager__link span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
}

.pager__link--next {
  margin-left: auto;
  text-align: right;
}

/* ---------- 状态卡 ---------- */
.detail__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 320px;
  padding: 40px 24px;
  text-align: center;
  border: 1px solid var(--line);
  border-radius: var(--r-xl);
  background: var(--card);
}

.detail__state-art {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  margin-bottom: 6px;
  border-radius: 22px;
  background: var(--tint-lake-bg);
  color: var(--tint-lake-ink);
}

.detail__state-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.detail__state-text {
  max-width: 400px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.detail__state-btn {
  display: inline-flex;
  align-items: center;
  height: 40px;
  margin-top: 8px;
  padding: 0 22px;
  font-size: 13px;
}

.spinner {
  width: 30px;
  height: 30px;
  margin-bottom: 6px;
  border: 3px solid var(--surface-3);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ---------- 响应式 ---------- */
@media (max-width: 820px) {
  .detail__card {
    grid-template-columns: minmax(0, 1fr);
  }

  .detail__art {
    min-height: 240px;
    aspect-ratio: 16 / 9;
  }

  .detail__glyph {
    width: auto;
    height: 58%;
    aspect-ratio: 1;
  }

  .detail__glyph.has-image {
    width: auto;
    height: 86%;
  }

  .detail__ring {
    width: auto;
    height: 74%;
    aspect-ratio: 1;
  }
}

@media (max-width: 560px) {
  .detail__body {
    padding: 20px 18px 22px;
  }

  .field {
    grid-template-columns: 74px minmax(0, 1fr);
    gap: 8px;
  }

  .detail__use {
    width: 100%;
  }

  .detail__owned {
    width: 100%;
  }

  .detail__station {
    width: 100%;
  }

  .detail__crumbs {
    display: none;
  }
}
</style>
