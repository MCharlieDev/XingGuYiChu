<script setup lang="ts">
/** 晨光 / 星夜 / 跟随浏览器 三段式主题开关（滑块 + 三个可点选项） */
import { computed } from 'vue';
import { useTheme, type ThemePreference } from '../composables/useTheme';

const { preference, setTheme } = useTheme();

const OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string; title: string }> = [
  { value: 'day', label: '晨光', title: '晨光主题（固定浅色）' },
  { value: 'night', label: '星夜', title: '星夜主题（固定深色）' },
  { value: 'auto', label: '跟随浏览器', title: '跟随浏览器的明暗设置' },
];

const activeIndex = computed(() => OPTIONS.findIndex((option) => option.value === preference.value));
</script>

<template>
  <div class="theme-toggle" role="group" aria-label="界面主题">
    <span class="theme-toggle__track">
      <span
        class="theme-toggle__thumb"
        aria-hidden="true"
        :style="{ transform: `translateX(${activeIndex * 100}%)` }"
      ></span>
      <button
        v-for="option in OPTIONS"
        :key="option.value"
        class="theme-toggle__opt"
        :class="{ 'is-on': preference === option.value }"
        type="button"
        :title="option.title"
        :aria-label="option.title"
        :aria-pressed="preference === option.value"
        @click="setTheme(option.value)"
      >
        <svg
          v-if="option.value === 'day'"
          class="theme-toggle__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
        </svg>
        <svg
          v-else-if="option.value === 'night'"
          class="theme-toggle__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
        <!-- 跟随浏览器：半明半暗的圆 -->
        <svg
          v-else
          class="theme-toggle__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
        </svg>
        <span class="theme-toggle__label">{{ option.label }}</span>
      </button>
    </span>
  </div>
</template>

<style scoped>
.theme-toggle {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  border-radius: 999px;
  flex: none;
}

.theme-toggle__track {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: center;
  min-height: 44px;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}

.theme-toggle__thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / 3);
  border-radius: 999px;
  background: var(--card);
  box-shadow: 0 2px 6px -2px rgba(0, 0, 0, 0.22);
  transition: transform 0.28s var(--ease-out);
}

.theme-toggle__opt {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 5px 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--muted);
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.2s ease;
}

/* 每个选项自带 44px 高的透明热区，点视觉按钮上下一小段也能命中对应主题 */
.theme-toggle__opt::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 44px;
  transform: translateY(-50%);
  border-radius: 999px;
}

.theme-toggle__opt.is-on {
  color: var(--ink);
}

.theme-toggle__opt:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 1px;
}

.theme-toggle__icon {
  width: 14px;
  height: 14px;
  flex: none;
}

/* ≤767px：放不下三个文字标签了，只留图标（768px 时三项文字共约 317px，顶栏仍放得下） */
@media (max-width: 767px) {
  .theme-toggle__label {
    display: none;
  }

  .theme-toggle__opt {
    padding: 6px 5px;
  }
}

@media (max-width: 420px) {
  .theme-toggle__opt {
    padding: 6px 4px;
  }
}

/* 手机/窄屏：恢复 V1.7 的自然高度，44px 触控热区由各选项自己的伪元素补足 */
@media (max-width: 859px) {
  .theme-toggle {
    align-items: normal;
    min-height: 0;
  }

  .theme-toggle__track {
    align-items: normal;
    min-height: 0;
  }
}
</style>
