# 开发与部署

> 对应软件版本：**v1.3.5**（2026-12-28） · 返回 [README](../README.md) · 技术参考见 [技术参考](./TECHNICAL.md) · 界面说明见 [界面与交互指南](./USER-GUIDE.md)
>
> **版号提醒**：本文里的「计划书阶段 V1.5–V1.8.2」是前期设计计划书 / 验收的阶段号，**不是软件发行版号**。软件发布版只有 v1.0.0–v1.3.5（当前 **v1.3.5**）；计划书阶段的内容已包含在首个软件版 v1.0.0 中。完整对照见 [版号说明](./VERSIONS.md)。

本文面向继续开发、测试、构建与发布的人：完整命令、PWA、GitHub Pages / TapTap 打包、目录结构、测试验收与已知限制。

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

- **版本**：`package.json` 为 `1.3.5`；GitHub Release `v1.3.5` 附最新发布压缩包 [`xinggu-yichu-v1.3.5.zip`](https://github.com/MCharlieDev/XingGuYiChu/releases/download/v1.3.5/xinggu-yichu-v1.3.5.zip) 与 TapTap 特调包 [`xinggu-yichu-v1.3.5-taptap.zip`](https://github.com/MCharlieDev/XingGuYiChu/releases/download/v1.3.5/xinggu-yichu-v1.3.5-taptap.zip)（**只含构建产物**，zip 根目录直接是 `index.html` + `assets/`）。**v1.3.5**（2026-12-28）：桌面端搭配工作区筛选栏顺序改为「细分（仅饰品页签）→ 颜色 → 风格（含更多筛选）」，并把桌面端细分条统一为颜色条的单行横向 chip 版式。**v1.3.4**（2026-12-27）：晨光统一声明 `color-scheme: only light` 并同步 meta / 首屏脚本 / 运行时，退出浏览器自动深色（Auto Dark / force-dark），解决系统深色下晨光被压成棕色的问题；同时加 `darkreader-lock`。**v1.3.3**（2026-12-27）：界面默认固定晨光，主题开关新增「跟随浏览器」第三态；修复从很深的滚动位置点「回到顶部」时被虚拟列表行高补偿打断的问题；普通包与 TapTap 特调包同步重建。**v1.3.2**（2026-12-26）：TapTap 特调包在编译期移除全部星光小站外链，普通包不变；另新增「回到顶部」按钮、无下载/分享能力时隐藏「保存图片」、窄屏虚拟列表行高估算校准。v1.3.1 修复了工作区与图鉴卡片里物品图和分类角标（尤其饰品的长角标）重叠的问题；v1.3.0 上新马卡龙「星球衣架」应用图标（衣架为海盐奶蓝，星球 / 星环 / 背景不变）：`public/` 的 favicon、PWA 192 / 512 / maskable、apple-touch-icon 与内页顶栏品牌标同步换新，首页「星谷的窗」窗景新增简笔画版星球衣架（夜间自动换色）与图标联动；设计源文件与四款改色提案见 [`design/icon/`](../design/icon/README.md)。上一版 v1.2.0 新增「星光小站直达」（工作区翻面卡 / 图鉴详情 / 试衣间「本套服装」清单三个入口，仅「格连商店购买」且非 TapTap 客户端 / 不兼容宿主环境可见）与试衣间「本套服装」清单弹窗。上一版 v1.1.1 修复了详情页误显示「图鉴里没有这一件」兜底卡的问题（`v-else` 在 v1.1.0 因中间插入确认弹窗而挂错条件链）；v1.1.0 新增已拥有清单 / `XGYG3` 拥有码 / 颜色筛选 / 翻面卡片 / 搭配卡预览层（见上）。历史：v1.0.3 修复了 360dp 设备在 WebView 100% 缩放（内容区约 328px）时散件 / 图鉴网格掉成单列的问题：列数改为按容器宽度自适应（<520px 时最小卡宽按 148px 估算并保证 ≥280px 宽时至少 2 列，320px 宽也不溢出）。调试版同规格打包见 [v1.0.2 的调试附件](https://github.com/MCharlieDev/XingGuYiChu/releases/tag/v1.0.2)。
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
│  ├─ VERSIONS.md            # 软件发布号 vs 设计计划书阶段号 的说明与对照
│  ├─ USER-GUIDE.md          # 界面与交互指南（逐页操作、安全区、主题、响应式）
│  ├─ TECHNICAL.md           # 技术参考（类型 / 数据 / Pinia / 分享码 / 预览层）
│  ├─ DEVELOPMENT.md         # 开发与部署（快速开始、发布、测试、限制）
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

更细的模块说明见 [技术参考](./TECHNICAL.md)；界面与操作细节见 [界面与交互指南](./USER-GUIDE.md)。

## 测试与验证

| 检查 | 结果（V1.3.5） |
| --- | --- |
| V1.3.5 新增验收 | `.research/filterbar-check.mjs` **26/26**：1440×900 默认上装页签顺序 大类→颜色→风格、无细分条；饰品页签顺序 大类→细分→颜色→风格；细分与颜色条的容器 padding / gap / flexWrap / alignItems、chip 高度 / 内边距 / 圆角 / 字号一致（同为 48px 高、924px 宽、30px chip、11px 内边距），细分无圆点（0 / 15）、7 个选项齐全，点「头饰」仍筛选生效；1280×800 顺序与单行样式一致、夜间正常；390×844 手机端细分条仍单行横滑（46px 高、504 / 356、chip 内边距 13px）、风格条隐藏、细分在颜色上方。回归：typecheck 通过；Vitest 13 文件 216 例；`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56、`perf-check.mjs` 20/20、`theme-check.mjs` 24/24、`forcedark-check.mjs` 14/14、`backtop-check.mjs` 33/33、`backtop-far-check.mjs` 16/16、`tagfix-check.mjs` 通过、`pwa-check.mjs` 30/30、`taptap-check.mjs` 28/28；普通与 TapTap 构建通过，两份 zip 发布 |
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

> `.research/` 是本地验收与研究脚本目录（未纳入版本库，`.gitignore` 已忽略）；`.github/workflows/deploy-pages.yml` 在 CI 中执行 typecheck、单元测试与生产构建。历次版本（V1.0 → V1.3.5）的详细验收记录、旧版行为与历史脚本见 [CHANGELOG](./CHANGELOG.md)。

## 已知限制与后续

- **数据只来自两个列表页**：bwiki「服饰筛选」与「服饰套装」，不抓详情页正文；因此没有物品描述 / 背景故事。页面上标注「未收录」的 17 条（如活动预览）与「工具」15 条未入库（工具不是服饰）。脚本依赖 bwiki 版面结构，站点改版时需更新 `scripts/build-data.mjs` 的选择器。
- **未标注字段**：447 件服饰（含全部 37 套套装与部分早期物品）在 bwiki 没有尺码标签，入库为 `availableSizes: []`，图鉴详情显示「暂未标注尺码」、也无法按 S/M/L 筛到；「冬日雪宴鞋」的材质为 `[]`，界面显示「未标注」。这些都是源站原样，不是漏抓。**计划书阶段 V1.6 起搭配工作区的筛选与物品卡（含图鉴列表卡）都不再显示友邻尺码**，只保留在图鉴详情页的词条与图鉴的「友邻尺码」筛选里。
- **妆发色盘仍是 V1 占位**：发色 7 / 眉色 4 / 瞳色 5 三个固定色盘沿用 V1 示例，每件妆发暂时支持所属色盘的全部色号（例如 29 款头发都显示 7 种可选色）。等拿到 bwiki 上每款妆发的真实色号表后，改 `scripts/build-data.mjs` 里的 `availableColorIds` 生成规则即可，store 与界面不用动。
- **图片为 bwiki 外链**：`image` 指向 patchwiki.biligame.com 的缩略图（套装 220px，其余 192px），未下载到仓库；V1.0.0 起 PWA 的 Service Worker 会把已加载过的图片存入本地缓存（CacheFirst，最多 400 张 / 30 天），所以**看过的图离线也能显示**；没看过的图或对方防盗链 / 改文件名时仍会回退到 `ItemGlyph` 占位插画。若之后要离线可用或换官方素材，把图片下载到 `public/`、更新 JSON 里的 `image` 路径即可；素材版权归原作与 bwiki 所有，本项目为非官方玩家工具。
- **分享码是工具内协议**：`XGYG2` 是「星谷衣橱」自己的短分享码，只能在星谷衣橱内往返，不是《星布谷地》游戏内官方星空码，也没有真实游戏跳转链接；旧版 `XGYG1` 仍可只读导入。接入官方协议时替换 `encodeShareCode` / `decodeShareCode` 即可（`OutfitSnapshot` 与物品 ID 不变）。
- **试衣间舞台还不是真正的 2D 叠图或 3D 模型**：现在是按真实物品图做的「拍立得拼贴」，2D 部件图（按身体部位分层、按 `LOOK_LAYER_Z` 叠）与 3D 模型尚未接入，「3D 建模」按钮是禁用占位。接入点：把舞台区域换成按槽位叠图的 `<img>` 层 / 3D 渲染器并启用模式切换——衣橱、store、分享码都不需要改；头发目前按整头一层占位。
- **没有账号与云同步**：当前搭配、主题与自定义套装（计划书阶段 V1.7，最多 30 套）存在浏览器 `localStorage`，示例预览模式记在 `sessionStorage`；没有登录 / 云端收藏 / 搭配历史。计划书阶段 V1.7 起试衣间可以把展示卡保存为 PNG（`html-to-image`，2x）并下载，但图片画进 canvas 依赖 patchwiki 的 CORS（当前为 `*`）；自定义套装与分享码都只在本机生效，社区套装入口目前只是占位，没有分享后端。
- **星光小站是外部站点（V1.2）**：只有获取途径为「格连商店购买」的服饰会显示「去星光小站搜 ↗」，点击后在新标签页打开 `https://xbgd.sanha2333.cn/trade/shop?q=<物品名>`（不是官方接口，搜索结果与站点可用性由该站决定）；普通包在部分内置 WebView 里入口运行期隐藏；**TapTap 客户端必须使用 `build:taptap` 特调包（V1.3.2）**：星光小站入口组件在编译期被替换为空实现，产物中不含链接与说明文案（不再依赖 UA / window.tap 判断）；其它获取途径没有入口。
- **已拥有清单（V1.1）也只存本机**：`xgyc.wardrobe.owned.v1` 只记录这台设备的拥有标记，不随账号同步；换了浏览器 / 设备要自己用 `XGYG3` 拥有码迁移（约 609 字符，请整段复制）。拥有码是二进制位图 + FNV 校验，不是加密；`XGYG3` / `XGYG2` / `XGYSUIT1` 都不是游戏内官方数据格式。清空拥有只支持「备份并清空」（先给出可恢复的拥有码）；若浏览器写入 `localStorage` 失败（隐私模式 / 配额满），本次会话的标记有效但刷新后会丢，会有 toast 说明。
- **筛选条件、关键字与图鉴条件不持久化**（刷新后重置）；只有当前搭配、主题、拥有清单（V1.1）与开发预览的 `safe` 模式会被记住。分享码是纯前端可逆编码 + FNV-1a 校验，不是加密，也没有分享后端。
- **静态性能**：计划书阶段 V1.7 起散件 / 套装 / 图鉴三处都用 `VirtualGrid` 窗口虚拟滚动（`@tanstack/vue-virtual`，不再有「加载更多」按钮），DOM 只保留视口附近的行；但 730 条数据与 JSON 仍一次性加载进内存（约 336KB / gzip 50KB），图片仍是外链，仅加载过的由 PWA 运行时缓存；未加载过时离线回退占位插画（另见上一条「图片为 bwiki 外链」）。
- **PWA / 托管相关**：Service Worker 与离线缓存只在 HTTPS 或 localhost 下生效（GitHub Pages 是 HTTPS）；首次使用需要联网加载一次。预缓存的是应用代码与 730 条数据，物品图是 bwiki 外链，只有**浏览过**的图片才会进入运行时缓存，所以完全离线时没看过的物品图会显示占位插画。`npm run dev` 不启用 Service Worker；`npm run preview` 默认从根路径提供文件，要按 `/XingGuYiChu/` 子路径验证 PWA，请先以同一 `BASE_PATH` 构建，再用 `npm run preview -- --base /XingGuYiChu/` 提供预览，或直接访问线上。iOS 上 PWA 的安装入口需要手动「分享 → 添加到主屏幕」，项目未使用推送 / 后台同步等原生能力。
