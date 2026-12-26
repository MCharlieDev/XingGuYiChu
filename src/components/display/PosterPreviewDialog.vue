<script setup lang="ts">
/**
 * 搭配卡预览层（从 DisplayView 拆出，V1.1）：
 * 展示生成好的 PNG（真实 <img>，手机可长按保存），并提供分享 / 下载 / 截图兜底。
 * 预览状态与生成、分享、下载逻辑仍由父页面持有，这里只负责呈现并向外转发事件。
 */
import ModalDialog from '../ModalDialog.vue';
import type { PosterPreview } from '../../lib/posterPreview';

defineProps<{
  preview: PosterPreview;
  styleLabels: readonly string[];
}>();

const emit = defineEmits<{
  close: [];
  share: [];
  download: [];
}>();
</script>

<template>
  <ModalDialog title="搭配卡预览" wide sticky-foot @close="emit('close')">
    <div class="preview">
      <p v-if="preview.fallback" class="preview__fallback" role="status">
        当前浏览器不支持下载或分享图片，请直接截屏保存下面这张搭配卡。
      </p>
      <div class="preview__frame">
        <img
          :src="preview.url"
          :alt="`星谷衣橱搭配卡预览：${styleLabels.join('、') || '今日搭配'}`"
          class="preview__img"
        />
      </div>
      <p class="preview__hint">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 11V6.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V10m0-1a1.5 1.5 0 0 1 3 0v5.2c0 3.2-2.2 5.8-5.6 5.8H12c-2 0-3.3-.8-4.4-2.6L5 13.2a1.5 1.5 0 0 1 2.4-1.8L9 13" />
        </svg>
        长按图片可复制或保存到相册
      </p>
    </div>

    <template #footer>
      <template v-if="!preview.fallback">
        <button
          v-if="preview.shareSupported"
          type="button"
          class="btn btn-primary preview__share"
          @click="emit('share')"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="2.5" />
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="18" cy="19" r="2.5" />
            <path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6" />
          </svg>
          分享
        </button>
        <button type="button" class="btn btn-soft preview__download" @click="emit('download')">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
          </svg>
          下载
        </button>
      </template>
      <button v-else type="button" class="btn btn-primary preview__fallback-close" @click="emit('close')">
        知道了，关闭预览
      </button>
    </template>
  </ModalDialog>
</template>

<style scoped>
/* ---------- 搭配卡预览层（V1.1）：真实 <img> 才能长按保存 ---------- */
.preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview__frame {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
}

.preview__img {
  display: block;
  width: 100%;
  height: auto;
}

.preview__hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--muted);
  text-align: center;
}

.preview__fallback {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--ink);
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.preview__share,
.preview__download,
.preview__fallback-close {
  flex: 1 1 140px;
  min-height: 44px;
}
</style>
