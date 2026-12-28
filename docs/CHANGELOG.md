# 版本记录 · 星谷衣橱

> 当前**软件版本 v1.3.5**，使用说明见 [README](../README.md)，两种版号的对照见 [版号说明](./VERSIONS.md)。
>
> **读法约定**：上半部分的 `## V1.0.0`–`## V1.3.5` 是**软件发布版本**；下半部分「计划书阶段记录」「计划书阶段验收档案」讲的是前期**设计计划书阶段**（大写 `V1.x`），它们**不是软件发布号**，成果已全部包含在首个软件版 v1.0.0 中。软件没有发布过 v1.4–v1.8。

## V1.3.5 · 桌面筛选栏重排与细分条统一（2026-12-28）

- **调整**：桌面端搭配工作区的筛选行原本顺序是 风格（含更多筛选）→ 饰品细分 → 颜色，颜色条不在风格上方；并且桌面端「细分」沿用可换行的基础条样式，而「颜色」是单行横滑条，两种 UI 格式不一致。
- **改动**：
  - `src/components/WardrobeFilterBars.vue`：模板顺序改为 大类页签 → 饰品细分（仅 `categoryTab === 'accessory'` 时渲染）→ 颜色 → 风格（`.fbar`，仍含「更多筛选 · 途径 / 拥有」折叠区）。非饰品页签没有细分，顺序自然为 颜色 → 风格。筛选状态、计数、点击与键盘行为均未改。
  - `src/views/wardrobe/bars.css`：颜色条与桌面端细分条共用同一套单行横滑规则（`flex-wrap: nowrap`、`align-items: center`、`gap: 8px`、容器 `padding: 8px 36px 8px 12px`、隐藏滚动条、标签自适应宽度）。细分内层新增修饰类 `.accbar--line`；`@media (min-width: 860px)` 下细分 chip 左右内边距改为 11px，与颜色 chip 相同。细分仍为纯文字 chip、没有颜色圆点。
  - **手机端不变**：`@media (max-width: 859px)` 的既有 `.accbar` 规则继续生效，芯片保持 13px 内边距、46px 行高；`.fbar` 仍隐藏并走「筛选」抽屉。深色主题沿用同一套令牌。
- **验收**：新增 `.research/filterbar-check.mjs` **26/26**：1440×900 默认上装页签为 大类→颜色→风格且无细分条；切到「饰品」后为 大类→细分→颜色→风格；细分条与颜色条的容器 padding / gap / flexWrap / alignItems、chip 高度 / 内边距 / 圆角 / 字号、标签对齐一致（同为 48px 高、924px 宽、30px chip、11px 内边距）；细分无圆点（0 / 15）、7 个选项齐全；点「头饰」后筛选生效。1280×800 工作台宽度下顺序与单行样式一致、夜间主题正常；390×844 手机端细分条仍单行可横滑（46px 高，scrollWidth 504 / clientWidth 356，chip 内边距 13px）、风格条隐藏、细分在颜色上方。回归：`npm run typecheck` 通过；Vitest 13 文件 216 例；`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56、`perf-check.mjs` 20/20、`theme-check.mjs` 24/24、`forcedark-check.mjs` 14/14、`backtop-check.mjs` 33/33、`backtop-far-check.mjs` 16/16、`tagfix-check.mjs` 通过、`pwa-check.mjs` 30/30、`taptap-check.mjs` 28/28；普通与 TapTap 特调构建均通过，两份 zip 发布。

## V1.3.4 · 晨光退出浏览器强制深色（2026-12-27）

- **问题**：浏览器开启深色后，即使用户把工具固定为晨光（白色），Chrome Android 的 Auto Dark / force-dark 算法仍会把暖纸底压成发棕的暗色，卡片与文字也一起串色。根因是 `color-scheme: light`（以及 `<meta name="color-scheme" content="light dark">`）并不能退出自动深色；Chromium 只认 `only light`。已用 `--force-dark-mode --enable-features=WebContentsForceDark` 在无头 Chrome 复现（背景由 `rgb(251,245,234)` 变成暗棕）。
- **修复（四处同步为 `only light` / `dark`）**：
  - `src/styles/global.css`：`:root, :root[data-theme='day']` 增加 `color-scheme: only light`（保留上一行 `color-scheme: light` 给不认识 `only` 的旧浏览器回退）；`:root[data-theme='night']` 仍为 `color-scheme: dark`。
  - `index.html`：默认 `<meta name="color-scheme" content="only light" />`；新增 `<meta name="darkreader-lock" />`（Dark Reader 等扩展不再改写已有双主题的配色）；首屏内联脚本与 catch 分支把 `document.documentElement.style.colorScheme` 和 `color-scheme` meta 写成 `only light`（晨光）/ `dark`（星夜），保住无闪色预置。
  - `src/composables/useTheme.ts`：`applyTheme()` 同步写 `style.colorScheme` 与 `color-scheme` meta（`only light` / `dark`），手动切换、auto 随系统切换时都生效。
- **验收**：新增 `.research/forcedark-check.mjs`：Chrome `--force-dark-mode --enable-features=WebContentsForceDark` + 系统深色 14/14 通过——默认仍是晨光、meta / inline style 为 `only light`、`darkreader-lock` 存在；首页与搭配工作区晨光截图像素与「未开启强制深色」基线一致（mean 0，不再发棕）；星夜与星夜基线一致；切回晨光、auto 系统明暗切换后同时改 style 与 meta；无 JS 错误。`theme-check.mjs` 24/24（断言适配序列化 `light only`）。回归：typecheck；Vitest 13 文件 216 例；v11 120/120、v12 68/68、v181 56/56、perf 20/20、backtop-check 33/33、backtop-far-check 16/16、pwa-check 30/30；普通与 TapTap 构建通过，两份 zip 发布。

## V1.3.3 · 主题三态与回到顶部远端修复（2026-12-27）

- **界面主题默认固定，不再随系统明暗变**：`src/composables/useTheme.ts` 新增 `ThemePreference = 'day' | 'night' | 'auto'`，默认（无存储 / 非法值）固定 `day`；只有用户点「跟随浏览器」才存 `auto` 并按 `matchMedia('(prefers-color-scheme: dark)')` 实时解析，显式 `day` / `night` 忽略系统切换；`initTheme` 只读本地偏好，系统变化监听仅在 `preference === 'auto'` 时生效。旧的两态存储值仍然有效。`index.html` 首屏内联脚本同步（无存储 / 非法 → day；auto 才看系统），并立即写入 `colorScheme` 与 `theme-color`，避免闪色。
- **主题开关改为三段式**：`src/components/ThemeToggle.vue` 改为 `role="group"` 内三个 `<button>`（晨光 / 星夜 / 跟随浏览器，均带 `aria-pressed` 与 `aria-label`），滑块三等分并随选中项平移；每个选项用 `::after` 提供 44px 高点击热区（`.theme-toggle` 不再是按钮，原先的 wrapper 伪元素热区删除）；≥768px 显示文字标签（768px 时三项文字约 317px，顶栏仍放得下），≤767px 只留图标，≤560 / ≤420px 收窄内边距，360 / 390 / 430px 宽度无横向溢出。
- **回到顶部在远端不再卡住**：`@tanstack/virtual-core 3.22.2` 的 `resizeItem` 只读实例属性 `this.shouldAdjustScrollPositionOnItemSizeChange`，不会把 options 里传的回调挂到实例，导致自定义规则被忽略、首次测量的行高仍走默认规则 `applyScrollAdjustment → window.scrollTo`（1px）打断浏览器原生平滑滚动。`src/components/VirtualGrid.vue` 把规则抽为命名函数 `shouldAdjustScrollPosition`：同时传入 options 并手动挂到 `virtualizer` 实例；原规则不变（仅补偿已滚过视口上方的行、向上回滚不补偿、换筛选 / 切换期间暂停补偿）。
- **验证**：`npm run typecheck` 通过；Vitest 13 文件 216 例全绿；新增 `.research/theme-check.mjs` 24/24（系统深色 + 无存储默认晨光、三按钮与 44px 热区、显式主题忽略系统切换并刷新保持、auto 实时跟随并跨刷新、非法值回退、手机 390 / 360 宽不溢出）与 `.research/backtop-far-check.mjs` 16/16（桌面 / 手机 × 散件 / 图鉴四组从最底部平滑回顶成功、按钮隐藏、无 JS 错误）；回归：`backtop-check.mjs` 33/33、`perf-check.mjs` 20/20、`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56、`pwa-check.mjs` 30/30（`BASE_PATH=/XingGuYiChu/` 构建 + `vite preview --base /XingGuYiChu/`）、`tagfix-check.mjs` 通过。普通与 TapTap 特调构建均通过，产物为两份 zip。
- **修验证小坑**：本地用 `vite preview` 跑子路径 PWA 验收时，配置里只有 `command === 'build'` 才用 `BASE_PATH`，preview 的 command 为 serve → base `/`；需以 `BASE_PATH=/XingGuYiChu/` 构建并给 `vite preview` 加 `--base /XingGuYiChu/`，否则资源会回退成 index.html。

## V1.3.2 · TapTap 特调包与体验补丁（2026-12-26）

- **TapTap 特调包（编译期去外链）**：TapTap 内置浏览器对运行期 UA / `window.tap` 判断并不可靠，外链仍会被拦截，因此新增一份独立构建：`npm run build:taptap`（`vue-tsc --noEmit && vite build --mode taptap`，输出 `dist-taptap/`）与 `npm run pack:taptap`（默认产出 `release/xinggu-yichu-<version>-taptap.zip`）；普通 `npm run build` / GitHub Pages 不受影响。
- **实现**：新增 `src/components/StationLink.vue`（卡片背面 / 详情 / 清单三种变体；内部调用 `xingguangStationLinkFor(item)`，只在格连商店购买单品上渲染真实 `<a>`）与 `src/components/StationHint.vue`（清单说明行）；`ClothingCard.vue`、`WikiDetailView.vue`、`display/OutfitListDialog.vue` 改用这两个组件并删除各自的链接样式与业务规则引用；`src/lib/outfitList.ts` 的 `OutfitListRow.stationUrl` 删除。`vite.config.ts` 在 `--mode taptap` 时通过 alias 把 `StationLink.vue` / `StationHint.vue` 替换到同目录的 `StationLink.taptap.vue` / `StationHint.taptap.vue`（`defineProps` 声明同名 props，模板渲染空 `<span>` / 空 `<span v-if="false">`，不输出任何文案或链接）。`xingguangStation.ts` 不再被任何页面引用，只作为普通包组件与单元测试的规则模块保留。
- **验证**：`npm run typecheck` 通过；Vitest **13 个测试文件 216 个用例**全绿；`npm run build` 成功（普通包仍含三处入口与 `去星光小站搜`）；`npm run build:taptap` 成功（44 文件，47 项预缓存约 1051 KiB），Node 扫描 `dist-taptap/` 无「星光小站 / 去星光小站搜 / xingguang」字样（父组件不可见的 class 名与数据 JSON 里 bwiki 源 URL 除外）。`.research/taptap-check.mjs` **28/28**：用同一套浏览器流程对照普通 `dist/` 与 `dist-taptap/` —— 搜「优雅蓝色风衣」（格连商店购买）→ 工作区翻面卡 / 图鉴详情 / 试衣间「本套服装」清单：普通包三处各 1 个外链 + 文案，特调包三处 0 外链、0 节点、无「星光小站」文案、清单无说明行，原有「查看详情 / 标记已拥有 / 用它去搭配 / 关闭」等按钮全在，无 JS 错误。回归：`v11.mjs` 120/120、`v12.mjs` 68/68、`v181-check.mjs` 56/56。
- **「保存图片」在无路可走时隐藏**：`posterExport.ts` 新增 `supportsSharingImageFile()`（用小探针 File 问 `navigator.canShare({files})`）与 `canSavePosterImage()`（下载属性可用或能分享图片至少一项）；`DisplayView.vue` 的「保存图片」按钮改为 `v-if="canSavePosterImage()"`。两者都不支持的浏览器不再显示必然失败的保存入口；预览层的分享 / 下载 / 新窗口 / 全屏截图兜底逻辑保持原样。`posterExport.spec.ts` 新增 14 例。
- **回到顶部按钮**：新增 `src/components/BackToTop.vue` 并在 `App.vue` 全局挂载（传 `above-dock` 给工作区与套装页）。页面可滚动距离 > 480 时阈值为 480，短页面按可滚动距离的 40% 放宽且夹在 120–480 之间；滚过阈值后右下角淡入 44×44 圆形上箭头（`aria-label="回到顶部"`），点击 `scrollTo({top:0,behavior:'smooth'})`，`prefers-reduced-motion` 时改为 `auto`。手机上（`max-width: 859px`）带 `back-top--above-dock` 时 `bottom` 设为 `calc(96px + var(--safe-bottom))`，抬到固定 dock 上方；默认位置是 `calc(22px + var(--safe-bottom))`，桌面 / 夜间同步适配；`.research/backtop-check.mjs` 检查显隐阈值、滚回顶部、不压 dock / 底栏 / 安全区。
- **窄屏虚拟列表高度稳定**：卡片角标避让后手机（390）实测行高 239.31px（@tanstack 取整为 239），原估算 225px 会让滚动后文档高度虚增。散件工作区与图鉴在 `max-width: 640px` 下改用 `estimateSize = 239`（桌面仍为 225）；`.research/perf-check.mjs` 恢复 **20/20**。
- **修小坑**：`vite.config.ts` 的 TapTap alias 初版用绝对路径 replacement，导致报错 `Could not load ../components/D:\...\StationLink.taptap.vue`（alias 只在匹配片段上替换）；改为同目录文件名 `StationLink.taptap.vue` / `StationHint.taptap.vue` 后通过。

## V1.3.1 · 卡片角标不再压住物品图（2026-12-26）

- **问题**：工作区与图鉴卡片里，左上角分类角标和物品图共用艺术区顶部。饰品区的角标带前缀（「饰品 · 头饰」「饰品 · 面饰」「饰品 · 手持物」等）比较长，物品图的上沿会压住角标文字（「寻梦星河耳饰」「乌有雨娃娃」等最明显）；右上角「已拥有 / 选中」标记同样可能与图叠在一起。
- **修复**：`src/components/ClothingCard.vue` 与 `src/components/ItemTile.vue` 给卡面顶部留出角标条——艺术区 `padding` 桌面 `38px 0 2px`、手机 `32px 0 4px`；宽高比 `16 / 10 → 16 / 11.6`（手机 `4 / 3 → 4 / 3.35`）；图片 / 占位字形只占下方内容区并按新内容区重算百分比（`.item-card__glyph.has-image` / `.wiki-tile__glyph.has-image` 桌面 `height: 100%`、手机 `96%`），装饰虚线圆环改为 `width: 50%` 并在内容区居中。卡片比之前略高（1440 宽桌面卡约 +17px），虚拟列表按实测行高自动适配。
- **验证**：`npm run typecheck` 通过；Vitest 9 个文件 173 用例全绿；`npm run build` 通过；`.research/tagfix-check.mjs` 在 1440 / 1024 / 390 三档下检查工作区可见饰品卡 25 / 12 / 16 张与图鉴「耳饰」结果 6 张——图片区与分类角标矩形零相交、图片未越界裁切（最小间距 4px）；`.research/v11.mjs` 120/120、`.research/v12.mjs` 68/68 回归通过；`check_design` 1440×900 / 390×844 无问题。

## V1.3.0 · 马卡龙「星球衣架」图标上线与首页联动（2026-12-26）

- **正式应用图标**：采用衣架改色提案 01「海盐奶蓝」（`#DCEFF7` → `#A9CFE5`，描边 `#6A9AB8`；星球 / 星环 / 背景不变）。`design/icon/xinggu-yichu-icon.svg`（主稿）、`xinggu-yichu-icon-maskable.svg`、`preview.html` / `preview.png` 与 `exports/*` 更新为海盐奶蓝版；`public/favicon.svg`、`pwa-192x192.png`、`pwa-512x512.png`、`pwa-maskable-512x512.png`、`apple-touch-icon.png` 同步替换（PWA manifest 与文件名不变）。
- **顶栏品牌标**：`SiteHeader.vue` 的 `.brand__mark` 由旧绿拱窗内联 SVG 改为 `<img>` 引用 `BASE_URL + favicon.svg`，与页签 / PWA 图标共用同一份稿；补 `object-fit` 与一点 `drop-shadow`，让淡彩边缘在顶栏里立得起来。
- **首页联动**：`WindowScene.vue` 保留原窗景、晾衣绳、窗帘与奶油小裙子，在左侧（原粉色小上衣）的位置挂上一只简笔画「星球衣架」（吊绳 + 香芋紫小星球 + 奶油黄星环 + 海盐蓝细线衣架 + 中间小星）；颜色走 CSS 变量（`--ws-hanger-line / --ws-planet-fill / --ws-planet-line / --ws-ring / --ws-star`），夜间主题自动换成夜色版。删除了原来的粉色小上衣。
- **设计档案**：`design/icon/README.md` 重写为正式版（海盐奶蓝色卡、已接入位置表、改图流程、改色提案状态）；`design/icon/proposals/index.html` 与 `preview.html` 的文案 / 色卡更新（01 标为已选定）；`proposals/overview.png` 重拍。README 的 9 张截图换成新图标版本的 `docs/screenshots/01..09*.png`（含新窗景 / 新顶栏 / 新图标）。
- **验证**：`npm run typecheck` 通过；Vitest **9 个文件、173 个用例**全绿；`npm run build` 通过（预缓存 47 个独立文件，约 1051 KiB）；`npm run pack:dist` → `release/xinggu-yichu-v1.3.0.zip`（420.2 KB，只含 dist）；`.research/pwa-check.mjs` **30/30**、`.research/v12.mjs` **68/68**、`.research/v11.mjs` **120/120** 在图标 / 窗景改动后回归通过；真实页面截图核对首页窗景日 / 夜、顶栏 27–30px 品牌标与桌面 / 手机无横向溢出。

## V1.2.0 · 星光小站直达与本套服装清单（2026-12-26）

- **星光小站直达**：新增 `src/lib/xingguangStation.ts`。获取途径为格连商店（`source === 'gelianShop'`）的服饰可生成「去星光小站搜」链接：`https://xbgd.sanha2333.cn/trade/shop?q=<encodeURIComponent(物品名)>`（`xingguangStationSearchUrl` / `xingguangStationLinkFor` / `isGelianShopSource`；名称 trim 后为空返回 `null`）。宿主环境检测：`readExternalNavEnvironment()`、`isTapTapEnvironment()`（`window.tap` / UA / hostname / referrer）、`detectExternalNavRestriction()`、`canOpenExternalLinks()`；识别 TapTap 宿主与微信、QQ、微博、抖音、支付宝、钉钉、飞书、小红书、百度、快手、哔哩哔哩等会拦截新窗口的内置 WebView 时隐藏入口（不出现点不开的死链）；普通手机 / 桌面浏览器不受影响。三处入口都是真实 `<a target="_blank" rel="noopener noreferrer">`。
- **三个入口**：①工作区散件翻面卡片背面（两个动作下方；仅格连商店购买时多一条链接，无入口时不留分隔线）；②图鉴散件详情页动作按钮下方（`.detail__station`）；③试衣间「本套服装」清单里的每行。
- **卡片不撑高**：未翻面时工作区卡片背面改为 `position: absolute` 移出网格流，翻面后才按背面高度撑开；修复只有格连商店卡片变高导致移动端虚拟网格滚动时文档高度漂移（实测 4000+ px）的问题。
- **试衣间「本套服装」清单**：`WardrobeRail` 标题「衣橱」旁新增「服装列表」按钮（`.rail__list-btn`，emit `open-outfit-list`）→ `DisplayView` 新增 `outfitListOpen` / `outfitListRows` → `ModalDialog`「本套服装」弹窗（桌面居中；手机底部抽屉；`sticky-foot` 时底栏贴底）。按 `CLOTHING_SLOT_ORDER` 逐行列出当前已穿的全部服饰（槽位胶囊 + `ItemThumb` 缩略图 + 名称 + 仅格连商店购买的搜索链接；不列妆发、未穿槽位不占位），底部说明「星光小站入口只在获取途径为『格连商店购买』的服饰上出现。」；空态「还没穿上服饰，先在衣橱里点一件，或回工作区挑一套。」；切换衣橱里的单品后清单实时更新。`ModalDialog` 新增内部 `sheet` 短名，并修复手机底部抽屉 `stickyFoot` 时底栏渐隐层溢出 4px 的问题。
- **验证**：`npm run typecheck` 通过；Vitest **9 个文件 173 个用例**通过（新增 `src/__tests__/xingguangStation.spec.ts` 23 例，覆盖 URL 编码、来源判定、TapTap / 各内置 WebView UA、普通浏览器不误伤、名称为空等）；`npm run build` 通过；`.research/v12.mjs` **68/68**（三入口、宿主隐藏、链接属性、桌面 / 手机 / 360 宽度无横向溢出、试衣间清单桌面 / 手机 / 空态 / 数量 / 抽屉 / Esc / 夜间 / 换装实时更新）；回归 `v11.mjs` 120/120、`v181-check.mjs` 56/56、`perf-check.mjs` 20/20、`display-check.mjs` 21/21、`suitcode-check.mjs` 14/14 全绿。`share-check.mjs` / `v17.mjs` 的旧「保存即下载」断言已由 v11 的预览层断言覆盖，不再适用。发布包 `release/xinggu-yichu-v1.2.0.zip`。

## V1.1.1 · 修复详情页误显示「图鉴里没有这一件」（2026-12-26）

- **问题**：`WikiDetailView.vue` 在 v1.1.0 插入「取消整套已拥有？」确认弹窗（带 `v-if`）时，把它放到了详情状态 `v-if / v-else-if / v-else` 链的 `v-else-if="item"` 与「没找到」的 `v-else` 之间，导致 `v-else` 实际挂在了弹窗的 `v-if` 上。结果所有正常详情页（散件 / 妆发 / 套装）在确认弹窗未打开时，都会在详情卡下方额外渲染「图鉴里没有这一件」的兜底卡片。
- **修复**：把「没找到」的 `v-else` 卡片移回紧跟 `v-else-if="item"` 之后，取消确认的 `ModalDialog` 移到整个状态链之后（独立 `v-if`）；正常详情页不再出现兜底卡，不存在的编号仍只显示兜底卡。
- **验证**：`npm run typecheck` 通过；Vitest 8 个文件 150 用例通过；`npm run build` 通过；`.research/v11.mjs` 增加 2 条回归断言（正常单品详情 / 套装详情不出现 `.detail__state`），共 **120/120** 通过；另在浏览器核对 `onepiece-001 / top-001 / suit-001 / hair-001` 均无兜底卡、`nope-999` 显示兜底卡。

## V1.1.0 · 已拥有清单、颜色筛选与搭配卡预览层（2026-12-26）

- **已拥有清单（本机）**：新增 `localStorage` 键 `xgyc.wardrobe.owned.v1`（`{ version: 1, ids, updatedAt }`），可标 633 件散件 + 60 项妆发 = **693 件**；套装不单独计入，拥有状态由其组件派生（`suitOwnedInfo` → `{ total, owned, complete }`）。加载时剔除数据中不存在的 ID；写入失败只 toast 提示、不阻断会话。`src/stores/wardrobe.ts` 新增 `ownedIds / ownedFilter / ownedCount / unownedCount / ownedIdSet / validOwnedIds` 及 `isOwned / setOwned / toggleOwned / setOwnedMany / suitOwnedIds / suitOwnedInfo / setOwnedFilter / generateOwnedCode / importOwned / clearOwned`；`filteredClothing` 应用拥有状态筛选。
- **工作区**：散件 `ClothingCard` 重写为「正面 + 背面」——正面右上角已拥有时显示墨绿实底「已拥有」布标，右下角 44×44 翻面按钮；翻到背面只保留「查看详情」与「标记已拥有 / 取消已拥有」（立即写清单、保持翻面、按钮即时更新），背面不展示词条；翻面状态随虚拟列表回收复位。筛选条折叠区新增「拥有」单选组；结果计数旁新增「拥有清单」入口（带已拥有数）；空态给出已拥有 0 / 未拥有 0 / 组合无结果三种文案。翻面「查看详情」带 `?from=wardrobe` 并在返回时恢复滚动位置。
- **图鉴**：`WikiView` 新增常驻的「拥有」筛选行（全部 693 / 已拥有 N / 未拥有 M，`ownedFilter` 与类型页签、关键词 AND）；`ItemTile` 在已拥有卡片上加「已拥有」布标；`WikiDetailView` 为散件 / 妆发加拥有切换按钮，套装加三态按钮（「标记整套已拥有」/「已拥有 x/y · 标记整套」/「整套已拥有」+「取消整套已拥有？」确认弹窗，取消会移除该套**所有**组件的拥有标记）；套装组件从文字列表改为缩略图 + 名称 + 槽位卡片网格（手机 2 列 / 桌面 3~4 列，键盘可达，点击进对应详情）；从工作区进入的详情页返回按钮为「返回工作区」并回到原滚动位置。
- **颜色筛选**：工作区新增 15 个固定颜色标签的横向色条（全部 / 白 / 黑 / 灰 / 棕 / 红 / 粉 / 橙 / 黄 / 绿 / 青 / 蓝 / 紫 / 银 / 金 / 多色；标签取 bwiki 原始词条、色点取 `clothingColors.ts`）。单选、再点已选 = 取消回全部；与部位 / 拥有状态 AND；多色单品含所选色即命中、无颜色词条不参与；手机端单行横滑 + 左右渐隐（滚轮横滚、←/→/Home/End、热区 ≥44px），筛选抽屉同步增加颜色组；空态提供「清除颜色筛选」；切部位页签保留颜色，重置全部清空。
- **拥有码 `XGYG3` 与拥有清单面板**：`src/lib/ownedCode.ts` 以 `XGYG3.<base64url(type=3 + 447 字节位图 + 4 字节 FNV-1a 校验)>` 编码拥有清单（14 个 ID 前缀 × 255 位 = 3570 位；完整码约 609 字符，空清单固定长度）；严格校验格式 / type / 校验 / 载荷，错码统一提示「这不是有效的拥有码」，未知 type 提示「暂不支持此码，请更新工具」。新增 `OwnedPanel.vue`（已拥有 / 未拥有数字与进度条、拥有码只读文本 + 复制、导入拥有码、底部「重置已拥有」禁用态）与 `OwnedImportDialog.vue`（识别对比「识别到 N 件，本机当前 M 件（重叠 K 件）」→ 合并 / 替换 / 取消；替换有二次确认；非法码不写入）。重置只提供「备份并清空」：确认 → 生成并尝试复制当前拥有码 → 清空 → 结果弹窗显示「已清空 · 共清除 N 件」+ 拥有码 + 复制按钮（即使剪贴板失败也能手动抄下）；只清 `xgyc.wardrobe.owned.v1`，清空后若筛选在已拥有 / 未拥有自动回到全部。
- **首页输入框**：placeholder 改「粘贴搭配码或拥有码」；`XGYG2` → 还原搭配；`XGYG3` → 打开拥有清单导入确认；`XGYSUIT1` 不走这里；其余按无效应答，写入前不改动现有状态。
- **搭配卡预览层（试衣间）**：`DisplayView` 的「保存图片」不再直接下载——按钮进入「正在生成…」禁用 → `html-to-image` `toBlob`（2x）→ 打开 `ModalDialog`「搭配卡预览」：真实 `<img>` + 提示「长按图片可复制或保存到相册」；`navigator.canShare({ files })` 可用才显示「分享」（`navigator.share`），否则隐藏；「下载」用 `a[download]` + Blob（文件名 `星谷衣橱-搭配卡-MMDD-HHmm.png`）；不支持 download 时新窗口展示图片，下载 / 分享都不可用时切到全屏图片 + 截图提示 + 「知道了，关闭预览」；点遮罩 / ✕ / Esc 关闭并释放 object URL，关闭后搭配与滚动位置不变；失败 toast「导出失败，请刷新后重试」。新增 `src/lib/posterExport.ts`（文件名 / 下载能力 / 分享能力 / 降级判定纯函数）。
- **验证**：`npm run typecheck` 通过；Vitest **8 个文件 150 个用例**全部通过（新增 `src/__tests__/owned.spec.ts` 27 例：XGYG3 编解码 / 校验、ownedStorage 容错、拥有状态与颜色筛选、套装整套判断、posterExport 判定）；`npm run build` 通过（预缓存 46 个文件 / 约 870 KiB）；`.research/v11.mjs` **118/118**（拥有码与拥有清单全流程、翻面与徽标、颜色筛选桌面 / 手机、图鉴拥有行、套装详情三态与组件卡片、回工作区滚动恢复、预览层真实 img / 长按提示 / 分享可用与隐藏 / 下载 / 全屏兜底 / 文件名）；回归 `display-check` 21/21、`perf-check` 20/20、`v181-check` 56/56、`share-check` 27/27、`suitcode-check` 14/14、`pwa-check` 30/30 全部通过。

## V1.0.3 · 打包规格修正与 100% 缩放自适应（2026-12-20）

- **100% 缩放适配（紧急修复）**：部分安卓 WebView / TapTap 内置浏览器的网页缩放为 100%，360dp 设备的 CSS 内容区约 328px。旧列数公式 `floor((宽 + gap) / (minColumnWidth + gap))` 在 328px 时得 1 列，散件与图鉴卡片被撑成整行。`VirtualGrid` 的列数计算改为**按容器宽度自适应**：容器 `<520px` 时最小卡宽按 148px 估算，并保证容器 ≥280px 时至少 2 列；`320px` 宽视口也能排 2 列（每列约 136px）且无文字溢出。宽容器沿用原算法，桌面 1440 宽仍为 5 列。列数不再依赖窗口媒体查询，90% / 100% 缩放、旋转屏幕、分屏都会随实际宽度自然增减。

- **打包只含构建产物**：`xinggu-yichu-v1.0.2.zip` 与调试附件 `xinggu-yichu-v1.0.2-debug-vconsole.zip` 已替换为「zip 根目录 = `dist/` 内容」的包（`index.html`、`assets/`、`manifest.webmanifest`、`sw.js` 等），不再把仓库源码与根目录的开发版 `index.html` 打进包里。后者引用 `/src/main.ts`，被 TapTap 之类平台当静态入口加载时会白屏，并在 vConsole 中报「资源加载失败：…/src/main.ts」。
- **新增 `npm run pack:dist`**：`scripts/pack-dist.mjs`（`fflate`，devDependency）在 `npm run build` 之后把 `dist/` 打成 `release/xinggu-yichu-<version>.zip`，带 `--out` 指定路径；会校验 `dist/index.html` 不含 `/src/main.ts`。README「发布与 GitHub Pages」「目录结构」已同步。
- **调试版**：`debug/vconsole` 分支（不并入 `main`）在同样打包规格的基础上加悬浮 vConsole 与启动失败兜底面板（显示 Chrome 版本 / UA / 捕获到的报错）；附件同样挂在 v1.0.2 Release 下。

## V1.0.2 · 数据更新与流畅度提升（2026-12-20）

v1.0.1 之后积累的三批改进，本版起随发布包一并提供（Release `v1.0.2`）。

- **数据更新更快**：新增 `scripts/update-wiki.mjs`，`npm run data:update` / `data:check` 走 bwiki MediaWiki API（`action=parse` 取渲染后的 HTML）→ 校验 → 重建 → 对比；保留 `data:fetch` / `data:build` 为备用。新增 `.github/workflows/update-data.yml`，每周一 02:00 UTC 自动巡检，数据有变化才提交并触发 Pages 重新部署。
- **列表更稳**：去掉全局 `scroll-behavior: smooth`（虚拟网格位置修正不再与惯性滚动拉扯）；散件 / 图鉴估算行高 225、套装 381（手机）/ 280（桌面）；`VirtualGrid` overscan 按列数 3~6；手机端顶栏 / 底栏 / 卡片角标去掉 `backdrop-filter`，加载流光不再播放；`ItemThumb` 已加载图片地址跨实例共享。
- **试衣间舞台更快**：舞台卡片角标由「半透明 + `blur(4px)`」改为实色（11 件整身搭配滚动时每帧重算 11 个模糊层是主要掉帧源）；`ItemThumb` 在加载中显示对应部位的淡线稿占位（不再是一整块纯色），手机端图片加载完成直接显示不做淡入。实测滚过舞台平均 16.66ms / p95 17.2ms / 最慢 17.4ms，改前最慢 33.7ms、3 帧 >20ms。
- **验证**：`npm run typecheck` 通过；Vitest 7 文件 **123 用例**通过；`npm run build` 通过（预缓存 42 个文件 / 817.84 KiB）；`.research/display-check.mjs` **21/21**、`.research/perf-check.mjs` **20/20**、`.research/v181-check.mjs` **56/56**、`.research/v17.mjs` **99/99**、`.research/suitcode-check.mjs` **14/14**、`.research/share-check.mjs` **27/27**、`.research/pwa-check.mjs` **30/30**。

### 试衣间舞台性能优化（2026-12-20）

- **舞台角标去掉 `backdrop-filter`**：`.look-piece__tag` 原先是 84% 半透明底 + `blur(4px)`，整身搭配在舞台上会同时出现十来张卡片、每张一个毛玻璃角标，手机滚动时每一帧都要重算模糊。改为实色 `var(--bg-elevated)`，视觉上几乎看不出差别。实测（390×844、DPR 2、11 件整身搭配、rAF 连续滚过舞台）：改前 **最慢帧 33.7ms、3 帧 >20ms**，改后 **平均 16.66ms、p95 17.2ms、最慢 17.4ms、0 帧 >20ms**。
- **加载中也有线稿，不再是一整块纯色**：`ItemThumb` 在图片未到 / 加载失败时先渲染部位线稿（加载中为 `opacity: .42` 的淡线稿占位，加载完成后移除）；慢网 2.5s 延迟下 11 张舞台图全部能看到对应部位轮廓。手机端（≤859px）同时取消图片加载完成时的淡入过渡，加载完直接显示。
- **验证**：`.research/display-check.mjs` **21/21**（手机正常加载 11 件、角标无 blur 且不透明、滚动无 >20ms 卡顿帧、慢网线稿占位、桌面 1440 晨光/星夜）；`.research/display-perf.mjs` 复测；回归 `perf-check` 20/20、`v181-check` 56/56、`v17` 99/99、`suitcode-check` 14/14、`share-check` 27/27（页脚包含 v1.0.1 署名，断言改为前缀匹配）、`pwa-check` 30/30；`npm run typecheck` 与 Vitest 7 文件 123 用例通过。

### 列表滚动性能优化（2026-12-20）

- **去掉全局平滑滚动**：移除 `html { scroll-behavior: smooth }`。虚拟网格在行高测量后修正滚动位置、切页签回顶时都要求「立即生效」，全局平滑会让补偿与手机惯性滚动互相拉扯；需要平滑效果的地方改为各自显式传 `behavior: 'smooth'`。
- **行高估算校准 + 加大 overscan**：散件 / 图鉴的估算行高由 228 / 250 统一校准为 225（实测 224.5），套装游戏卡手机端估算 420 → 381（实测众数 380.9）、桌面端 230 → 280（实测加权均值 279.2）；`VirtualGrid` 的 overscan 按列数取 3~6（单列 4、双列 6、多列 3），滚出视口的行不会立刻被卸载又重挂。
- **手机端减轻合成负担**：≤859px 时顶栏 `.site-header` 与底栏 `.dock` 取消 `backdrop-filter: blur(14px)`、改用实色背景；卡片角标（`item-card__cat` / `wiki-tile__badge` / `suit__badge` / `suit__art-count`）同样去掉毛玻璃；加载中的流光骨架在手机端不再播放动画（散件卡 / 图鉴卡 / 套装卡 / 衣橱缩略图），桌面端保留。
- **缩略图缓存跨实例共享**：`ItemThumb` 把「已加载过的图片地址」记录移到模块作用域，虚拟列表回收后重新挂载不再重走一次占位与淡入。
- **验证**：`npm run typecheck` 通过；Vitest 7 文件 123 用例通过；`npm run build` 通过（PWA 预缓存 42 个文件 / 817.71 KiB）；`.research/perf-check.mjs` 20/20（手机 390×844 与桌面 1440：滚动前后文档高度稳定、overscan 首屏 8 行、手机端无 blur / 无残留动画、切页回顶）；`.research/v181-check.mjs` 56/56、`.research/v17.mjs` 99/99、`.research/pwa-check.mjs` 30/30 通过。
### bwiki API 快速更新与自动巡检（2026-12-20）

- **新增 `scripts/update-wiki.mjs`**：`npm run data:update` 通过星布谷地 bwiki 的 MediaWiki API（`api.php?action=parse&page=服饰筛选|服饰套装&prop=text&format=json&formatversion=2&disablelimitreport=1`）取回两页渲染后的 HTML，校验 `xbgd-ftable` 标记与 `divsort` 行数（服饰筛选 ≥600，实测 708 行；服饰套装 ≥30，实测 37 行）后写入 `.cache/wiki/`，再调用 `scripts/build-data.mjs` 生成 `src/data/wardrobe.json`。请求带限流间隔（`BWIKI_DELAY_MS` 默认 2000ms）与 2 倍退避重试（`BWIKI_MAX_ATTEMPTS` 默认 4）；失败不会覆盖旧缓存；数据与旧版一致时保留旧 `generatedAt`，不产生 diff；有变化时打印增删改清单。
- **`npm run data:check`**：只调 API 并校验两页数据是否完整、可解析，不写缓存、不重建。`data:fetch`（抓 HTML 列表页）+ `data:build` 保留为备用路径。
- **自动巡检**：新增 `.github/workflows/update-data.yml` —— 手动 `workflow_dispatch` 或每周一 02:00 UTC（北京时间 10:00）自动执行 `data:update` → `typecheck` → `test`；仅当 `src/data/wardrobe.json` 变化时以 `github-actions[bot]` 提交（`chore(data): bwiki 数据更新 YYYY-MM-DD`）并推送，随后由 Pages 工作流自动重新部署。
- **验证**：`npm run data:check` 通过（服饰筛选 708 行 / 1,369,281 字符；服饰套装 37 行 / 217,616 字符）；完整 `npm run data:update` 输出 `[same]`、`git diff` 为空（730 条不变，保留 generatedAt 2026-12-19）；`npm run typecheck` 通过；Vitest 7 文件 123 用例通过；`npm run build` 通过。

## V1.0.1 · 性能与套装分享更新（2026-12-20）

- **自定义套装导出 / 导入**：套装页「自定义套装」新增「导出」「导入套装」。导出生成 `XGYSUIT1.<base64url(JSON{v,n,c})>.<8 位十六进制校验>` 套装码——`v` 为版本（1）、`n` 为套装名（默认「未命名套装」，最长 24 字）、`c` 为内层 `XGYG2` 搭配分享码，外层自带 FNV-1a 校验值；导入时依次校验格式、版本、校验值、载荷字段与物品数据，校验失败会给出中文原因，成功则只加入自定义套装列表（不改当前搭配），仍受本机 30 套上限约束。
- **性能与流畅度**：试衣间衣橱的候选列表在窄屏改用 `VirtualGrid` 窗口虚拟滚动（只渲染视口附近的候选，不再一次挂载整个部位的一百多张卡）；`ItemThumb` 在内存中记住已经加载完成的图片地址，虚拟列表回收再挂载时不再重走占位流光与淡入；`VirtualGrid` 新增 `resetOnItemsChange`（衣橱候选切换不把页面滚回顶部），并观察 `document.body` 尺寸变化，展示卡「查看 / 收起搭配码」后列表仍与真实位置对齐；`PwaUpdateToast` 给定时 `registration.update()` 与「立即更新」加了异常兜底，注册失败时静默降级为普通 SPA。
- **部署兼容**：生产构建 `base` 默认改为相对路径 `./`（`BASE_PATH` 环境变量仍可覆盖，开发始终为 `/`），`index.html` 图标链接改用 `%BASE_URL%`；GitHub Actions 不再写死 `/XingGuYiChu/`，同一份 `dist/` 可直接部署到项目页、自定义域名根路径或本地任意子目录。首页页脚补充数据与美术署名。
- **开源许可**：新增 `LICENSE`（MIT，Copyright © 2026 MCharlieDev），首页页脚补充「数据来自星布谷地 WIKI（CC BY-SA 4.0）· 美术版权归米哈游所有」。
- **验证**：`npm run typecheck` 通过；Vitest 7 文件 **123 用例**通过（`v17.spec.ts` 由 15 增至 22，新增 7 个 `XGYSUIT1` 用例）；`npm run build` 通过（SW 预缓存 42 个文件 / 817.78 KiB）；`.research/suitcode-check.mjs` **14/14**、`.research/pwa-check.mjs` **30/30** 通过。

## V1.0.0 · 首个正式版本（2026-12-20）

- **PWA 渐进式应用**：接入 `vite-plugin-pwa`（Workbox `generateSW`），新增 Web App Manifest 与 192 / 512 / maskable / apple-touch / favicon 图标；Service Worker 预缓存全部页面、资源与 730 条数据，**断网也能查图鉴、逛衣橱、搭套装**；新增「发现新版本 · 立即更新」提示与首页「安装到桌面」入口（iOS 给出手动添加提示）；`theme-color` 随晨光 / 星夜主题切换。
- **GitHub Pages 自动部署**：新增 `.github/workflows/deploy-pages.yml`（Node 24 · `npm ci` · typecheck · test · `BASE_PATH=/XingGuYiChu/` build · upload-pages-artifact · deploy-pages），每次 `main` push 自动发布到 <https://mcharliedev.github.io/XingGuYiChu/>。构建 `base` 改由 `BASE_PATH` 环境变量控制（默认 `/XingGuYiChu/`，开发时始终为 `/`）。
- **文档与发布**：README 重写为介绍式（9 张真实页面截图 + 功能清单 + 安装 / 部署说明）；本文件收纳历次版本说明与旧验收档案；`package.json` 升至 `1.0.0`；GitHub Release `v1.0.0` 附 `xinggu-yichu-v1.0.0.zip`（约 3.06 MB，源码 + 预构建 `dist/`）。
- **验证**：typecheck 通过、Vitest 7 文件 116 用例通过、`build` 通过（SW 预缓存 36 个独立文件 / 约 0.8 MB）；线上首页、730 条数据、manifest、SW 接管、断网刷新与工作区加载均实测通过。

## 计划书阶段记录（全部已包含在软件 v1.0.0 中）

**计划书阶段 V1.8.2：短分享码、文案精简与导出修复。** ① **分享码升级为 XGYG2 二进制协议**：`XGYG2.<base64url(二进制载荷 + 4 字节 FNV-1a 校验)>`；服饰只记「类别序号 + 物品序号」各 1 字节，妆发只记「颜色序号 + 1 + 物品序号」各 1 字节，不再把 JSON 字段名与整串 ID 写进编码——空搭配 21 字符、6 件服饰 37 字符、8 件服饰 + 3 项妆发约 34 字符（旧版同组合约 132 字符，缩短约 74%）。**旧版 XGYG1 码仍可导入还原**（只读兼容），新码一律 `XGYG2.` 开头。② **文案精简**：工作区说明改为「点选散件加入搭配；套装在「套装」页整套穿。」；试衣间说明改为「点选衣橱里的单品，台上立刻换装。」；首页页脚与展示卡统一称「分享码」并去掉「占位」字样（「星谷衣橱 · 玩家自制非官方工具 ｜ 分享码仅在本工具内还原」/「星谷衣橱 · 玩家自制非官方工具」）。③ **保存图片排版修复**：`.poster__tags` 加 `align-self: stretch`（`.poster__heading-wrap` 加 `flex: 1 1 auto`），修掉 html-to-image 克隆时第三个风格标签换行、被舞台盖住的问题；保存文件名统一说明为 `星谷衣橱-搭配卡.png`。测试 7 文件 **116 用例**；`.research/share-check.mjs` **27/27** 通过。
**计划书阶段 V1.8.1（历史）：手机视觉还原、热区与间距。** 应反馈把手机端控件的**可见尺寸还原到 计划书阶段 V1.7**（导航 32 / 主题开关 34 / 外层页签 38 / 大类页签 34 / 筛选按钮 34 / 套装分组 34 / 套装按钮 40 / 展开更多 28 / 图鉴分段 36 / 图鉴筛选 40 / 试衣间操作按钮 42 / 模式开关 28 / 首页导入条 50），同时保留 计划书阶段 V1.8 的**字号归一、对比度与横滑条 / 折叠码**。② **热区不缩水**：上述核心控件用透明 `::after` 伪元素把可点区域撑到 44px（不占布局），饰品细分芯片也补了同样的热区。③ **卡片行距 16/12 → 24px**：散件 / 套装 / 图鉴三处列表统一传 `:row-gap="24"`；`VirtualGrid` 的 `gap` 只管行距，列距改用 `columnGap`。④ **修掉底部遮挡**：`VirtualGrid` 的占位高度不再多减 `scrollMargin`（原来在手机上会少算约 501px，最后两行落到 dock 底下点不到）；切页签 / 分组 / 搜索后回列表开头改用虚拟器自己的 `scrollToOffset(..., { behavior: 'instant' })`，避免被行高修正拉回旧位置。测试 7 文件 **114 用例**；`.research/v181-check.mjs` **56/56**、`.research/v17.mjs` **99/99**。
**计划书阶段 V1.8（历史）：细节打磨与可读性。** ① **字号与触控规范化**：`global.css` 新增 `--fs-2xs … --fs-display` 刻度，全站清理碎字号、最小字号统一提到 12px 后，10 个主要界面每屏只剩 5～6 种字号；晨光主题的 `--muted` 加深到 `#6b6157`（对浅底对比 ≥4.7:1）；手机端主要可点目标（大类页签、筛选按钮、套装卡按钮、弹窗底栏、试衣间模式按钮等）提升到 44px。② **手机两排横滑条**：大类条 `.catbar` 保持单行原生横滑 + 左右滚动渐隐（起点只显右侧、中间两侧都有、到终点只剩左侧，两端不常驻），滚轮 / 触控板可横向滚动，←/→/Home/End 可切页签；**饰品细分条 `.accbar` 在手机上同样改为单行横滑 + 两侧渐隐**，滚轮横滑、←/→/End 切换并移动焦点；大类条与饰品细分条的间距加宽到 16px。③ **展示卡搭配码默认折叠**：试衣间展示卡页脚的代码框收进居中「查看搭配码 ⌄」按钮（`aria-expanded` / `aria-controls`，Enter / 空格可切换），点开才显示代码并把按钮换成「收起搭配码 ⌃」；点「保存图片」时临时展开拍进图片再恢复折叠。④ **稳定性**：虚拟网格的宽度监听改用 `requestAnimationFrame` 合并 `ResizeObserver` 回调，避免缩放窗口时反复重排。测试 7 文件 **114 用例**；`.research/v17.mjs` **99/99**、`.research/v18.mjs` **40/40**、`.research/v18-audit.mjs` 10 屏审计全清。
**计划书阶段 V1.7（历史）：更顺手的搭配体验。** ① 当前搭配新增「随机一套」按钮：按各部位权重随机抽一整套（上装+下装或连体衣、袜鞋、各饰品、妆发各 75% 概率），一键写入当前搭配。② **套装分三组**：游戏套装（内置 37 套）/ 社区套装（入口占位，「还在路上」）/ **自定义套装**（把当前整套搭配存下来，最多 30 套，存本机 `localStorage` 的 `xgyc.customsuits.v1`，可一键穿上、重命名、删除；快照只存物品 ID 与妆发颜色）。③ **散件 / 套装 / 图鉴全部改成窗口虚拟滚动**（`VirtualGrid.vue`，基于 `@tanstack/vue-virtual`）：不再有「加载更多」，只渲染视口附近的行，整页滚动、筛选/搜索/换分组后回到列表开头，图片继续懒加载。④ **展示卡保存成图片**：试衣间右上角「保存图片」，用 `html-to-image` 把整张展示卡按 2x 导出 PNG（导出时隐藏模式切换等操作元素）。⑤ **图片加载占位**：所有物品图（ItemThumb / 服装卡 / 图鉴卡 / 套装卡）加载中显示柔光骨架，加载完成后淡入，失败仍回退占位插画。⑥ **妆发交互重做**：当前搭配里只显示在用的那一行（小图+名称+当前颜色+「更换」），未选类别保留「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」小按钮；**换色与换款都收进「更换」弹窗**——色盘在前并吸顶，款式列表在后，点候选立即生效但不关闭弹窗（色盘跟着换成新款的可用色），改完点底部吸底的「选好了」关闭；没有穿过该类妆发时从「＋」进入，色盘先禁用、选款后解禁。试衣间衣橱同样把色盘移到了款式列表之前。⑦ 「当前搭配」的操作区顺序改为 **去试衣间（主按钮）→ 生成搭配码（次级）→ 随机一套 / 清空搭配**。⑧ 手机大类页签的渐隐按真实滚动位置与容器尺寸（`ResizeObserver`）计算，两端不常驻：起点只有右侧渐隐、中间两侧都有、滚到终点只剩左侧；页签条上鼠标滚轮/触控板可横向滚动（到两端后放行给页面纵向滚动），并支持 ←/→/Home/End 键盘切换。设计工作台预览恢复带 `?safe=1` 的安全区模拟。测试 7 个文件 **114 用例**，`.research/v17.mjs` 界面验收 **99/99 通过**。
**计划书阶段 V1.6（历史）：8 项小修（界面精简与手机适配）。** 手机端大类页签只保留一行、可横向滑动，左右边缘用渐隐提示还有内容；手机端套装卡最多展示 3 个部件，其余折叠成「展开其余 N 件」。桌面端散件小类默认只露「风格」，「获取途径」收在「更多筛选 · 获取途径」里；饰品页签在分类条下面新增细分条（全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物），并把原先混在「手持」里的 18 件手套拆成「手饰」槽位（`AccessorySlot` 新增 `'hand'`，`'held'` 改叫「手持物」）。**衣服的固定颜色全部列出**（卡片与图鉴列表都可换行显示，不再「主色 +N」）；搭配工作区与卡片上不再出现「友邻尺码」（只保留在图鉴详情的词条与图鉴筛选中）。「当前搭配」**只显示已经选上的分类**，未选的槽位不再占位；妆发也只显示当前在用的那一行，未选的类别折叠成一枚小小的「＋ 头发」添加按钮。桌面端右侧搭配面板固定为视口高并独立滚动（主页面与面板互不影响），套装页同样适用；星夜主题下的深色分类条与渐隐也同步校正。数据（手饰 18 / 手持物 18）、测试（99 用例）与验收脚本均已更新。
**计划书阶段 V1.5（历史）：散件 / 套装分区，妆发不再混进服装。** 套装（37）从「可穿戴的服装」中拆成独立的 `SuitItem` 与独立页面 `/#/wardrobe/sets`：**点击套装不是把套装塞进一个槽位，而是把套装下的每一件散件逐件穿上**（同部位取最后一个、带 `conflicts` 提示；「整套穿上 / 补全整套 / 整套脱下」，同一套的组件逐项标「已穿」）。搭配工作区改成两级页签：外层 **散件 633 / 套装 37**，散件页再把 **上装 135 · 下装 103 · 连体衣 53 · 袜子 58 · 鞋子 79 · 饰品 205** 六个部位页签摆在最外面（参考 bwiki 筛选排版：深色分类条 → 风格 / 获取途径 / 友邻尺码筛选条 → 网格）；品类不再是筛选条件。图鉴拆成 全部 / 散件 / 套装 / 妆发 四个入口。**妆发不算服装、不列入任何服装页签或筛选**：工作区「我的搭配」里妆发区只显示当前正在使用的头发 / 眉毛 / 眼睛（小图 + 名称 + 换色 + 「更换」按钮），点「更换」或未选占位行弹窗挑一款；试衣间衣橱仍有独立的「妆发」页签可随时换。*（计划书阶段 V1.6 起：尺码筛选/卡片尺码、未选占位行、三行筛选条均已按新版本调整，见上文。）*
**V1.4（历史）：接入星布谷地 bwiki 真实数据。** `scripts/fetch-wiki.mjs` 抓取「服饰筛选」「服饰套装」两个列表页并落盘缓存，`scripts/build-data.mjs` 解析成 `src/data/wardrobe.json`：**730 个条目 = 670 件服饰（含 37 套套装）+ 60 项妆发（头发 29 / 眉毛 8 / 眼睛 23）**，带真实物品图地址、稀有度、二级分类、获取途径原文、限时活动、相关友邻、套装组件等字段。store 默认加载真实数据；服饰卡片、图鉴、详情、搭配面板与试衣间都显示 bwiki 物品图（失败自动回退占位字形），搭配工作区与图鉴首屏只渲染 48 条、底部「加载更多」。`types.ts` 词表按 bwiki 实际词条重写，饰品槽位以「耳饰」替代「手饰」，尺码 / 颜色 / 材质允许空数组（未标注）。
V1.3（历史）：把 `/display` 从静态「搭配展示卡」升级成可交互的**「试衣间」**——左边舞台展示整套穿搭，右边衣橱随时换装（点台上单品跳到对应部位、妆发固定色盘换色、点已穿着的单品可取下、手机端「回台上看看」），并为之后的 **2D 图片拼搭 / 3D 建模展示**预留了模式切换（3D · 即将开放）与图层顺序 `LOOK_LAYER_Z`。核心骨架（类型定义、数据、Pinia store）与**首页**、**搭配工作区**（筛选 / 搜索 / 卡片网格 / 当前搭配 / 分享码 / 清空确认）、**图鉴**保持原有能力；支持**晨光 / 星夜**双主题、**localStorage 搭配持久化**与手机安全区避让。搭配码仍是 V1 演示占位协议，不是游戏内官方星空码。

## 计划书阶段验收档案（全部已包含在软件 v1.0.0 中）

此外在真实 Chrome（Playwright 驱动、headless）里做过一轮冒烟验证（1440×1000 桌面与 390×844 手机、日间 / 夜间）：首页收录数量显示、开始搭配、选服饰并换发色、生成 / 复制搭配码（剪贴板内容与展示一致）、清空确认取消 / 确认、刷新后搭配仍在、首页导入还原、非法码内联报错、图鉴搜索 / 筛选 / 详情 / 带入搭配、手机端筛选抽屉 / 搭配抽屉 / 分享码弹窗；控制台无报错，页面无横向溢出。

V1.2 新增的截图验收（`.research/visual2.mjs`）：`/#/display` 在 1440×1000、390×844、360×760 三种宽度与日 / 夜 / 空搭配状态下均无控制台报错、`scrollWidth === clientWidth`；搭配面板的桌面侧栏与手机抽屉里能清楚看到「部位名 + 小图 + 服饰名 / 未选」以及妆发物品卡（小图 + 名称 + 选中圆标）。

> 说明：下面 V1.3 / V1.4 / 计划书阶段 V1.5 / 计划书阶段 V1.6 / 计划书阶段 V1.7 各段是历史验收记录——V1.3 基于旧 Mock 词表与 ID（旧枚举如甜美 / 优雅 / 酷感、旧示例物品都已按 bwiki 词表替换），V1.4 的界面文案（「全部 670 件服饰」「全部 / 服饰 / 妆发」入口、筛选里的「品类」、搭配面板妆发列出全部候选等）已被 计划书阶段 V1.5 取代，计划书阶段 V1.5 的界面又已被 计划书阶段 V1.6 取代，计划书阶段 V1.6 的「加载更多」与弹窗内色盘已被 计划书阶段 V1.7 的虚拟滚动 / 新妆发交互取代，计划书阶段 V1.7 的常显搭配码已被 计划书阶段 V1.8 的折叠开关取代；脚本 `.research/room.mjs`、`.research/full-data.mjs`、`.research/newui.mjs` 仅供追溯，不再对应当前界面。**关于验收脚本**：下面 `.research/` 里的脚本属于当时各计划书阶段或早期软件版本的验收记录，部分断言已被后续界面改版取代，仅供追溯；这些旧脚本不再作为当前软件的验收标准。**当前软件版本 v1.3.4 的自动化验收**见 [开发与部署](./DEVELOPMENT.md) 的「测试与验证」（typecheck、Vitest 13 文件 216 例、`v11` / `v12` / `v181` / `perf` / `theme` / `forcedark` / `taptap` 等脚本）。**

V1.3 试衣间验收（历史，`.research/room.mjs`）：桌面 1440×1000 日 / 夜两态无溢出、无控制台报错；默认衣橱落在「上装 · 2 件可选」，点台上「换一件：头饰 星屑贝雷帽」→ 衣橱跳到头饰且候选标为已穿着 → 点「取下：星屑贝雷帽」从台上消失 → 在衣橱点「换上：暮色工装马甲」→ 台上的奶油泡泡袖衬衫被替换、localStorage 存档 `clothing` 变为 `['top-002']` → 切「妆发」自动落到已穿着的头发、7 个发色里 3 个不支持置灰 → 点「雾蓝」换色并写回存档 `hair-blue` → 眉毛空态显示提示且没有色盘 → 「复制搭配码」剪贴板内容为 `XGYG1…`、按钮变「已复制」；空搭配时标题「这件还没开始搭」、复制禁用，直接从衣橱点一件后舞台出现单品；示例 `?demo=1` 印章「示例搭配」、台上 3 件、出现「看我的搭配」、衣橱里奶油泡泡袖衬衫标为已穿着且头发当前色樱粉——在示例里点「雾蓝」→ 整套示例保留、发色变雾蓝并退出示例（印章回「晨光衣帽间」、示例链接消失、存档写入 `top-001 + accessory-001 + hair-blue`），随后换上「暮色工装马甲」只把上装换成 `top-002`；另开一次空存档示例直接点「换上：暮色工装马甲」→ 台上保留双马尾 + 星屑贝雷帽 + 暮色工装马甲 3 件并写入存档；手机 390×844 无横向溢出、衣橱位于舞台下方、点台上头饰后滚动到衣橱并定位「头饰」、换装后出现「回台上看看」胶囊且点击滚回舞台并消失、切妆发点「蜜金」舞台色名同步更新；360×760、夜间手机与空态手机三张截图也无溢出、无报错；从 `/wardrobe` 打开分享码弹窗点「去试衣间看看」→ 到达 `/#/display`，台上 3 件 + 衣橱可见。截图存于 `.research/shots/room-*.png`。

V1.4 真实数据验收（`.research/full-data.mjs`，真实 Chrome headless，**40/40 全部通过**，截图在 `.research/shots/full-*.png`）：桌面 1440×900 与手机 390×844 下，搭配工作区显示「全部 670 件服饰」且首屏 48 张都是真实 bwiki 图片（`naturalWidth > 0`，无回退占位）、卡片图 192px 规格；图鉴显示「730 条已收录 · 服饰 670 · 妆发 60」、首屏 48 张真实图；搜索「马甲」命中「暮色工装马甲」，搜索不存在的词显示空态；「筛选条件」里点「浪漫」后 chip 为「风格：浪漫」、计数「找到 133 条」、首屏仍 48 张；点开详情 `onepiece-001` 一筒空竹服：大图、部位 连体衣、细分类别 连体裤、固定颜色 绿色、固定材质 橡胶、风格 趣味、友邻尺码 暂未标注尺码、稀有度 ★★★、获取途径 络米电视购、所属套装 一筒空竹（链接可进套装详情）；套装 `suit-001` 大图（220px 规格）真实加载并列出组件；妆发 `hair-004` 云摇晴空双马尾详情大图真实加载、可选颜色「共 7 种」列出 7 个色号卡；移动端三页无横向溢出；全程无 JS 运行时错误、无 `console.error`。另外用 `node .research/safe-persist.mjs` 复测：带 `safe=1` / `safe=landscape` 时顶栏、底部 dock、抽屉、Toast、试衣间页与「回台上看看」胶囊的安全区避让数值仍然生效，`safe=0` 立刻清除，`sessionStorage` 记住预览模式使工作台刷新后不丢。

计划书阶段 V1.7「体验升级 + 自定义套装」验收（`.research/v17.mjs`，真实 Chrome headless，最终 **99/99 全部通过**，截图在 `.research/shots/v17-*.png`）：

- **桌面 1440×1000 · 虚拟网格与搭配面板**：散件默认「上装 135」时网格只渲染视口附近的行（DOM 行数远小于全量），页面没有「加载更多」按钮、能一直滚到结果末尾；搜索「乌有雨」后回到顶部且只剩 1 张；清空搜索回到顶部；切到「下装」「饰品」等按数量与名称核对；饰品细分「手饰」18 张全是手饰、「手持物」18 张全是手持物；桌面 `.fbar` 只露风格 + 「更多筛选 · 获取途径」；卡片颜色全部列出（含 3 色以上的例子）；`.outfit` 高度 904 = 1000 − 64 − 32，`.outfit__body` 可独立滚动（`overscroll-behavior: contain`，滚轮滚面板时 `window.scrollY` 不变；滚主页面时面板 scrollTop 不变）；操作区顺序为「去试衣间」（`btn-primary`）→「生成搭配码」→「随机一套」/「清空搭配」，空搭配时去试衣间与生成搭配码禁用；点「随机一套」后至少选上多个部位并提示「随机换了一套新搭配」。
- **妆发弹窗（桌面）**：点「＋ 头发」进入「切换头发」→ 顶部色盘在前、候选清单在后，底部「选好了」吸底可见（`.dialog__foot.is-sticky`）；未选过头发时色盘禁用并提示；点一款候选后弹窗不关闭且顶部换成该款式；点色号立即生效并写档；点「选好了」关闭；「更换」按钮可再次打开；面板内不再有色盘，只有当前行；未选的眉毛 / 眼睛保留「＋」小按钮。
- **套装页**：次级三组「游戏套装 37 / 社区套装 0 / 自定义套装 0」；游戏套装虚拟网格可一直滚到 37 套末尾；「社区套装」空态说明入口还在路上；「＋ 存为自定义套装」→ 保存当前搭配后自定义组出现 1 张卡（部件缩略图 + `+N`、`N 件服饰 · M 项妆发`、穿上这套 / 重命名 / 删除）→ 刷新页面后仍在；重命名成功；删除有内联确认；「穿上这套」把搭配还原。
- **试衣间与保存图片**：`/display` 点「保存图片」触发 PNG 下载（Playwright 捕获下载，文件头 `\x89PNG`、大小 > 100KB；真实导出约 1624×1784）；导出图不含模式切换等操作元素；试衣间衣橱切「妆发」后色盘排在候选清单之前（DOM 顺序），点色盘即时换色。
- **图鉴与图片占位**：`/wiki` 730 条虚拟网格可滚到底，DOM 只保留视口行；搜索「马甲」后回到顶部并命中对应结果；延迟 patchwiki 图片响应约 1800ms 时首屏卡显示骨架占位，加载完成后真实图片 `naturalWidth > 0`、无 console / page error。
- **手机 390×844**：`.catbar` 单行横滑；初态只有右渐隐（左 0）；滚到中段两侧渐隐都可见；滚到最右只剩左渐隐；滚回左侧恢复右渐隐；在页签条上滚轮可让 `scrollLeft` 增加；聚焦后按 End 跳到末尾、Home 回开头；`.accbar` 饰品细分仍在；空搭配抽屉只显示「添加」小按钮、不显示「未选」；点「＋ 头发」在弹窗里选款后只显示头发行、色盘在弹窗顶部；点「去试衣间」进入 `/display`。
- 全流程无 `console.error` / `pageerror`；同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 114 用例通过、`npm run build` 通过。

计划书阶段 V1.8「细节打磨与可读性」验收（**历史记录**；手机端可见尺寸 / 热区已由 计划书阶段 V1.8.1 调整，真实 Chrome headless）：

- **展示卡搭配码折叠（`.research/v18.mjs`，40/40 全部通过，截图 `.research/shots/v18-*.png`）**：`/display?demo=1` 桌面与手机默认 `#poster-code` 不可见、按钮文字「查看搭配码」、`aria-expanded=false`；点击 / 键盘 Enter 展开（代码以 `XGYG1.` 开头）、文字变「收起搭配码」且 `aria-expanded=true`，再点 / 再按收起；点「保存图片」触发 PNG 下载（本次导出 927,254 bytes，图内含完整搭配码），保存后自动恢复折叠、`.poster.is-exporting` 已移除；手机 390×844 同样的折叠 / 展开，无 pageerror。
- **手机两排横滑条（`.research/v18.mjs`）**：390×844 下 `.catbar` 单行 `nowrap`、scrollWidth 595 > clientWidth 358、高约 58px；`.accbar` 7 项（全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物）一行、504 > 356、高约 46px；鼠标在条上滚轮可让 `scrollLeft` 0→90（大类条）/ 0→80（饰品细分条）且 `window.scrollY` 保持 0；大类条起点只有右渐隐（左右 opacity 0 / 1）、中段两侧都显（1 / 1）、最右只剩左渐隐（1 / 0）、回到最左恢复（0 / 1）；饰品细分条同样三态；大类条与饰品细分条间距 16px；点「手持物」筛出「找到 18 件 / 共 205 件饰品」；`.accbar` 支持 ←/→/End 键盘切换并移动焦点；整页 390 无横向溢出；桌面 1440 下饰品细分条一行放得下（922 = 922）且无渐隐。
- **字号 / 触控 / 稳定性审计**：`.research/v18-audit.mjs` 覆盖 10 屏（wardrobe / sets / wiki / display / home 各自的 1440×900 与 390×844）：每屏可见文字字号 5～6 种（例：wardrobe 桌面 12 / 13 / 14 / 16 / 22 / 34，sets 手机 12 / 13 / 14 / 16 / 18 / 26——空白与隐藏元素不计；全站最小字号 12px），手机可点目标全部 ≥44px（桌面 ≥24px），0 个页面报错，输出见 `.research/v18-audit-out.txt`；`.research/v18-ro.mjs` 反复缩放窗口不产生 `ResizeObserver` 报错。`VirtualGrid.vue` 的宽度监听用 `requestAnimationFrame` 合并回调。`check_design` 曾指出 390×844 下 `.workspace__eyebrow / .wtabs__count / .cat-tab__count` 为 11px 过小（8 项），已把全站 11px 规则统一提到 12px，复检通过（修好 8、新出 0）。
- 同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 **114 用例**全过、`npm run build` 通过；`.research/v17.mjs` 复跑 **99/99**（其中「手机饰品细分条不溢出」按 计划书阶段 V1.8 的新行为改为「单行横向滑动、容器不撑破整页」）。

计划书阶段 V1.8.1「手机视觉还原、热区与间距」验收（**历史**，`.research/v181-check.mjs`，56/56 通过，截图 `.research/shots/v181-*.png`）：

- **手机视觉尺寸还原（390×844，`?safe=1`）**：顶栏 111（安全区 47 + 64）、品牌按钮 27 / 导航链接 32 / 主题开关 34 / 外层页签 38 / 大类页签 34 / 筛选按钮 34 / 底部 dock 111；套装页分组 chip 34 / 套装按钮 40 / 详情 40 / 展开更多 28；图鉴分段 36 / 图鉴筛选 40；试衣间操作按钮 42 / 模式开关 28；首页导入框 50。桌面 1440×1000 与 计划书阶段 V1.8 保持一致（不缩）。
- **热区 ≥44**：沿中心 x 逐 0.5px 扫描 `elementFromPoint` 得到连续命中高度——品牌 / 导航 / 主题开关 / 外层页签 / 大类页签 / 饰品细分芯片 / 筛选按钮 / 套装分组 / 套装卡三按钮 / 图鉴分段与筛选 / 试衣间操作按钮 / 模式开关均 ≥43.4（实测 44～45px）；伪元素不参与布局，可见高度不变。
- **卡片行距 24**：散件（列距 16，行距 24）、游戏套装与自定义套装（单列，行距 24）、图鉴（列距 16，行距 24）——实测相邻两行上下间距 24.5 / 24.1 / 24.5px。
- **底部不再被固定栏压住**：散件滚到底最后一行底部 697.1 < dock 顶部 733；套装最后一行底部 697.6 / 最后按钮底部 685.6 < dock；图鉴滚到底最后一行底部 708.3 < 视口 844。根因是 `VirtualGrid` 的 sizer 高度多减了 `scrollMargin`（390×844 下少约 501px，最后两行溢出到网格外、被 dock 盖住），已改为 `sizerHeight = getTotalSize()`；行样式改用 `columnGap`，把纵向间距交给 `@tanstack/vue-virtual` 的 `gap`。
- **切页签 / 分组 / 搜索后回列表开头**：滚动改为 `virtualizer.scrollToOffset(Math.max(0, scrollMargin - headerHeight), { behavior: 'instant' })`（原来 `window.scrollTo` 会被虚拟器的行高修正拉回旧位置，还会被全局 `scroll-behavior: smooth` 拖成慢动画）；实测从页底切「下装」后 `window.scrollY` = 366、网格顶 111（正好在 111 高的顶栏下沿）。筛选 / 搜索同样回顶。
- **其它复核**：390 宽度无横向溢出；`.catbar` / `.accbar` 仍单行横滑 + 三态渐隐，滚轮可横向滚动，页签 End/Home 正常；无 console / pageerror。同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 114 用例通过、`npm run build` 通过；`.research/v17.mjs` 复跑 99/99。

计划书阶段 V1.8.2「短分享码、文案精简与导出修复」验收（**当前生效**，`.research/share-check.mjs`，真实 Chrome headless，最终 **27/27 通过**，截图 `.research/shots/share-*.png` 与 `.research/share-export.png`）：

- **分享码长度**：在散件页选上装 / 下装 / 袜子 / 鞋子 / 手饰 / 手持物共 6 件后生成 → `XGYG2.BgEBAgEDAQQBCQEKAQAAAAAAALOivk4`（37 字符；旧版同组合 132 字符）；复制成功；去试衣间后展示卡上同码；首页导入该码还原 6 件；手拼旧版 XGYG1 码（上装 + 发型 + 雾蓝）仍能导入还原（2 项）。
- **文案**：工作区说明「点选散件加入搭配；套装在「套装」页整套穿。」（手机 390 宽两行内）；试衣间说明「点选衣橱里的单品，台上立刻换装。」（手机一行）；首页页脚「星谷衣橱 · 玩家自制非官方工具」；展示卡免责声明「星谷衣橱 · 玩家自制非官方工具 ｜ 分享码仅在本工具内还原」；分享弹窗提示「星谷衣橱专用分享码，仅在本工具内导入还原，并非游戏内星空码。」。
- **保存图片**：导出 PNG 正常下载（`星谷衣橱-搭配卡.png`，约 949KB，1624×1534）；导出时临时展开搭配码、下载后恢复导出前的折叠 / 展开状态；导出图片里 3 个风格标签同排显示，不再被舞台盖住（人工核对 `.research/share-export.png` 顶部裁切）。
- 同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 **116 用例**通过、`npm run build` 通过；桌面与手机全程无 console / pageerror，390 宽无横向溢出。

计划书阶段 V1.6「8 项小修」验收（**历史**，`.research/fixes.mjs`，真实 Chrome headless，最终 **66/66 全部通过**，截图在 `.research/shots/fix*.png`、夜间 `.research/shots/fix-night-*.png`）：

- **桌面 1440×1000 · 筛选精简**：`.fbar__row:visible` 默认只有 1 行（风格）；「更多筛选 · 获取途径」按钮存在且 `aria-expanded=false`，点开后 2 行（风格 + 获取途径）、再点收起；fbar 文本不含「尺码 / 友邻」；卡片颜色逐项全列（无「+N」，段数 = 数据颜色数；首屏存在 3 色以上卡片如「橙色 / 黄色 / 蓝色」），颜色容器 `white-space: normal` 可换行；卡片不再有 `.item-card__sizes / .size-dot`。
- **桌面 · 饰品细分**：非饰品页签没有 `.accbar`；饰品页签下 7 项齐全「全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物」（顺序与 `ACC_SLOT_ORDER` 一致）；点「手饰」→ 18 张全部是「饰品 · 手饰」、条件胶囊「饰品：手饰」；点「手持物」→ 18 张全部是「饰品 · 手持物」；切走再切回复位。
- **桌面 · 当前搭配只列已选**：空搭配 `.slot` 0 行、`.makeup-kind` 0 行、面板无「未选」字样，只有空态提示与「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」3 个添加小按钮；选中 1 件手饰 → 只出现 1 行已选服饰；点「＋ 头发」→ 弹窗「切换头发」29 个候选 → 选一款后面板出现 1 行妆发（含小图、名称、更换、7 个色点），添加按钮剩眉毛 / 眼睛 2 个；全部选满 → 10 行服饰 + 3 行妆发（共 13 项），每行有移除按钮，无「未选」字样。
- **桌面 · 独立滚动**：`aside` 高度 904 = 1000 − `--header-total`(64) − 32；滚轮滚面板 → `.outfit__body` 从 0 滚到 338 而 `window.scrollY` 保持 0；再滚主页面 → `window.scrollY` 511 而面板内部仍是 338；主页面滚动后 sticky 侧栏顶 80 / 底 984 在视口内。套装页 `/wardrobe/sets` 面板同高 904、`.outfit__body` 可滚，主页面滚 520 后粘住且 bottom 984。套装卡桌面无 `.suit__more`，首套 5 个部件全部展示。
- **桌面 · 图鉴**：`/wiki` 卡片颜色全部列出、无「+N」、无尺码小方块，存在多色换行例子「白色 / 绿色 / 棕色」；图鉴详情 `/wiki/top-001` 仍显示「友邻尺码」。
- **手机 390×844**：`.catbar` 6 个页签同一行（scrollHeight=48=clientHeight），`scrollWidth 595 > clientWidth 358`、`overflow-x: auto`、初始 `.has-more` 生效且右渐隐 `opacity 1`；滑到最右 `has-more` 移除 / 渐隐 0，左渐隐出现；滚回左边右渐隐重现；无横向溢出。`.fbar` 隐藏；筛选抽屉只有 风格 / 获取途径（无尺码）；饰品细分条 7 项（选中手饰 → 18 张全是「饰品 · 手饰」）；搭配抽屉里空搭配无「未选」占位行，只显已选手饰 + 妆发「添加」小按钮；点添加可打开候选并选中。套装页：所有多件套装默认最多 3 个部件，按钮「展开其余 N 件」，点开显示全部（3 → 5）且 `aria-expanded=true`、文案变「收起部件」，再点回到 3。
- **试衣间**：在饰品 → 手饰选中「一筒空竹手套」后进入 `/display`，展示台出现该手饰（1 件），部位胶囊为「手饰」（`LOOK_SLOT_ORDER` 与 `ACCENT_SLOTS` 已补 `accessory:hand`）。
- **星夜主题**：`.research/fixnight.mjs` / `checknight.mjs` 验证夜间下 `.catbar` 背景 `rgb(38,34,71)`、激活页签主色胶囊 `rgb(245,215,124)`、左右渐隐为深紫渐变（修正了 scoped `:global()` 误用导致 6 条夜间规则失效的问题）。全程无 console error / page error；同一轮 `typecheck`、`vitest run`（99）、`build` 均通过。

计划书阶段 V1.5 散件 / 套装分区与妆发独立验收（**历史**，`.research/newui.mjs`，真实 Chrome headless，**62/62 全部通过**，截图在 `.research/shots/new-*.png`；以下行为为当时界面，计划书阶段 V1.6 已调整，保留作变更对照）：

- **桌面 1440×1000 散件工作区**：外层六个部位页签顺序与数量正确（上装 135 | 下装 103 | 连体衣 53 | 袜子 58 | 鞋子 79 | 饰品 205），默认激活上装；概览「全部 135 件上装」；首屏 48 张、按钮「加载更多（还有 87 件）」→ 点击后 96 张；切「下装」→「全部 103 件下装」、卡片回到 48 张、不产生筛选 chips；`.fbar` 含 风格 / 获取途径 / 友邻尺码且**不含品类**；点「浪漫」→「找到 16 件 / 共 103 件下装」、chips「风格：浪漫」；「重置全部」回到全部；搜索「乌有雨」→「找到 1 件」、卡片名称含乌有雨、chips「搜索：乌有雨」；切「饰品」→「全部 205 件饰品」，卡片胶囊同时出现 饰品·头饰 / 面饰 / 耳饰 / 背饰 / 手持。全程无 console / page error。
- **我的搭配（妆发只显示当前）**：选中 1 件饰品后自动出现在对应槽位（已穿槽位 1 个）；妆发未选时是 3 个虚线占位行、没有任何候选项（`picker-item` 0 个）；点「未选头发」→ 弹窗「切换头发」列出 29 款（`picker-item` 29 个）；选「不羁短发」→ 面板里只剩这一行（小图 + 名称 + 「更换」）+ 7 个发色色盘；点第 5 个色号 → 当前颜色胶囊变为「樱粉」；再点该行 → 弹窗「取下当前头发」→ 回到「未选头发」。全程无 error。
- **手机 390×844**：`.fbar` 隐藏、`.catbar` 仍在外层、出现「筛选」按钮、无横向溢出；点筛选 → 抽屉「筛选散件」只含 风格 / 获取途径 / 友邻尺码（不含品类）；点「浪漫」→ 底部「查看 7 件结果」→ 关闭后 chips「风格：浪漫」；重置后点「鞋子」页签 →「全部 79 件鞋子」；点底部「我的搭配」→ 抽屉里妆发区显示「未选头发」占位 → 点它弹出 29 款头发候选 → 选一款后妆发行变成当前物品卡 + 色盘；无 error。
- **套装页 `/wardrobe/sets`**：首屏 12 张套装卡 + 「加载更多（还有 25 套）」，连续加载后共 37 张；顶部 `散件 633 · 套装 37` 切换存在，无 `.catbar` / `.fbar`；首卡「一筒空竹」标「5 件散件」并列出 5 个组件（一筒空竹小须 面饰 / 一筒空竹手套 手持 / 一筒空竹服 连体衣 / 一筒空竹长筒袜 袜子 / 一筒空竹靴 鞋子）；点「整套穿上」→ 右侧我的搭配 5 个已穿槽位（连体衣 / 袜子 / 鞋子 / 面饰 / 手持），卡片变 `is-worn`、按钮变「整套脱下」、5 个组件状态都是「已穿」；单独取下「鞋子」→ 进度「已穿 4 / 5 件」、按钮变「补全整套」；点「补全整套」→ 5 个已穿；点「整套脱下」→ 5 个槽位全部取下、已穿槽位归 0。套装详情 `/wiki/suit-001`：标题「套装图鉴」、列出全部组件、主按钮「穿上整套」→ 点击后跳 `/wardrobe` 且搭配里有 5 个已穿槽位。全程无 error。
- **图鉴 + 试衣间**：`/wiki` 入口页签文本含「全部 730 / 散件 633 / 套装 37 / 妆发 60」，统计卡分开列 散件 / 套装 / 妆发；点「套装」→ 37 张卡、首卡含「5 件套」；切「散件」→ 筛选选项里没有「套装」；`/display?demo=1` 舞台只有 3 个 `.look-piece`（无套装件）；衣橱 `.rail__groups` 含「服饰 · 妆发」；点「妆发」→ 部位 chips 只有 头发 / 眉毛 / 眼睛（无服饰部位）、候选列出 29 款头发；点第 11 款 → 台上头发立即更新并退出示例；无 error。
- 同一轮 `npm run typecheck` 通过、`npm run test` 6 文件 98 用例通过、`npm run build` 通过（新增 `WardrobeTabs / SuitCard / SetsView` 等分块；`wardrobe-*.json` 仍为独立静态数据）。原 `.research/safe-persist.mjs` 的安全区避让逻辑未受影响（未改相关样式文件）。
