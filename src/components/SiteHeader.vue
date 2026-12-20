<script setup lang="ts">
/** 内页（搭配工作区 / 图鉴 / 展示卡）通用顶栏：品牌回首页 + 导航（搭配 / 图鉴 / 展示）+ 主题切换 */
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import ThemeToggle from './ThemeToggle.vue';

const route = useRoute();

const inWardrobe = computed(() => route.path.startsWith('/wardrobe'));
const inWiki = computed(() => route.path.startsWith('/wiki'));
const inDisplay = computed(() => route.path.startsWith('/display'));
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner">
      <RouterLink class="brand" to="/" aria-label="星谷衣橱 · 回到首页">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <rect x="1.5" y="1.5" width="29" height="29" rx="9.5" fill="var(--primary)" />
            <path d="M10.5 23.5V14.5a5.5 5.5 0 0 1 11 0v9Z" fill="var(--on-primary)" opacity="0.94" />
            <path d="M16 10v13.5M10.8 17.4h10.4" stroke="var(--primary)" stroke-width="1.6" stroke-linecap="round" />
            <circle cx="24.6" cy="8.2" r="1.5" fill="var(--glow)" />
          </svg>
        </span>
        <span class="brand__name">星谷衣橱</span>
      </RouterLink>

      <nav class="site-nav" aria-label="主导航">
        <RouterLink class="site-nav__link" :class="{ 'is-active': inWardrobe }" to="/wardrobe" :aria-current="inWardrobe ? 'page' : undefined">
          搭配
        </RouterLink>
        <RouterLink class="site-nav__link" :class="{ 'is-active': inWiki }" to="/wiki" :aria-current="inWiki ? 'page' : undefined">
          图鉴
        </RouterLink>
        <RouterLink class="site-nav__link" :class="{ 'is-active': inDisplay }" to="/display" :aria-current="inDisplay ? 'page' : undefined">
          展示
        </RouterLink>
      </nav>

      <span class="site-header__spacer"></span>
      <ThemeToggle />
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 60;
  /* 顶栏吃满顶部安全区：背景延伸到状态栏下方，内容仍从安全区下沿开始 */
  height: var(--header-total);
  padding-top: var(--safe-top);
  background: color-mix(in srgb, var(--bg) 86%, transparent);
  -webkit-backdrop-filter: blur(14px) saturate(1.2);
  backdrop-filter: blur(14px) saturate(1.2);
  border-bottom: 1px solid var(--line);
}

.site-header__inner {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 calc(clamp(14px, 3vw, 32px) + var(--safe-right)) 0
    calc(clamp(14px, 3vw, 32px) + var(--safe-left));
}

.brand {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  border-radius: 12px;
  flex: none;
}

.brand__mark {
  width: 30px;
  height: 30px;
  flex: none;
}

.brand__name {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 400;
  letter-spacing: 0.05em;
  line-height: 1;
  color: var(--ink);
  white-space: nowrap;
}

.site-nav {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: 12px;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}

.site-nav__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;
}

.site-nav__link:hover {
  color: var(--ink);
}

.site-nav__link.is-active {
  background: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-xs);
}

.site-header__spacer {
  flex: 1 1 auto;
}

/*
 * 手机/窄屏：视觉尺寸回到 V1.7（品牌名不做 44px 最小高度、导航胶囊 34px 高），
 * 但点击热区用透明伪元素向外扩到约 44px，不改变控件本身的大小。
 */
@media (max-width: 859px) {
  .brand {
    min-height: 0;
  }

  .brand::after {
    content: '';
    position: absolute;
    inset: -9px -4px;
    border-radius: 12px;
  }

  .site-nav__link {
    min-height: 34px;
  }

  .site-nav__link::after {
    content: '';
    position: absolute;
    inset: -5px -2px;
    border-radius: 999px;
  }
}

@media (max-width: 560px) {
  .site-header__inner {
    gap: 6px;
    padding: 0 calc(12px + var(--safe-right)) 0 calc(12px + var(--safe-left));
  }

  .brand {
    gap: 7px;
  }

  .brand__mark {
    width: 27px;
    height: 27px;
  }

  .brand__name {
    font-size: 18px;
    letter-spacing: 0.02em;
  }

  .site-nav {
    margin-left: 2px;
  }

  .site-nav__link {
    min-width: 0;
    padding: 0 11px;
    min-height: 32px;
    font-size: 13px;
  }

  .site-nav__link::after {
    inset: -6px -3px;
  }
}

/* 手机端用不透明底色替代 backdrop-filter：滚动时不用每帧重算模糊，顶栏视觉基本一致 */
@media (max-width: 859px) {
  .site-header {
    background: var(--bg);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

/* 360px 宽的小屏：三项导航下进一步收紧间距，保证整条顶栏不换行、不溢出 */
@media (max-width: 420px) {
  .site-header__inner {
    gap: 4px;
    padding: 0 calc(12px + var(--safe-right)) 0 calc(12px + var(--safe-left));
  }

  .brand {
    gap: 6px;
  }

  .brand__name {
    font-size: 18px;
  }

  .site-nav {
    margin-left: 0;
  }

  .site-nav__link {
    padding: 0 8px;
    font-size: 13px;
  }
}
</style>
