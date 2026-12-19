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
import { getClothingSlot, useWardrobeStore } from '../stores/wardrobe';
import { useToast } from '../composables/useToast';
import { CLOTHING_COLOR_HEX } from '../lib/clothingColors';
import { tintForStyle, type GlyphKind, type TintName } from '../lib/tints';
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
const item = computed<ClothingItem | MakeupItem | null>(() => clothing.value ?? makeup.value);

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
  if (c.category === 'suit' && c.components && c.components.length > 0) {
    fields.push({ label: '套装组件', text: c.components.join('、') });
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
        <RouterLink class="detail__back" :to="{ name: 'wiki' }">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14.5 6 8.5 12l6 6" />
          </svg>
          返回图鉴
        </RouterLink>
        <nav class="detail__crumbs" aria-label="面包屑">
          <RouterLink :to="{ name: 'wiki' }">图鉴</RouterLink>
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
            :to="{ name: 'wiki-item', params: { id: prevItem.id } }"
          >
            <small>上一件</small>
            <span>{{ prevItem.name }}</span>
          </RouterLink>
          <span v-else class="pager__spacer"></span>
          <RouterLink
            v-if="nextItem"
            class="pager__link pager__link--next"
            :to="{ name: 'wiki-item', params: { id: nextItem.id } }"
          >
            <small>下一件</small>
            <span>{{ nextItem.name }}</span>
          </RouterLink>
        </nav>
      </template>

      <!-- 没找到 -->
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
  font-size: 12.5px;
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
  font-size: 11px;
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
  font-size: 13.5px;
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
  font-size: 12.5px;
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
  font-size: 13.5px;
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
  font-size: 11.5px;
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
  font-size: 12.5px;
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
  font-size: 11px;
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
  font-size: 14.5px;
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
  font-size: 11px;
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

  .detail__crumbs {
    display: none;
  }
}
</style>
