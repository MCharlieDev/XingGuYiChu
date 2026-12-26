# 星谷衣橱 · 应用图标（马卡龙星球衣架 · 海盐奶蓝版）

> **正式应用图标（V1.3.0 起）**。衣架采用改色提案里的「01 · 海盐奶蓝」——原版草莓粉太抢眼，换成了雾面的海盐蓝，让视线回到星球和星环上。
> 本目录的源文件已接入 `public/`（favicon / PWA / apple-touch）与网站顶栏；首页「星谷的窗」用一支简笔画的星球衣架与它呼应。

## 一眼看懂

- **概念**：把星球挂进衣橱。香芋紫星球带着奶油黄星环，悬在海盐奶蓝的衣架上方；衣架中间挂着一颗小星星，背景是薄荷 → 奶油 → 草莓牛奶的马卡龙渐变，散落星轨和糖点。
- **风格**：马卡龙色、圆润粗描边、贴纸感；无文字，小尺寸也能认出「星球 + 衣架」。
- **尺寸**：512 × 512 viewBox，主图标圆角 116；另提供满版 maskable 版（主体收进中央 84% 安全区）。

## 色卡

| 角色 | 色值 |
| --- | --- |
| 薄荷（左上底） | `#CDF1E2` |
| 奶油（中段底） | `#FFF3DF` |
| 草莓牛奶（右下底） | `#FFD8E6` |
| 海盐奶蓝（衣架主体） | `#DCEFF7` → `#A9CFE5` 渐变，描边 `#6A9AB8` |
| 香芋紫（星球） | `#B9A8F8` → `#9780EB` 渐变，描边 `#7B66C6` |
| 奶油黄（星环） | `#FFD676`、`#FFE8A6`、`#D99C42` 描边 |
| 小星星挂坠 | `#FFD166` → `#FFF5C8`，描边 `#EDB454` |

## 文件

| 路径 | 用途 |
| --- | --- |
| `xinggu-yichu-icon.svg` | **正式主图标 SVG 源文件**（512，圆角 116，海盐奶蓝衣架，可无限缩放） |
| `xinggu-yichu-icon-maskable.svg` | 满版 / maskable 源文件（方块满铺，主体缩到 84%，交系统裁圆 / 超椭圆） |
| `preview.html` / `preview.png` | 图标说明页（大图、色卡、小尺寸、夜间与裁切预览）；`preview.png` 由 1280 宽 × 1.25 倍截图生成 |
| `exports/favicon.svg` | 与主图标相同，可直接做浏览器 favicon / 顶栏品牌标 |
| `exports/icon-512.png` / `icon-192.png` | PWA 图标（圆角、透明四角） |
| `exports/icon-maskable-512.png` | PWA maskable 图标（满版，不透明） |
| `exports/apple-touch-icon-180.png` | iOS 主屏图标（满版，由系统裁圆角） |
| `exports/icon-128.png` / `icon-64.png` / `icon-48.png` / `icon-32.png` / `icon-16.png` | 各种小尺寸（透明四角） |
| `proposals/` | 衣架改色提案存档（见下） |

## 已接入的位置

| 线上文件 | 来源 | 说明 |
| --- | --- | --- |
| `public/favicon.svg` | `exports/favicon.svg` | 浏览器页签图标（`index.html` 已引用） |
| `public/pwa-192x192.png` | `exports/icon-192.png` | PWA manifest `any` 192；manifest shortcuts 也引用它 |
| `public/pwa-512x512.png` | `exports/icon-512.png` | PWA manifest `any` 512 |
| `public/pwa-maskable-512x512.png` | `exports/icon-maskable-512.png` | PWA manifest `maskable` 512 |
| `public/apple-touch-icon.png` | `exports/apple-touch-icon-180.png` | iOS 添加到主屏图标 |
| `src/components/SiteHeader.vue` 的 `.brand__mark` | `<img>` 指向 `BASE_URL` + `favicon.svg` | 内页顶栏品牌标，与 favicon 共用同一份稿（加了一点 drop-shadow 让淡彩边缘在顶栏里立起来） |
| `src/components/WindowScene.vue` 的 `.ws-brand-hanger` | 内联简笔画 SVG | 首页「星谷的窗」左侧挂着的简笔画星球衣架，右侧仍是奶油小裙子；日 / 夜两套 CSS 变量配色 |

> 首页窗景是**简笔画呼应**，不是把 512 的华丽图标缩小塞进窗里：细线衣架 + 小星球 + 小星环 + 中间小星，颜色走 `--ws-hanger-line / --ws-planet-fill / --ws-planet-line / --ws-ring / --ws-star` 变量，夜间主题自动换色。
>
> 改图流程：改 `design/icon/*.svg` → 用无头 Chrome 重渲染 `exports/*`（`render-svg.mjs` 的用法：`node <render-svg.mjs> <in.svg> <out.png> <size> [scale]`）→ 复制到 `public/` 上表对应文件 → `npm run build`、`npm run pack:dist` 并发布。PWA manifest 文件名没有变，不需要改 `vite.config.ts`。

## 衣架改色提案（`proposals/`）

原版草莓粉衣架被认为「有点太招眼」，当时给了 4 款只替换衣架渐变 / 描边的提案（星球、星环、背景、构图均未动）。**01 海盐奶蓝已选定并落地为正式图标**，其余三款留作备选，原版留在 `proposals/current-original.svg`。

| 编号 | 提案 | 渐变（浅 → 深） | 描边 | 状态 / 一句话 |
| --- | --- | --- | --- | --- |
| 01 | 海盐奶蓝 | `#DCEFF7` → `#A9CFE5` | `#6A9AB8` | **已选定** — 冷色压住画面，与香芋紫星球、右下的粉底都拉开层次 |
| 02 | 开心果奶绿 | `#E3F3D3` → `#B0DBA4` | `#6FA273` | 备选 — 清新有生气，呼应左上的薄荷底 |
| 03 | 燕麦奶茶 | `#F4E4D2` → `#DCC0A1` | `#A98663` | 备选 — 四款里最安静，和奶油背景最融 |
| 04 | 豆沙藕粉 | `#F3DEE3` → `#DDB3C1` | `#B27F93` | 备选 — 保留粉系温柔，只把亮粉的荧光感降下来 |

- `proposals/{sea-salt,pistachio,oat,dusty-rose}.svg` + `-512.png`：四款完整图标（SVG 与 512 PNG）。
- `proposals/index.html`：提案对照页（大图、色卡、48 / 28 小尺寸、深色底）；`proposals/overview.png` 为 1440 宽 × 1.25 倍整页截图。
- `proposals/current-original.svg`：原版草莓粉图标的副本，只用于对照页里显示「原版」。
