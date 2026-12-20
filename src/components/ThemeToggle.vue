<script setup lang="ts">
/** 晨光 / 星夜主题切换（两段式开关 + 滑动滑块） */
import { computed } from 'vue';
import { useTheme } from '../composables/useTheme';

const { theme, toggleTheme } = useTheme();

const ariaLabel = computed(() =>
  theme.value === 'day' ? '当前是晨光主题，点击切换到星夜主题' : '当前是星夜主题，点击切换到晨光主题',
);
</script>

<template>
  <button class="theme-toggle" type="button" :aria-label="ariaLabel" :title="ariaLabel" @click="toggleTheme">
    <span class="theme-toggle__track" aria-hidden="true">
      <span class="theme-toggle__thumb" :class="{ 'is-night': theme === 'night' }"></span>
      <span class="theme-toggle__opt" :class="{ 'is-on': theme === 'day' }">
        <svg class="theme-toggle__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
        </svg>
        <span class="theme-toggle__label">晨光</span>
      </span>
      <span class="theme-toggle__opt" :class="{ 'is-on': theme === 'night' }">
        <svg class="theme-toggle__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
        <span class="theme-toggle__label">星夜</span>
      </span>
    </span>
  </button>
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
  grid-template-columns: 1fr 1fr;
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
  width: calc(50% - 3px);
  border-radius: 999px;
  background: var(--card);
  box-shadow: 0 2px 6px -2px rgba(0, 0, 0, 0.22);
  transition: transform 0.28s var(--ease-out);
}

.theme-toggle__thumb.is-night {
  transform: translateX(100%);
}

.theme-toggle__opt {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--muted);
  transition: color 0.2s ease;
}

.theme-toggle__opt.is-on {
  color: var(--ink);
}

.theme-toggle__icon {
  width: 14px;
  height: 14px;
  flex: none;
}

@media (max-width: 560px) {
  .theme-toggle__label {
    display: none;
  }

  .theme-toggle__opt {
    padding: 6px 8px;
  }
}

/* 手机/窄屏：恢复 V1.7 的自然高度，触控热区交给透明伪元素补足 */
@media (max-width: 859px) {
  .theme-toggle {
    align-items: normal;
    min-height: 0;
  }

  .theme-toggle::after {
    content: '';
    position: absolute;
    inset: -5px -3px;
    border-radius: 999px;
  }

  .theme-toggle__track {
    align-items: normal;
    min-height: 0;
  }
}
</style>
