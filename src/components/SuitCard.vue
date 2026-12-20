<script setup lang="ts">
/**
 * 套装卡片（套装页专用）：
 * - 套装是「多件散件拼在一起」的组合，本身不占穿戴槽位；点「整套穿上」时由 SuitCard 调用
 *   store.toggleSuit，把组件里每一件散件按自己的槽位分别穿上（可以在之后单独替换）；
 * - 组件清单每一行用「小图 + 名称 + 部位」展示，并标出已穿 / 未穿 / 同部位重叠（以靠后的那件为准）；
 *   窄屏（≤640px）默认只露前 3 件，其余折在「展开其余 N 件」里，避免一张卡片占掉大半屏；
 * - 按钮三态：还没穿 = 整套穿上；穿了一部分 = 补全整套；全部穿上 = 整套脱下。
 */
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { ACQUISITION_CHANNEL_LABEL, STYLE_LABEL, type SuitItem } from '../types';
import { useWardrobeStore } from '../stores/wardrobe';
import { tintForStyle, type TintName } from '../lib/tints';
import { useToast } from '../composables/useToast';
import { useMediaQuery } from '../composables/useMediaQuery';
import ItemGlyph from './ItemGlyph.vue';
import ItemThumb from './ItemThumb.vue';

const props = defineProps<{ suit: SuitItem }>();

const store = useWardrobeStore();
const toast = useToast();

const info = computed(() => store.suitPartInfo(props.suit));

/** 窄屏默认最多展示 3 个部件，点「展开其余 N 件」再看全部 */
const isNarrow = useMediaQuery('(max-width: 640px)');
const expanded = ref(false);
const visibleParts = computed(() => {
  const parts = info.value.parts;
  return isNarrow.value && !expanded.value ? parts.slice(0, 3) : parts;
});
const hiddenPartCount = computed(() => Math.max(0, info.value.parts.length - 3));
watch(isNarrow, (narrow) => {
  if (!narrow) expanded.value = false;
});
watch(
  () => props.suit.id,
  () => {
    expanded.value = false;
  },
);
const tintName = computed<TintName>(() => tintForStyle(props.suit.styles[0]));
const styleLabels = computed(() => props.suit.styles.map((style) => STYLE_LABEL[style]));
const sourceLabel = computed(
  () => props.suit.sourceText ?? ACQUISITION_CHANNEL_LABEL[props.suit.source],
);
const rarityStars = computed(() =>
  typeof props.suit.rarity === 'number' && props.suit.rarity > 0
    ? '★'.repeat(Math.min(6, props.suit.rarity))
    : '',
);

/** 跟其他卡片一样：有真实图就显示，加载失败回退到套装占位字形 */
const imageFailed = ref(false);
/** 套装图是否已加载完成（加载中显示流光占位并淡入） */
const imageLoaded = ref(false);
watch(
  () => props.suit.image,
  () => {
    imageFailed.value = false;
    imageLoaded.value = false;
  },
);
const showImage = computed(() => Boolean(props.suit.image) && !imageFailed.value);

const actionLabel = computed(() => {
  if (info.value.complete) return '整套脱下';
  return info.value.worn > 0 ? '补全整套' : '整套穿上';
});

const progressLabel = computed(() => {
  if (info.value.complete) return '已整套穿上';
  if (info.value.worn > 0) return `已穿 ${info.value.worn} / ${info.value.total} 件`;
  return '还没穿上这套';
});

const conflictText = computed(() =>
  info.value.conflicts.map((item) => `${item.label} ×${item.count}`).join('、'),
);

function partAria(part: (typeof info.value.parts)[number]): string {
  if (part.item === null || part.slot === null) return `${part.component}：数据里没有找到对应的散件`;
  const state = part.overridden
    ? '与同套另一件占用同一部位，以靠后的那件为准，这一件不会生效'
    : part.worn
      ? '已穿'
      : '未穿';
  return `${part.label}：${part.item.name}，${state}`;
}

function partStateText(part: (typeof info.value.parts)[number]): string {
  if (part.item === null || part.slot === null) return '未找到散件';
  return part.overridden ? '以另一件为准' : part.worn ? '已穿' : part.label;
}

/** 整套穿上 / 脱下（或把缺的那几件补齐） */
function toggleSuit(): void {
  const applied = store.toggleSuit(props.suit.id);
  toast.success(applied ? `已穿上「${props.suit.name}」整套` : `已脱下「${props.suit.name}」整套`);
}
</script>

<template>
  <article class="suit card" :class="{ 'is-worn': info.complete }">
    <div
      class="suit__art"
      :class="{ 'is-image-loading': showImage && !imageLoaded }"
      :style="{
        '--tint-bg': `var(--tint-${tintName}-bg)`,
        '--tint-ink': `var(--tint-${tintName}-ink)`,
      }"
      aria-hidden="true"
    >
      <span class="suit__badge">套装</span>
      <span class="suit__art-glyph" :class="{ 'has-image': showImage }">
        <img
          v-if="showImage"
          class="suit__img"
          :class="{ 'is-loaded': imageLoaded }"
          :src="suit.image"
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          @load="imageLoaded = true"
          @error="imageFailed = true"
        />
        <ItemGlyph v-else kind="suit" />
      </span>
      <span class="suit__art-count">{{ suit.components.length }} 件散件</span>
    </div>

    <div class="suit__body">
      <header class="suit__head">
        <div class="suit__titles">
          <h3 class="suit__name">
            <RouterLink class="suit__link" :to="{ name: 'wiki-item', params: { id: suit.id } }">
              {{ suit.name }}
            </RouterLink>
          </h3>
          <p class="suit__meta">
            <span class="mono">{{ suit.id }}</span>
            <span v-if="sourceLabel" class="suit__source">{{ sourceLabel }}</span>
          </p>
        </div>
        <span v-if="rarityStars" class="suit__rarity" :aria-label="`稀有度 ${suit.rarity} 星`">{{ rarityStars }}</span>
      </header>

      <div class="suit__tags">
        <span v-for="label in styleLabels" :key="label" class="mini-tag">{{ label }}</span>
      </div>

      <ul class="suit__parts" aria-label="套装包含的散件">
        <li
          v-for="part in visibleParts"
          :key="part.component"
          class="suit-part"
          :class="{
            'is-worn': part.worn,
            'is-muted': part.overridden,
            'is-missing': part.item === null || part.slot === null,
          }"
          :title="partAria(part)"
        >
          <ItemThumb v-if="part.item !== null" :item="part.item" size="sm" />
          <span v-else class="suit-part__ghost" aria-hidden="true">
            <ItemGlyph kind="suit" />
          </span>
          <span class="suit-part__text">
            <span class="suit-part__name">{{ part.item?.name ?? part.component }}</span>
            <span class="suit-part__slot">{{ part.item !== null && part.slot !== null ? part.label : '数据里没有对应散件' }}</span>
          </span>
          <span class="suit-part__state">{{ partStateText(part) }}</span>
        </li>
      </ul>

      <button
        v-if="isNarrow && info.parts.length > 3"
        type="button"
        class="suit__more"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        <span>{{ expanded ? '收起部件' : `展开其余 ${hiddenPartCount} 件` }}</span>
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          :class="{ 'is-open': expanded }"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <p v-if="info.conflicts.length > 0" class="suit__note">
        这套里 {{ conflictText }} 占同一部位：穿上时以清单里靠后的那件为准，另一件不会生效。
      </p>

      <footer class="suit__foot">
        <p class="suit__progress" aria-live="polite">{{ progressLabel }}</p>
        <div class="suit__actions">
          <RouterLink
            class="btn btn-quiet suit__detail"
            :to="{ name: 'wiki-item', params: { id: suit.id } }"
          >查看图鉴</RouterLink>
          <button
            type="button"
            class="btn suit__btn"
            :class="info.complete ? 'btn-paper' : 'btn-primary'"
            @click="toggleSuit"
          >{{ actionLabel }}</button>
        </div>
      </footer>
    </div>
  </article>
</template>

<style scoped>
.suit {
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr);
  gap: 18px;
  padding: 15px;
  border-radius: var(--r-lg);
  background: var(--card);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.suit.is-worn {
  border-color: color-mix(in srgb, var(--primary) 55%, var(--line-strong));
}

.suit__art {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 180px;
  padding: 14px;
  overflow: hidden;
  border-radius: 17px;
  background:
    radial-gradient(120% 90% at 80% 0%, var(--tint-bg), transparent 70%),
    var(--surface-2);
  color: var(--tint-ink);
}

.suit__art.is-image-loading::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    100deg,
    transparent 20%,
    color-mix(in srgb, var(--card) 55%, transparent) 50%,
    transparent 80%
  );
  background-size: 220% 100%;
  animation: suit-shimmer 1.15s linear infinite;
  pointer-events: none;
}

@keyframes suit-shimmer {
  from {
    background-position: 180% 0;
  }

  to {
    background-position: -40% 0;
  }
}

.suit__badge {
  position: absolute;
  top: 9px;
  left: 9px;
  padding: 2px 9px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  backdrop-filter: blur(4px);
  z-index: 2;
}

.suit__art-glyph {
  position: relative;
  z-index: 2;
  display: block;
  width: 70%;
  height: 140px;
}

.suit__art-glyph.has-image {
  width: 76%;
  height: 150px;
}

.suit__art-glyph > svg {
  width: 100%;
  height: 100%;
}

.suit__img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 12px rgba(40, 30, 20, 0.16));
  opacity: 0;
  transition: opacity 0.22s ease;
}

.suit__img.is-loaded {
  opacity: 1;
}

.suit__art-count {
  position: absolute;
  bottom: 9px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 10px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  backdrop-filter: blur(4px);
  z-index: 2;
}

.suit__body {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.suit__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.suit__titles {
  min-width: 0;
}

.suit__name {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.01em;
}

.suit__link {
  display: inline-block;
  /* 文字只有 21px 高，补上下内边距把可点区域撑到 44px 以上（负外边距抵消占位） */
  margin-block: -12px;
  padding-block: 12px;
  color: var(--ink);
  text-decoration: none;
}

.suit__link:hover {
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.suit__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}

.suit__meta .mono {
  font-size: 12px;
  letter-spacing: 0.02em;
  opacity: 0.9;
}

.suit__source {
  overflow: hidden;
  max-width: 100%;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.suit__rarity {
  flex: none;
  padding-top: 4px;
  color: var(--accent);
  font-size: 12px;
  letter-spacing: 0.12em;
  white-space: nowrap;
}

.suit__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mini-tag {
  padding: 1.5px 8px;
  border-radius: var(--r-pill);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.suit__parts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(196px, 1fr));
  gap: 6px;
  margin: 2px 0 0;
  padding: 0;
  list-style: none;
}

.suit-part {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 46px;
  padding: 5px 8px 5px 5px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: var(--surface-2);
}

.suit-part.is-worn {
  border-color: color-mix(in srgb, var(--primary) 45%, transparent);
  background: var(--primary-soft);
}

.suit-part.is-muted {
  opacity: 0.6;
}

.suit-part.is-missing {
  border: 1px dashed var(--line-strong);
  background: transparent;
  opacity: 0.8;
}

.suit-part__ghost {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  padding: 7px;
  border-radius: 10px;
  background: var(--surface-3);
  color: var(--muted);
}

.suit-part__text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.suit-part__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ink);
}

.suit-part__slot {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.suit-part__state {
  flex: none;
  padding: 2px 7px;
  border-radius: var(--r-pill);
  background: var(--card);
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
}

.suit-part.is-worn .suit-part__state {
  background: var(--primary);
  color: var(--on-primary);
}

.suit-part.is-muted .suit-part__state,
.suit-part.is-missing .suit-part__state {
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--line);
}

.suit__note {
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
}

.suit__more {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 3px;
  height: 28px;
  padding: 0 4px;
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}

.suit__more:hover {
  color: color-mix(in srgb, var(--primary) 78%, var(--ink));
}

.suit__more svg {
  transition: transform 0.18s ease;
}

.suit__more svg.is-open {
  transform: rotate(180deg);
}

.suit__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: auto;
  padding-top: 4px;
}

.suit__progress {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.suit.is-worn .suit__progress {
  color: var(--primary);
}

.suit__actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.suit__detail {
  min-height: 40px;
  padding: 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}

.suit__detail:hover {
  color: var(--ink);
}

.suit__btn {
  min-height: 44px;
  padding: 0 18px;
  font-size: 13px;
}

@media (max-width: 640px) {
  .suit {
    grid-template-columns: 92px minmax(0, 1fr);
    gap: 12px;
    padding: 11px;
    border-radius: var(--r-md);
  }

  .suit__art {
    min-height: 132px;
    padding: 8px;
    border-radius: 13px;
  }

  .suit__art-glyph,
  .suit__art-glyph.has-image {
    width: 86%;
    height: 86px;
  }

  .suit__badge {
    top: 6px;
    left: 6px;
    padding: 1px 7px;
    font-size: 12px;
  }

  .suit__art-count {
    bottom: 6px;
    padding: 1px 8px;
    font-size: 12px;
  }

  .suit__name {
    font-size: 16px;
  }

  .suit__parts {
    grid-template-columns: minmax(0, 1fr);
  }

  .suit__actions {
    width: 100%;
  }

  .suit__btn {
    flex: 1 1 auto;
  }

  .suit__foot {
    flex-direction: column;
    align-items: stretch;
  }
}

/* 手机/窄屏：视觉尺寸回到 V1.7（主要按钮 40px、查看更多 28px），热区用透明伪元素撑到 44px */
@media (max-width: 859px) {
  .suit__btn {
    min-height: 40px;
  }

  .suit__more,
  .suit__detail,
  .suit__btn {
    position: relative;
  }

  .suit__more::after {
    content: '';
    position: absolute;
    inset: -8px -10px;
  }

  .suit__detail::after,
  .suit__btn::after {
    content: '';
    position: absolute;
    inset: -2px -4px;
    border-radius: inherit;
  }
}
</style>
