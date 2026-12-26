<div align="center">

<img src="design/icon/exports/icon-192.png" width="112" alt="星谷衣橱应用图标：海盐奶蓝衣架托着香芋紫星球" />

# 星谷衣橱

**《星布谷地》玩家的搭配手帐 — 730 件服饰与妆发，点几下就搭好。**

把喜欢的衣服、发型、瞳色放进同一间试衣间：挑一挑、搭一搭，存成分享码，或把整套造型做成一张可以发出去的搭配卡。

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-mcharliedev.github.io%2FXingGuYiChu-3f6a55?style=for-the-badge&logo=githubpages&logoColor=white)](https://mcharliedev.github.io/XingGuYiChu/)
[![PWA](https://img.shields.io/badge/PWA-%E5%8F%AF%E7%A6%BB%E7%BA%BF%E5%AE%89%E8%A3%85-f5d77c?style=for-the-badge&logo=pwa&logoColor=3b332e)](https://mcharliedev.github.io/XingGuYiChu/)
[![Vue](https://img.shields.io/badge/Vue-3.5-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

**v1.3.4 · 晨光退出浏览器强制深色 · 2026-12-27**

</div>

> [!IMPORTANT]
> 星谷衣橱是**玩家自制的非官方工具**，与《星布谷地》官方无关。站内「分享码」「套装码」「拥有码」都是本工具自己的约定格式（`XGYG2` / `XGYSUIT1` / `XGYG3`），**不是游戏内官方星空码**；服饰数据与图片来自 bwiki，版权归原作与 bwiki 所有。

## 目录

- [最近更新](#最近更新) · [一眼看看](#一眼看看) · [可以做什么](#可以做什么) · [在线体验与安装](#在线体验与安装) · [快速开始](#快速开始)
- [PWA 与离线](#pwa-与离线) · [发布与 GitHub Pages](#发布与-github-pages)
- [测试与验证](#测试与验证) · [已知限制与后续](#已知限制与后续) · [版本记录](docs/CHANGELOG.md)

## 最近更新

| 版本 | 这一次带来了什么 |
| --- | --- |
| **v1.3.4** · 2026-12-27 | 🛡️ **晨光不再被浏览器强制深色染成棕色**：晨光在 CSS、`<meta name="color-scheme">`、首屏内联脚本与运行时切换四处统一声明 `only light`，明确退出 Chrome Android Auto Dark / force-dark 等算法深色（只写 `light` 仍会被压暗）；另加 `darkreader-lock` 提示自动深色扩展不要改写配色。强制深色下晨光 / 星夜像素与未开启时一致；普通版与 TapTap 特调版同步重建 |
| **v1.3.3** · 2026-12-27 | 🎨 **界面主题固定 + 跟随浏览器**：默认固定晨光，不再随系统明暗变化；右上主题开关新增第三态「跟随浏览器」（`auto`），显式选晨光 / 星夜后不受系统切换影响，选择会记住；首屏内联脚本按同一规则预置。⤴️ **回到顶部远端修复**：从很深的滚动位置平滑回顶时不再被虚拟列表的行高补偿打断，手机 / 桌面、散件 / 图鉴都能一路回到顶部；普通版与 TapTap 特调版同步重建 |
| **v1.3.2** · 2026-12-26 | 📦 **TapTap 特调包**：`npm run build:taptap` 在编译期物理移除全部「星光小站」外链（卡片背面 / 图鉴详情 / 本套服装清单），只剩原有操作；普通包与 GitHub Pages 不变。另：浏览器既不能下载也不能分享时隐藏「保存图片」；下滑后右下角新增「回到顶部」按钮（自动避开手机底栏） |
| **v1.3.1** · 2026-12-26 | 🩹 **卡片角标不再压住物品图**：工作区与图鉴卡片顶部留出角标条，「饰品 · 头饰 / 面饰 / 手持物」等较长分类角标与右上角「已拥有」标记不再和物品图重叠；桌面与手机同步修复 |
| **v1.3.0** · 2026-12-26 | 🎨 **新应用图标「马卡龙星球衣架」**：海盐奶蓝的衣架（`#DCEFF7 → #A9CFE5`，描边 `#6A9AB8`）托着香芋紫星球与奶油黄星环；favicon、PWA 192 / 512 / maskable、Apple 图标与内页顶栏全部换新。首页「星谷的窗」里也挂进了一只**简笔画版星球衣架**（日夜自动换色），旧的粉色上衣退休。四款改色提案、源文件与色卡见 [`design/icon/`](design/icon/README.md) |
| **v1.2.0** · 2026-12-26 | 🪐 **星光小站直达**：获取途径为「格连商店购买」的服饰，在工作区翻面卡、图鉴详情与试衣间「本套服装」清单里多一个「去星光小站搜 ↗」；试衣间衣橱栏新增**服装列表**弹窗。在部分内置浏览器里入口自动隐藏；TapTap 客户端请用 v1.3.2 的**特调包**（编译期物理移除） |
| **v1.1.0 → v1.1.1** · 2026-12-26 | 🏷️ **已拥有清单**（693 件可标、`XGYG3` 拥有码、合并 / 替换导入、备份并清空）· 🎨 **颜色筛选条**（15 个固定标签）· 🔄 **卡片翻面**（背面看详情、标记已拥有）· 🖼️ **搭配卡预览层**（真实 `<img>` 长按保存，分享 / 下载 / 截图兜底）· 🩹 修复详情页误显示「图鉴里没有这一件」兜底卡 |

更早的 v1.0.x（PWA 离线、bwiki 自动更新、自定义套装 `XGYSUIT1`、360dp 网格修复）与每一版的验收记录见 [docs/CHANGELOG.md](docs/CHANGELOG.md)。

## 一眼看看

| 首页 · 从一句话开始 | 搭配工作区 · 挑一挑 |
| :---: | :---: |
| ![首页](docs/screenshots/01-home.png) | ![搭配工作区](docs/screenshots/02-wardrobe.png) |
| 点开就能开始；输入搭配码或拥有码还能一秒还原 | 六个部位页签 + 风格 / 获取途径 / 拥有 / 颜色筛选，右边是实时「当前搭配」 |

| 换妆发 · 色盘与款式同屏 | 套装 · 游戏 / 自定义 |
| :---: | :---: |
| ![切换头发](docs/screenshots/03-makeup-dialog.png) | ![套装页](docs/screenshots/04-sets.png) |
| 先挑颜色再挑款，点击立即生效，改完点「选好了」 | 37 套游戏套装可整套穿；自己的搭配也能一键存成自定义套装 |

| 图鉴 · 730 条全收录 | 试衣间 · 今天这样穿 |
| :---: | :---: |
| ![图鉴](docs/screenshots/05-wiki.png) | ![试衣间](docs/screenshots/06-dressing-room.png) |
| 按颜色 / 风格 / 材质 / 获取途径 / 尺码 / 拥有查个明白 | 整套穿搭穿在台上，可随时换装、复制分享码或导出 PNG 搭配卡 |

<p align="center">
  <img src="docs/screenshots/07-mobile-wardrobe.png" width="240" alt="手机 · 搭配工作区" />
  <img src="docs/screenshots/08-mobile-outfit.png" width="240" alt="手机 · 当前搭配抽屉" />
  <img src="docs/screenshots/09-mobile-display.png" width="240" alt="手机 · 试衣间" />
</p>
<p align="center"><sub>手机端同样顺手：搭配工作区 · 当前搭配抽屉 · 试衣间</sub></p>

## 可以做什么

### 👗 衣橱与搭配

- **730 条真实数据** — 670 件服饰（含 37 套套装）+ 60 项妆发（头发 29 / 眉毛 8 / 眼睛 23），数据来自星布谷地 bwiki。
- **散件与套装分开逛** — 散件有六个部位页签（上装 135 · 下装 103 · 连体衣 53 · 袜子 58 · 鞋子 79 · 饰品 205），饰品再分头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物六个细类；套装分「游戏 / 社区 / 自定义」三组，支持整套穿上、补全、脱下。工作区顶部用**散件 / 套装**两个页签切换。
- **自定义套装 + `XGYSUIT1` 套装码** — 把当前整套搭配存成自定义套装（最多 30 套，本地保存）；套装页「自定义套装」支持导出 / 导入 `XGYSUIT1` 套装码（带校验，只含名称与内层 `XGYG2` 搭配码，不含账号信息），导入只加入列表、不替换当前搭配。
- **妆发固定色盘** — 发色 7 种、眉色 4 种、瞳色 5 种；只有妆发能换色，服饰的颜色和材质由游戏固定。当前搭配里只显示在用的妆发，点「更换」在弹窗里先挑色、再挑款；试衣间衣橱同样把色盘放在款式清单之前。
- **当前搭配** — 只列已经选上的服饰与妆发，可「随机一套」；桌面端右栏固定高度、独立滚动，手机端收进底部抽屉；底部有一键去试衣间 / 生成搭配码 / 随机一套 / 清空搭配。

### 🔎 找到想穿的那件

- **已拥有清单（V1.1）** — 在散件卡背面点「标记已拥有」，或在任意图鉴详情页标记；工作区与图鉴都能按「已拥有 / 未拥有」筛选（693 件可标：633 散件 + 60 妆发，套装按组件计算）。存本机 `localStorage`（`xgyc.wardrobe.owned.v1`），可生成 / 导入 `XGYG3` 拥有码、或「备份并清空」。
- **颜色筛选（V1.1）** — 工作区有 15 个颜色标签的横向色条（全部 / 白色 / 黑色 / 灰色 / 棕色 / 红色 / 粉色 / 橙色 / 黄色 / 绿色 / 青色 / 蓝色 / 紫色 / 银色 / 金色 / 多色）；单选、再点一次回全部，与部位、拥有状态等条件取 AND；多色单品含所选颜色即命中。
- **翻面看详情（V1.1）** — 工作区散件卡右下角有翻面按钮；背面只放「查看详情」「标记已拥有 / 取消已拥有」，正面右上角在已拥有时显示墨绿「已拥有」布标；翻面状态随卡片回收复位。
- **多维筛选 + 饰品细分** — 风格、获取途径；饰品页签下再按六个子类细分。规则是「同维度 OR、跨维度 AND」，每张卡完整列出该服饰的全部固定颜色。
- **图鉴查询** — 全部 / 散件 / 套装 / 妆发四个入口 + 常驻的「拥有」状态筛选行；支持品类、风格、材质、颜色、获取途径、友邻尺码六维筛选 + 关键词。详情页列出固定词条、可选色盘、套装组件卡片，所有详情页都能标记已拥有。

### 🖼️ 展示与分享

- **试衣间 & 搭配卡预览层（V1.1）** — 2D 拍立得拼贴舞台（3D 建模位已预留），点台上单品或衣橱即可换装；示例搭配 `/#/display?demo=1`；衣橱旁可以打开「本套服装」清单。点「保存图片」→ 2x PNG → **预览层**（真实 `<img>`，可长按保存）；有 Web Share 时显示「分享」，否则隐藏；「下载」的文件名是 `星谷衣橱-搭配卡-MMDD-HHmm.png`；不支持下载时走新窗口 / 全屏截图兜底。**V1.3.2 起**：若浏览器既不能下载也不能分享图片，则直接不显示「保存图片」按钮（`canSavePosterImage()`）。
- **界面主题（V1.3.3 · V1.3.4 退出强制深色）** — 晨光（浅色）/ 星夜（深色）固定，不再随浏览器明暗自动变化；晨光在 CSS、`<meta name="color-scheme">`、首屏内联脚本与运行时都声明 `color-scheme: only light`，系统 / 浏览器开启「自动深色 / 强制深色」时暖纸底也不会被压成暗棕；并加 `<meta name="darkreader-lock">` 请 Dark Reader 等自动深色扩展不要二次改写配色；顶栏主题开关第三项「跟随浏览器」才会按系统 `prefers-color-scheme` 实时切换（`localStorage['xgyc.theme']` 支持 `day` / `night` / `auto`，旧的两态值仍有效）；首屏内联脚本按同样规则预置，避免闪色。
- **星光小站直达（V1.2，普通包）** — 获取途径为「格连商店购买」的服饰多一个「去星光小站搜 ↗」：工作区翻面卡背面、图鉴散件详情页、试衣间「本套服装」清单弹窗。按当期物品名拼成 `https://xbgd.sanha2333.cn/trade/shop?q=物品名`，新标签页打开（`noopener noreferrer`）；其它获取途径不显示；在部分受限制的内置 WebView 或无兼容浏览器环境时整条入口运行期隐藏。**TapTap 客户端请使用 `build:taptap` 特调包（V1.3.2）：外链组件在编译期被替换为空实现，入口的链接、文案与规则模块都不在产物里。**
- **回到顶部（V1.3.2 · V1.3.3 修复远端回顶）** — 页面向下滚过一段距离后，右下角浮出一枚「↑」圆形按钮（44px 热区，`aria-label="回到顶部"`）；点击平滑回顶，系统开启「减少动态效果」时改为瞬时跳转。手机上会自动抬到固定底栏（工作区 / 套装页 dock）上方并避开安全区；刚进页面或页面不够长时不出现。
- **分享码 XGYG2** — 自研二进制短码：6 件服饰 37 个字符、8 件服饰 + 3 项妆发约 34 个字符；旧版 `XGYG1` 仍可导入还原。
- **首页输入框** — 同时接受 `XGYG2`（还原一套搭配）与 `XGYG3`（打开拥有清单导入确认）；`XGYSUIT1` 在套装页处理。

### 📱 用起来

- **新应用图标（V1.3）** — 马卡龙「星球衣架」：香芋紫星球带上奶油黄星环，悬在雾面海盐奶蓝的衣架上。`favicon.svg`、PWA 192 / 512 / maskable、apple-touch-icon 与内页顶栏品牌标已全部换新；首页「星谷的窗」窗景里挂着一只**简笔画版星球衣架**（日夜自动换色），与图标呼应。源文件、色卡与四款衣架改色提案在 [`design/icon/`](design/icon/README.md)。
- **PWA 渐进式应用** — 可安装到桌面 / 主屏幕；Service Worker 预缓存全部页面与数据，**断网也能筛选、搭配、看图鉴**（已加载过的物品图同时走 CacheFirst 缓存）；版本更新时应用内提示「立即更新」。
- **更仔细的体验** — 晨光 / 星夜双主题；手机安全区避让（刘海、手势条、横屏缺口）；窗口化虚拟滚动（散件 / 套装 / 图鉴共 730 条不再分页）；图片加载占位与淡入；试衣间衣橱窄屏只渲染视口附近候选；键盘可操作的横滑页签与搭配码开关；`prefers-reduced-motion` 降级；核心控件触控热区 ≥ 44px。

## 在线体验与安装

**立即打开：<https://mcharliedev.github.io/XingGuYiChu/>**

由 GitHub Pages 托管，`main` 分支的每次 push 都会触发 [deploy-pages.yml](.github/workflows/deploy-pages.yml)：安装依赖 → `typecheck` → `test` → 构建 → 部署。站点使用 **hash 路由**，静态托管无需任何重写规则。

**安装为应用（PWA）：**

| 平台 | 做法 |
| --- | --- |
| 桌面 Chrome / Edge | 地址栏右侧「安装」图标，或首页出现的「安装到桌面」按钮 |
| Android Chrome | 菜单 →「安装应用 / 添加到主屏幕」 |
| iPhone / iPad Safari | 点「分享」→「添加到主屏幕」（iOS 不触发安装事件，首页会显示一行提示） |

首次联网打开后，页面资源、730 条数据与 `manifest` / 图标会进入 Service Worker 预缓存，之后即使断网也能继续使用；已浏览过的 bwiki 物品图会留在本地图片缓存中（最多 400 张、30 天）。有新版本时，页面底部会出现「发现新版本 · 立即更新」。

## 快速开始

环境要求：Node.js ≥ 20.19（Vite 7 要求，本机用 Node 24 验证）+ npm。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 启动 Vite 开发服务器（默认 <http://localhost:5173>，地址始终在根路径 `/`，不注册 Service Worker） |
| `npm run typecheck` | `vue-tsc --noEmit` 全量类型检查（含 `.vue` 模板） |
| `npm run test` | 运行 Vitest 单元测试（13 个文件，216 个用例） |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/`（默认 `base = './'` 相对路径，任意静态子目录都能直接部署） |
| `npm run build:taptap` | 类型检查 + TapTap 特调构建，输出到 `dist-taptap/`（`StationLink` / `StationHint` 在编译期替换为空实现，产物不含星光小站入口） |
| `npm run preview` | 本地预览普通构建（默认从根路径提供；验证子路径 PWA 用 `npm run preview -- --base /XingGuYiChu/`，见下方 `BASE_PATH` 说明） |
| `npm run pack:dist` | 把 `dist/` 打成 `release/xinggu-yichu-<version>.zip`（只含构建产物，zip 根目录就是 `index.html` + `assets/`） |
| `npm run pack:taptap` | 把 `dist-taptap/` 打成 `release/xinggu-yichu-<version>-taptap.zip` |
| `npm run data:update` | **推荐**：走 bwiki MediaWiki API（`api.php`）一次完成「拉取 → 校验 → 重建 → 对比」；数据无变化时保留旧 `generatedAt`、不产生 diff，有变化时打印增删改清单 |
| `npm run data:check` | 只调 API 校验两页数据是否完整、可解析，不写缓存、不重建（排错 / 巡检用） |
| `npm run data:fetch` | 备用：抓取 bwiki「服饰筛选」「服饰套装」HTML 列表页到 `.cache/wiki/`（已 git 忽略；需代理时先设 `HTTPS_PROXY`，`-- --force` 强制重抓） |
| `npm run data:build` | 解析 `.cache/wiki/*.html` 生成 `src/data/wardrobe.json` 并打印构建报告 |

数据更新流程（V1.0.2 起）：`npm run data:update` → 有变化时 `npm run test` → 提交 `src/data/wardrobe.json`。脚本 `scripts/update-wiki.mjs` 使用 `https://wiki.biligame.com/xbgd/api.php?action=parse&page=服饰筛选|服饰套装&prop=text&format=json&formatversion=2&disablelimitreport=1` 取回**渲染后的 HTML**，再交给同一个 `scripts/build-data.mjs` 解析，所以产出的字段与旧的 HTML 抓取完全一致（`action=ask` 的语义化字段无法给出哈希图片路径、套装词条也不完整，故不采用）。取回后会校验 `xbgd-ftable` 标记与 `divsort` 行数（服饰筛选 ≥600 行，实测 708 行；服饰套装 ≥30 行，实测 37 行），失败按 2 倍退避重试，不覆盖旧缓存。可选环境变量：`BWIKI_DELAY_MS`（两次请求间隔，默认 2000ms，遇 WAF 限流可调大）、`BWIKI_MAX_ATTEMPTS`（默认 4）、`BWIKI_API_URL`（镜像）；本机需要代理时先设 `HTTPS_PROXY` + `NODE_USE_ENV_PROXY=1`。`data:fetch` / `data:build` 仍保留为备用（离线、API 临时不可用或需要重抓 HTML 时用）。bwiki 的 patchwiki 图片由浏览器直连加载。

**自动更新**：`.github/workflows/update-data.yml` 可手动触发（Actions → Update bwiki data → Run workflow），也会每周一 02:00 UTC（北京时间 10:00）自动执行 `data:update` → `typecheck` → `test`；只有 `src/data/wardrobe.json` 发生变化时才以 `github-actions[bot]` 提交并推送（提交信息 `chore(data): bwiki 数据更新 YYYY-MM-DD`），随后由 Pages 工作流自动重新部署。数据没有变化时工作流只做巡检，不产生空提交。

**构建与 base 路径**：`base` 在构建时默认取相对路径 `./`（资源、manifest、Service Worker 都相对 `index.html` 解析），开发时始终为 `/`；仍可用 `BASE_PATH` 环境变量显式覆盖（如 `$env:BASE_PATH='/XingGuYiChu/'; npm run build`）。因此 GitHub Pages 项目页 `/XingGuYiChu/`、自定义域名根路径或本地任意子目录都无需改配置。验证 GitHub Pages 的 `/XingGuYiChu/` 路径与 Service Worker 时，先按该 `BASE_PATH` 构建，再用 `npm run preview -- --port 4174 --strictPort --base /XingGuYiChu/` 提供子路径预览（V1.3.4 的 `pwa-check.mjs` 30/30 即走这条路线，脚本在 `.research/`、未入库）。

## PWA 与离线

- **插件**：`vite-plugin-pwa@2`（Workbox `generateSW`），配置在 `vite.config.ts`。
- **Web App Manifest**（构建时生成 `manifest.webmanifest`）：`name = 星谷衣橱 · 星布谷地搭配手帐`、`short_name = 星谷衣橱`、`display = standalone`、`start_url / scope = ./`、`theme_color / background_color = #fbf5ea`；图标 `pwa-192x192.png`、`pwa-512x512.png` 与可裁切的 `pwa-maskable-512x512.png`（外加 `apple-touch-icon.png` 180、`favicon.svg`）；`shortcuts` 三项直达搭配工作区 / 图鉴查询 / 试衣间。
- **Service Worker**（`dist/sw.js` + `dist/workbox-*.js`）：`registerType: 'prompt'`，预缓存 `js / css / html / svg / png / ico / webmanifest / json` 共 48 个独立文件（约 1056.8 KiB，含 730 条数据的 `wardrobe` JSON；V1.0.x 时为 42 个；TapTap 特调包 47 项 / 约 1052.9 KiB）；`navigateFallback: 'index.html'`；`cleanupOutdatedCaches`；bwiki 物品图走 `CacheFirst` 运行时缓存（`xgyc-bwiki-images`，最多 400 张 / 30 天，状态 0 与 200 可缓存）。
- **更新与安装 UI**：`PwaUpdateToast.vue` 使用 `virtual:pwa-register/vue` 的 `useRegisterSW`——`offlineReady` 时提示「已缓存全部内容，断网也能用」；`needRefresh` 时显示「发现新版本 · 立即更新」；定时（1 小时）向 SW 检查更新。`PwaInstall.vue` 监听 `beforeinstallprompt` / `appinstalled`，在首页显示「安装到桌面」按钮；iOS Safari 无法监听安装事件时改为显示「分享 → 添加到主屏幕」的文字提示；已以 standalone 方式运行时不显示。
- **主题色与 color-scheme 联动**：`useTheme.ts` 在切换晨光 / 星夜时同步 `<meta name="theme-color">`（`#fbf5ea` ↔ `#14122b`）与 `<meta name="color-scheme">`（`only light` ↔ `dark`）；首屏内联脚本按同一规则预置，防闪屏也防浏览器强制深色。
- **离线能力验收**（`.research/pwa-check.mjs`，30/30）：在把 `dist/` 挂到 `/XingGuYiChu/` 的本地静态服务器上，真实 Chrome 检查 manifest 与图标、SW 注册 / scope / 激活、预缓存、刷新后接管、**断网刷新仍能打开首页并读取 730 条数据**、离线进入工作区与试衣间、安装按钮出现与 `prompt()` 调用、可安装性诊断（持久化 profile 下 0 错误）；并已在线上 <https://mcharliedev.github.io/XingGuYiChu/> 实测 SW 激活、离线刷新与工作区加载。`pwa-check.mjs` 与 `pwa-install-test.mjs` 属于 `.research/` 验收脚本，未入库。

## 发布与 GitHub Pages

- **版本**：`package.json` 为 `1.3.4`；GitHub Release `v1.3.4` 附最新发布压缩包 [`xinggu-yichu-v1.3.4.zip`](https://github.com/MCharlieDev/XingGuYiChu/releases/download/v1.3.4/xinggu-yichu-v1.3.4.zip) 与 TapTap 特调包 [`xinggu-yichu-v1.3.4-taptap.zip`](https://github.com/MCharlieDev/XingGuYiChu/releases/download/v1.3.4/xinggu-yichu-v1.3.4-taptap.zip)（**只含构建产物**，zip 根目录直接是 `index.html` + `assets/`）。**v1.3.4**（2026-12-27）：晨光统一声明 `color-scheme: only light` 并同步 meta / 首屏脚本 / 运行时，退出浏览器自动深色（Auto Dark / force-dark），解决系统深色下晨光被压成棕色的问题；同时加 `darkreader-lock`。**v1.3.3**（2026-12-27）：界面默认固定晨光，主题开关新增「跟随浏览器」第三态；修复从很深的滚动位置点「回到顶部」时被虚拟列表行高补偿打断的问题；普通包与 TapTap 特调包同步重建。**v1.3.2**（2026-12-26）：TapTap 特调包在编译期移除全部星光小站外链，普通包不变；另新增「回到顶部」按钮、无下载/分享能力时隐藏「保存图片」、窄屏虚拟列表行高估算校准。v1.3.1 修复了工作区与图鉴卡片里物品图和分类角标（尤其饰品的长角标）重叠的问题；v1.3.0 上新马卡龙「星球衣架」应用图标（衣架为海盐奶蓝，星球 / 星环 / 背景不变）：`public/` 的 favicon、PWA 192 / 512 / maskable、apple-touch-icon 与内页顶栏品牌标同步换新，首页「星谷的窗」窗景新增简笔画版星球衣架（夜间自动换色）与图标联动；设计源文件与四款改色提案见 [`design/icon/`](design/icon/README.md)。上一版 v1.2.0 新增「星光小站直达」（工作区翻面卡 / 图鉴详情 / 试衣间「本套服装」清单三个入口，仅「格连商店购买」且非 TapTap 客户端 / 不兼容宿主环境可见）与试衣间「本套服装」清单弹窗。上一版 v1.1.1 修复了详情页误显示「图鉴里没有这一件」兜底卡的问题（`v-else` 在 v1.1.0 因中间插入确认弹窗而挂错条件链）；v1.1.0 新增已拥有清单 / `XGYG3` 拥有码 / 颜色筛选 / 翻面卡片 / 搭配卡预览层（见上）。历史：v1.0.3 修复了 360dp 设备在 WebView 100% 缩放（内容区约 328px）时散件 / 图鉴网格掉成单列的问题：列数改为按容器宽度自适应（<520px 时最小卡宽按 148px 估算并保证 ≥280px 宽时至少 2 列，320px 宽也不溢出）。调试版同规格打包见 [v1.0.2 的调试附件](https://github.com/MCharlieDev/XingGuYiChu/releases/tag/v1.0.2)。
- **打包规格（自 2026-12-20 起，只打构建产物）**：上传给 TapTap 等平台的 zip 根目录直接是 `dist/` 的内容——`index.html`、`assets/`、`manifest.webmanifest`、`sw.js`、图标等，**不再包含仓库源码**。仓库根的 `index.html` 是 Vite 开发入口（`<script type="module" src="/src/main.ts">`），被平台当作静态入口加载时会白屏并报「资源加载失败：…/src/main.ts」。历史那种「源码 + `dist/`」的整仓包已废弃。
  - 一键打包：`npm run build && npm run pack:dist` → `release/xinggu-yichu-<version>.zip`；可用 `npm run pack:dist -- --out release/<name>.zip` 指定文件名。脚本 `scripts/pack-dist.mjs` 使用 `fflate`，会校验 `dist/index.html` 不再引用 `/src/main.ts`，并拒绝打包空的 / 不完整的 `dist/`。
  - **TapTap 特调包（V1.3.2）**：`npm run build:taptap && npm run pack:taptap` → `release/xinggu-yichu-<version>-taptap.zip`（Vite 输出到单独的 `dist-taptap/`，不影响普通 `dist/` 与 GitHub Pages）。`vite.config.ts` 在 `--mode taptap` 下把 `StationLink.vue` / `StationHint.vue` 别名到同目录的 `StationLink.taptap.vue` / `StationHint.taptap.vue` 空实现（声明同名 props、渲染空 `<span>`，不产生任何链接或说明文字）；工作区翻面卡、图鉴详情、试衣间「本套服装」清单改用这两个组件，`OutfitListRow.stationUrl` 已删除，`xingguangStation.ts` 不再被任何页面引用。产物里没有「星光小站」文案与外链规则，原有的查看详情 / 标记已拥有 / 搭配码 / 本套服装清单等操作照常。
  - 调试版也按同样规格打包（`debug/vconsole` 分支的 `dist/` 根目录含 `debug/vconsole.min.js`），不并入主链。
- **GitHub Pages 部署**：`main` push → Actions 工作流 `.github/workflows/deploy-pages.yml`（Node 24、`npm ci`、typecheck、test、build、upload-pages-artifact、deploy-pages）；仓库 Pages 源已设为「GitHub Actions」。访问地址：<https://mcharliedev.github.io/XingGuYiChu/>。
- **bwiki 数据自动更新**：`.github/workflows/update-data.yml` —— 手动 `workflow_dispatch` 或每周一 02:00 UTC 定时，`npm run data:update` 通过 MediaWiki API 拉最新两页数据，校验通过且数据有变化时自动提交并推送 `src/data/wardrobe.json`，再由 Pages 工作流重新部署。平时也可以在本地跑 `npm run data:update` 后自己提交。
- **手动触发**：Actions 页可 `workflow_dispatch` 重新部署。

## 目录结构

```
星谷衣橱/
├─ .github/workflows/
│  ├─ deploy-pages.yml        # GitHub Pages：typecheck → test → build → deploy
│  └─ update-data.yml         # bwiki 数据巡检/更新（手动 + 每周一 02:00 UTC）→ 有变化才提交
├─ index.html                # 开发入口（引用 /src/main.ts）；发布包用的是构建后的 dist/index.html
├─ vite.config.ts            # Vue + VitePWA（manifest / Workbox）+ Vitest；base 取 BASE_PATH
├─ package.json / package-lock.json
├─ scripts/
│  ├─ update-wiki.mjs       # 推荐：bwiki MediaWiki API（action=parse）→ 校验 → 重建 → 对比
│  ├─ fetch-wiki.mjs        # 备用：抓取 bwiki HTML 列表页 → .cache/wiki/
│  ├─ build-data.mjs        # 解析缓存 → src/data/wardrobe.json
│  └─ pack-dist.mjs         # 发布打包：只把 dist/ 打成 zip（根目录即 index.html）
├─ public/                   # favicon.svg / pwa-192 / pwa-512 / maskable / apple-touch-icon
├─ design/icon/              # 应用图标源文件（海盐奶蓝版 SVG / 导出 PNG / 预览页 / proposals 改色提案）
├─ docs/
│  ├─ screenshots/           # README 介绍截图（9 张）
│  └─ CHANGELOG.md           # 版本记录与历史验收档案
└─ src/
   ├─ main.ts / App.vue / router.ts / vite-env.d.ts
   ├─ data/wardrobe.json     # bwiki 真实数据（730 条，由 scripts/build-data.mjs 生成）
   ├─ types.ts               # ★ 核心模块 1：类型定义 + 中文标签映射 + 槽位规则
   ├─ mock/data.json         # ★ 核心模块 2：V1 Mock 数据（测试夹具 + 占位色盘来源，运行时不再加载）
   ├─ stores/
   │  ├─ wardrobe.ts         # ★ 核心模块 3：搭配状态（筛选 / 搜索 / 选择 / 存档 / 导入导出 / 随机一套 / 自定义套装）
   │  └─ wiki.ts             # 图鉴只读查询状态
   ├─ views/                 # HomeView / WardrobeView / SetsView / WikiView / WikiDetailView / DisplayView
   │                         # 视图样式已外置：wardrobe/*.css、display/poster.css、sets/sets.css、wiki-detail/detail.css
   ├─ components/            # SiteHeader、ThemeToggle、WindowScene、FilterPanel、WardrobeTabs、WardrobeFilterBars、ClothingCard、
   │                         # SuitCard、MakeupPicker、OutfitPanel、ShareCodeDialog、OwnedPanel、OwnedImportDialog、ModalDialog、
   │                         # ConfirmSuitOwnedDialog、ToastHost、ItemGlyph、ItemTile、ItemThumb、WardrobeRail、VirtualGrid、
   │                         # BackToTop、StationLink（+ .taptap 空实现）、StationHint（+ .taptap 空实现）、PosterPreviewDialog、
   │                         # OutfitListDialog、PwaInstall、PwaUpdateToast
   ├─ composables/           # useTheme、useToast、useMediaQuery、useFadeScroll
   ├─ lib/                   # wardrobeData / wardrobeSelectors / shareCode / suitCode / ownedCode / ownedStorage / outfitStorage /
   │                         # customSuitStorage / clothingColors / suitParts / outfitList / posterPreview / posterExport / tints /
   │                         # lookStage / demoLook / clipboard / appMeta / xingguangStation
   ├─ styles/global.css      # 设计令牌（日 / 夜）+ 通用按钮 / 卡片 / 动效
   └─ __tests__/             # 13 个 spec：wardrobe(51)、interfaceState(20)、owned(27)、itemVisuals(11)、lookStage(6)、
                             # wikiData(6)、suitFlow(7)、v17(22)、xingguangStation(23)、posterExport(14)、
                             # wardrobeSelectors(12)、suitParts(9)、customSuitStorage(8) —— 共 216 个用例
```

更细的模块说明见下方技术文档。

## 一、类型定义（`src/types.ts`）

核心原则：**服饰是“固定词条”，妆发是“可换固定颜色”**，两者在类型层面就分开。

### 服饰类

```ts
interface ClothingBase {
  id: string;
  name: string;
  image?: string;                  // 可选图片地址：官方素材到位后填入；缺省用 ItemGlyph 占位插画
  colors: ClothingColor[];         // 固定颜色词条（数组，一件衣服可同时带多个词条）
  materials: Material[];           // 固定材质词条
  styles: StyleTag[];              // 固定风格标签
  availableSizes: Size[];          // 可穿友邻尺码（S/M/L）；bwiki 有 447 件未标注 → 空数组表示「未标注」
  source: AcquisitionChannel;      // 获取途径归类：格连商店 / 络米电视购 / 星海唤舟 / 奇物商城 / 星空街市 / 万礼馆 / 友邻 / 活动 / 任务 / 初始解锁 / 其他
  // 以及 ItemMeta 的可选元字段（rarity / subCategory / sourceText / limited / activity / relatedNeighbors / setName）
}
interface AccessoryItem extends ClothingBase {
  category: 'accessory';
  accessorySlot: AccessorySlot;    // 'head' | 'face' | 'ear' | 'back' | 'hand' | 'held'，饰品必须声明（hand=手饰/手套，held=手持物）
}
interface GarmentItem extends ClothingBase {
  category: GarmentSlot;           // 非饰品、非套装的散件：'top' | 'bottom' | 'onepiece' | 'socks' | 'shoes'
}
interface SuitItem extends ClothingBase {
  category: 'suit';
  components: string[];            // 必填：这套由哪些散件组成（名称列表，可能是「发型：xxx」这类带前缀的名字）
}
type WearableClothingItem = AccessoryItem | GarmentItem;   // 可穿上身的散件（槽位 / 搭配只接收它）
type ClothingItem = WearableClothingItem | SuitItem;       // 服饰类物品全集（图鉴 / 套组定义用）
```

- bwiki 实际词表（`ClothingColor` / `Material` / `StyleTag` / `AcquisitionChannel`）：
  - 固定颜色 15：白 / 黑 / 灰 / 棕 / 红 / 粉 / 橙 / 黄 / 绿 / 青 / 蓝 / 紫 / 银 / 金 / 彩色；
  - 固定材质 11：布艺 / 牛仔布 / 毛绒 / 丝绸 / 金属 / 皮革 / 针织 / 橡胶 / 塑料 / 藤草 / 纸制；
  - 风格 8：趣味 / 青春 / 浪漫 / 帅气 / 职业 / 古典 / 运动 / 艺术；
  - 获取途径 11：格连商店 / 络米电视购 / 星海唤舟 / 奇物商城 / 星空街市 / 万礼馆 / 友邻 / 活动 / 任务 / 初始解锁 / 其他。
- `ItemMeta`（服饰与妆发共用，全部可选）：`rarity`（1–6 星）、`subCategory`（二级分类：连体裤 / 连衣裙 / 帽子…）、`sourceText`（bwiki 原表获取途径原文）、`limited`（限时）、`activity`（活动名）、`relatedNeighbors`（相关友邻）、`setName`（所属套装名）、`components`（仅套装：组件名称列表）。
- 服饰类型上**没有** `colorId` / `setColor` 之类的入口，颜色/材质不可动态修改。
- **套装不是可穿戴槽位**：`SuitItem` 只有 `components`（名称列表），`GarmentSlot` 不含 `'suit'`，`WearableClothingItem` 只含散件；store 的 `selectClothing / toggleClothing / applySnapshot` 都拒绝套装（提示用 `applySuit`），`outfitSnapshot` 里永远只有散件。
- 槽位：`ClothingSlot = GarmentSlot | \`accessory:${AccessorySlot}\``，共 **11 个**：5 个服装槽（上装 / 下装 / 连体衣 / 袜子 / 鞋子）+ 6 个饰品子槽（头 / 面 / 耳 / 背 / 手 / 手持物）。**V1.6 起手套从「手持」拆出为「手饰」**（`hand` 18 件：手套；`held` 18 件：伞 / 扇子 / 手杖 / 提灯等手持物），其余饰品归类不变。`CLOTHING_SLOT_ORDER` 固定了槽位输出顺序（top → bottom → onepiece → socks → shoes → accessory:head → face → ear → back → hand → held）；`CLOTHING_SLOT_LABEL` 是槽位 → 中文标签（头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物），搭配面板与展示卡共用。
- 散件页外面的部位页签用单独的 `CLOTHING_TAB_ORDER`（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）与 `ClothingTab` 类型；套装不是页签，走独立页面。`getClothingTab(item)` 把饰品六个子槽合并到 `accessory` 页签。

### 妆发类

```ts
interface MakeupBase {
  id: string;
  name: string;
  image?: string;                  // 可选图片地址，同服饰
  kind: MakeupKind;                // 'hair' | 'brow' | 'eye'
  availableColorIds: string[];     // 该物品支持切换的固定颜色 ID（必须属于对应色盘）
}
interface HairItem extends MakeupBase { kind: 'hair' }
interface BrowItem extends MakeupBase { kind: 'brow' }
interface EyeItem  extends MakeupBase { kind: 'eye' }
type MakeupItem = HairItem | BrowItem | EyeItem;
interface MakeupItemByKind { hair: HairItem; brow: BrowItem; eye: EyeItem }
interface MakeupItems { hair: HairItem[]; brow: BrowItem[]; eye: EyeItem[] }
```

- 妆发的**种类**（头发/眉毛/眼睛各选哪一件）是单选；**颜色**只能取 `availableColorIds` 里列出的固定色。
- 颜色的“可切换”通过状态 `MakeupChoice { itemId, colorId }` 表达，而不是修改物品本身。
- 当前 bwiki 未抓到妆发色号表，色盘沿用 V1 占位（发色 7 / 眉色 4 / 瞳色 5），所有头发 / 眉毛 / 眼睛分别支持各自色盘的全部色号；拿到 bwiki 色号数据后替换 `colors` 与 `availableColorIds` 即可。

### 颜色与色盘

```ts
interface ColorSwatch { id: string; name: string; hex: `#${string}` }
type HairColorFamily = 'black' | 'brown' | 'blonde' | 'red' | 'pink' | 'blue' | 'purple';  // 发色 7 大色系
interface HairColorOption extends ColorSwatch { family: HairColorFamily }
interface ColorPalette { hair: HairColorOption[]; brow: ColorSwatch[]; eye: ColorSwatch[] }
```

颜色 ID 全局唯一（跨系统也不重复），因此 `colorId` 本身就能定位到唯一色值。

### 其它导出

| 名称 | 说明 |
| --- | --- |
| `WardrobeData` | 根数据结构：`{ schemaVersion: 1; colors: ColorPalette; clothing: ClothingItem[]; makeup: MakeupItems }` |
| `WardrobeFilters` | 筛选条件：`{ styles; sources; sizes }`（部位 / 品类由当前的页签决定，不再是筛选项；妆发不参与），全都是多选数组。`sizes` 仍供图鉴的六维筛选与 store 规则使用；**搭配工作区界面从 V1.6 起不再展示「友邻尺码」筛选**（工作区只会用到 `styles` / `sources`，另加饰品页签的 `accessoryFilter`） |
| `ClothingTab` / `CLOTHING_TAB_ORDER` | 散件页外层六部位页签：`'top' \| 'bottom' \| 'onepiece' \| 'socks' \| 'shoes' \| 'accessory'` |
| `FilterValueMap` / `FilterDimension` | 维度 → 可选值类型 的映射，供泛型 `toggleFilterValue` 使用 |
| `AccessorySlot` / `ACCESSORY_SLOT_LABEL` | 饰品细分：`'head' \| 'face' \| 'ear' \| 'back' \| 'hand' \| 'held'` → 头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物 |
| `MakeupChoice` / `OutfitSnapshot` | `{ itemId, colorId }`；快照 `{ clothing: string[]; hair: MakeupChoice \| null; brow: MakeupChoice \| null; eye: MakeupChoice \| null }` |
| `*_LABEL` 常量 | 英文枚举码 → 中文展示名（如 `STYLE_LABEL`、`ACCESSORY_SLOT_LABEL`、`CLOTHING_SLOT_LABEL`、`HAIR_COLOR_FAMILY_LABEL`…），界面只通过映射表显示中文 |
| `MAKEUP_KINDS` / `CLOTHING_SLOT_ORDER` | 遍历用的固定顺序常量 |

> 设计取舍：存储与分享码里一律用**英文枚举码**，中文只作为展示层映射，避免文案调整破坏数据/分享码兼容性。

## 二、数据：bwiki 导入（`src/data/wardrobe.json`）与 V1 Mock（`src/mock/data.json`）

### 真实数据（store 默认加载）

- 生成脚本：**推荐 `npm run data:update`**（`scripts/update-wiki.mjs`）—— 通过星布谷地 bwiki 的 MediaWiki API（`api.php?action=parse&prop=text&formatversion=2&disablelimitreport=1`）取回「服饰筛选」与「服饰套装」两页渲染后的 HTML，校验 `xbgd-ftable` 与 `divsort` 行数后写入 `.cache/wiki/`（已 git 忽略），再调 `scripts/build-data.mjs` 解析成 `src/data/wardrobe.json`。API 请求自带限流间隔（`BWIKI_DELAY_MS` 默认 2000ms）与退避重试，失败不会覆盖旧缓存；数据与旧版一致时保留旧 `generatedAt`，不产生 diff。也可用 `npm run data:check` 只做校验。旧路径 `npm run data:fetch`（`scripts/fetch-wiki.mjs` 抓 HTML 列表页）+ `npm run data:build` 保留为备用。网络访问 bwiki 需要代理时：`$env:HTTPS_PROXY='http://127.0.0.1:7897'; $env:NODE_USE_ENV_PROXY='1'; npm run data:update`。GitHub 上由 `.github/workflows/update-data.yml` 每周自动巡检并在有变化时提交。
- 规模：**730 条 = 服饰 670 + 妆发 60**。服饰：套装 37 / 连体衣 53 / 上装 135 / 下装 103 / 袜子 58 / 鞋子 79 / 饰品 205；饰品按槽位：头饰 112 / 面饰 33 / 耳饰 9 / 背饰 15 / **手饰（手套）18 / 手持物 18**；妆发：头发 29 / 眉毛 8 / 眼睛 23。抓到的「服饰筛选」表 708 行中 15 条「工具」被跳过；表上另有 17 条「未收录」的服饰（如活动预览）不予入库；与「服饰套装」页匹配到套组的服饰 171 件。
- 字段：每条都有 `id`、`name`、`image`（bwiki patchwiki 缩略图 URL：非套装 192px，套装页只生成 220px 规格）、`rarity`、`source`（归类后的枚举）+ `sourceText`（原文）、`limited`、`activity`、`relatedNeighbors`；服饰另有 `colors` / `materials` / `styles` / `availableSizes`（447 件未标注尺码 → `[]`；仅「冬日雪宴鞋」未标注材质 → `[]`）、`subCategory`、`setName`；套装另有 `components`（组件名称列表，可展示所属套组）；妆发由 `availableColorIds` 指向占位色盘。
- ID 规则（按各品类在 bwiki 页面里的出现顺序编号）：`suit-001…037`、`onepiece-001…053`、`top-001…135`、`bottom-001…103`、`socks-001…058`、`shoes-001…079`、`acc-head-001…112`、`acc-face-001…033`、`acc-ear-001…009`、`acc-back-001…015`、**`acc-hand-001…018`（手套）**、`acc-held-001…018`（其余手持物）、`hair-001…029`、`brow-001…008`、`eye-001…023`。例：`onepiece-001` 一筒空竹服、`top-001` 一起出发上衣、`acc-head-012` 千禧果帽子、`hair-004` 云摇晴空双马尾。
- 输出顺序：`clothing` 按大类（套装 → 连体衣 → 上装 → 下装 → 袜子 → 鞋子 → 头饰 → 面饰 → 耳饰 → 背饰 → 手饰 → 手持物）轮流取一件交错排列，前 48 条各品类都有（V1.6 前供首屏 48 张卡混排用，V1.7 起界面改为虚拟滚动，但数据仍保持这个交错顺序）；各品类内保持 bwiki 原顺序。
- 图片是外链（hotlink）到 patchwiki.biligame.com，不入库；加载失败会回退到按风格着色的 `ItemGlyph` 占位插画（套装图保留原 220px 规格，不统一换成 192px，因为 bwiki 未生成该规格、会 404）。
- 验证：`parseWardrobeData` 会校验 schema、色盘、ID 唯一性、枚举取值、槽位、`availableColorIds` 非空且属于对应色盘；`availableSizes` / `colors` / `materials` 允许空数组（未标注）；`components` / `relatedNeighbors` 等可选元字段会被校验类型。`src/__tests__/wikiData.spec.ts` 用真实的 `wardrobe.json` 做了 6 条数据契约测试（总量、槽位覆盖、具体条目字段、图片规格、首屏混排、限时/活动/友邻解析）。

### V1 Mock 数据（`src/mock/data.json`，测试夹具）

一份 JSON 同时承载色盘、服饰、妆发，`schemaVersion: 1`：

- `colors.hair`：7 种发色，覆盖 7 大色系（墨黑 `hair-black`、栗棕、蜜金、绯红、樱粉、雾蓝、星紫）；`colors.brow`：4 种眉色；`colors.eye`：5 种瞳色。
- `clothing`（3 件）：
  - `top-001` 奶油泡泡袖衬衫：上装，白色 / 布艺 / 浪漫+古典 / 尺码 S、M / 格连商店；
  - `top-002` 暮色工装马甲：上装，棕色 / 牛仔布 / 帅气+艺术 / 尺码 M、L / 星海唤舟；
  - `accessory-001` 星屑贝雷帽：饰品，`accessorySlot: "head"`，黑色 / 毛绒 / 浪漫+艺术 / 全尺码 / 活动。
- `makeup.hair`：`hair-001` 微卷双马尾，可在 4 个发色间切换（栗棕 / 蜜金 / 樱粉 / 雾蓝）；`brow`、`eye` 留空（类型允许空数组）。
- `image`（可选字段）：服饰与妆发都可以填一个图片地址。V1 Mock 没有填；真实数据 `src/data/wardrobe.json` 每条都带 bwiki 图片地址，卡片、图鉴、详情、搭配面板与试衣间都显示真图，加载失败时自动回退到占位插画。

加载方式：store 默认 loader 用 `import wardrobeDataUrl from '../data/wardrobe.json?url'` 取到资源地址，再 `fetch` 异步拉取，**不会把 JSON 直接打进业务代码**。`vite.config.ts` 中设置了 `build.assetsInlineLimit: 0`，保证生产构建也会把 `wardrobe.json` 作为独立的静态 JSON 输出（`dist/assets/wardrobe-*.json`），而不是内联成 data URL。开发态访问 `/src/data/wardrobe.json`，生产态访问 `/assets/wardrobe-*.json`。`src/mock/data.json` 仅用于测试夹具与 `build-data.mjs` 的占位色盘来源。

数据在进入 store 前会经过 `parseWardrobeData(raw)` 做运行时校验（`src/lib/wardrobeData.ts`）：schema 版本、色盘 hex 格式与色系、ID 全局唯一、分类/槽位/标签枚举、饰品必须且只能带 `accessorySlot`、妆发 `kind` 与分组一致、`availableColorIds` 非空且都存在于对应色盘、可选 `image` 若提供则必须是非空字符串；`ItemMeta` 的可选字段（`rarity` 正整数、`limited` 布尔、`relatedNeighbors` / `components` 为字符串数组等）也会校验。校验失败抛出 `Error("服饰数据格式不正确：<字段路径> …")`，由 store 的 `loadWardrobe` 捕获后写入 `error`。

## 三、Pinia 状态管理（`src/stores/wardrobe.ts`）

`useWardrobeStore = defineStore('wardrobe', () => { ... })`（setup store 写法）。同时导出纯函数 `getClothingSlot(item)` 与 `matchesClothingFilters(item, filters)`，方便单测与复用。

### State

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `shallowRef<WardrobeData \| null>` | 校验后的全量数据（数据整体替换，故用 shallowRef） |
| `status` | `LoadStatus` | `'idle' \| 'loading' \| 'ready' \| 'error'` |
| `error` | `string \| null` | 最近一次加载失败信息（成功加载后清空） |
| `filters` | `WardrobeFilters` | 当前筛选条件（`styles` / `sources` / `sizes` 三个维度多选数组；不再含品类）。搭配工作区界面只用 `styles` 与 `sources`（**V1.6 起不再展示尺码筛选**）；`sizes` 仍用于图鉴筛选与规则兼容 |
| `keyword` | `string` | 服饰搜索关键字（名称或编号，忽略大小写包含匹配） |
| `categoryTab` | `ClothingTab` | 散件页当前部位页签（默认 `'top'`；属于视图状态，不计入筛选条件、不持久化） |
| `accessoryFilter` | `AccessorySlot \| 'all'` | 散件「饰品」页签内的细分部位过滤（默认 `'all'`；只在饰品页签生效、不持久化；切页签 / 重置筛选时回到 `'all'`） |
| `colorFilter` | `ClothingColor \| null` | **V1.1** 颜色筛选（15 个固定标签之一或 `null`=全部；单选，与其它条件 AND） |
| `ownedFilter` | `'all' \| 'owned' \| 'unowned'` | **V1.1** 拥有状态筛选（默认 `'all'`） |
| `ownedIds` | `Set<string>` | **V1.1** 已拥有物品 ID 集合（可标 633 散件 + 60 妆发；本机持久化 `xgyc.wardrobe.owned.v1`） |
| `selectedClothing` | `Record<ClothingSlot, string \| null>` | 每个槽位当前选中的服饰 ID |
| `makeupSelection` | `Record<MakeupKind, MakeupChoice \| null>` | 头发/眉毛/眼睛各自的 `{ itemId, colorId }` |
| `customSuits` | `CustomSuit[]` | **V1.7** 自定义套装列表（`{ id, name, snapshot: OutfitSnapshot, createdAt }`，来自本机 `localStorage` 的 `xgyc.customsuits.v1`，最多 `MAX_CUSTOM_SUITS = 30` 套；与主题 / 搭配存档相互独立） |

### Getters（常用）

| Getter | 说明 |
| --- | --- |
| `allClothing` / `clothingIndex` | 全部服饰条目（含套装，只读数组）/ `Map<id, ClothingItem>` |
| `allSuits` / `allWearableClothing` | 套装列表 / 可佩戴的散件列表（`WearableClothingItem[]`） |
| `categoryCounts` / `tabItems` | 六个部位页签的计数（`{ top, bottom, onepiece, socks, shoes, accessory }`）/ 当前页签的散件列表（饰品页签含六个饰品子槽：头 / 面 / 耳 / 背 / 手 / 手持物） |
| `palette` / `hairItems` / `browItems` / `eyeItems` / `allMakeupItems` | 色盘与妆发列表 |
| `isLoading` / `isReady` | 加载状态派生 |
| `filteredClothing` | `tabItems` 再应用 `filters`、**饰品页签的 `accessoryFilter`**、`colorFilter`、`ownedFilter` 与 `keyword` 后的网格数据源（颜色多色单品含所选色即命中；无颜色词条的物品不参与颜色筛选） |
| `hasActiveFilters` | 是否存在任何激活的筛选条件（`filters` 任一维度、饰品细分、颜色、拥有状态或非空关键字） |
| `ownedCount` / `unownedCount` / `ownableIdSet` | **V1.1** 已拥有数 / 未拥有数（总 693）/ 可标 ID 集合（套装不计入总数） |
| `ownedIdSet` / `validOwnedIds` | **V1.1** 仅保留当前数据仍存在的已拥有 ID（加载 / 导入时清洗） |
| `suitOwnedInfo(suit)` | **V1.1** 套装拥有进度 `{ total, owned, complete }`（全部组件拥有 = 整套已拥有） |
| `isOwned(id)` / `suitOwnedIds(suit)` | **V1.1** 单件是否已拥有 / 套装组件 ID 列表 |
| `hasAnySelection` | 当前是否选了任意服饰或妆发（用于首页「开始搭配 / 继续搭配」文案） |
| `selectedClothingIds` | 按 `CLOTHING_SLOT_ORDER` 固定顺序输出已选服饰 ID（与点击顺序无关，保证快照/分享码确定性） |
| `selectedClothingItems` | 对应的服饰对象（按同样顺序） |
| `selectedHair` / `selectedBrow` / `selectedEye` | 已选妆发物品对象或 `null` |
| `selectedHairColor` / `selectedBrowColor` / `selectedEyeColor` | 已选妆发当前颜色对象或 `null` |
| `outfitSnapshot` | `OutfitSnapshot`：当前搭配的纯数据结构（`generateShareCode` 的输入） |

### Actions

| Action | 说明 |
| --- | --- |
| `loadWardrobe(loader = defaultLoader): Promise<void>` | 加载并校验数据。`loader` 可注入（默认用 `fetch` 取 `src/data/wardrobe.json`）；内置请求序号防竞态，后发请求的结果覆盖先发请求，过期请求的错误被忽略。**失败不向外抛出**，而是置 `status='error'`、写 `error` 并清空当前数据/所选搭配/筛选条件。加载期间保留旧数据直到新数据就绪。成功后调用 `reconcileSelections()`，把数据里已不存在的已选项剔除（例如热更新数据后）。 |
| `toggleFilterValue(dimension, value)` | 在指定维度里切换一个筛选值（有则移除、无则加入）。维度与值类型由 `FilterValueMap` 泛型约束。 |
| `setKeyword(value: string)` | 设置搜索关键字（去首尾空白；计入 `hasActiveFilters`）。 |
| `resetFilters()` | 清空全部筛选项（含饰品细分回 `'all'`、颜色回 `null`、拥有状态回 `'all'`）**与关键字**。 |
| `setColorFilter(color)` / `toggleColorFilter(color)` | **V1.1** 设置颜色筛选；`toggle` 再点已选颜色会回到 `null`（全部）。 |
| `setOwnedFilter(filter)` | **V1.1** 切换拥有状态筛选（`'all' \| 'owned' \| 'unowned'`）。 |
| `setOwned(id, owned)` / `toggleOwned(id)` | **V1.1** 标记 / 取消单件已拥有，立即写入 localStorage，返回最新状态；写入失败不阻断（界面提示无法保存）。 |
| `setOwnedMany(ids, owned)` | **V1.1** 批量标记 / 取消（套装整套写入 / 移除用；会过滤掉不可拥有的 ID）。 |
| `importOwned(ids, mode)` | **V1.1** 导入拥有清单：`mode = 'merge'`（并入）或 `'replace'`（整体替换），只保留当前数据存在的 ID，持久化并返回导入后数量。 |
| `clearOwned()` | **V1.1** 清空全部已拥有标记（只动 `xgyc.wardrobe.owned.v1`，不动搭配 / 自定义套装 / 主题）。 |
| `generateOwnedCode()` | **V1.1** 返回当前清单的 `XGYG3` 拥有码。 |
| `setCategoryTab(tab)` | 切换散件页的部位页签（上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品）；同时把 `accessoryFilter` 复位为 `'all'`。 |
| `setAccessoryFilter(slot)` | 设置饰品页签的细分部位（`'all' \| 'head' \| 'face' \| 'ear' \| 'back' \| 'hand' \| 'held'`）；计入 `hasActiveFilters`，`resetFilters` 会复位。 |
| `selectClothing(id)` | 选中一件**散件**：ID 不存在抛错；传套装 ID 会抛错提示改用套装操作（`applySuit`）；先清掉互斥槽位（见下），再写入该服饰所在槽位。 |
| `toggleClothing(id)` | 同槽位已选中同一件则取消，否则等同 `selectClothing(id)`。 |
| `clearClothingSlot(slot)` | 只清空某个槽位。 |
| `clearOutfit()` | 清空全部服饰与妆发选择（不动筛选条件），并移除 localStorage 存档。 |
| `selectMakeup(kind, itemId)` | 选中某系统的妆发物品；ID 不存在或不属于该系统抛错；颜色自动落到「该物品可用颜色中、在系统色盘里排最前」的一个作为默认色。 |
| `toggleMakeup(kind, itemId)` | 同系统已选中同一件则取消（置 `null`），否则 `selectMakeup`。 |
| `setMakeupColor(kind, colorId)` | 只切换**颜色**，不换物品。未选中该系统的妆发、颜色不在色盘、或物品 `availableColorIds` 不含该色，都会抛出带中文说明的 `Error` 且保持原选择不变。 |
| `generateShareCode()` | 返回 `encodeShareCode(outfitSnapshot)` 生成的分享码字符串（见下）。 |
| `applySnapshot(snapshot)` | **严格**导入一份搭配快照并整体替换当前选择：校验 ID 是否存在、槽位是否冲突、妆发颜色是否被该物品支持；任何一项不合法则抛 `Error("无法导入这套搭配：…")` 且不改动当前搭配 / 存档。成功后写入存档。首页导入搭配码走这条路径。 |
| `resolveSuitParts(suit)` | 把套装 `components` 名称逐个解析成散件（支持去掉「发型：/眉型：/瞳型：」等前缀后匹配，也支持组件名就是妆发名）；找不到的组件会被忽略。返回 `{ clothing: WearableClothingItem[]; makeup: { kind; item }[] }` 的可穿戴部件。 |
| `applySuit(id)` | 整套穿上 / 补全：把套装解析出的每件散件用统一规则逐件穿上（同部位后出现的覆盖先出现的），记录被覆盖项与整套是否完整（`{ suit, worn, conflicts, complete, total }`）。妆发只换物品、不会重置已有的发色。返回 `null` 表示找不到套装。 |
| `toggleSuit(id)` | 整套已穿 → 整套脱下（只取下确实来自这套的部件），返回 `false`；否则 `applySuit` 补全并返回 `true`。 |
| `removeSuit(id)` | 只脱下这一套的部件（不动用户手动穿的其他单品）。 |
| `suitPartInfo(suit)` | 每件组件 → `{ name, item, worn, slot, label, makeup }`：用于套装卡逐项标记「已穿 / 未穿」与进度。 |
| `randomizeOutfit(random = Math.random)` | **V1.7** 随机生成一整套并写入当前搭配，返回生成的 `OutfitSnapshot`（可注入 `random` 便于测试）：上装 / 下装或连体衣、袜鞋与六类饰品按候选随机，头发 / 眉毛 / 眼睛各 75% 概率出现，颜色在候选色内随机。 |
| `saveCustomSuit(name)` | **V1.7** 把当前搭配存成自定义套装（空搭配 / 超 30 套抛中文错误；空名回退为「我的套装 N」），写回 `xgyc.customsuits.v1` 并返回新建的套装。 |
| `applyCustomSuit(id)` | **V1.7** 把某套自定义套装写入当前搭配（走 `applySnapshot` 严格校验；颜色不被支持时回退 / 拒绝规则同快照导入），随后立即存档。 |
| `renameCustomSuit(id, name)` | **V1.7** 重命名自定义套装（去空白后为空会抛错「给这套搭配起个名字吧」）。 |
| `removeCustomSuit(id)` | **V1.7** 删除某套自定义套装并写回存档。 |

### 选择与筛选规则

- **同一槽位单选**：新物品直接替换旧物品。
- **上下装互斥**：选 `top`/`bottom` 会清掉 `onepiece`；选 `onepiece` 会清掉 `top`、`bottom`。袜子、鞋子不受影响。
- **套装是「一键穿上多件散件」**：`applySuit / toggleSuit / removeSuit` 只操作散件槽位；`applySnapshot`（分享码导入）与 `outfitSnapshot` 里不会出现套装 ID。同套里如果两件落在同一部位（如两顶头饰，或两件都归 `accessory:hand` / `accessory:held` 的部件），后出现的覆盖先出现的，并在返回值的 `conflicts` 里标明被覆盖的部位与数量（这套的「件数」按可穿戴件数算）。**V1.6 起手套归 `accessory:hand`、手杖 / 伞 / 扇子等归 `accessory:held`，所以「手套 + 手杖」不再互斥，可以同时佩戴**（旧存档里手饰 ID 仍有效，仅槽位标签变为「手饰」）。
- **饰品分 6 个子槽**：头 / 面 / 耳 / 背 / 手（手套）/ 手持物各自独立，可同时佩戴，同一子槽内仍单选。
- **妆发三系统独立、且不占服装槽位**：头发、眉毛、眼睛各选一件；每系统内同时只能选一件，换物品时颜色重置为新物品的默认色（套装一键穿上时若该妆发已穿着则不重置颜色）。只有妆发能换色，且只能换到固定色盘中的颜色。妆发不算服装、不列入服装页签或筛选。
- **筛选是“同维度 OR、跨维度 AND”**：先由外层部位页签限定当前部位（饰品页签含头 / 面 / 耳 / 背 / 手 / 手持物六个子槽），饰品页签下再叠加 `accessoryFilter` 细分；页签内的风格 / 获取途径（以及 store 层的尺码）按「同维度 OR、跨维度 AND」叠加——如同时勾「浪漫」「趣味」→ 命中任一风格即可；再叠加尺码 M → 还必须支持 M。空数组维度不设限制。搜索关键字也只在当前页签内生效。妆发不参与这些筛选。**搭配工作区的界面只暴露「风格」与折叠后的「获取途径」两个筛选维度**，尺码筛选与卡片尺码只在图鉴中保留。
- **尺码**：物品的 `availableSizes` 与所选尺码集合有交集即命中（勾了多个尺码时任一命中即可）。store 的 `matchesClothingFilters` 仍支持尺码（图鉴筛选与旧用例依赖它）；搭配工作区不展示尺码筛选，也不在卡片上显示尺码。
- **搭配持久化**：当前搭配（已选服饰 ID + 妆发 `{itemId, colorId}`）自动写入 `localStorage` 的 `xgyc.wardrobe.outfit.v1`；下次打开自动恢复。筛选条件、搜索关键字与主题不写入这份存档（主题单独存在 `xgyc.theme`）。
- **存档容错**：存档损坏 / 版本不认识 / 形状不对时忽略；物品已不存在、颜色不再被支持、槽位冲突的旧存档会被**宽容裁剪**后回写。`localStorage` 不可用或写入抛错时不影响当前会话的选择。
- **清空与「继续」的边界**：清空搭配只移除搭配存档，不影响筛选、主题与图鉴条件；首页的「继续搭配 · 已选 N 件」由当前选择派生，刷新后仍成立。

## 分享码（XGYG2 二进制协议）

`generateShareCode` 仍是 `encodeShareCode(outfitSnapshot)` 的薄封装，编解码都在 `src/lib/shareCode.ts`：

```
XGYG2.<base64url(二进制载荷 + 4 字节 FNV-1a 校验，无填充)>
```

- 二进制载荷（多字节字段均为大端序）：`1 字节 n`（已选服饰件数）→ `n × 2 字节`（每件服饰：1 字节服饰类别序号 + 1 字节物品序号）→ `3 × 2 字节`（头发 / 眉毛 / 眼睛：1 字节颜色序号 + 1 + 1 字节物品序号；未选用写 `0, 0`）→ `4 字节 FNV-1a 32 位校验`（对前面整段载荷计算，随载荷一起 base64url）。
- 固定序号（`CLOTHING_ID_PREFIXES` / `MAKEUP_SLOTS`，顺序就是格式的一部分，新类别只能追加）：服饰类别 `0..10` = 连体衣 / 上装 / 下装 / 袜子 / 鞋子 / 头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物；物品序号取三位编号的数值（1..255）；妆发颜色按各色盘固定顺序（发 7 / 眉 4 / 瞳 5）。
- 长度：空搭配 21 字符、6 件服饰 37 字符（示例 `XGYG2.BgEBAgEDAQQBCQEKAQAAAAAAALOivk4`）、8 件服饰 + 3 项妆发约 34 字符；旧版 `XGYG1.<base64url(JSON 载荷)>.<8 位十六进制>` 仍可被 `decodeShareCode` 读取还原（只读兼容，不再生成）。
- 解码严格：校验和不符、空位、重复物品、同类别多件、颜色不属于该妆发、编号与 ID 不对应等都会抛 `ShareCodeError`（`INVALID_FORMAT` / `UNSUPPORTED_VERSION` / `CHECKSUM_MISMATCH` / `INVALID_PAYLOAD`）；协议层通过后再由 `store.applySnapshot` 对照当前数据校验物品 / 颜色 / 槽位。
- 编解码是确定性的：同一组合无论点击顺序如何都得到同一个分享码；`decodeShareCode` 不信任旧数据，伪造的码不会破坏当前搭配。
- ⚠️ 这是「星谷衣橱」自己的分享码（工具内闭环），**不是《星布谷地》游戏内真实星穹码 / 跳转链接格式**；接入官方方案时替换 `encodeShareCode` / `decodeShareCode`（或 `generateShareCode` 内部实现）即可，store 的其余部分与界面不受影响。
## 拥有清单与 XGYG3 拥有码（V1.1）

拥有清单只记录「这台设备上标了哪些物品为已拥有」，与搭配 / 自定义套装 / 主题分开存储；不参与搭配，也不会上传到任何地方。

- **可标物品**：633 件散件 + 60 项妆发 = **693 件**；37 套套装不单独计入总数，套装拥有一律由其组件的拥有情况派生（`suitOwnedInfo(suit)`：`owned === total` 才算整套已拥有）。
- **存储**：`localStorage` 键 `xgyc.wardrobe.owned.v1`，内容 `{ version: 1, ids: string[], updatedAt: number }`。加载时剔掉当前数据里已不存在的 ID；`localStorage` 不可用或写入抛错时不影响本次会话，界面 toast 提示「当前浏览器无法保存，已拥有标记不会保存」。重置 / 导入只动这一个键。
- **拥有码 `XGYG3`**：

```
XGYG3.<base64url(type:1 字节 + bitset:447 字节 + fnv1a32:4 字节，无填充)>
```

  - `type = 3` 表示拥有清单（搭配码是 `XGYG2`、套装码是 `XGYSUIT1`，三者互不混用）。
  - 位图按 14 个 ID 前缀各 255 位排布，顺序固定：`onepiece, top, bottom, socks, shoes, acc-head, acc-face, acc-ear, acc-back, acc-hand, acc-held, hair, brow, eye`；共 **14 × 255 = 3570 位 = 447 字节**，位号 = 前缀序号 × 255 + (物品三位编号 − 1)。完整拥有码约 **609 字符**（空清单也固定长度）。
  - 末尾 4 字节 FNV-1a 32 位校验（对 type + bitset 计算）。解码严格：格式 / 版本 / type（非 3 →「暂不支持此码，请更新工具」）/ 校验不符 / 载荷长度不对都会抛 `OwnedCodeError`；界面统一提示「这不是有效的拥有码」（`ownedCodeErrorMessage`）。编解码都在 `src/lib/ownedCode.ts`，读写封装在 `src/lib/ownedStorage.ts`。
  - 旧的搭配码 `XGYG2` 与套装码 `XGYSUIT1` 的生成 / 导入完全不受影响；拥有码不含账号、ID 之外的信息，也不是游戏内数据。
- **入口：拥有清单面板**（工作区筛选条右侧 `拥有清单` 按钮 → `OwnedPanel.vue`）：
  - 顶部数字：已拥有 N / 未拥有 M + 进度条；说明「标记你已拥有的服饰与妆发：在工作区或图鉴里按已拥有 / 未拥有筛选，套装按整套组件计算。标记只保存在这台设备。」
  - 我的拥有码（只读 `textarea`，`.owned__code`）+「复制拥有码」+「导入拥有码」；
  - 面板最底部是警告色的文字按钮「重置已拥有」（无拥有时禁用，覆盖为「暂无可重置的拥有」）。
- **导入拥有码**（`OwnedImportDialog.vue`，也可从首页输入框粘贴拥有码触发）：
  - 粘贴拥有码 → 识别后展示对比：「识别到 N 件，本机当前 M 件（重叠 K 件）」；
  - 「合并」= 把识别到的物品并入本机清单；「替换」= 以识别到的清单整体替换本机清单（会先进入二次确认「替换本机拥有清单？」）；取消不改动；非法 / 不支持的码只显示错误提示，不写入。
  - 导入成功 toast「已导入拥有清单，共 N 件」；若本机正在看已拥有 / 未拥有筛选，计数即时刷新（当前筛选下无结果时显示对应空态）。
- **重置已拥有 = 只提供「备份并清空」**：没有直接清空的按钮。确认弹窗写明「将清除 N 件已拥有标记；搭配、自定义套装和设置不受影响」；确认后按顺序执行：生成当前 `XGYG3` 拥有码 → 尝试写剪贴板 → 清空本机拥有标记 → 显示「已清空 · 共清除 N 件」的结果弹窗（附拥有码文本与复制按钮，即使剪贴板失败也能手动抄下）；toast「已清空，原清单已复制到剪贴板，可用拥有码恢复」。清空后若正在看「已拥有 / 未拥有」会回到「全部」——否则界面只会是一片空，像是数据丢了。
- **首页输入**：输入框现在同时接受 `XGYG2`（还原一套搭配）与 `XGYG3`（打开拥有清单导入确认）；`XGYSUIT1` 不在这里处理；其它文本按搭配码报错（无效拥有码会提示对应文案）。
- **空态**：已拥有 0 时图鉴 / 工作区提示「还没有标记已拥有的服饰，翻到卡片背面点『标记已拥有』就能标」；未拥有 0 时提示「633 件全部拥有，衣橱满员了」；组合筛选无结果时沿用空态并可一键清除筛选。

## 搭配卡预览层（V1.1）

试衣间「保存图片」不再直接下载，而是先生成并预览（`DisplayView.vue` + `src/lib/posterExport.ts`）：

- 点「保存图片」→ 按钮变成「正在生成…」并禁用 → 把 `.poster` 用 `html-to-image` 的 `toBlob(..., { pixelRatio: 2, width, height })` 生成 PNG（不透明度 / 图片仍来自已缓存的 bwiki 外链；生成前会临时展开搭配码、加 `is-exporting`）→ 成功后用 `URL.createObjectURL(file)` 得到预览图，打开 `ModalDialog`「搭配卡预览」（宽弹窗、吸底操作栏）。
- 预览层里是一张真实的 `<img class="preview__img">`，下方提示「长按图片可复制或保存到相册」；没有给图片加 `-webkit-touch-callout: none` 之类样式，iOS / Android 上可直接长按。
- 操作按钮（`.preview__foot`）：
  - **分享**：`navigator.canShare({ files: [file] })` 为真时显示；点击调 `navigator.share({ files, title })`。不支持 Web Share 的环境不渲染该按钮。生成的文件名 `星谷衣橱-搭配卡-MMDD-HHmm.png`（`buildPosterFileName`）。
  - **下载**：`<a download>` + Blob URL 触发；浏览器不支持 `download` 属性却成功新开窗口 → 在新窗口展示图片（提示长按保存）；新窗口也打不开（或下载与分享都不支持）→ 预览层切到全屏展示模式（提示「当前浏览器不支持下载或分享图片，请直接截屏保存下面这张搭配卡。」+ 底部「知道了，关闭预览」按钮）。
  - 右上角 ✕ / 点遮罩 / Esc 关闭预览并释放 object URL；关闭后搭配、当前页面滚动位置不变。
- 生成失败（图片跨域 / 网络等）→ toast「导出失败，请刷新后重试」，不进入预览层；导出期间不影响任务。

## 界面详解（V1.1）

路由使用 **hash 模式**（`createWebHashHistory`），静态托管无需服务端重写规则：`/#/` 首页、`/#/wardrobe` 散件工作区、`/#/wardrobe/sets` 套装页、`/#/wiki` 图鉴查询、`/#/wiki/:id` 图鉴详情、`/#/display` 试衣间（示例展示：`/#/display?demo=1`）。内页顶栏导航为「搭配 / 图鉴 / 展示」三项；进入「搭配」后在工作区顶部用 **散件 / 套装** 两个页签切换，不需要另加顶栏入口。

### 手机安全区避让（顶部 / 底部 / 横屏左右）

针对刘海屏、灵动岛、底部 Home 指示条和横屏左右缺口，全站统一用 CSS 环境变量做避让：

- `index.html` 的 viewport 加上 `viewport-fit=cover`（否则 `env(safe-area-inset-*)` 在 iOS 上恒为 0）；`global.css` 的 `:root` 定义 `--safe-top / --safe-right / --safe-bottom / --safe-left: env(safe-area-inset-*, 0px)` 与 `--header-total: calc(var(--header-h) + var(--safe-top))`。浏览器不支持 `env()` 时回退 `0px`。
- **顶栏**（`SiteHeader.vue`）：高度用 `--header-total` 并 `padding-top: var(--safe-top)`——半透明背景延伸到状态栏下方，品牌 / 导航 / 主题开关从安全区下沿开始；左右内边距叠加 `--safe-left / --safe-right`。搭配工作区里两处 sticky 偏移改为 `calc(var(--header-total) + 16px)`，不会被顶栏压住。
- **首页**（`HomeView.vue`）：没有顶栏，`.home` 四边 padding 直接叠加 `--safe-top / --safe-right / --safe-bottom / --safe-left`。
- **内页内容区**（搭配工作区 / 图鉴 / 图鉴详情 / 试衣间）：左右 padding 叠加 `--safe-left / --safe-right`，底部 padding 叠加 `--safe-bottom`；手机端工作区底部额外留白改为 `112px + --safe-bottom`（悬浮栏 + 手势条）。
- **底部悬浮栏**（`WardrobeView.vue` 的 `.dock`）：`padding: 10px calc(14px + --safe-right) calc(10px + --safe-bottom) calc(14px + --safe-left)`；**Toast**（`ToastHost.vue`）底部 `28px + --safe-bottom`，手机端 `92px + --safe-bottom`，刚好浮在「我的搭配」栏与手势条之上。
- **弹层**（`ModalDialog.vue`）：居中弹层四边叠加安全区、面板 `max-height` 扣掉上下安全区；底部抽屉左右叠加 `--safe-left / --safe-right`、底部 `18px + --safe-bottom`，`max-height: min(90dvh, 100dvh - --safe-top - 12px)`。
- 非刘海设备 / 桌面浏览器上 `env()` 为 0，回退值与之前一致；只有真机进入安全区时才出现额外留白。验证脚本 `.research/safe-area.mjs` 通过覆盖 CSS 变量模拟：竖屏 390×844（top 47 / bottom 34）下顶栏高 111px、dock 底部内边距 44px、抽屉底部内边距 52px、Toast 距底 126px、展示卡页底部内边距 78px、滚到底时最后一张物品卡距 dock 仍有 35px；横屏 844×390（左右各 47、bottom 21）下顶栏左右内边距 72.32px、dock 左右内边距 61px，均无横向溢出。
- 开发预览（仅 `import.meta.env.DEV` 生效）：`src/main.ts` 会在 hash 查询带 `safe=1`（竖屏：顶 47 / 底 34）或 `safe=landscape`（横屏：左右 47 / 底 21）时注入同名 CSS 变量覆盖 `env()`，方便在普通显示器 / 设计工作台里直接看到避让效果。用法：`/#/wardrobe?safe=1`、`/#/display?demo=1&safe=1`、横屏 `/#/wardrobe?safe=landscape`。选择的模式会记在 `sessionStorage`（键 `xgyc.preview-safe`），并且监听 `hashchange`：工作台里点顶栏导航、刷新或热更新后依然生效，地址随时改成 `safe=0` 即可清除模拟、恢复真实 `env()`（真机或去掉模拟时 `env()` 为 0，桌面浏览器里就没有额外留白）。生产构建不包含这段逻辑；README 里的「设计工作台」预览地址就带着 `safe=1`。
- V1.8.1 复核：手机端视觉尺寸回到 V1.7 后，虚拟网格底部占位 bug 已修（最后一行不再被 dock 压住），行距改 24px；热区由透明 `::after` 实现（`.research/v181-check.mjs` 56 项全过）。
- V1.8 复核：设计工作台预览地址固定带 `?safe=1`（`http://localhost:5173/#/wardrobe?safe=1`）；新增的虚拟网格、吸底弹窗底栏（`bottom: -20px` 盖满面板圆角）、单行横滑条都在 390×844 安全区数值下检查过，没有新增遮挡或横向溢出。

### 首页（`/`）

一张「品牌海报」：星谷的窗（随主题切换晨光 / 星夜的内联 SVG 插画）→ 字标「星谷衣橱」→ 副标「星布谷地 · 玩家搭配手帐」→ 钩子「今天，想穿成什么样子？」→ 两个等宽大按钮（**开始搭配 / 继续搭配** · 已选 N 件、**图鉴查询**）→ 导入搭配码胶囊输入框 → 收录数量 → 一行声明。

- 收录数量由衣橱数据动态计算：`已收录 633 件散件 · 37 套套装`（只数可穿的散件 `allWearableClothing` 与 `allSuits`，当前真实数据为 633 + 37；**妆发 60 项不算服装，不计入这行**）；加载中显示「正在清点衣橱…」，失败显示「重新加载」。
- 首页不写「无需登录」等字样。
- 输入「粘贴搭配码或拥有码」点「导入」：`XGYG2` 先 `decodeShareCode` 解码，再 `store.applySnapshot` 严格校验并整体替换当前搭配，成功后跳转工作区并提示；`XGYG3` 则识别拥有码并弹出拥有清单导入确认（合并 / 替换 / 取消）；失败只在输入框下方显示原因（格式 / 校验值 / 物品不存在 / 颜色不支持 / 这不是有效的拥有码…），不改动现有搭配。
- 右上角有 **晨光 / 星夜 / 跟随浏览器** 三态主题开关（V1.3.3 起；默认固定晨光，选「跟随浏览器」才随系统明暗实时切换）。

### 搭配工作区（`/wardrobe`）

- **页面头**：eyebrow「WARDROBE」、标题「搭配工作区」、说明「先挑散件：上装、下装、袜子、鞋子、饰品都在外面的页签里，点一下就看；套装单独在另一页整套穿。」+ 搜索框（「搜索散件名称或 ID」）。
- **两级页签**：顶部 `WardrobeTabs` 是 **散件 633 · 一件一件挑 / 套装 37 · 整套穿上**（两个路由 `/wardrobe` 与 `/wardrobe/sets`，不是筛选条件）；散件页下面一条参考 bwiki 排版的深色分类条（`.catbar`）：**上装 135 · 下装 103 · 连体衣 53 · 袜子 58 · 鞋子 79 · 饰品 205** 六个部位页签直接摆在外面，当前页签用主题主色胶囊高亮，带小图标与数量。**妆发不在这些页签里，也不算服装**。桌面宽度下自动换行；**手机 / 窄屏（<860px）只保留一行**，原生横向滑动，两端用渐隐提示还有内容——初态只有右侧渐隐，滚动中两侧都有，滚到最右只剩左侧，内容放得下时两侧都不显示（`.catbar__fade--left / .catbar__fade`，由 `catbarHasMore / catbarHasLeft` 按真实 `scrollLeft` 与 `scrollWidth` 计算，`ResizeObserver` 跟随容器尺寸变化，星夜主题下渐隐颜色同步换成深紫）。**V1.7 起**在页签条上滚动鼠标滚轮 / 触控板（`@wheel`）会把纵向位移换算成横向滚动，到左右两端后不再拦截、放行给页面纵向滚动；聚焦页签时支持 ← / → 切换（到头循环）、Home / End 跳到首尾，并把目标页签用 `scrollIntoView({ inline: 'center' })` 滚到中间，保证渐隐状态跟着更新。切换部位页签只会把饰品细分复位为「全部」、结果区回到列表顶部；风格 / 获取途径 / 搜索关键字跨页签保留。**V1.8 起**分类条与下方饰品细分条的间距为 16px（`.catbar-wrap { margin-bottom: 16px }`）；**V1.8.1 起**手机端大类页签可见高还原为 34px（单行条约 50px），透明 `::after` 把热区上下撑到 44px。
- **页签内筛选条（`.fbar`）**：在网格上方、分类条下面，白底卡片里是多选芯片——常显一行 **风格**（趣味 / 青春 / 浪漫 / 帅气 / 职业 / 古典 / 运动 / 艺术）；**V1.1 起**折叠区（「更多筛选 · 途径 / 拥有」/「收起更多筛选」）里放 **获取途径** 单选组与 **拥有**（全部 693 / 已拥有 N / 未拥有 M）单选组；规则同 store：同维度 OR、跨维度 AND；**品类不再是筛选项**（由上方的部位页签决定）。**V1.6 起工作区不再出现「友邻尺码」筛选**（store 仍保留该维度供图鉴与旧用例），切页签也不会清空已选的风格 / 获取途径 / 拥有状态 / 颜色 / 搜索。
- **颜色筛选条（V1.1，`.colorbar`）**：筛选条下方多了一条横向单行色条——**全部** 后接 15 个固定颜色标签（白色 / 黑色 / 灰色 / 棕色 / 红色 / 粉色 / 橙色 / 黄色 / 绿色 / 青色 / 蓝色 / 紫色 / 银色 / 金色 / 多色），每个标签前带对应色点（`CLOTHING_COLOR_HEX`，多色用混合色点）。单选：点已选中的颜色 = 取消回到「全部」。手机上同样原生横滑 + 左右渐隐（滚轮可横滚、←/→/Home/End 可切换）、芯片热区 ≥44px；桌面 1440 宽一行放得下。结果区计数变为「找到 N 件 / 共 M 件上装」，条件胶囊里多一枚「颜色：绿色 ×」，无结果空态提供「清除颜色筛选」；切换部位页签保留颜色，重置全部会清空颜色。
- **饰品细分条（`.accbar`）**：只有选中「饰品」页签时，分类条与筛选条之间才出现一条「细分」条——**全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物**（`.acc-chip`，对应 store 的 `accessoryFilter`，默认「全部」；选中的细分会同时作为一枚「饰品：手饰」条件胶囊出现在结果区，可单独移除）。**手饰 = 手套（18 件）**，**手持物 = 雨伞 / 扇子 / 手杖 / 提灯等（18 件）**——V1.6 之前两者合在「手持」36 件里。**V1.8 起**这条细分条在手机上同样只占一行：原生横滑 + 左右渐隐（`.accbar-wrap` / `.accbar__fade--left` / `.accbar__fade`，由 `accbarHasMore / accbarHasLeft` 计算，`ResizeObserver` 跟随；单行高约 46px，芯片可见高 30px、透明 `::after` 热区 ≥44px）；条上滚轮可横向滚动、←/→/Home/End 可切换并移动焦点；桌面 1440 宽下 7 项一行放得下，不出现渐隐。
- **桌面（≥1100px）两栏**：左侧大结果区（分类条 + 饰品细分条 + 筛选条 + 颜色条 + 结果计数 / 拥有清单 + 已选条件胶囊 + 卡片网格 + 空态）；右侧 300px 的「当前搭配」卡片**固定为视口高度**（`height: calc(100dvh - var(--header-total) - 32px)`，min-height 360px），`position: sticky; top: calc(var(--header-total) + 16px)`；卡片自身是 flex 列——面板头与底部操作区固定，中间的 `.outfit__body` **独立滚动**（`overflow-y: auto; overscroll-behavior: contain`），滚轮滚面板时主页面不动、滚主页面时面板内部位置不动，生成 / 清空按钮始终留在面板底部可见。套装页的右栏复用同一套固定高度 + 独立滚动。原来桌面独立的三栏筛选侧栏已移除，筛选条件直接展开在网格上方。
- **结果区（V1.1 更新）**：计数行右侧新增「拥有清单」入口按钮（带「已拥有 N」小标，手机端只留图标式入口 + 数量）。计数为「全部 135 件上装」或叠加条件后的「找到 16 件 / 共 103 件下装」（饰品细分后为「找到 18 件 / 共 205 件饰品」）；已选条件 chips 可单独移除（如「风格：浪漫」「饰品：手饰」「搜索：乌有雨」「颜色：绿色」「拥有：已拥有」），右侧有「重置全部」（同时清空风格 / 获取途径 / 拥有状态 / 颜色 / 关键词 / 饰品细分）；搜索只匹配当前页签内的散件名称 / ID；网格 `ClothingCard` 由 **`VirtualGrid.vue` 窗口虚拟滚动** 渲染（`@tanstack/vue-virtual` 的 `useWindowVirtualizer`，整页滚动、行高动态测量，按容器宽度算列数，手机 2 列 / 桌面 3～5 列，行列距统一 24px）：DOM 里始终只有视口附近的行（几十张卡），滚动条按全部结果计算，**不再有「加载更多」按钮**；筛选、搜索、切页签后回到列表开头，从图鉴详情返回时保留之前滚动位置（`sessionStorage` 记录）并回到原位置。每张卡 = 部位胶囊（如「饰品 · 头饰」）+ 真图（加载中显示柔光骨架占位、完成后淡入，失败回退风格着色占位插画）+ 名称 + 风格标签 + **该服饰的全部固定颜色**（逐项用「 / 」分隔，完整列出、允许换行，不再「主色 +N」）；**卡片上不再渲染 S/M/L 尺码**。点卡片选中 / 取消，选中态有勾标与主色描边。
  - **翻面（V1.1）**：卡片右下角有圆形的翻面按钮（`.item-card__flip`，44×44 命中区，`aria-label="翻面"`，`aria-pressed` 表示是否在背面），点它把卡片翻到背面（`.item-card.is-flipped`，正面 `inert` + `aria-hidden`）；背面只展示部位 + 名称 + 「已拥有 / 未拥有」状态胶囊 + 两个动作：**查看详情**（→ `/wiki/:id?from=wardrobe`）与 **标记已拥有 / 取消已拥有**（立即写入拥有清单，不翻回正面，按钮与状态胶囊即时更新）。背面不展示词条表格。翻面状态是 `ClothingCard` 的本地状态，虚拟列表回收 / 换页即复位为正脸。已拥有的正面在右上角显示墨绿实底「已拥有」布标（`.item-card__owned`，与选中勾并排，卡片其他角标仍按原位置）。点正面卡身仍是选中 / 取消选中。**V1.2 起**：获取途径为「格连商店购买」的卡片，背面在两个动作下方多一条「去星光小站搜 ↗」外链（`<a target="_blank" rel="noopener noreferrer">`，`aria-label` 带物品名）；其它来源没有这条链接、也不留分隔线。未翻面时背面不参与网格行高，避免只有格连商店卡片变高导致虚拟列表滚动时文档高度漂移。
- **饰品页签**：一个「饰品」页签里混排头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物六个子槽（卡片胶囊会写明「饰品 · 头饰」「饰品 · 手饰」「饰品 · 手持物」等），按 bwiki 原顺序交错；一个饰品子槽同时只能戴一件。
- **我的搭配（`OutfitPanel`，桌面右栏与手机底部「当前搭配」抽屉共用）**：**只显示已经选上的分类**。服饰区按 `CLOTHING_SLOT_ORDER`（11 个槽位：上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物）**只列出有已选服饰的行**——每行 = 部位名 + `ItemThumb` 小图（34px）+ 名称 + 取下按钮；**未选的槽位不再占位**（没有任何一行的空态是一句「还没有选上服饰，去左侧挑一件吧。」）。**妆发区同样只显示「当前正在使用的妆发」**：已选的类别显示 `ItemThumb` 小图 + 当前妆发名 + 右上角当前颜色小胶囊 + 行内「更换」按钮（**V1.7 起面板内不再展开色盘**，换色与换款都收进「更换」弹窗）；未选的类别不显示占位行，只在「添加」后面**保留**一枚虚线小按钮「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」（仅当该类别有候选且未选时才出现；数据缺失的类别不显示）。**不再把 29 款头发 / 8 款眉毛 / 23 款眼睛全铺在面板里**。右上角「已选 N 项」= 已选服饰件数 + 已选妆发件数。**底部操作区（V1.7）**：**去试衣间**（主按钮 `btn-primary`，整行，位于最上，空搭配时置灰；点击路由到 `/display`）→ **生成搭配码**（次级 `btn-soft`）→ 一行两枚：**随机一套**（`btn-paper`，`store.randomizeOutfit()` 按部位权重抽一整套：上装 / 下装（或连体衣）必出其一、袜鞋与六类饰品都会尝试、头发 / 眉毛 / 眼睛各 75% 概率出现、颜色在候选色内随机，写入同一份 `selectedClothing` / `makeupSelection` 并存档，提示「随机换了一套新搭配」）与 **清空搭配**（危险描边）。
- **切换当前妆发（`MakeupPicker`）**：点「更换」或未选类别的「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」小按钮打开 `ModalDialog`「切换头发 / 切换眉毛 / 切换眼睛」。**V1.7 起弹窗是「色盘在前、款式在后」**：顶部是当前款式的固定色盘（可用颜色实心、当前物品不支持的置灰禁用、选中打勾），并显示当前款式名与当前颜色，这一区块在弹窗滚动时吸顶；下面才是候选款式列表（`ItemThumb` 44px + 名称 + 可选色数 + 选中圆标，29 款头发滚动查看）。**点一款候选立即生效（写入 store 并存档）但不关闭弹窗**，顶部色盘立刻切到新款式支持的色号——旧颜色新款式不支持时回退到新款的默认色；改完点底部**吸底**的「选好了」（`ModalDialog` 的 `stickyFoot` 属性）或右上角关闭才收起。还没穿过该类妆发时（从「＋」进入）色盘先禁用并提示先选款式，点候选后色盘解禁。底部左侧保留「取下当前头发 / 眉毛 / 眼睛」按钮。只有妆发能换色（服饰颜色 / 材质固定）。
- **手机 / 平板（<1100px）**：`.catbar` 与搜索框仍在外层（分类条单行横滑 + 左右渐隐）；`.fbar` 隐藏，筛选收进「筛选」按钮 → `ModalDialog` 底部抽屉「筛选散件」（内部复用 `FilterPanel`，含 风格 / 获取途径 / 已拥有 / 颜色 四组 + 底部「重置 / 查看 N 件结果」）；**V1.1** 颜色色条 `.colorbar` 与拥有清单入口仍在外部（可直接点）。饰品页签的细分条 `.accbar` 仍在外面可直接点；右侧搭配面板改为固定在底部的「我的搭配」操作条（显示已选摘要），点开「当前搭配」抽屉，内容与桌面右栏同组件（同样只列已选分类 + 妆发添加按钮）。
- **生成搭配码 / 分享码**：弹出对话框展示 `XGYG2` 分享码（如 `XGYG2.BgEBAgEDAQQBCQEKAQAAAAAAALOivk4`，校验值内置在数据段里），可一键复制（`copyText`：Clipboard API，失败时退回 `execCommand`；都失败会提示手动长按复制），并说明「星谷衣橱专用分享码，仅在本工具内导入还原，并非游戏内星空码。」；弹窗里的**「去试衣间看看」**入口仍保留，点了直接跳到 `/display`（V1.7 起当前搭配面板底部另有一枚主按钮「去试衣间」，不用先打开分享码弹窗）。
- **清空搭配**：先弹确认框（取消 / 确认清空），确认后清空全部服饰与妆发、移除存档并提示，不影响筛选、搜索、主题与图鉴。
- 空搭配时「去试衣间」「生成搭配码」「清空搭配」置灰，「随机一套」只要数据加载完成即可点；加载中 / 加载失败（带重新加载按钮）都有对应状态页；网格无结果时为空态并给「清空筛选条件」。

### 套装页（`/wardrobe/sets`）

- **定位与次级分类（V1.7）**：套装是「多件散件的组合」，不是一件可穿的衣服，不出现部位分类条与散件筛选条。顶部同样有 `WardrobeTabs`（当前激活「套装」）、搜索框「搜索套装名、编号或组件名」。V1.7 起套装分三组（`SuitGroup = 'game' | 'community' | 'custom'`、`SUIT_GROUP_LABEL`）：**游戏套装 37**（内置 bwiki 套装）/ **社区套装 0**（入口占位，点开是「社区套装还在路上」的空态说明，暂无后端分享）/ **自定义套装（我的）**。右侧有「＋ 存为自定义套装」按钮：把当前整套搭配（散件 ID + 妆发 ID 与颜色）存成本地套装，默认名「我的套装 N」，最多 30 套，存 `localStorage` 的 `xgyc.customsuits.v1`（`CustomSuit` 接口、`CUSTOM_SUITS_STORAGE_KEY`、`MAX_CUSTOM_SUITS` 与读写 / 清洗都在 `src/stores/wardrobe.ts` 顶部，刷新后仍在）。搜索同时作用于游戏套装与自定义套装。
- **自定义套装卡（V1.7）**：显示前几个部件的小图（其余用 `+N` 徽标）、名称、保存时间、`N 件服饰 · M 项妆发`；操作有「穿上这套」（`applyCustomSuit` 写入当前搭配，快照里只存物品 ID 与妆发颜色，颜色若已失效回退默认）、「重命名」（内联表单，空名报错「给这套搭配起个名字吧」）、「删除」（内联二次确认）。自定义套装不进入游戏套装数据，也不参与分享码。
- **套装卡（`article.suit.card`）**：左上是套装的全身缩略图（bwiki 220px 套装图，加载失败回退占位插画）+「套装」角标 +「N 件散件」；右侧信息：套装名（可点进图鉴）、ID、获取途径原文、稀有度 ★、风格标签；下方**逐件列出散件**（`ItemThumb` 36px 小图 + 名称 + 部位标签；已穿着的项右侧显示「已穿」）。**手机（≤640px）默认最多展示 3 个部件**（`useMediaQuery('(max-width: 640px)')` 控制），多出的收进「展开其余 N 件 ⌄」按钮（`.suit__more`，`aria-expanded`；点开后按钮变成「收起部件 ⌃」）；桌面始终显示全部部件，不出现折叠按钮。卡片底部：进度文案（如「还没穿上这套」「已穿 4 / 5 件」）、「查看图鉴」链接，以及主按钮——未穿 / 部分穿 →「整套穿上」或「补全整套」，整套齐了 →「整套脱下」。
- **整套穿上**：`store.applySuit(id)` 把套装解析出的散件逐件穿上：上装 / 下装会替换掉连体衣（反之亦然），饰品各自占子槽，套装里的头发 / 眉毛 / 眼睛会作为独立妆发部件出现（不改已有发色）；完成后右侧「当前搭配」立刻同步，卡片进入 `is-worn` 状态，5 件组件的 `suit-part__state` 全部变成「已穿」。同套里落在同一部位的两件（如少数套装里的两顶头饰或两件同槽配件）后出现者生效，并在 store 返回值的 `conflicts` 里记录。**V1.6 起手套归「手饰」、手杖 / 伞等归「手持物」，所以一筒空竹这类「手套 + 手持」的套装不再有槽位冲突，5 件可以同时穿上**。
- **补全与脱下**：手动取下套装里的任意一件后，卡片进度变为「已穿 4 / 5 件」，主按钮变成「补全整套」，点击只补上缺的那件（不会覆盖用户另外搭配的其它槽位）；整套齐时点「整套脱下」只取下确实来自这套的部件（`removeSuit` 逻辑），不影响手动穿的其他单品。
- **虚拟滚动（V1.7）**：`SetsView` 用共用组件 `VirtualGrid` 窗口化渲染，不再有「加载更多」按钮；游戏套装 37 套可直接滚到底，手机端卡片展开 / 折叠导致行高变化时虚拟网格会重新测量；搜索 / 切分组后回到列表开头。
- 套装详情页（`/wiki/suit-001` 等）：「套装图鉴」、部位 / 风格 / 稀有度 / 获取途径 / 所属套装等字段；**V1.1 起「套装组件」从文字列表改为缩略图卡片网格**（`ItemThumb` + 名称 + 槽位标签，手机 2 列、桌面 3~4 列，键盘可达；点击或 Enter → 对应 `/wiki/:id`）；拥有按钮三态——未拥有显示「标记整套已拥有」，部分拥有显示「已拥有 x/y · 标记整套」，全部拥有显示「整套已拥有」（再点进入确认弹窗「取消整套已拥有？」——「取消」或「确认取消」）；主按钮「穿上整套」→ 调 `applySuit` 并跳到工作区；套装条目不再显示「用它去搭配」的单件按钮。
- 套装的「整套穿上 / 补全 / 脱下 / 存为自定义套装」都沿用同一份当前搭配，右侧当前搭配面板在三组下都显示（画面与散件页共用 `OutfitPanel`）。

### 试衣间（`/display`，顶栏「展示」）

- 定位：工作区负责「挑」，试衣间（展示页）负责「穿」——在 `/wardrobe` 一件件选好的搭配会穿戴在这里；这一页本身也能随时看、随时换：舞台在变，衣橱就在旁边，点一件立刻上身，刷新后仍保留。页面同时预留了 **2D 图片拼搭 / 3D 建模展示** 两种展示方式。
- 页头：eyebrow「DRESSING ROOM」、标题「试衣间」、说明「点选衣橱里的单品，台上立刻换装。」；右侧按钮：**返回搭配工作区**、**复制搭配码**（复制当前搭配的 `XGYG2` 分享码，成功提示并把按钮字改成「已复制」2 秒，空搭配时置灰）、**保存图片**（V1.7 新增）；示例模式下多一个「看我的搭配」回到真实搭配。
- **本套服装清单（V1.2）**：衣橱栏标题「衣橱」右侧新增 **服装列表** 按钮（`.rail__list-btn`，图标 + 文案，点击 emit `open-outfit-list`）→ 弹出「本套服装」弹窗（桌面居中；手机为 `ModalDialog` 底部抽屉）。逐行列出当前已穿的全部服饰（按 `CLOTHING_SLOT_ORDER`：上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物；不列妆发、未穿的槽位不占位），每行 = 槽位胶囊 + `ItemThumb` 缩略图 + 名称 + **仅当获取途径为「格连商店购买」** 时显示的「去星光小站搜 ↗」链接（真实 `<a target="_blank" rel="noopener noreferrer">`，新标签页打开 `https://xbgd.sanha2333.cn/trade/shop?q=物品名`，不是 `window.open`）；无链接的行不显示空白分隔线。底部说明：「星光小站入口只在获取途径为『格连商店购买』的服饰上出现。」；空搭配时弹窗显示「还没穿上服饰，先在衣橱里点一件，或回工作区挑一套。」。切换衣橱里的单品后清单实时更新。手机上弹窗底部按钮吸底，长列表可内部滚动，无横向溢出；桌面 1440、手机 390 与 360 下均无溢出。在 TapTap 宿主（`window.tap`、UA 含 `taptap`、`taptap.cn/com/io` 域名或 referrer）与部分会拦截新窗口的内置浏览器（微信、QQ、微博、抖音、支付宝、钉钉、飞书、小红书、百度、快手、哔哩哔哩的内置 WebView）下，入口整块隐藏（卡片背面 / 详情页 / 清单均不渲染）；SSR / 无兼容浏览器环境时同样隐藏。
- **保存图片 → 搭配卡预览层（V1.1 起）**：点「保存图片」→ 按钮「正在生成…」禁用 → `html-to-image` 的 `toBlob(poster, { pixelRatio: 2, cacheBust: true })`（生成前临时展开搭配码并加 `is-exporting` 隐藏模式切换 / 舞台提示 / 查看搭配码按钮、去掉选中描边）→ 得到 PNG `File` 并用真实 `<img>` 预览（`ModalDialog`「搭配卡预览」）。预览下提示「长按图片可复制或保存到相册」；有 Web Share 能力时显示「分享」（不可用则隐藏），「下载」走 `a[download]` + Blob；都不可用时显示全屏图片 + 截图提示；详情见上节「搭配卡预览层」。导出文件名 `星谷衣橱-搭配卡-MMDD-HHmm.png`。patchwiki 图片响应带 `access-control-allow-origin: *`，能画进 canvas；离线或对方改 CORS 时导出失败会 toast「导出失败，请刷新后重试」。**V1.8.2 保留**：`.poster__tags` 加 `align-self: stretch`、`.poster__heading-wrap` 加 `flex: 1 1 auto`，修掉导出 PNG 第 3 个风格标签被舞台盖住的问题。
- 布局：桌面（≥1100px）两栏——左边舞台卡（约 860px），右边 **344px 衣橱栏**（sticky、内部可滚动，舞台滚动时衣橱一直在）；平板 / 手机（<1100px）单列——舞台在上，衣橱整张卡片排在下面；390 与 360 宽无横向溢出。
- 舞台卡（`article.poster`，aria-label「试衣台」）：卡头左侧 `TODAY'S OUTFIT` / 「今天，这样穿。」/ 已选服饰的风格标签（去重）；右侧是衣帽间印章（晨光衣帽间 / 星夜衣橱；示例模式显示「示例搭配」）与 **展示方式切换**：`2D 拼搭`（当前可用，`aria-pressed="true"`）、`3D 建模`（禁用，带「即将开放」小标与 title，说明这是规划中的建模展示位）。
- 2D 舞台（`.poster__stage`）：圆角渐变底 + 中央虚线拱窗 + 顶部和纸胶带 + 四角星；每件已选单品是一张「拍立得」小卡——`ItemThumb` 方形图（有 `image` 显示 bwiki 真图，缺省或失败用 `ItemGlyph` 占位插画）+ 左上角部位/类别胶囊 + 下方名称（妆发再带色点与色名）。顺序：头发 → 眉毛 → 眼睛 → 头饰 → 面饰 → 耳饰 → 上装 → 下装 → 连体衣 → 袜子 → 鞋子 → 背饰 → **手饰 → 手持物**（`DisplayView.vue` 的 `LOOK_SLOT_ORDER` 已含 `accessory:hand`，手饰按「次件」尺寸排布）；上装/下装/连体衣最大，头发与饰品次之，眉眼袜鞋最小；≤3 件时 `is-sparse` 再放大一档。**套装不会出现在舞台上**——它已被拆成散件穿好，舞台只展示真正穿戴在身上的散件与妆发。
- **台上与衣橱联动**：台上的每张单品卡都是按钮（aria-label「换一件：部位 名称」）。点一下 → 衣橱跳到对应部位并高亮该候选；当前正在编辑的部位在台上有一圈主色描边（`is-active`）。点衣橱里一件候选 → 立刻换上（`toggleClothing` / `toggleMakeup`，写入 localStorage）；再点一次已穿着的候选 → 取下。换上的妆发默认色 / 冲突部位替换都沿用 store 规则，工作区与这里读的是同一份状态。
- **衣橱栏（`WardrobeRail.vue`）**：标题「衣橱 / 点一件换上，台上的你会立刻更新」。两级导航：`服饰` / `妆发` 两组 → 部位 chips（服饰 11 个散件槽位按 `CLOTHING_SLOT_ORDER`，含新增的「手饰」，不含套装；妆发 头发 / 眉毛 / 眼睛；当前穿着该部位的 chip 带小圆点）。**`妆发` 是独立页签**：切过去后只列 头发 / 眉毛 / 眼睛三个部位及 29 / 8 / 23 款候选，可随时切换，不混在服饰列表里。下方是当前部位的候选清单：每条 = `ItemThumb` 46px + 名称 + 副信息（服饰是风格标签，如「甜美 · 优雅」；妆发是「可选 N 种固定颜色」）+ 勾选圆标（已穿着高亮）。空部位显示「这个部位还没有可选的单品，等数据补全后会出现在这里。」。妆发已选物品时，**V1.7 起「换色 · 头发」固定色盘放在候选清单之前**（部位 chips 下方、款式候选上方；未选妆发时只显示候选清单）：只亮起当前物品支持的颜色，不支持的置灰禁用，点一下 `setMakeupColor` 立即换色；服饰没有色盘（颜色 / 材质由游戏固定）。底部提示「妆发颜色可从固定色盘里换；服饰的颜色、材质由游戏固定。」。
- **手机端「回台上看看」**：窄屏时点台上单品会平滑滚到衣橱并定位部位；在衣橱里换完 / 换色后，底部浮出主色胶囊「↑ 回台上看看」（5 秒后自动消失，再次操作会重新计时），点一下平滑滚回舞台。悬浮胶囊位于底部安全区之上。
- 舞台卡其余部分：加载中 spinner +「正在整理你的衣橱…」；失败显示错误 + 重新加载；空搭配显示「这件还没开始搭」+ 说明 +「去搭配工作区」「看看示例效果」，同时右侧衣橱仍可直接点选（点第一件，台上立刻出现它）。非空时有「妆发配色」区（色点 + 色名 + 头发/眉毛/眼睛）与页脚（「搭配码」、`N 件服饰 · M 项妆发`、代码框、占位码声明，文案同前：「星谷衣橱 · 玩家自制非官方工具 ｜ 搭配码为演示占位，仅在本工具内还原」）。**V1.8 起页脚的代码框默认折叠**：只显示标题行与居中「查看搭配码 ⌄」按钮（`.poster__code-toggle`，原生 button，带 `aria-expanded` 与 `aria-controls="poster-code"`，Enter / 空格可切换）；点开后才显示代码框（`#poster-code`）并把按钮换成「收起搭配码 ⌃」，再点收起。导出图片时会临时展开（见上）。
- **示例模式**：`/#/display?demo=1`（空态里的「看看示例效果」也指向它）使用内置示例快照（`src/lib/demoLook.ts`：千禧果上衣 + 千禧果帽子 + 云摇晴空双马尾 · 樱粉）展示完整舞台，印章为「示例搭配」；衣橱里的「已穿着 / 当前发色」也按示例显示（上装与头饰已穿着、头发当前色樱粉），台上台下勾选一致。在衣橱里第一次动手就会退出示例：如果你还没有自己的搭配，衣橱先把示例整套落成真实搭配再执行这次换上 / 取下 / 换色——例如在示例里换另一件上装，只会把上装换掉，帽子和双马尾会保留下来；换一个发色同理，整套示例保留、只变颜色。此后就是你的真实搭配（写入 localStorage，提示「已退出示例，现在可以按自己的喜好继续换装」）。如果本地本来就有自己的搭配，示例不会覆盖它，点衣橱会直接退出示例、改你自己那套。示例码 `DEMO_CODE` 仅用于示例模式下的复制按钮。
- 入口：顶栏「展示」、分享码弹窗「去试衣间看看」、空态「看看示例效果」；直接刷新 `/#/display` 时会自己拉一次数据并还原 localStorage 里的搭配。
- **为 2D 拼搭 / 3D 建模预留**：`src/lib/lookStage.ts` 定义 `LookSlotKey`（**11 个散件槽位**（含 `accessory:hand` 手饰）∪ 3 个妆发类别，共 **14 个键**，不含套装）、`isMakeupKey()` 与 `LOOK_LAYER_Z`（从小到大叠放：背饰 10 → 袜 14 → 鞋 16 → 下装 20 → 上装 22 → 连体衣 24 → 眼睛 40 → 眉毛 42 → 头发 44 → 面饰 48 → 耳饰 49 → 头饰 50 → **手饰 52** → 手持物 56；头发目前占一层整头，拿到后发 / 前发分层素材后可再拆）。等 2D 部件图到位后，舞台按部位的 `item.image` + `LOOK_LAYER_Z` 叠进同一坐标系即可上身；之后把舞台区域换成 3D 渲染器并启用「3D 建模」切换，衣橱、store 与分享码都不需要改。当前阶段舞台上是真实物品图（bwiki 缩略图）按「拍立得拼贴」摆放，还没按部位叠成纸娃娃，也不是 3D 模型。

### 图鉴（`/wiki`、`/wiki/:id`）

- 图鉴是**只读查询**，不改动当前搭配；搜索与筛选状态放在独立的 `useWikiStore` 中，不污染工作区的筛选条件。**V1.1 起**图鉴新增常驻的「拥有」筛选行（全部 693 / 已拥有 N / 未拥有 M，`.wiki__owned-row`）：与类型页签、关键词及其它筛选 AND；选「已拥有 / 未拥有」时只统计拥有状态（不限制服饰维度）；配合空态提示可清空。图鉴读取的是与工作区同一份拥有清单（`store.ownedIdSet`），在详情页标记后列表即时更新。
- 入口 tab：**全部 730 / 散件 633 / 套装 37 / 妆发 60**（带数量）。`散件` 与 `全部` 入口可叠加六维筛选（品类 / 风格 / 材质 / 颜色 / 获取途径 / 友邻尺码；品类只含 `CLOTHING_TAB_ORDER` 六个散件部位，**不含「套装」**）；`套装` 入口只按关键词查套装名 / 编号，不出服饰筛选；`妆发` 入口只按关键词查找且不受服饰维度筛选影响；在「全部」入口下只要选了任一服饰维度，妆发条目就不出现在结果里（并有提示说明）。顶部统计卡分开写「散件 633 · 套装 37 · 妆发 60」。
- 搜索框同时匹配服饰与妆发的名称 / 编号（如 `top-001`）；筛选条件以可移除的 chips 展示（含「拥有：已拥有」），支持「重置全部」；空结果有空态（已拥有 0 / 未拥有 0 各有专属文案，组合无结果给「清除筛选」）。
- 卡片（`ItemTile`）展示部位 / 类别胶囊、真实物品图（bwiki 缩略图，失败回退内联 SVG 图标）、名称、风格标签、**该物品的全部固定颜色**（逐项用「 / 」分隔，完整列出、允许换行，不再「主色 +N」）；**V1.6 起图鉴列表卡片上也不再显示友邻尺码小方块**（尺码只保留在图鉴详情页与图鉴的「友邻尺码」筛选中）；**套装卡**的角标显示「N 件套」（不显示尺码 / 色盘，图标回退用套装字形）；妆发展示「可换色」徽标与可选色点；**V1.1 起已拥有的卡片在角标右上角加墨绿实底「已拥有」布标**；点整张卡片进入详情。**V1.7 起图鉴列表也改用 `VirtualGrid` 窗口虚拟滚动**：730 条不再分页，没有「加载更多」按钮，DOM 只保留视口附近的行，筛选 / 搜索 / 切 tab 后回到顶部；真实图片加载中同样显示柔光骨架占位、完成后淡入。
- 详情页：面包屑 + 返回；左侧 tint 插画底 + 真实物品大图（失败回退占位字形），右侧名称 / 编号 / 说明与字段表——散件：部位、细分类别（如 连体裤）、固定颜色、固定材质（未标注显示「未标注」）、风格标签、友邻尺码（`S、M 码可穿 · L 码不可穿` 或「暂未标注尺码」）、稀有度（★）、获取途径原文、活动、相关友邻、所属套装（可点进套装详情）；**套装**：标题旁「套装图鉴」、部位「套装」、固定颜色 / 材质 / 风格 / 稀有度 / 获取途径、**套装组件卡片网格**、所属套装等，不显示尺码；妆发：类别、可选颜色 + 固定色盘色号卡（发色带色系）、稀有度、获取途径、活动、相关友邻；散件与妆发的按钮是「用它去搭配 / 已带入搭配 · 去工作区」，会把物品带入当前搭配并跳转工作区（带入妆发时如果已经是同一件，不会重置用户挑好的颜色；带入服饰只替换冲突部位）；**套装的按钮是「穿上整套 / 已整套穿上 · 去工作区」**，走 `applySuit` 把全部组件逐件穿上后跳工作区；底部有上一件 / 下一件（套装只在套装列表内翻页，散件 / 妆发各自在自己的列表内翻页）；找不到条目有兜底页。**V1.1 起所有详情页都有拥有标记按钮**（散件 / 妆发为「标记已拥有 / 已拥有 · 点击取消」，套装为三态按钮 + 取消整套确认）；从工作区翻面进入的详情会带 `?from=wardrobe`，返回按钮变成「‹ 返回工作区」并恢复之前的滚动位置；上一件 / 下一件也会带上 `from`。**V1.2 起**：散件详情且获取途径为「格连商店购买」时，在动作按钮下方多一条「去星光小站搜 ↗」外链（`.detail__station`，`target="_blank" rel="noopener noreferrer"`，`aria-label` 带物品名）；其它获取途径、套装详情、妆发详情没有这条链接；在 TapTap / 不兼容宿主下整条隐藏。
- 说明文案强调：服饰颜色 / 材质是固定词条；妆发颜色来自固定色盘，不是连续调色盘。

### 主题与视觉

- **晨光（day）/ 星夜（night）** 两套语义化设计令牌（`src/styles/global.css`），通过 `<html data-theme>` 切换。**V1.3.3 起默认固定「晨光」**，不再自动跟随系统；顶栏三态开关可显式选「晨光 / 星夜」或「跟随浏览器」（`auto`，监听 `prefers-color-scheme` 变化），选择存 `localStorage` 的 `xgyc.theme`，`index.html` 首屏前内联脚本按同一规则预置防止闪色。**V1.3.4 起**晨光在 CSS、静态 `<meta name="color-scheme">`、内联脚本与 `applyTheme()` 运行时四处统一声明 `only light`（并加 `<meta name="darkreader-lock">`），退出 Chrome Android Auto Dark / force-dark 等算法压暗；切到星夜时仍为 `dark` 并同步 `<meta name="color-scheme">`。
- 首页插画（`WindowScene.vue`）是纯内联 SVG：晨光模式是太阳、云、晾衣绳与**简笔画星球衣架** / 奶油裙；星夜模式是月亮、星星、同一扇窗与换夜间配色的衣架。**V1.3.0 起**左侧的粉色上衣换成「香芋紫星球 + 奶油黄星环 + 海盐蓝衣架 + 中间小星」，颜色由 CSS 变量驱动，与正式应用图标呼应。
- 没有引入 UI 组件库或字体包；界面图标为内联 SVG（`ItemGlyph` 等），物品图来自 bwiki/patchwiki 外链（失败回退内联 SVG 占位）。视觉风格是奶油手帐：暖奶油底 + 陶土粉 / 蜜黄 / 灰蓝 / 灰绿的风格 tint。**V1.7 起**物品图加载中显示柔光骨架占位（`ItemThumb` / `ClothingCard` / `ItemTile` / `SuitCard` 都有 loading 态），加载完成淡入、失败回退 `ItemGlyph` 占位插画。
- **V1.8 字号与对比**：`global.css` 新增字号刻度 `--fs-2xs: 12px / --fs-xs: 12px / --fs-sm: 13px / --fs-md: 14px / --fs-lg: 16px / --fs-xl: 22px / --fs-display: clamp(26px, 2.8vw, 34px)`；全站清理碎字号后，10 个主要界面每屏只剩 5～6 种字号（桌面常用 12 / 13 / 14 / 16 / 22 / 34，手机首页品牌字 18、手机工作区标题 26 等按需保留；全站不再有 11px 及以下正文，明细见 `.research/v18-audit-out.txt`）。晨光主题 `--muted` 由 `#857a70` 加深到 `#6b6157`（在 `#ede3d1` / `#fbf5ea` / 白卡上对比度约 4.7～6:1）；星夜主题不变。
- 模态框（`ModalDialog`）支持 `role="dialog"`、Esc 关闭、点击遮罩关闭、焦点圈闭（Tab / Shift+Tab）、关闭后焦点归还、打开时锁定页面滚动；Toast（`ToastHost`）用于复制成功、带入搭配、导入还原、清空完成等轻提示。

### 无障碍与响应式

- 语义化标签：`main` / `nav` / `aside` / `section` / `h1~h3` / `role="group"` / `aria-label`；可点选项都是 `<button>` 并带 `aria-pressed`；输入框有 label；错误提示 `role="alert"`；图标 `aria-hidden`。
- 桌面 1440 与手机 390 宽度实测均无横向溢出（`scrollWidth === clientWidth`）。
- 在 `prefers-reduced-motion` 下关闭过渡与动画（全局样式处理）。
- **触控尺寸（V1.8 起，V1.8.1 调整）**：字号归一保留；手机端主要可点目标热区 ≥44px——V1.8 曾把这些控件的可见高度统一放大，V1.8.1 按反馈还原了 V1.7 的可见尺寸，并用透明 `::after` 伪元素把热区撑回 44px（不占布局）：品牌、导航、主题开关、外层页签、大类页签、饰品细分芯片、筛选按钮、套装分组、套装卡按钮、图鉴分段与筛选、试衣间操作按钮与模式开关等；正文与装饰性小标签不在此限。V1.8 的 10 屏审计（`.research/v18-audit.mjs`）记录的是可见尺寸放大时的状态；V1.8.1 的尺寸 / 热区 / 间距 / 底部遮挡由 `.research/v181-check.mjs`（56 项）验收。
- **键盘（V1.8）**：`.catbar` 与 `.accbar` 都支持 ←/→/Home/End 并在切换后把焦点项 `scrollIntoView({ inline: 'center' })`；展示卡「查看搭配码」是原生 button，Enter / 空格可展开 / 收起并同步 `aria-expanded`；筛选抽屉、对比弹窗等沿用 `ModalDialog` 的焦点圈闭。

## 测试与验证

| 检查 | 结果（V1.3.4） |
| --- | --- |
| V1.3.4 新增验收 | `.research/forcedark-check.mjs` 14/14：Chrome 带 `--force-dark-mode --enable-features=WebContentsForceDark`、系统深色上下文下，默认仍固定晨光，`color-scheme` 计算值 / inline 值为 `light only` 序列化且 meta 为 `only light`、`darkreader-lock` 存在；首页与工作区晨光截图像素对齐未开启强制深色的基线（平均差 0，无棕色压暗）；星夜与星夜基线一致；切回晨光、`auto` 随系统切换均正常。`.research/theme-check.mjs` 24/24（断言更新为 `only light`）；`npm run typecheck` 通过；Vitest 13 文件 216 例全绿；回归：`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56、`perf-check.mjs` 20/20、`backtop-check.mjs` 33/33、`backtop-far-check.mjs` 16/16、`pwa-check.mjs` 30/30；普通与 TapTap 特调构建均通过，两份 zip 发布 |
| V1.3.3 新增验收 | `.research/theme-check.mjs` 24/24：系统深色 + 无存储默认晨光；主题开关三按钮（晨光 / 星夜 / 跟随浏览器）与 44px 触控热区；显式 day / night 不受系统变化影响且刷新保持；`auto` 实时跟随 `prefers-color-scheme` 变化并跨刷新记忆；非法存储值回退固定晨光；手机 390 / 360 宽顶栏不溢出、无横向滚动。`.research/backtop-far-check.mjs` 16/16：桌面 / 手机 × 散件 / 图鉴四组「跳到最底部 → 点回到顶部 → scrollY < 2 → 按钮隐藏」，无 JS 错误。回归复跑：`backtop-check.mjs` 33/33、`backtop-far-check.mjs` 16/16、`perf-check.mjs` 20/20、`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56、`pwa-check.mjs` 30/30（子路径构建）、`tagfix-check.mjs` 通过；`npm run typecheck` 通过；Vitest 13 文件 216 例全绿；普通与 TapTap 特调构建均通过 |
| `npm run typecheck` | 通过（`vue-tsc --noEmit` 无输出） |
| `npm run test` | **13 个测试文件，216 个用例全部通过**（`wardrobe.spec.ts` 51 + `interfaceState.spec.ts` 20 + `owned.spec.ts` 27 + `itemVisuals.spec.ts` 11 + `lookStage.spec.ts` 6 + `wikiData.spec.ts` 6 + `suitFlow.spec.ts` 7 + `v17.spec.ts` 22 + `xingguangStation.spec.ts` 23 + `posterExport.spec.ts` 14 + `wardrobeSelectors.spec.ts` 12 + `suitParts.spec.ts` 9 + `customSuitStorage.spec.ts` 8） |
| `npm run build` | 通过；VitePWA `generateSW` 生成 `sw.js` + `workbox-*.js`，普通包最终产物 44 文件，预缓存 48 个独立文件（约 1056.8 KiB，含 730 条数据 JSON） |
| `npm run build:taptap` | 通过；输出 `dist-taptap/`（43 文件，预缓存 47 项约 1052.9 KiB）；产物里扫描不到「星光小站 / 去星光小站搜 / xingguang」文案、链接或规则模块，仍保留「查看详情 / 标记已拥有 / 搭配码 / 本套服装清单」等原有操作 |
| 单元测试覆盖 | 类型与数据校验、Pinia 筛选 / 选择 / 存档 / 分享码编解码（XGYG2 + 旧 XGYG1）、套装拆件穿戴、图鉴查询、随机一套与自定义套装、`XGYSUIT1` 套装码导出 / 导入校验、图层顺序；**V1.1 新增** `XGYG3` 拥有码编解码与校验（空清单固定长 / 单件与 693 件全集往返 / 被篡改或错 type 拒绝）、`ownedStorage` 读写容错、拥有状态筛选（工作区 + 图鉴、套装只算整套拥有）、颜色筛选（单选 / 再点取消 / 多色命中 / 与其它条件 AND / 空态）、`posterExport` 文件名 / 下载能力判定；**V1.2 新增** `xingguangStation.spec.ts` 23 例：仅「格连商店购买」可生成链接、URL 编码（空格 / 斜杠 / 中文）、三个入口的展示条件、TapTap UA / `window.tap` / 企业微信等宿主隐藏、无兼容浏览器时隐藏、`rel="noopener noreferrer"` 语义（链接渲染由 E2E 覆盖） |
| 浏览器验收（`.research/`） | **V1.3.1 角标避让 `tagfix-check.mjs`**：1440 / 1024 / 390 三档下工作区可见饰品卡 25 / 12 / 16 张与图鉴「耳饰」结果 6 张，图片区与分类角标 / 已拥有角标矩形零相交、图片未越界裁切（最小间距 4px）；`v11.mjs` 120/120、`v12.mjs` 68/68 复跑通过；`check_design` 1440×900 / 390×844 无问题。**V1.2 `v12.mjs` 68/68**（星光小站 3 个入口：工作区翻面卡 / 图鉴详情 / 试衣间「本套服装」清单；只对格连商店购买出现 + `target=_blank` / `rel` 正确 + 新标签页打开；TapTap UA、`window.tap`、企业微信内置浏览器等宿主下三入口全部隐藏；无入口不留分隔线；试衣间「服装列表」按钮、桌面弹窗 / 手机抽屉、数量与空态、已选与妆发顺序、换装后实时更新、Esc 关闭 / 滚动锁定 / 焦点回归；夜间主题与无横向溢出；旧版全量回归）。**V1.1 `v11.mjs` 120/120** 仍全绿（含详情页不误显示兜底卡的 2 条回归断言；拥有码 / 拥有清单面板 / 合并替换 / 备份并清空 / 首页拥有码导入 / 翻面与已拥有徽标 / 颜色筛选与手机筛选抽屉 / 套装三态与取消整套确认 / 套装组件卡片 / 从工作区进详情并恢复滚动 / 搭配卡预览层：真实 img、长按提示、Web Share 可用 / 不可用、下载 fallback、全屏兜底、文件名校验）；回归仍全绿：`display-check.mjs` 21/21（试衣间舞台）、`perf-check.mjs` 20/20（列表高度稳定、overscan、手机端合成开销）、`v181-check.mjs` 56/56（手机尺寸 / 热区 / 行距 / 底部遮挡）、`suitcode-check.mjs` 14/14（套装码导出 / 导入 / 错误提示）。旧 `share-check.mjs`、`v17.mjs` 中「保存图片即直接下载」的断言属于 V1.0 行为，V1.1 起已由 `v11.mjs` 的预览层断言替代（旧脚本不再适用） |
| V1.3.2 新增验收 | `.research/taptap-check.mjs` 28/28：同一套流程分别跑普通 `dist/` 与 `dist-taptap/`（工作区翻面卡 / 图鉴详情 / 试衣间「本套服装」清单）——特调包三处均无外链、无「星光小站」文案、清单无说明行，原有操作齐全；普通包三处入口照常。`.research/backtop-check.mjs`（按钮显隐阈值、滚回顶部、不压手机 dock / 底栏 / 安全区、桌面与手机、夜间主题）；`.research/perf-check.mjs` 20/20（窄屏估算行高 239 校准后滚动不漂移）；`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56 复跑全绿 |
| 线上验证 | <https://mcharliedev.github.io/XingGuYiChu/>：首页渲染、730 条数据加载、manifest 可访问、Service Worker 激活并接管、断网刷新首页与工作区均可打开、无页面报错 |

> `.research/` 是本地验收与研究脚本目录（未纳入版本库，`.gitignore` 已忽略）；`.github/workflows/deploy-pages.yml` 在 CI 中执行 typecheck、单元测试与生产构建。历次版本（V1.0 → V1.3.4）的详细验收记录、旧版行为与历史脚本见 [docs/CHANGELOG.md](docs/CHANGELOG.md)。

## 已知限制与后续

- **数据只来自两个列表页**：bwiki「服饰筛选」与「服饰套装」，不抓详情页正文；因此没有物品描述 / 背景故事。页面上标注「未收录」的 17 条（如活动预览）与「工具」15 条未入库（工具不是服饰）。脚本依赖 bwiki 版面结构，站点改版时需更新 `scripts/build-data.mjs` 的选择器。
- **未标注字段**：447 件服饰（含全部 37 套套装与部分早期物品）在 bwiki 没有尺码标签，入库为 `availableSizes: []`，图鉴详情显示「暂未标注尺码」、也无法按 S/M/L 筛到；「冬日雪宴鞋」的材质为 `[]`，界面显示「未标注」。这些都是源站原样，不是漏抓。**V1.6 起搭配工作区的筛选与物品卡（含图鉴列表卡）都不再显示友邻尺码**，只保留在图鉴详情页的词条与图鉴的「友邻尺码」筛选里。
- **妆发色盘仍是 V1 占位**：发色 7 / 眉色 4 / 瞳色 5 三个固定色盘沿用 V1 示例，每件妆发暂时支持所属色盘的全部色号（例如 29 款头发都显示 7 种可选色）。等拿到 bwiki 上每款妆发的真实色号表后，改 `scripts/build-data.mjs` 里的 `availableColorIds` 生成规则即可，store 与界面不用动。
- **图片为 bwiki 外链**：`image` 指向 patchwiki.biligame.com 的缩略图（套装 220px，其余 192px），未下载到仓库；V1.0.0 起 PWA 的 Service Worker 会把已加载过的图片存入本地缓存（CacheFirst，最多 400 张 / 30 天），所以**看过的图离线也能显示**；没看过的图或对方防盗链 / 改文件名时仍会回退到 `ItemGlyph` 占位插画。若之后要离线可用或换官方素材，把图片下载到 `public/`、更新 JSON 里的 `image` 路径即可；素材版权归原作与 bwiki 所有，本项目为非官方玩家工具。
- **分享码是工具内协议**：`XGYG2` 是「星谷衣橱」自己的短分享码，只能在星谷衣橱内往返，不是《星布谷地》游戏内官方星空码，也没有真实游戏跳转链接；旧版 `XGYG1` 仍可只读导入。接入官方协议时替换 `encodeShareCode` / `decodeShareCode` 即可（`OutfitSnapshot` 与物品 ID 不变）。
- **试衣间舞台还不是真正的 2D 叠图或 3D 模型**：现在是按真实物品图做的「拍立得拼贴」，2D 部件图（按身体部位分层、按 `LOOK_LAYER_Z` 叠）与 3D 模型尚未接入，「3D 建模」按钮是禁用占位。接入点：把舞台区域换成按槽位叠图的 `<img>` 层 / 3D 渲染器并启用模式切换——衣橱、store、分享码都不需要改；头发目前按整头一层占位。
- **没有账号与云同步**：当前搭配、主题与自定义套装（V1.7，最多 30 套）存在浏览器 `localStorage`，示例预览模式记在 `sessionStorage`；没有登录 / 云端收藏 / 搭配历史。V1.7 起试衣间可以把展示卡保存为 PNG（`html-to-image`，2x）并下载，但图片画进 canvas 依赖 patchwiki 的 CORS（当前为 `*`）；自定义套装与分享码都只在本机生效，社区套装入口目前只是占位，没有分享后端。
- **星光小站是外部站点（V1.2）**：只有获取途径为「格连商店购买」的服饰会显示「去星光小站搜 ↗」，点击后在新标签页打开 `https://xbgd.sanha2333.cn/trade/shop?q=<物品名>`（不是官方接口，搜索结果与站点可用性由该站决定）；普通包在部分内置 WebView 里入口运行期隐藏；**TapTap 客户端必须使用 `build:taptap` 特调包（V1.3.2）**：星光小站入口组件在编译期被替换为空实现，产物中不含链接与说明文案（不再依赖 UA / window.tap 判断）；其它获取途径没有入口。
- **已拥有清单（V1.1）也只存本机**：`xgyc.wardrobe.owned.v1` 只记录这台设备的拥有标记，不随账号同步；换了浏览器 / 设备要自己用 `XGYG3` 拥有码迁移（约 609 字符，请整段复制）。拥有码是二进制位图 + FNV 校验，不是加密；`XGYG3` / `XGYG2` / `XGYSUIT1` 都不是游戏内官方数据格式。清空拥有只支持「备份并清空」（先给出可恢复的拥有码）；若浏览器写入 `localStorage` 失败（隐私模式 / 配额满），本次会话的标记有效但刷新后会丢，会有 toast 说明。
- **筛选条件、关键字与图鉴条件不持久化**（刷新后重置）；只有当前搭配、主题、拥有清单（V1.1）与开发预览的 `safe` 模式会被记住。分享码是纯前端可逆编码 + FNV-1a 校验，不是加密，也没有分享后端。
- **静态性能**：V1.7 起散件 / 套装 / 图鉴三处都用 `VirtualGrid` 窗口虚拟滚动（`@tanstack/vue-virtual`，不再有「加载更多」按钮），DOM 只保留视口附近的行；但 730 条数据与 JSON 仍一次性加载进内存（约 336KB / gzip 50KB），图片仍是外链，仅加载过的由 PWA 运行时缓存；未加载过时离线回退占位插画（另见上一条「图片为 bwiki 外链」）。
- **PWA / 托管相关**：Service Worker 与离线缓存只在 HTTPS 或 localhost 下生效（GitHub Pages 是 HTTPS）；首次使用需要联网加载一次。预缓存的是应用代码与 730 条数据，物品图是 bwiki 外链，只有**浏览过**的图片才会进入运行时缓存，所以完全离线时没看过的物品图会显示占位插画。`npm run dev` 不启用 Service Worker；`npm run preview` 默认从根路径提供文件，要按 `/XingGuYiChu/` 子路径验证 PWA，请先以同一 `BASE_PATH` 构建，再用 `npm run preview -- --base /XingGuYiChu/` 提供预览，或直接访问线上。iOS 上 PWA 的安装入口需要手动「分享 → 添加到主屏幕」，项目未使用推送 / 后台同步等原生能力。

## 许可与署名

- 本项目代码以 [MIT License](LICENSE) 开源（Copyright © 2026 MCharlieDev）。
- 《星布谷地》及其美术素材版权归米哈游所有；服饰数据与图片来自星布谷地 WIKI（CC BY-SA 4.0）。本项目是非官方玩家工具，与官方无关。

## 版本记录

- 当前版本：**v1.3.4**（2026-12-27）—— 修复「浏览器开深色 + 工具固定晨光」时界面被算法压暗成棕色：晨光的 `color-scheme` 改为 `only light`（global.css、`<meta name="color-scheme">`、index.html 首屏内联脚本、useTheme 运行时四处同步），退出 Chrome Android Auto Dark / force-dark 等自动深色；并加 `darkreader-lock`。普通包与 TapTap 特调包同步重建。
- 上一版：**v1.3.3**（2026-12-27）—— 界面主题默认固定晨光，主题开关新增「跟随浏览器」第三态（`auto` 实时跟随 `prefers-color-scheme`，显式晨光 / 星夜不受系统影响）；修复从很深的滚动位置点「回到顶部」时被虚拟列表行高补偿打断的问题；普通包与 TapTap 特调包同步重建。
- 更早：**v1.3.2**（2026-12-26）—— 新增 TapTap 特调包：`npm run build:taptap` 在编译期把星光小站入口组件替换为空实现（外链、说明文案、规则模块不进产物），普通包与 GitHub Pages 不变；另新增右下角「回到顶部」按钮、浏览器既不能下载也不能分享时隐藏「保存图片」、窄屏虚拟列表估算行高校准（239）。同时包含上一版 v1.3.1 的卡片角标避让修复。
- 更早：**v1.3.1**（2026-12-26）—— 修复工作区与图鉴卡片中物品图与分类角标重叠的问题：卡片顶部留出角标条（桌面 38px / 手机 32px），物品图只占用下方内容区；宽高比从 `16 / 10`（手机 `4 / 3`）调到 `16 / 11.6`（手机 `4 / 3.35`），装饰圆环改为 `width: 50%`。「饰品 · 头饰 / 面饰 / 手持物」等长角标与右上角「已拥有 / 选中」标记不再被物品图压住。
- 更早：**v1.3.0**（2026-12-26）—— 新应用图标「马卡龙星球衣架（海盐奶蓝）」：衣架从草莓粉换成雾面海盐蓝（`#DCEFF7` → `#A9CFE5`，描边 `#6A9AB8`），星球 / 星环 / 背景不变；`public/` 下 `favicon.svg`、PWA 192 / 512 / maskable、`apple-touch-icon.png` 全部替换，内页顶栏品牌标改用同一份 `favicon.svg`（加淡投影）；首页「星谷的窗」窗景左侧的粉色上衣换成简笔画星球衣架（衣架 / 星球 / 星环 / 小星走 CSS 变量，日 / 夜自动换色），右侧奶油小裙子保留。原稿、改色提案与导出物都在 [`design/icon/`](design/icon/README.md)。
- 上一版：**v1.2.0**（2026-12-26）—— 新增「星光小站直达」：获取途径为格连商店购买的服饰在工作区翻面卡片背面、图鉴详情页动作按钮下方、试衣间「本套服装」清单里多一个「去星光小站搜 ↗」入口（按物品名拼 `https://xbgd.sanha2333.cn/trade/shop?q=物品名`，新标签页打开）；TapTap 宿主（`window.tap` / UA / 域名 / referrer）与部分内置 WebView 下入口整块隐藏。试衣间衣橱栏新增「服装列表」按钮与「本套服装」弹窗（列出当前已穿服饰、槽位、缩略图与链接，手机底部抽屉、空态、实时更新）。修复未翻面的工作区卡片背面撑高导致移动端虚拟网格滚动时文档高度漂移的问题，以及 `ModalDialog` 在手机抽屉 `stickyFoot` 下底栏渐隐层溢出 4px 的问题。
- 更早：**v1.1.1**（2026-12-26）—— 修复 v1.1.0 详情页误显示「图鉴里没有这一件」兜底卡的问题（仅当编号不在当前数据里才显示）。包含 v1.1.0 全部功能：已拥有清单（693 件可标、工作区与图鉴按拥有状态筛选、翻面卡片标记、全部图鉴详情页拥有入口、套装组件卡片与整套三态 / 取消确认、`XGYG3` 拥有码导入导出、拥有清单面板的「合并 / 替换」导入与「备份并清空」重置、首页拥有码分流）；工作区颜色筛选条（15 个固定标签、Android / iOS 横滑渐隐、多色命中与空态）；试衣间「保存图片」改为 2x PNG 预览层（真实 `<img>`、长按提示、Web Share 可用时显示分享、下载 / 新窗口 / 全屏截图三级兜底、带时间的文件名）。
- 上一版：**v1.0.3**（2026-12-20）—— 修复 WebView 100% 缩放（360dp 视口）下散件 / 图鉴网格掉成单列：`VirtualGrid` 改为按容器宽度自适应列数；同时把发布打包固化为「只含 `dist/` 构建产物」（`npm run pack:dist`，见 `scripts/pack-dist.mjs`），并替换 v1.0.2 的整仓附件为构建产物版。
- 上一版：**v1.0.2**（2026-12-20）—— 数据更新走 bwiki MediaWiki API（`npm run data:update` / `data:check`，每周一自动巡检）、列表滚动性能优化（估算校准、overscan、手机端去掉毛玻璃 / 流光）、试衣间舞台性能优化（舞台角标去 `backdrop-filter`、加载中显示线稿占位）；承接 v1.0.1 的自定义套装导出 / 导入、虚拟滚动与相对 base 部署，以及 v1.0.0 的 PWA 离线与 GitHub Pages 自动部署。
- 更早：**v1.0.1**（2026-12-20）—— 自定义套装 `XGYSUIT1` 导出 / 导入、衣橱候选虚拟滚动与图片加载缓存、相对 base、MIT 许可与署名。v1.0.0 为首个正式版（PWA + GitHub Pages + README / 9 张截图 / 首个发布包）。
- 逐版本说明与历史验收档案见 [docs/CHANGELOG.md](docs/CHANGELOG.md)。
