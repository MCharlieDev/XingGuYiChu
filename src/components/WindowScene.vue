<script setup lang="ts">
/**
 * 「星谷的窗」——首页的品牌插画（纯内联 SVG，无外部图片依赖）：
 * 一扇拱形小窗里挂着「星球衣架」的简笔画版和一件小裙子，窗外是晨光或星夜；
 * 随 <html data-theme> 自动切换。星球衣架呼应正式应用图标（海盐奶蓝 + 香芋紫 + 奶油黄），
 * 但刻意省去了星轨、糖点和渐变，只用几笔线条当首页的小暗号。
 */
</script>

<template>
  <svg class="window-scene" viewBox="0 0 320 300" role="img" aria-label="一扇透着晨光或星光的小窗，窗边挂着一只托着星球的小衣架和一件小裙子">
    <defs>
      <linearGradient id="ws-sky-day" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#B9E1E4" />
        <stop offset="0.6" stop-color="#F6ECCB" />
        <stop offset="1" stop-color="#F8D9A6" />
      </linearGradient>
      <linearGradient id="ws-sky-night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1B1E4B" />
        <stop offset="0.62" stop-color="#3A2E6E" />
        <stop offset="1" stop-color="#6A4A86" />
      </linearGradient>
      <clipPath id="ws-window-clip">
        <path d="M102 230 V134 A58 58 0 0 1 218 134 V230 Z" />
      </clipPath>
    </defs>

    <!-- 背后的柔光与点线圆环 -->
    <circle class="ws-halo" cx="160" cy="150" r="128" fill="var(--hero-glow)" />
    <circle cx="160" cy="152" r="106" fill="none" stroke="var(--line-strong)" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 9" opacity="0.8" />

    <!-- 外圈小星点 -->
    <g class="ws-sparkles">
      <path class="ws-spark ws-k1" d="M54 82 q1.6 7 8.4 8.5 q-6.8 1.6 -8.4 8.5 q-1.6 -7 -8.4 -8.5 q6.8 -1.5 8.4 -8.5 Z" fill="var(--accent)" />
      <path class="ws-spark ws-k2" d="M264 62 q1.2 5.4 6.4 6.5 q-5.2 1.2 -6.4 6.5 q-1.2 -5.3 -6.4 -6.5 q5.2 -1.1 6.4 -6.5 Z" fill="var(--glow)" />
      <path class="ws-spark ws-k3" d="M274 196 q1 4.3 5.2 5.2 q-4.2 1 -5.2 5.2 q-1 -4.2 -5.2 -5.2 q4.2 -0.9 5.2 -5.2 Z" fill="var(--accent)" />
      <circle cx="42" cy="178" r="3" fill="var(--primary)" opacity="0.5" />
      <circle cx="280" cy="128" r="2.5" fill="var(--accent)" opacity="0.6" />
      <circle cx="74" cy="232" r="2" fill="var(--accent)" opacity="0.5" />
    </g>

    <!-- 窗框 -->
    <path d="M88 240 V134 A72 72 0 0 1 232 134 V240 Z" fill="var(--card)" stroke="var(--line-strong)" stroke-width="2" />

    <!-- 窗内景色 -->
    <g clip-path="url(#ws-window-clip)">
      <!-- 晨光 -->
      <g class="ws-day">
        <rect x="100" y="74" width="120" height="160" fill="url(#ws-sky-day)" />
        <circle cx="196" cy="116" r="25" fill="#FBE29B" opacity="0.55" />
        <circle cx="196" cy="116" r="14" fill="#F7C95C" />
        <g fill="#FFFDF6" opacity="0.95">
          <ellipse cx="130" cy="112" rx="17" ry="7.5" />
          <ellipse cx="143" cy="105" rx="13" ry="9" />
          <ellipse cx="118" cy="108" rx="9" ry="5.5" />
        </g>
        <path d="M96 198 C120 174 150 178 170 190 C192 170 220 176 232 190 V240 H96 Z" fill="#ABD0B1" />
        <path d="M96 212 C130 196 180 202 232 214 V240 H96 Z" fill="#90BC9C" />
        <!-- 晾衣绳 -->
        <path d="M102 152 Q160 176 218 152" fill="none" stroke="#8A7B6B" stroke-width="1.6" stroke-linecap="round" />
        <!-- 奶油小裙子 -->
        <g transform="translate(188 158)">
          <path d="M-4 -5 L-1.5 -2.5 H1.5 L4 -5 L6.5 -1 L3.5 3 L9 18 H-9 L-3.5 3 L-6.5 -1 Z" fill="#FFF8E6" stroke="#D8B98A" stroke-width="1.4" stroke-linejoin="round" />
        </g>
      </g>

      <!-- 星夜 -->
      <g class="ws-night">
        <rect x="100" y="74" width="120" height="160" fill="url(#ws-sky-night)" />
        <path d="M203 96 A15 15 0 1 0 213 125 A13 13 0 1 1 203 96 Z" fill="#F7E4A3" />
        <g fill="#FFF4D6">
          <circle cx="128" cy="100" r="1.8" />
          <circle cx="148" cy="124" r="1.3" />
          <circle cx="176" cy="94" r="1.5" />
          <circle cx="122" cy="142" r="1.2" />
          <circle cx="196" cy="142" r="1.3" />
        </g>
        <g stroke="#FFF4D6" stroke-width="1.5" stroke-linecap="round">
          <path d="M141 90 v6 M138 93 h6" />
          <path d="M178 116 v5 M175.5 118.5 h5" />
        </g>
        <path d="M96 200 C122 178 150 182 170 193 C192 176 218 178 232 191 V240 H96 Z" fill="#2E3B6E" />
        <path d="M96 213 C130 199 180 203 232 215 V240 H96 Z" fill="#232C59" />
        <!-- 晾衣绳 -->
        <path d="M102 152 Q160 176 218 152" fill="none" stroke="#9B8FD0" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />
        <g transform="translate(188 158)">
          <path d="M-4 -5 L-1.5 -2.5 H1.5 L4 -5 L6.5 -1 L3.5 3 L9 18 H-9 L-3.5 3 L-6.5 -1 Z" fill="#F5D77C" stroke="#C9A74E" stroke-width="1.4" stroke-linejoin="round" />
        </g>
      </g>

      <!-- 星球衣架挂坠（简笔画版）：托着香芋紫星球的小衣架，中间一颗奶油黄小星星 -->
      <g
        class="ws-brand-hanger"
        transform="translate(126 159)"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M0 0V6" stroke="var(--ws-hanger-line)" stroke-width="1.4" />
        <circle cx="0" cy="17" r="9" fill="var(--ws-planet-fill)" stroke="var(--ws-planet-line)" stroke-width="2" />
        <path
          d="M-5.2 12.4a5.8 5.8 0 0 1 3.1-2.1"
          stroke="#FFFFFF"
          stroke-opacity="0.55"
          stroke-width="1.6"
        />
        <ellipse
          cx="0"
          cy="17"
          rx="16"
          ry="4.8"
          transform="rotate(-16 0 17)"
          stroke="var(--ws-ring)"
          stroke-width="2"
        />
        <path d="M0 26V31.5M0 31.5 15.5 46.5H-15.5Z" stroke="var(--ws-hanger-line)" stroke-width="2.4" />
        <path
          d="M0 35.2q1.1 4.3 5.4 5.4-4.3 1.1-5.4 5.4-1.1-4.3-5.4-5.4 4.3-1.1 5.4-5.4Z"
          fill="var(--ws-star)"
        />
      </g>

      <!-- 窗帘（软陶粉，随主题用不同明度） -->
      <g fill="var(--accent)" opacity="0.55">
        <path d="M102 134 C102 104 114 86 140 76 L140 88 C120 94 112 108 110 134 V150 C107 141 104 137 102 134 Z" />
        <path d="M218 134 C218 104 206 86 180 76 L180 88 C200 94 208 108 210 134 V150 C213 141 216 137 218 134 Z" />
      </g>

      <!-- 窗棂 -->
      <path d="M160 74 V232 M100 156 H220" stroke="var(--card)" stroke-width="5" stroke-linecap="round" />
    </g>

    <!-- 内框描边 -->
    <path d="M102 230 V134 A58 58 0 0 1 218 134 V230 Z" fill="none" stroke="var(--line-strong)" stroke-width="1.4" />

    <!-- 窗台 -->
    <rect x="72" y="238" width="176" height="15" rx="7.5" fill="var(--card)" stroke="var(--line-strong)" stroke-width="2" />

    <!-- 窗台上的小盆栽 -->
    <g transform="translate(207 0)" class="ws-plant">
      <path d="M0 224 C-3 214 -8 208 -13 205 C-12 214 -8 221 0 224 Z" fill="#8FB89B" />
      <path d="M0 224 C3 212 8 206 14 204 C13 213 8 221 0 224 Z" fill="#A6C9A9" />
      <path d="M0 224 V210" stroke="#7FA68C" stroke-width="1.6" stroke-linecap="round" />
      <path d="M-7.5 222 H7.5 L6 238 H-6 Z" fill="var(--accent)" />
      <path d="M-8.5 222 H8.5" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
    </g>
  </svg>
</template>

<style scoped>
.window-scene {
  width: 100%;
  height: auto;
  overflow: visible;
  /* 简笔画星球衣架：日间用稍深的蓝、星夜自动提亮，两种天空下都看得清 */
  --ws-hanger-line: #6f9fbd;
  --ws-planet-fill: #ece7fd;
  --ws-planet-line: #8c79cc;
  --ws-ring: #dca64b;
  --ws-star: #f2c257;
}

:global(html[data-theme='night'] .window-scene) {
  --ws-hanger-line: #9dcde8;
  --ws-planet-fill: #c7b8f8;
  --ws-planet-line: #e2d9ff;
  --ws-ring: #f4d078;
  --ws-star: #f7d680;
}

.ws-halo {
  transition: fill 0.3s ease;
}

.ws-night {
  display: none;
}

:global(html[data-theme='night'] .ws-day) {
  display: none;
}

:global(html[data-theme='night'] .ws-night) {
  display: block;
}

.ws-spark {
  transform-box: fill-box;
  transform-origin: center;
  animation: ws-twinkle 3.4s ease-in-out infinite;
}

.ws-k2 {
  animation-delay: -1.1s;
}

.ws-k3 {
  animation-delay: -2.2s;
}

@keyframes ws-twinkle {
  0%,
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }

  50% {
    opacity: 0.45;
    transform: scale(0.82) rotate(8deg);
  }
}
</style>
