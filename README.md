# 星谷衣橱 · V1.8.2

《星布谷地》玩家的辅助搭配工具：浏览服饰、按多维度筛选、组合搭配、生成可分享的搭配码。
纯前端 SPA，Vue 3（Composition API）+ TypeScript（strict）+ Vite + Pinia + Vue Router，数据驱动，不含任何后端逻辑。

> **V1.8.2：短分享码、文案精简与导出修复。** ① **分享码升级为 XGYG2 二进制协议**：`XGYG2.<base64url(二进制载荷 + 4 字节 FNV-1a 校验)>`；服饰只记「类别序号 + 物品序号」各 1 字节，妆发只记「颜色序号 + 1 + 物品序号」各 1 字节，不再把 JSON 字段名与整串 ID 写进编码——空搭配 21 字符、6 件服饰 37 字符、8 件服饰 + 3 项妆发约 34 字符（旧版同组合约 132 字符，缩短约 74%）。**旧版 XGYG1 码仍可导入还原**（只读兼容），新码一律 `XGYG2.` 开头。② **文案精简**：工作区说明改为「点选散件加入搭配；套装在「套装」页整套穿。」；试衣间说明改为「点选衣橱里的单品，台上立刻换装。」；首页页脚与展示卡统一称「分享码」并去掉「占位」字样（「星谷衣橱 · 玩家自制非官方工具 ｜ 分享码仅在本工具内还原」/「星谷衣橱 · 玩家自制非官方工具」）。③ **保存图片排版修复**：`.poster__tags` 加 `align-self: stretch`（`.poster__heading-wrap` 加 `flex: 1 1 auto`），修掉 html-to-image 克隆时第三个风格标签换行、被舞台盖住的问题；保存文件名统一说明为 `星谷衣橱-搭配卡.png`。测试 7 文件 **116 用例**；`.research/share-check.mjs` **27/27** 通过。
>
> **V1.8.1（历史）：手机视觉还原、热区与间距。** 应反馈把手机端控件的**可见尺寸还原到 V1.7**（导航 32 / 主题开关 34 / 外层页签 38 / 大类页签 34 / 筛选按钮 34 / 套装分组 34 / 套装按钮 40 / 展开更多 28 / 图鉴分段 36 / 图鉴筛选 40 / 试衣间操作按钮 42 / 模式开关 28 / 首页导入条 50），同时保留 V1.8 的**字号归一、对比度与横滑条 / 折叠码**。② **热区不缩水**：上述核心控件用透明 `::after` 伪元素把可点区域撑到 44px（不占布局），饰品细分芯片也补了同样的热区。③ **卡片行距 16/12 → 24px**：散件 / 套装 / 图鉴三处列表统一传 `:row-gap="24"`；`VirtualGrid` 的 `gap` 只管行距，列距改用 `columnGap`。④ **修掉底部遮挡**：`VirtualGrid` 的占位高度不再多减 `scrollMargin`（原来在手机上会少算约 501px，最后两行落到 dock 底下点不到）；切页签 / 分组 / 搜索后回列表开头改用虚拟器自己的 `scrollToOffset(..., { behavior: 'instant' })`，避免被行高修正拉回旧位置。测试 7 文件 **114 用例**；`.research/v181-check.mjs` **56/56**、`.research/v17.mjs` **99/99**。
>
> **V1.8（历史）：细节打磨与可读性。** ① **字号与触控规范化**：`global.css` 新增 `--fs-2xs … --fs-display` 刻度，全站清理碎字号、最小字号统一提到 12px 后，10 个主要界面每屏只剩 5～6 种字号；晨光主题的 `--muted` 加深到 `#6b6157`（对浅底对比 ≥4.7:1）；手机端主要可点目标（大类页签、筛选按钮、套装卡按钮、弹窗底栏、试衣间模式按钮等）提升到 44px。② **手机两排横滑条**：大类条 `.catbar` 保持单行原生横滑 + 左右滚动渐隐（起点只显右侧、中间两侧都有、到终点只剩左侧，两端不常驻），滚轮 / 触控板可横向滚动，←/→/Home/End 可切页签；**饰品细分条 `.accbar` 在手机上同样改为单行横滑 + 两侧渐隐**，滚轮横滑、←/→/End 切换并移动焦点；大类条与饰品细分条的间距加宽到 16px。③ **展示卡搭配码默认折叠**：试衣间展示卡页脚的代码框收进居中「查看搭配码 ⌄」按钮（`aria-expanded` / `aria-controls`，Enter / 空格可切换），点开才显示代码并把按钮换成「收起搭配码 ⌃」；点「保存图片」时临时展开拍进图片再恢复折叠。④ **稳定性**：虚拟网格的宽度监听改用 `requestAnimationFrame` 合并 `ResizeObserver` 回调，避免缩放窗口时反复重排。测试 7 文件 **114 用例**；`.research/v17.mjs` **99/99**、`.research/v18.mjs` **40/40**、`.research/v18-audit.mjs` 10 屏审计全清。
>
> **V1.7（历史）：更顺手的搭配体验。** ① 当前搭配新增「随机一套」按钮：按各部位权重随机抽一整套（上装+下装或连体衣、袜鞋、各饰品、妆发各 75% 概率），一键写入当前搭配。② **套装分三组**：游戏套装（内置 37 套）/ 社区套装（入口占位，「还在路上」）/ **自定义套装**（把当前整套搭配存下来，最多 30 套，存本机 `localStorage` 的 `xgyc.customsuits.v1`，可一键穿上、重命名、删除；快照只存物品 ID 与妆发颜色）。③ **散件 / 套装 / 图鉴全部改成窗口虚拟滚动**（`VirtualGrid.vue`，基于 `@tanstack/vue-virtual`）：不再有「加载更多」，只渲染视口附近的行，整页滚动、筛选/搜索/换分组后回到列表开头，图片继续懒加载。④ **展示卡保存成图片**：试衣间右上角「保存图片」，用 `html-to-image` 把整张展示卡按 2x 导出 PNG（导出时隐藏模式切换等操作元素）。⑤ **图片加载占位**：所有物品图（ItemThumb / 服装卡 / 图鉴卡 / 套装卡）加载中显示柔光骨架，加载完成后淡入，失败仍回退占位插画。⑥ **妆发交互重做**：当前搭配里只显示在用的那一行（小图+名称+当前颜色+「更换」），未选类别保留「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」小按钮；**换色与换款都收进「更换」弹窗**——色盘在前并吸顶，款式列表在后，点候选立即生效但不关闭弹窗（色盘跟着换成新款的可用色），改完点底部吸底的「选好了」关闭；没有穿过该类妆发时从「＋」进入，色盘先禁用、选款后解禁。试衣间衣橱同样把色盘移到了款式列表之前。⑦ 「当前搭配」的操作区顺序改为 **去试衣间（主按钮）→ 生成搭配码（次级）→ 随机一套 / 清空搭配**。⑧ 手机大类页签的渐隐按真实滚动位置与容器尺寸（`ResizeObserver`）计算，两端不常驻：起点只有右侧渐隐、中间两侧都有、滚到终点只剩左侧；页签条上鼠标滚轮/触控板可横向滚动（到两端后放行给页面纵向滚动），并支持 ←/→/Home/End 键盘切换。设计工作台预览恢复带 `?safe=1` 的安全区模拟。测试 7 个文件 **114 用例**，`.research/v17.mjs` 界面验收 **99/99 通过**。
>
> **V1.6（历史）：8 项小修（界面精简与手机适配）。** 手机端大类页签只保留一行、可横向滑动，左右边缘用渐隐提示还有内容；手机端套装卡最多展示 3 个部件，其余折叠成「展开其余 N 件」。桌面端散件小类默认只露「风格」，「获取途径」收在「更多筛选 · 获取途径」里；饰品页签在分类条下面新增细分条（全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物），并把原先混在「手持」里的 18 件手套拆成「手饰」槽位（`AccessorySlot` 新增 `'hand'`，`'held'` 改叫「手持物」）。**衣服的固定颜色全部列出**（卡片与图鉴列表都可换行显示，不再「主色 +N」）；搭配工作区与卡片上不再出现「友邻尺码」（只保留在图鉴详情的词条与图鉴筛选中）。「当前搭配」**只显示已经选上的分类**，未选的槽位不再占位；妆发也只显示当前在用的那一行，未选的类别折叠成一枚小小的「＋ 头发」添加按钮。桌面端右侧搭配面板固定为视口高并独立滚动（主页面与面板互不影响），套装页同样适用；星夜主题下的深色分类条与渐隐也同步校正。数据（手饰 18 / 手持物 18）、测试（99 用例）与验收脚本均已更新。
>
> **V1.5（历史）：散件 / 套装分区，妆发不再混进服装。** 套装（37）从「可穿戴的服装」中拆成独立的 `SuitItem` 与独立页面 `/#/wardrobe/sets`：**点击套装不是把套装塞进一个槽位，而是把套装下的每一件散件逐件穿上**（同部位取最后一个、带 `conflicts` 提示；「整套穿上 / 补全整套 / 整套脱下」，同一套的组件逐项标「已穿」）。搭配工作区改成两级页签：外层 **散件 633 / 套装 37**，散件页再把 **上装 135 · 下装 103 · 连体衣 53 · 袜子 58 · 鞋子 79 · 饰品 205** 六个部位页签摆在最外面（参考 bwiki 筛选排版：深色分类条 → 风格 / 获取途径 / 友邻尺码筛选条 → 网格）；品类不再是筛选条件。图鉴拆成 全部 / 散件 / 套装 / 妆发 四个入口。**妆发不算服装、不列入任何服装页签或筛选**：工作区「我的搭配」里妆发区只显示当前正在使用的头发 / 眉毛 / 眼睛（小图 + 名称 + 换色 + 「更换」按钮），点「更换」或未选占位行弹窗挑一款；试衣间衣橱仍有独立的「妆发」页签可随时换。*（V1.6 起：尺码筛选/卡片尺码、未选占位行、三行筛选条均已按新版本调整，见上文。）*
>
> **V1.4（历史）：接入星布谷地 bwiki 真实数据。** `scripts/fetch-wiki.mjs` 抓取「服饰筛选」「服饰套装」两个列表页并落盘缓存，`scripts/build-data.mjs` 解析成 `src/data/wardrobe.json`：**730 个条目 = 670 件服饰（含 37 套套装）+ 60 项妆发（头发 29 / 眉毛 8 / 眼睛 23）**，带真实物品图地址、稀有度、二级分类、获取途径原文、限时活动、相关友邻、套装组件等字段。store 默认加载真实数据；服饰卡片、图鉴、详情、搭配面板与试衣间都显示 bwiki 物品图（失败自动回退占位字形），搭配工作区与图鉴首屏只渲染 48 条、底部「加载更多」。`types.ts` 词表按 bwiki 实际词条重写，饰品槽位以「耳饰」替代「手饰」，尺码 / 颜色 / 材质允许空数组（未标注）。
>
> V1.3（历史）：把 `/display` 从静态「搭配展示卡」升级成可交互的**「试衣间」**——左边舞台展示整套穿搭，右边衣橱随时换装（点台上单品跳到对应部位、妆发固定色盘换色、点已穿着的单品可取下、手机端「回台上看看」），并为之后的 **2D 图片拼搭 / 3D 建模展示**预留了模式切换（3D · 即将开放）与图层顺序 `LOOK_LAYER_Z`。核心骨架（类型定义、数据、Pinia store）与**首页**、**搭配工作区**（筛选 / 搜索 / 卡片网格 / 当前搭配 / 分享码 / 清空确认）、**图鉴**保持原有能力；支持**晨光 / 星夜**双主题、**localStorage 搭配持久化**与手机安全区避让。搭配码仍是 V1 演示占位协议，不是游戏内官方星空码。

## 快速开始

环境要求：Node.js ≥ 20.19（Vite 7 的要求；本机用 Node 24 验证）+ npm。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 启动 Vite 开发服务器（默认 <http://localhost:5173>） |
| `npm run typecheck` | `vue-tsc --noEmit` 全量类型检查（含 `.vue` 模板） |
| `npm run test` | 运行 Vitest 单元测试（7 个文件，116 个用例） |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/` |
| `npm run preview` | 本地预览生产构建 |
| `npm run data:fetch` | 抓取 bwiki「服饰筛选」「服饰套装」到 `.cache/wiki/`（已 git 忽略；网络需代理时可先设 `HTTPS_PROXY`，`-- --force` 强制重抓） |
| `npm run data:build` | 解析 `.cache/wiki/*.html` 生成 `src/data/wardrobe.json` 并打印构建报告 |

数据更新流程：`npm run data:fetch` → `npm run data:build` → `npm run test`。本机访问 bwiki 需要代理时：`$env:HTTPS_PROXY='http://127.0.0.1:7897'; $env:NODE_USE_ENV_PROXY='1'; npm run data:fetch`；已有 `.cache/wiki/` 缓存时可直接 `data:build`。bwiki 的 patchwiki 图片直连可访问，由浏览器加载。

## 目录结构

```
星谷衣橱/
├─ index.html                # 挂载点 + 首屏前内联主题脚本（避免闪屏）
├─ vite.config.ts            # Vue 插件 + Vitest 配置（node 环境）+ 关闭小资源内联
├─ tsconfig.json             # strict / noUncheckedIndexedAccess / verbatimModuleSyntax 等
├─ package.json
├─ scripts/
│  ├─ fetch-wiki.mjs        # 抓取 bwiki 列表页 → .cache/wiki/（校验大小与页面标记，被 WAF 拦截时不覆盖旧缓存）
│  └─ build-data.mjs        # 解析缓存 → src/data/wardrobe.json（词条映射 / 套装组件 / 图片地址 / 首屏混排）
└─ src/
   ├─ main.ts                # createApp + Pinia + Router 挂载
   ├─ App.vue                # 壳：初始化主题 / 加载衣橱数据 / 路由过渡 / Toast 容器
   ├─ router.ts              # 哈希路由：/ 首页、/wardrobe 散件工作区、/wardrobe/sets 套装、/wiki 图鉴、/wiki/:id 详情、/display 试衣间
   ├─ data/
   │  └─ wardrobe.json        # bwiki 真实数据（730 条，由 scripts/build-data.mjs 生成），store 默认加载它
   ├─ types.ts               # ★ 核心模块 1：类型定义 + 中文标签映射 + 槽位规则
   ├─ mock/
   │  └─ data.json           # ★ 核心模块 2：V1 Mock 数据（现为测试夹具 + 占位色盘来源；运行时不加载）
   ├─ stores/
   │  ├─ wardrobe.ts         # ★ 核心模块 3：搭配状态（筛选 / 搜索 / 选择 / 存档 / 导入导出 / 随机一套 / 自定义套装）
   │  └─ wiki.ts             # 图鉴只读查询状态（六维筛选 + 关键字 + 入口 tab）
   ├─ views/
   │  ├─ HomeView.vue        # 首页：品牌海报 + 导入搭配码
   │  ├─ WardrobeView.vue    # 散件工作区：散件/套装切换 + 六个部位页签 + 页签内筛选 / 网格 / 当前搭配 / 底部操作栏与抽屉
   │  ├─ SetsView.vue        # 套装页：游戏 / 社区 / 自定义三组（内置 37 套 + 我的自定义套装；整套穿上 / 补全 / 脱下 / 存为套装）+ 当前搭配 + 底部操作栏与抽屉
   │  ├─ WikiView.vue        # 图鉴查询：搜索 + 全部/散件/套装/妆发 + 筛选 + 网格
   │  ├─ WikiDetailView.vue  # 图鉴详情：固定词条 / 固定色盘 / 上下件 / 带入搭配
   │  └─ DisplayView.vue     # 试衣间（展示）：2D 占位舞台 + 衣橱联动换装 + 妆发配色 + 搭配码 + 示例模式 + 保存图片
    ├─ components/            # SiteHeader、ThemeToggle、WindowScene、FilterPanel（风格/获取途径）、
   │                         # WardrobeTabs（散件/套装切换）、ClothingCard、SuitCard、MakeupPicker（当前妆发 + 更换弹窗：色盘在前、款式在后）、
   │                         # OutfitPanel、ShareCodeDialog、ModalDialog、
   │                         # ToastHost、ItemGlyph、ItemTile、ItemThumb（物品小图：真图 / 占位插画）、
   │                         # WardrobeRail（试衣间衣橱栏：服饰 / 妆发 → 部位 → 固定色盘 + 候选清单）、VirtualGrid（窗口虚拟滚动网格：@tanstack/vue-virtual，散件 / 套装 / 图鉴共用）
   ├─ composables/           # useTheme、useToast、useMediaQuery
   ├─ lib/
   │  ├─ wardrobeData.ts     # parseWardrobeData：JSON 数据的运行时校验器
   │  ├─ shareCode.ts        # V1 自定义分享码：encodeShareCode / decodeShareCode
   │  ├─ outfitStorage.ts    # localStorage 存档读写（宽容恢复 / 写入失败静默）
   │  ├─ clothingColors.ts   # 服饰固定颜色的色点色值
   │  ├─ tints.ts            # 风格 → 卡片配色主题；glyphKindForItem / tintForItem（物品 → 小图形状 / 底色）
   │  ├─ lookStage.ts        # 试衣间部位类型 LookSlotKey / isMakeupKey；2D 叠图顺序 LOOK_LAYER_Z（3D 预留）
    │  ├─ demoLook.ts         # 试衣间示例快照 DEMO_SNAPSHOT（千禧果上衣 + 千禧果帽子 + 云摇晴空双马尾 · 樱粉，真实数据 ID）与示例码 DEMO_CODE
   │  ├─ clipboard.ts        # copyText：剪贴板复制（Clipboard API + execCommand 兜底）
   │  └─ appMeta.ts          # 应用名、存储 key 等常量
   ├─ styles/global.css      # 设计令牌（日 / 夜）+ 通用按钮 / 卡片 / 动效
   ├─ __tests__/
    │  ├─ wardrobe.spec.ts    # 49 个核心用例
   │  ├─ interfaceState.spec.ts  # 20 个界面状态用例
   │  ├─ itemVisuals.spec.ts     # 11 个物品小图 / image 字段 / 展示快照用例
   │  ├─ lookStage.spec.ts       # 6 个试衣间图层顺序 / 部位判定用例
   │  ├─ suitFlow.spec.ts        # 7 个套装拆件穿戴 / 补全 / 冲突 / 快照校验用例
   │  ├─ wikiData.spec.ts        # 6 个 bwiki 真实数据契约用例（730 条、套装组件、图片规格、首屏混排…）
  └─ v17.spec.ts             # 15 个 V1.7 用例（随机一套 / 自定义套装 / 存档 / 分组常量等）
   └─ vite-env.d.ts
```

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

- 生成脚本：`npm run data:fetch`（`scripts/fetch-wiki.mjs`）抓取星布谷地 bwiki 的「服饰筛选」与「服饰套装」两个列表页存入 `.cache/wiki/`（已被 git 忽略；抓取时校验页面大小与标记，遇到 WAF 拦截不会覆盖旧缓存，`-- --force` 可强制重抓），再 `npm run data:build`（`scripts/build-data.mjs`）解析成 `src/data/wardrobe.json`。网络访问 bwiki 需要代理时：`$env:HTTPS_PROXY='http://127.0.0.1:7897'; $env:NODE_USE_ENV_PROXY='1'; npm run data:fetch`。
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
| `filteredClothing` | `tabItems` 再应用 `filters`、**饰品页签的 `accessoryFilter`** 与 `keyword` 后的网格数据源（只含当前页签的散件；切页签/切散件套装自动重置分页） |
| `hasActiveFilters` | 是否存在任何激活的筛选条件（`filters` 任一维度或饰品细分非 `'all'`）或非空关键字 |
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
| `resetFilters()` | 清空全部筛选项（含饰品细分回 `'all'`）**与关键字**。 |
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
## 界面（V1.8.2）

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
- 输入搭配码点「导入」：先 `decodeShareCode` 解码，再 `store.applySnapshot` 严格校验并整体替换当前搭配，成功后跳转工作区并提示；失败只在输入框下方显示原因（格式 / 校验值 / 物品不存在 / 颜色不支持…），不改动现有搭配。
- 右上角有晨光 / 星夜主题切换开关。

### 搭配工作区（`/wardrobe`）

- **页面头**：eyebrow「WARDROBE」、标题「搭配工作区」、说明「先挑散件：上装、下装、袜子、鞋子、饰品都在外面的页签里，点一下就看；套装单独在另一页整套穿。」+ 搜索框（「搜索散件名称或 ID」）。
- **两级页签**：顶部 `WardrobeTabs` 是 **散件 633 · 一件一件挑 / 套装 37 · 整套穿上**（两个路由 `/wardrobe` 与 `/wardrobe/sets`，不是筛选条件）；散件页下面一条参考 bwiki 排版的深色分类条（`.catbar`）：**上装 135 · 下装 103 · 连体衣 53 · 袜子 58 · 鞋子 79 · 饰品 205** 六个部位页签直接摆在外面，当前页签用主题主色胶囊高亮，带小图标与数量。**妆发不在这些页签里，也不算服装**。桌面宽度下自动换行；**手机 / 窄屏（<860px）只保留一行**，原生横向滑动，两端用渐隐提示还有内容——初态只有右侧渐隐，滚动中两侧都有，滚到最右只剩左侧，内容放得下时两侧都不显示（`.catbar__fade--left / .catbar__fade`，由 `catbarHasMore / catbarHasLeft` 按真实 `scrollLeft` 与 `scrollWidth` 计算，`ResizeObserver` 跟随容器尺寸变化，星夜主题下渐隐颜色同步换成深紫）。**V1.7 起**在页签条上滚动鼠标滚轮 / 触控板（`@wheel`）会把纵向位移换算成横向滚动，到左右两端后不再拦截、放行给页面纵向滚动；聚焦页签时支持 ← / → 切换（到头循环）、Home / End 跳到首尾，并把目标页签用 `scrollIntoView({ inline: 'center' })` 滚到中间，保证渐隐状态跟着更新。切换部位页签只会把饰品细分复位为「全部」、结果区回到列表顶部；风格 / 获取途径 / 搜索关键字跨页签保留。**V1.8 起**分类条与下方饰品细分条的间距为 16px（`.catbar-wrap { margin-bottom: 16px }`）；**V1.8.1 起**手机端大类页签可见高还原为 34px（单行条约 50px），透明 `::after` 把热区上下撑到 44px。
- **页签内筛选条（`.fbar`）**：在网格上方、分类条下面，白底卡片里是多选芯片——常显一行 **风格**（趣味 / 青春 / 浪漫 / 帅气 / 职业 / 古典 / 运动 / 艺术）；**获取途径**（格连商店 / 络米电视购 / 星海唤舟 / 奇物商城 / 星空街市 / 万礼馆 / 友邻 / 活动 / 任务 / 初始解锁 / 其他）默认折叠，点下方「更多筛选 · 获取途径」/「收起获取途径」展开或收起（`moreOpen`，`aria-expanded`）。规则同 store：同维度 OR、跨维度 AND；**品类不再是筛选项**（由上方的部位页签决定）。**V1.6 起工作区不再出现「友邻尺码」筛选**（store 仍保留该维度供图鉴与旧用例），切页签也不会清空已选的风格 / 获取途径 / 搜索。
- **饰品细分条（`.accbar`）**：只有选中「饰品」页签时，分类条与筛选条之间才出现一条「细分」条——**全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物**（`.acc-chip`，对应 store 的 `accessoryFilter`，默认「全部」；选中的细分会同时作为一枚「饰品：手饰」条件胶囊出现在结果区，可单独移除）。**手饰 = 手套（18 件）**，**手持物 = 雨伞 / 扇子 / 手杖 / 提灯等（18 件）**——V1.6 之前两者合在「手持」36 件里。**V1.8 起**这条细分条在手机上同样只占一行：原生横滑 + 左右渐隐（`.accbar-wrap` / `.accbar__fade--left` / `.accbar__fade`，由 `accbarHasMore / accbarHasLeft` 计算，`ResizeObserver` 跟随；单行高约 46px，芯片可见高 30px、透明 `::after` 热区 ≥44px）；条上滚轮可横向滚动、←/→/Home/End 可切换并移动焦点；桌面 1440 宽下 7 项一行放得下，不出现渐隐。
- **桌面（≥1100px）两栏**：左侧大结果区（分类条 + 饰品细分条 + 筛选条 + 结果计数 + 已选条件胶囊 + 卡片网格 + 空态）；右侧 300px 的「当前搭配」卡片**固定为视口高度**（`height: calc(100dvh - var(--header-total) - 32px)`，min-height 360px），`position: sticky; top: calc(var(--header-total) + 16px)`；卡片自身是 flex 列——面板头与底部操作区固定，中间的 `.outfit__body` **独立滚动**（`overflow-y: auto; overscroll-behavior: contain`），滚轮滚面板时主页面不动、滚主页面时面板内部位置不动，生成 / 清空按钮始终留在面板底部可见。套装页的右栏复用同一套固定高度 + 独立滚动。原来桌面独立的三栏筛选侧栏已移除，筛选条件直接展开在网格上方。
- **结果区**：计数为「全部 135 件上装」或叠加条件后的「找到 16 件 / 共 103 件下装」（饰品细分后为「找到 18 件 / 共 205 件饰品」）；已选条件 chips 可单独移除（如「风格：浪漫」「饰品：手饰」「搜索：乌有雨」），右侧有「重置全部」（同时清空风格 / 获取途径 / 关键词 / 饰品细分）；搜索只匹配当前页签内的散件名称 / ID；网格 `ClothingCard` 由 **`VirtualGrid.vue` 窗口虚拟滚动** 渲染（`@tanstack/vue-virtual` 的 `useWindowVirtualizer`，整页滚动、行高动态测量，按容器宽度算列数，手机 2 列 / 桌面 3～5 列，行列距统一 24px）：DOM 里始终只有视口附近的行（几十张卡），滚动条按全部结果计算，**不再有「加载更多」按钮**；筛选、搜索、切页签后回到列表开头，从图鉴详情返回时保留之前滚动位置。每张卡 = 部位胶囊（如「饰品 · 头饰」）+ 真图（加载中显示柔光骨架占位、完成后淡入，失败回退风格着色占位插画）+ 名称 + 风格标签 + **该服饰的全部固定颜色**（逐项用「 / 」分隔，完整列出、允许换行，不再「主色 +N」）；**卡片上不再渲染 S/M/L 尺码**。点卡片选中 / 取消，选中态有勾标与主色描边。
- **饰品页签**：一个「饰品」页签里混排头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物六个子槽（卡片胶囊会写明「饰品 · 头饰」「饰品 · 手饰」「饰品 · 手持物」等），按 bwiki 原顺序交错；一个饰品子槽同时只能戴一件。
- **我的搭配（`OutfitPanel`，桌面右栏与手机底部「当前搭配」抽屉共用）**：**只显示已经选上的分类**。服饰区按 `CLOTHING_SLOT_ORDER`（11 个槽位：上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物）**只列出有已选服饰的行**——每行 = 部位名 + `ItemThumb` 小图（34px）+ 名称 + 取下按钮；**未选的槽位不再占位**（没有任何一行的空态是一句「还没有选上服饰，去左侧挑一件吧。」）。**妆发区同样只显示「当前正在使用的妆发」**：已选的类别显示 `ItemThumb` 小图 + 当前妆发名 + 右上角当前颜色小胶囊 + 行内「更换」按钮（**V1.7 起面板内不再展开色盘**，换色与换款都收进「更换」弹窗）；未选的类别不显示占位行，只在「添加」后面**保留**一枚虚线小按钮「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」（仅当该类别有候选且未选时才出现；数据缺失的类别不显示）。**不再把 29 款头发 / 8 款眉毛 / 23 款眼睛全铺在面板里**。右上角「已选 N 项」= 已选服饰件数 + 已选妆发件数。**底部操作区（V1.7）**：**去试衣间**（主按钮 `btn-primary`，整行，位于最上，空搭配时置灰；点击路由到 `/display`）→ **生成搭配码**（次级 `btn-soft`）→ 一行两枚：**随机一套**（`btn-paper`，`store.randomizeOutfit()` 按部位权重抽一整套：上装 / 下装（或连体衣）必出其一、袜鞋与六类饰品都会尝试、头发 / 眉毛 / 眼睛各 75% 概率出现、颜色在候选色内随机，写入同一份 `selectedClothing` / `makeupSelection` 并存档，提示「随机换了一套新搭配」）与 **清空搭配**（危险描边）。
- **切换当前妆发（`MakeupPicker`）**：点「更换」或未选类别的「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」小按钮打开 `ModalDialog`「切换头发 / 切换眉毛 / 切换眼睛」。**V1.7 起弹窗是「色盘在前、款式在后」**：顶部是当前款式的固定色盘（可用颜色实心、当前物品不支持的置灰禁用、选中打勾），并显示当前款式名与当前颜色，这一区块在弹窗滚动时吸顶；下面才是候选款式列表（`ItemThumb` 44px + 名称 + 可选色数 + 选中圆标，29 款头发滚动查看）。**点一款候选立即生效（写入 store 并存档）但不关闭弹窗**，顶部色盘立刻切到新款式支持的色号——旧颜色新款式不支持时回退到新款的默认色；改完点底部**吸底**的「选好了」（`ModalDialog` 的 `stickyFoot` 属性）或右上角关闭才收起。还没穿过该类妆发时（从「＋」进入）色盘先禁用并提示先选款式，点候选后色盘解禁。底部左侧保留「取下当前头发 / 眉毛 / 眼睛」按钮。只有妆发能换色（服饰颜色 / 材质固定）。
- **手机 / 平板（<1100px）**：`.catbar` 与搜索框仍在外层（分类条单行横滑 + 左右渐隐）；`.fbar` 隐藏，筛选收进「筛选」按钮 → `ModalDialog` 底部抽屉「筛选散件」（内部复用 `FilterPanel`，只剩 风格 / 获取途径 两组 + 底部「重置 / 查看 N 件结果」）；饰品页签的细分条 `.accbar` 仍在外面可直接点；右侧搭配面板改为固定在底部的「我的搭配」操作条（显示已选摘要），点开「当前搭配」抽屉，内容与桌面右栏同组件（同样只列已选分类 + 妆发添加按钮）。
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
- 套装详情页（`/wiki/suit-001` 等）：「套装图鉴」、部位 / 风格 / 稀有度 / 获取途径 / 所属套装等字段、**套装组件**一行列出全部组件名（可点）；主按钮「穿上整套」→ 调 `applySuit` 并跳到工作区；套装条目不再显示「用它去搭配」的单件按钮。
- 套装的「整套穿上 / 补全 / 脱下 / 存为自定义套装」都沿用同一份当前搭配，右侧当前搭配面板在三组下都显示（画面与散件页共用 `OutfitPanel`）。

### 试衣间（`/display`，顶栏「展示」）

- 定位：工作区负责「挑」，试衣间（展示页）负责「穿」——在 `/wardrobe` 一件件选好的搭配会穿戴在这里；这一页本身也能随时看、随时换：舞台在变，衣橱就在旁边，点一件立刻上身，刷新后仍保留。页面同时预留了 **2D 图片拼搭 / 3D 建模展示** 两种展示方式。
- 页头：eyebrow「DRESSING ROOM」、标题「试衣间」、说明「点选衣橱里的单品，台上立刻换装。」；右侧按钮：**返回搭配工作区**、**复制搭配码**（复制当前搭配的 `XGYG2` 分享码，成功提示并把按钮字改成「已复制」2 秒，空搭配时置灰）、**保存图片**（V1.7 新增）；示例模式下多一个「看我的搭配」回到真实搭配。
- **保存图片（V1.7）**：点「保存图片」调 `html-to-image` 的 `toPng(poster, { pixelRatio: 2, cacheBust: true })`，并给舞台根节点临时加 `is-exporting` 类：隐藏模式切换 / 舞台提示 / 「查看搭配码」按钮、去掉选中描边与旋转，让成品更干净；生成 PNG 后以 `星谷衣橱-搭配卡.png` 触发下载（真实导出约 1624×1534、1MB）。patchwiki 图片响应带 `access-control-allow-origin: *`，能画进 canvas；离线或对方改 CORS 时导出失败会 toast 提示。**V1.8 起**：点「保存图片」会先把折叠的搭配码临时展开（导出的 PNG 始终带完整搭配码），下载结束后恢复导出前的折叠 / 展开状态。**V1.8.2**：`.poster__tags` 加 `align-self: stretch`、`.poster__heading-wrap` 加 `flex: 1 1 auto`，修掉 html-to-image 克隆时第 3 个风格标签折行被舞台盖住的问题（实测导出 PNG 中 3 个标签同排可见）。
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

- 图鉴是**只读查询**，不改动当前搭配；搜索与筛选状态放在独立的 `useWikiStore` 中，不污染工作区的筛选条件。
- 入口 tab：**全部 730 / 散件 633 / 套装 37 / 妆发 60**（带数量）。`散件` 与 `全部` 入口可叠加六维筛选（品类 / 风格 / 材质 / 颜色 / 获取途径 / 友邻尺码；品类只含 `CLOTHING_TAB_ORDER` 六个散件部位，**不含「套装」**）；`套装` 入口只按关键词查套装名 / 编号，不出服饰筛选；`妆发` 入口只按关键词查找且不受服饰维度筛选影响；在「全部」入口下只要选了任一服饰维度，妆发条目就不出现在结果里（并有提示说明）。顶部统计卡分开写「散件 633 · 套装 37 · 妆发 60」。
- 搜索框同时匹配服饰与妆发的名称 / 编号（如 `top-001`）；筛选条件以可移除的 chips 展示，支持「重置全部」；空结果有空态。
- 卡片（`ItemTile`）展示部位 / 类别胶囊、真实物品图（bwiki 缩略图，失败回退内联 SVG 图标）、名称、风格标签、**该物品的全部固定颜色**（逐项用「 / 」分隔，完整列出、允许换行，不再「主色 +N」）；**V1.6 起图鉴列表卡片上也不再显示友邻尺码小方块**（尺码只保留在图鉴详情页与图鉴的「友邻尺码」筛选中）；**套装卡**的角标显示「N 件套」（不显示尺码 / 色盘，图标回退用套装字形）；妆发展示「可换色」徽标与可选色点；点整张卡片进入详情。**V1.7 起图鉴列表也改用 `VirtualGrid` 窗口虚拟滚动**：730 条不再分页，没有「加载更多」按钮，DOM 只保留视口附近的行，筛选 / 搜索 / 切 tab 后回到顶部；真实图片加载中同样显示柔光骨架占位、完成后淡入。
- 详情页：面包屑 + 返回；左侧 tint 插画底 + 真实物品大图（失败回退占位字形），右侧名称 / 编号 / 说明与字段表——散件：部位、细分类别（如 连体裤）、固定颜色、固定材质（未标注显示「未标注」）、风格标签、友邻尺码（`S、M 码可穿 · L 码不可穿` 或「暂未标注尺码」）、稀有度（★）、获取途径原文、活动、相关友邻、所属套装（可点进套装详情）；**套装**：标题旁「套装图鉴」、部位「套装」、固定颜色 / 材质 / 风格 / 稀有度 / 获取途径、**套装组件**（列出全部组件名称）、所属套装等，不显示尺码；妆发：类别、可选颜色 + 固定色盘色号卡（发色带色系）、稀有度、获取途径、活动、相关友邻；散件与妆发的按钮是「用它去搭配 / 已带入搭配 · 去工作区」，会把物品带入当前搭配并跳转工作区（带入妆发时如果已经是同一件，不会重置用户挑好的颜色；带入服饰只替换冲突部位）；**套装的按钮是「穿上整套 / 已整套穿上 · 去工作区」**，走 `applySuit` 把全部组件逐件穿上后跳工作区；底部有上一件 / 下一件（套装只在套装列表内翻页，散件 / 妆发各自在自己的列表内翻页）；找不到条目有兜底页。
- 说明文案强调：服饰颜色 / 材质是固定词条；妆发颜色来自固定色盘，不是连续调色盘。

### 主题与视觉

- **晨光（day）/ 星夜（night）** 两套语义化设计令牌（`src/styles/global.css`），通过 `<html data-theme>` 切换；默认跟随系统 `prefers-color-scheme`，用户手动切换后存 `localStorage` 的 `xgyc.theme`（`index.html` 里有首屏前内联脚本防止闪屏）。
- 首页插画（`WindowScene.vue`）是纯内联 SVG：晨光模式是太阳、云、晾衣绳与粉上衣 / 奶油裙；星夜模式是月亮、星星与同一扇窗。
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

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过（`vue-tsc --noEmit` 无输出） |
| `npm run test` | 7 个测试文件，**116 个用例全部通过**（`wardrobe.spec.ts` 51 + `interfaceState.spec.ts` 20 + `itemVisuals.spec.ts` 11 + `lookStage.spec.ts` 6 + `wikiData.spec.ts` 6 + `suitFlow.spec.ts` 7 + `v17.spec.ts` 15） |
| `npm run build` | 通过；首页 / 工作区 / 图鉴 / 详情 / 试衣间按路由代码分割，`wardrobe-*.json` 仍是独立的静态数据文件（约 336 KB / gzip 约 50 KB） |

用例覆盖：

- `wardrobe.spec.ts`（51）：`parseWardrobeData` 正向 / 负向校验（非法 hex、重复 ID、错误 kind、饰品缺 `accessorySlot`、引用不存在的颜色等）；`loadWardrobe` 的状态流转、并发竞态、失败清空与重载后剔除失效选择；**部位页签（默认上装 2 件、饰品 4 件、下装 1 件、连体衣与其他散件互斥……）**与页签内筛选（风格 / 获取途径 / 邻尺码各维度 OR、跨维度 AND、空条件、重置、关键字只在当前页签内匹配）；**饰品页签细分（`setAccessoryFilter` 只保留对应子槽的卡片，重置筛选 / 切换页签会回到 `'all'`，细分计入 `hasActiveFilters`）**；槽位互斥、饰品子槽、输出顺序；妆发默认色、换色校验、非法输入不改状态；**分享码 v2（XGYG2）**：空码 21 字符、6 件服饰 37 字符、完整 11 件约 34 字符、确定性往返、类别/颜色枚举冻结、空位 / 重复 / 同类别多件 / 非法颜色 / 校验和不符 / 版本非法等负向用例，以及旧版 XGYG1 只读兼容。
- `suitFlow.spec.ts`（7）：`allSuits / allWearableClothing / allClothing`（并集）与 `categoryCounts` 无 `suit`；`applySuit` 逐件穿上、`toggleSuit` 已整套 → 脱下 / 再点补齐；手动取下部分后 `applySuit` 只补缺件不动其它单品；同套重复部位（两顶头饰）后者生效、`conflicts` 记录部位与数量、`total` 按实际可穿件数；套装里的妆发作为独立部件穿上且不重置已有发色（自定义发色保留、默认眉色落到可用色）；`removeSuit` 只取下来自这套的部件；`applySnapshot` 拒绝套装快照、`outfitSnapshot` 只含散件可往返；`selectClothing / toggleClothing` 传套装抛错提示用 `applySuit`。
- `interfaceState.spec.ts`（20）：`localStorage` 存档写入 / 还原 / 清空、无 `window` 静默降级、存储写入抛错不影响会话、损坏存档忽略、旧存档宽容裁剪并回写；`applySnapshot` 严格导入的合法替换、空快照、幽灵物品、不支持的颜色、同槽位冲突、未加载时拒绝，失败不改动现有搭配或存档；`setKeyword` 匹配规则与 `hasActiveFilters`（随部位页签生效）；`hasAnySelection`；图鉴 store 的入口 tab（全部 / 散件 / 套装 / 妆发）、妆发入口忽略服饰筛选、六维筛选叠加、关键字与重置。
- `itemVisuals.spec.ts`（11）：`glyphKindForItem`（普通服饰直取 category、饰品拆到 `accessory:head`、妆发按 kind）；`tintForItem`（服饰取首个风格对应 tint、头发 clay / 眉毛 honey / 眼睛 violet、带 image 的服饰仍能取占位形状与底色）；`parseWardrobeData` 的可选 `image`（缺省不产生该键、服饰与妆发都能带 image 且原样保留、空字符串 / 数字 / null 报带路径的错误、妆发 image 错误带 makeups 路径）；展示卡依赖的 store 快照字段（`selectedClothingItems` 名称、`selectedHair`、`selectedHairColor` 的名称与色值、`generateShareCode()` 前缀）。
- `lookStage.spec.ts`（6）：`LOOK_LAYER_Z` 恰好覆盖 **11 个散件服饰槽位（含 `accessory:hand` 手饰）** + 3 个妆发类别（**14 个键**，不含套装）、z 值唯一且为正数、完整升序链（背饰 → 袜 → 鞋 → 下装 → 上装 → 连体衣 → 眼 → 眉 → 头发 → 面饰 → 耳饰 → 头饰 → **手饰 52** → 手持物 56）、袜在鞋下 / 鞋在裤脚之下 / 上装盖住下装、头发压住眉眼且面饰 / 耳饰 / 头饰再压在头发之上；`isMakeupKey` 只认 hair / brow / eye，并在混合列表里能收窄出妆发键。
- `wikiData.spec.ts`（6）：用真实的 `src/data/wardrobe.json` 校验 `parseWardrobeData` 通过、服饰 670 / 妆发 60（头发 29、眉毛 8、眼睛 23）与各服饰大类数量、**饰品六个子槽（头饰 112 / 面饰 33 / 耳饰 9 / 背饰 15 / 手饰 18 / 手持物 18）与 11 个可穿槽位**都有条目、套装 37 件都有组件且不带尺码、`onepiece-001` 一筒空竹服的全部字段（连体裤 / 绿色 / 橡胶 / 趣味 / 络米电视购 / ★★★ / 所属套装 一筒空竹）、`shoes-006` 冬日雪宴鞋无材质；妆发条目都带足色号；所有 ID 唯一且符合编号格式、图片为 192px（套装 220px）patchwiki 地址、限时/活动/友邻字段解析正确、`clothing` 首屏 48 张按大类轮流混排（前 11 件覆盖各个散件部位，不会一整屏都是套装）。
- `v17.spec.ts`（15，V1.7）：`SUIT_GROUP_LABEL` 三组、`randomizeOutfit`（注入固定 `random` 校验套装结构 / 必选与概率 / 颜色合法 / 返回快照与 `outfitSnapshot` 一致 / 空数据不抛错）、自定义套装（空搭配 / 超 30 套抛错、空名回退「我的套装 N」、保存后写回 `xgyc.customsuits.v1` 且在无 `window` 环境下不崩、重命名与空名报错、`applyCustomSuit` 还原整套且颜色回退、删除、刷新后 store 仍能读回自定义套装）。

此外在真实 Chrome（Playwright 驱动、headless）里做过一轮冒烟验证（1440×1000 桌面与 390×844 手机、日间 / 夜间）：首页收录数量显示、开始搭配、选服饰并换发色、生成 / 复制搭配码（剪贴板内容与展示一致）、清空确认取消 / 确认、刷新后搭配仍在、首页导入还原、非法码内联报错、图鉴搜索 / 筛选 / 详情 / 带入搭配、手机端筛选抽屉 / 搭配抽屉 / 分享码弹窗；控制台无报错，页面无横向溢出。

V1.2 新增的截图验收（`.research/visual2.mjs`）：`/#/display` 在 1440×1000、390×844、360×760 三种宽度与日 / 夜 / 空搭配状态下均无控制台报错、`scrollWidth === clientWidth`；搭配面板的桌面侧栏与手机抽屉里能清楚看到「部位名 + 小图 + 服饰名 / 未选」以及妆发物品卡（小图 + 名称 + 选中圆标）。

> 说明：下面 V1.3 / V1.4 / V1.5 / V1.6 / V1.7 各段是历史验收记录——V1.3 基于旧 Mock 词表与 ID（旧枚举如甜美 / 优雅 / 酷感、旧示例物品都已按 bwiki 词表替换），V1.4 的界面文案（「全部 670 件服饰」「全部 / 服饰 / 妆发」入口、筛选里的「品类」、搭配面板妆发列出全部候选等）已被 V1.5 取代，V1.5 的界面又已被 V1.6 取代，V1.6 的「加载更多」与弹窗内色盘已被 V1.7 的虚拟滚动 / 新妆发交互取代，V1.7 的常显搭配码已被 V1.8 的折叠开关取代；脚本 `.research/room.mjs`、`.research/full-data.mjs`、`.research/newui.mjs` 仅供追溯，不再对应当前界面。**当前生效的验收脚本是 `.research/share-check.mjs`（27 项，V1.8.2）与 `.research/v181-check.mjs`（56 项，V1.8.1；布局沿用）与 `.research/v17.mjs`（99 项，V1.7 回归）；`.research/v18.mjs`（40 项）与 `v18-audit.mjs` 是 V1.8 的验收记录（手机端 44px 可见尺寸 / 条高 58px 等断言已被 V1.8.1 的「可见高度还原 + 伪元素热区」取代），`.research/fixes.mjs`（66 项）为 V1.6 历史验收脚本。**

V1.3 试衣间验收（历史，`.research/room.mjs`）：桌面 1440×1000 日 / 夜两态无溢出、无控制台报错；默认衣橱落在「上装 · 2 件可选」，点台上「换一件：头饰 星屑贝雷帽」→ 衣橱跳到头饰且候选标为已穿着 → 点「取下：星屑贝雷帽」从台上消失 → 在衣橱点「换上：暮色工装马甲」→ 台上的奶油泡泡袖衬衫被替换、localStorage 存档 `clothing` 变为 `['top-002']` → 切「妆发」自动落到已穿着的头发、7 个发色里 3 个不支持置灰 → 点「雾蓝」换色并写回存档 `hair-blue` → 眉毛空态显示提示且没有色盘 → 「复制搭配码」剪贴板内容为 `XGYG1…`、按钮变「已复制」；空搭配时标题「这件还没开始搭」、复制禁用，直接从衣橱点一件后舞台出现单品；示例 `?demo=1` 印章「示例搭配」、台上 3 件、出现「看我的搭配」、衣橱里奶油泡泡袖衬衫标为已穿着且头发当前色樱粉——在示例里点「雾蓝」→ 整套示例保留、发色变雾蓝并退出示例（印章回「晨光衣帽间」、示例链接消失、存档写入 `top-001 + accessory-001 + hair-blue`），随后换上「暮色工装马甲」只把上装换成 `top-002`；另开一次空存档示例直接点「换上：暮色工装马甲」→ 台上保留双马尾 + 星屑贝雷帽 + 暮色工装马甲 3 件并写入存档；手机 390×844 无横向溢出、衣橱位于舞台下方、点台上头饰后滚动到衣橱并定位「头饰」、换装后出现「回台上看看」胶囊且点击滚回舞台并消失、切妆发点「蜜金」舞台色名同步更新；360×760、夜间手机与空态手机三张截图也无溢出、无报错；从 `/wardrobe` 打开分享码弹窗点「去试衣间看看」→ 到达 `/#/display`，台上 3 件 + 衣橱可见。截图存于 `.research/shots/room-*.png`。

V1.4 真实数据验收（`.research/full-data.mjs`，真实 Chrome headless，**40/40 全部通过**，截图在 `.research/shots/full-*.png`）：桌面 1440×900 与手机 390×844 下，搭配工作区显示「全部 670 件服饰」且首屏 48 张都是真实 bwiki 图片（`naturalWidth > 0`，无回退占位）、卡片图 192px 规格；图鉴显示「730 条已收录 · 服饰 670 · 妆发 60」、首屏 48 张真实图；搜索「马甲」命中「暮色工装马甲」，搜索不存在的词显示空态；「筛选条件」里点「浪漫」后 chip 为「风格：浪漫」、计数「找到 133 条」、首屏仍 48 张；点开详情 `onepiece-001` 一筒空竹服：大图、部位 连体衣、细分类别 连体裤、固定颜色 绿色、固定材质 橡胶、风格 趣味、友邻尺码 暂未标注尺码、稀有度 ★★★、获取途径 络米电视购、所属套装 一筒空竹（链接可进套装详情）；套装 `suit-001` 大图（220px 规格）真实加载并列出组件；妆发 `hair-004` 云摇晴空双马尾详情大图真实加载、可选颜色「共 7 种」列出 7 个色号卡；移动端三页无横向溢出；全程无 JS 运行时错误、无 `console.error`。另外用 `node .research/safe-persist.mjs` 复测：带 `safe=1` / `safe=landscape` 时顶栏、底部 dock、抽屉、Toast、试衣间页与「回台上看看」胶囊的安全区避让数值仍然生效，`safe=0` 立刻清除，`sessionStorage` 记住预览模式使工作台刷新后不丢。

V1.7「体验升级 + 自定义套装」验收（`.research/v17.mjs`，真实 Chrome headless，最终 **99/99 全部通过**，截图在 `.research/shots/v17-*.png`）：

- **桌面 1440×1000 · 虚拟网格与搭配面板**：散件默认「上装 135」时网格只渲染视口附近的行（DOM 行数远小于全量），页面没有「加载更多」按钮、能一直滚到结果末尾；搜索「乌有雨」后回到顶部且只剩 1 张；清空搜索回到顶部；切到「下装」「饰品」等按数量与名称核对；饰品细分「手饰」18 张全是手饰、「手持物」18 张全是手持物；桌面 `.fbar` 只露风格 + 「更多筛选 · 获取途径」；卡片颜色全部列出（含 3 色以上的例子）；`.outfit` 高度 904 = 1000 − 64 − 32，`.outfit__body` 可独立滚动（`overscroll-behavior: contain`，滚轮滚面板时 `window.scrollY` 不变；滚主页面时面板 scrollTop 不变）；操作区顺序为「去试衣间」（`btn-primary`）→「生成搭配码」→「随机一套」/「清空搭配」，空搭配时去试衣间与生成搭配码禁用；点「随机一套」后至少选上多个部位并提示「随机换了一套新搭配」。
- **妆发弹窗（桌面）**：点「＋ 头发」进入「切换头发」→ 顶部色盘在前、候选清单在后，底部「选好了」吸底可见（`.dialog__foot.is-sticky`）；未选过头发时色盘禁用并提示；点一款候选后弹窗不关闭且顶部换成该款式；点色号立即生效并写档；点「选好了」关闭；「更换」按钮可再次打开；面板内不再有色盘，只有当前行；未选的眉毛 / 眼睛保留「＋」小按钮。
- **套装页**：次级三组「游戏套装 37 / 社区套装 0 / 自定义套装 0」；游戏套装虚拟网格可一直滚到 37 套末尾；「社区套装」空态说明入口还在路上；「＋ 存为自定义套装」→ 保存当前搭配后自定义组出现 1 张卡（部件缩略图 + `+N`、`N 件服饰 · M 项妆发`、穿上这套 / 重命名 / 删除）→ 刷新页面后仍在；重命名成功；删除有内联确认；「穿上这套」把搭配还原。
- **试衣间与保存图片**：`/display` 点「保存图片」触发 PNG 下载（Playwright 捕获下载，文件头 `\x89PNG`、大小 > 100KB；真实导出约 1624×1784）；导出图不含模式切换等操作元素；试衣间衣橱切「妆发」后色盘排在候选清单之前（DOM 顺序），点色盘即时换色。
- **图鉴与图片占位**：`/wiki` 730 条虚拟网格可滚到底，DOM 只保留视口行；搜索「马甲」后回到顶部并命中对应结果；延迟 patchwiki 图片响应约 1800ms 时首屏卡显示骨架占位，加载完成后真实图片 `naturalWidth > 0`、无 console / page error。
- **手机 390×844**：`.catbar` 单行横滑；初态只有右渐隐（左 0）；滚到中段两侧渐隐都可见；滚到最右只剩左渐隐；滚回左侧恢复右渐隐；在页签条上滚轮可让 `scrollLeft` 增加；聚焦后按 End 跳到末尾、Home 回开头；`.accbar` 饰品细分仍在；空搭配抽屉只显示「添加」小按钮、不显示「未选」；点「＋ 头发」在弹窗里选款后只显示头发行、色盘在弹窗顶部；点「去试衣间」进入 `/display`。
- 全流程无 `console.error` / `pageerror`；同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 114 用例通过、`npm run build` 通过。

V1.8「细节打磨与可读性」验收（**历史记录**；手机端可见尺寸 / 热区已由 V1.8.1 调整，真实 Chrome headless）：

- **展示卡搭配码折叠（`.research/v18.mjs`，40/40 全部通过，截图 `.research/shots/v18-*.png`）**：`/display?demo=1` 桌面与手机默认 `#poster-code` 不可见、按钮文字「查看搭配码」、`aria-expanded=false`；点击 / 键盘 Enter 展开（代码以 `XGYG1.` 开头）、文字变「收起搭配码」且 `aria-expanded=true`，再点 / 再按收起；点「保存图片」触发 PNG 下载（本次导出 927,254 bytes，图内含完整搭配码），保存后自动恢复折叠、`.poster.is-exporting` 已移除；手机 390×844 同样的折叠 / 展开，无 pageerror。
- **手机两排横滑条（`.research/v18.mjs`）**：390×844 下 `.catbar` 单行 `nowrap`、scrollWidth 595 > clientWidth 358、高约 58px；`.accbar` 7 项（全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物）一行、504 > 356、高约 46px；鼠标在条上滚轮可让 `scrollLeft` 0→90（大类条）/ 0→80（饰品细分条）且 `window.scrollY` 保持 0；大类条起点只有右渐隐（左右 opacity 0 / 1）、中段两侧都显（1 / 1）、最右只剩左渐隐（1 / 0）、回到最左恢复（0 / 1）；饰品细分条同样三态；大类条与饰品细分条间距 16px；点「手持物」筛出「找到 18 件 / 共 205 件饰品」；`.accbar` 支持 ←/→/End 键盘切换并移动焦点；整页 390 无横向溢出；桌面 1440 下饰品细分条一行放得下（922 = 922）且无渐隐。
- **字号 / 触控 / 稳定性审计**：`.research/v18-audit.mjs` 覆盖 10 屏（wardrobe / sets / wiki / display / home 各自的 1440×900 与 390×844）：每屏可见文字字号 5～6 种（例：wardrobe 桌面 12 / 13 / 14 / 16 / 22 / 34，sets 手机 12 / 13 / 14 / 16 / 18 / 26——空白与隐藏元素不计；全站最小字号 12px），手机可点目标全部 ≥44px（桌面 ≥24px），0 个页面报错，输出见 `.research/v18-audit-out.txt`；`.research/v18-ro.mjs` 反复缩放窗口不产生 `ResizeObserver` 报错。`VirtualGrid.vue` 的宽度监听用 `requestAnimationFrame` 合并回调。`check_design` 曾指出 390×844 下 `.workspace__eyebrow / .wtabs__count / .cat-tab__count` 为 11px 过小（8 项），已把全站 11px 规则统一提到 12px，复检通过（修好 8、新出 0）。
- 同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 **114 用例**全过、`npm run build` 通过；`.research/v17.mjs` 复跑 **99/99**（其中「手机饰品细分条不溢出」按 V1.8 的新行为改为「单行横向滑动、容器不撑破整页」）。

V1.8.1「手机视觉还原、热区与间距」验收（**历史**，`.research/v181-check.mjs`，56/56 通过，截图 `.research/shots/v181-*.png`）：

- **手机视觉尺寸还原（390×844，`?safe=1`）**：顶栏 111（安全区 47 + 64）、品牌按钮 27 / 导航链接 32 / 主题开关 34 / 外层页签 38 / 大类页签 34 / 筛选按钮 34 / 底部 dock 111；套装页分组 chip 34 / 套装按钮 40 / 详情 40 / 展开更多 28；图鉴分段 36 / 图鉴筛选 40；试衣间操作按钮 42 / 模式开关 28；首页导入框 50。桌面 1440×1000 与 V1.8 保持一致（不缩）。
- **热区 ≥44**：沿中心 x 逐 0.5px 扫描 `elementFromPoint` 得到连续命中高度——品牌 / 导航 / 主题开关 / 外层页签 / 大类页签 / 饰品细分芯片 / 筛选按钮 / 套装分组 / 套装卡三按钮 / 图鉴分段与筛选 / 试衣间操作按钮 / 模式开关均 ≥43.4（实测 44～45px）；伪元素不参与布局，可见高度不变。
- **卡片行距 24**：散件（列距 16，行距 24）、游戏套装与自定义套装（单列，行距 24）、图鉴（列距 16，行距 24）——实测相邻两行上下间距 24.5 / 24.1 / 24.5px。
- **底部不再被固定栏压住**：散件滚到底最后一行底部 697.1 < dock 顶部 733；套装最后一行底部 697.6 / 最后按钮底部 685.6 < dock；图鉴滚到底最后一行底部 708.3 < 视口 844。根因是 `VirtualGrid` 的 sizer 高度多减了 `scrollMargin`（390×844 下少约 501px，最后两行溢出到网格外、被 dock 盖住），已改为 `sizerHeight = getTotalSize()`；行样式改用 `columnGap`，把纵向间距交给 `@tanstack/vue-virtual` 的 `gap`。
- **切页签 / 分组 / 搜索后回列表开头**：滚动改为 `virtualizer.scrollToOffset(Math.max(0, scrollMargin - headerHeight), { behavior: 'instant' })`（原来 `window.scrollTo` 会被虚拟器的行高修正拉回旧位置，还会被全局 `scroll-behavior: smooth` 拖成慢动画）；实测从页底切「下装」后 `window.scrollY` = 366、网格顶 111（正好在 111 高的顶栏下沿）。筛选 / 搜索同样回顶。
- **其它复核**：390 宽度无横向溢出；`.catbar` / `.accbar` 仍单行横滑 + 三态渐隐，滚轮可横向滚动，页签 End/Home 正常；无 console / pageerror。同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 114 用例通过、`npm run build` 通过；`.research/v17.mjs` 复跑 99/99。

V1.8.2「短分享码、文案精简与导出修复」验收（**当前生效**，`.research/share-check.mjs`，真实 Chrome headless，最终 **27/27 通过**，截图 `.research/shots/share-*.png` 与 `.research/share-export.png`）：

- **分享码长度**：在散件页选上装 / 下装 / 袜子 / 鞋子 / 手饰 / 手持物共 6 件后生成 → `XGYG2.BgEBAgEDAQQBCQEKAQAAAAAAALOivk4`（37 字符；旧版同组合 132 字符）；复制成功；去试衣间后展示卡上同码；首页导入该码还原 6 件；手拼旧版 XGYG1 码（上装 + 发型 + 雾蓝）仍能导入还原（2 项）。
- **文案**：工作区说明「点选散件加入搭配；套装在「套装」页整套穿。」（手机 390 宽两行内）；试衣间说明「点选衣橱里的单品，台上立刻换装。」（手机一行）；首页页脚「星谷衣橱 · 玩家自制非官方工具」；展示卡免责声明「星谷衣橱 · 玩家自制非官方工具 ｜ 分享码仅在本工具内还原」；分享弹窗提示「星谷衣橱专用分享码，仅在本工具内导入还原，并非游戏内星空码。」。
- **保存图片**：导出 PNG 正常下载（`星谷衣橱-搭配卡.png`，约 949KB，1624×1534）；导出时临时展开搭配码、下载后恢复导出前的折叠 / 展开状态；导出图片里 3 个风格标签同排显示，不再被舞台盖住（人工核对 `.research/share-export.png` 顶部裁切）。
- 同一轮 `npm run typecheck` 通过、`npm run test` 7 文件 **116 用例**通过、`npm run build` 通过；桌面与手机全程无 console / pageerror，390 宽无横向溢出。

V1.6「8 项小修」验收（**历史**，`.research/fixes.mjs`，真实 Chrome headless，最终 **66/66 全部通过**，截图在 `.research/shots/fix*.png`、夜间 `.research/shots/fix-night-*.png`）：

- **桌面 1440×1000 · 筛选精简**：`.fbar__row:visible` 默认只有 1 行（风格）；「更多筛选 · 获取途径」按钮存在且 `aria-expanded=false`，点开后 2 行（风格 + 获取途径）、再点收起；fbar 文本不含「尺码 / 友邻」；卡片颜色逐项全列（无「+N」，段数 = 数据颜色数；首屏存在 3 色以上卡片如「橙色 / 黄色 / 蓝色」），颜色容器 `white-space: normal` 可换行；卡片不再有 `.item-card__sizes / .size-dot`。
- **桌面 · 饰品细分**：非饰品页签没有 `.accbar`；饰品页签下 7 项齐全「全部 / 背饰 / 头饰 / 面饰 / 手饰 / 耳饰 / 手持物」（顺序与 `ACC_SLOT_ORDER` 一致）；点「手饰」→ 18 张全部是「饰品 · 手饰」、条件胶囊「饰品：手饰」；点「手持物」→ 18 张全部是「饰品 · 手持物」；切走再切回复位。
- **桌面 · 当前搭配只列已选**：空搭配 `.slot` 0 行、`.makeup-kind` 0 行、面板无「未选」字样，只有空态提示与「＋ 头发 / ＋ 眉毛 / ＋ 眼睛」3 个添加小按钮；选中 1 件手饰 → 只出现 1 行已选服饰；点「＋ 头发」→ 弹窗「切换头发」29 个候选 → 选一款后面板出现 1 行妆发（含小图、名称、更换、7 个色点），添加按钮剩眉毛 / 眼睛 2 个；全部选满 → 10 行服饰 + 3 行妆发（共 13 项），每行有移除按钮，无「未选」字样。
- **桌面 · 独立滚动**：`aside` 高度 904 = 1000 − `--header-total`(64) − 32；滚轮滚面板 → `.outfit__body` 从 0 滚到 338 而 `window.scrollY` 保持 0；再滚主页面 → `window.scrollY` 511 而面板内部仍是 338；主页面滚动后 sticky 侧栏顶 80 / 底 984 在视口内。套装页 `/wardrobe/sets` 面板同高 904、`.outfit__body` 可滚，主页面滚 520 后粘住且 bottom 984。套装卡桌面无 `.suit__more`，首套 5 个部件全部展示。
- **桌面 · 图鉴**：`/wiki` 卡片颜色全部列出、无「+N」、无尺码小方块，存在多色换行例子「白色 / 绿色 / 棕色」；图鉴详情 `/wiki/top-001` 仍显示「友邻尺码」。
- **手机 390×844**：`.catbar` 6 个页签同一行（scrollHeight=48=clientHeight），`scrollWidth 595 > clientWidth 358`、`overflow-x: auto`、初始 `.has-more` 生效且右渐隐 `opacity 1`；滑到最右 `has-more` 移除 / 渐隐 0，左渐隐出现；滚回左边右渐隐重现；无横向溢出。`.fbar` 隐藏；筛选抽屉只有 风格 / 获取途径（无尺码）；饰品细分条 7 项（选中手饰 → 18 张全是「饰品 · 手饰」）；搭配抽屉里空搭配无「未选」占位行，只显已选手饰 + 妆发「添加」小按钮；点添加可打开候选并选中。套装页：所有多件套装默认最多 3 个部件，按钮「展开其余 N 件」，点开显示全部（3 → 5）且 `aria-expanded=true`、文案变「收起部件」，再点回到 3。
- **试衣间**：在饰品 → 手饰选中「一筒空竹手套」后进入 `/display`，展示台出现该手饰（1 件），部位胶囊为「手饰」（`LOOK_SLOT_ORDER` 与 `ACCENT_SLOTS` 已补 `accessory:hand`）。
- **星夜主题**：`.research/fixnight.mjs` / `checknight.mjs` 验证夜间下 `.catbar` 背景 `rgb(38,34,71)`、激活页签主色胶囊 `rgb(245,215,124)`、左右渐隐为深紫渐变（修正了 scoped `:global()` 误用导致 6 条夜间规则失效的问题）。全程无 console error / page error；同一轮 `typecheck`、`vitest run`（99）、`build` 均通过。

V1.5 散件 / 套装分区与妆发独立验收（**历史**，`.research/newui.mjs`，真实 Chrome headless，**62/62 全部通过**，截图在 `.research/shots/new-*.png`；以下行为为当时界面，V1.6 已调整，保留作变更对照）：

- **桌面 1440×1000 散件工作区**：外层六个部位页签顺序与数量正确（上装 135 | 下装 103 | 连体衣 53 | 袜子 58 | 鞋子 79 | 饰品 205），默认激活上装；概览「全部 135 件上装」；首屏 48 张、按钮「加载更多（还有 87 件）」→ 点击后 96 张；切「下装」→「全部 103 件下装」、卡片回到 48 张、不产生筛选 chips；`.fbar` 含 风格 / 获取途径 / 友邻尺码且**不含品类**；点「浪漫」→「找到 16 件 / 共 103 件下装」、chips「风格：浪漫」；「重置全部」回到全部；搜索「乌有雨」→「找到 1 件」、卡片名称含乌有雨、chips「搜索：乌有雨」；切「饰品」→「全部 205 件饰品」，卡片胶囊同时出现 饰品·头饰 / 面饰 / 耳饰 / 背饰 / 手持。全程无 console / page error。
- **我的搭配（妆发只显示当前）**：选中 1 件饰品后自动出现在对应槽位（已穿槽位 1 个）；妆发未选时是 3 个虚线占位行、没有任何候选项（`picker-item` 0 个）；点「未选头发」→ 弹窗「切换头发」列出 29 款（`picker-item` 29 个）；选「不羁短发」→ 面板里只剩这一行（小图 + 名称 + 「更换」）+ 7 个发色色盘；点第 5 个色号 → 当前颜色胶囊变为「樱粉」；再点该行 → 弹窗「取下当前头发」→ 回到「未选头发」。全程无 error。
- **手机 390×844**：`.fbar` 隐藏、`.catbar` 仍在外层、出现「筛选」按钮、无横向溢出；点筛选 → 抽屉「筛选散件」只含 风格 / 获取途径 / 友邻尺码（不含品类）；点「浪漫」→ 底部「查看 7 件结果」→ 关闭后 chips「风格：浪漫」；重置后点「鞋子」页签 →「全部 79 件鞋子」；点底部「我的搭配」→ 抽屉里妆发区显示「未选头发」占位 → 点它弹出 29 款头发候选 → 选一款后妆发行变成当前物品卡 + 色盘；无 error。
- **套装页 `/wardrobe/sets`**：首屏 12 张套装卡 + 「加载更多（还有 25 套）」，连续加载后共 37 张；顶部 `散件 633 · 套装 37` 切换存在，无 `.catbar` / `.fbar`；首卡「一筒空竹」标「5 件散件」并列出 5 个组件（一筒空竹小须 面饰 / 一筒空竹手套 手持 / 一筒空竹服 连体衣 / 一筒空竹长筒袜 袜子 / 一筒空竹靴 鞋子）；点「整套穿上」→ 右侧我的搭配 5 个已穿槽位（连体衣 / 袜子 / 鞋子 / 面饰 / 手持），卡片变 `is-worn`、按钮变「整套脱下」、5 个组件状态都是「已穿」；单独取下「鞋子」→ 进度「已穿 4 / 5 件」、按钮变「补全整套」；点「补全整套」→ 5 个已穿；点「整套脱下」→ 5 个槽位全部取下、已穿槽位归 0。套装详情 `/wiki/suit-001`：标题「套装图鉴」、列出全部组件、主按钮「穿上整套」→ 点击后跳 `/wardrobe` 且搭配里有 5 个已穿槽位。全程无 error。
- **图鉴 + 试衣间**：`/wiki` 入口页签文本含「全部 730 / 散件 633 / 套装 37 / 妆发 60」，统计卡分开列 散件 / 套装 / 妆发；点「套装」→ 37 张卡、首卡含「5 件套」；切「散件」→ 筛选选项里没有「套装」；`/display?demo=1` 舞台只有 3 个 `.look-piece`（无套装件）；衣橱 `.rail__groups` 含「服饰 · 妆发」；点「妆发」→ 部位 chips 只有 头发 / 眉毛 / 眼睛（无服饰部位）、候选列出 29 款头发；点第 11 款 → 台上头发立即更新并退出示例；无 error。
- 同一轮 `npm run typecheck` 通过、`npm run test` 6 文件 98 用例通过、`npm run build` 通过（新增 `WardrobeTabs / SuitCard / SetsView` 等分块；`wardrobe-*.json` 仍为独立静态数据）。原 `.research/safe-persist.mjs` 的安全区避让逻辑未受影响（未改相关样式文件）。

## 已知限制与后续

- **数据只来自两个列表页**：bwiki「服饰筛选」与「服饰套装」，不抓详情页正文；因此没有物品描述 / 背景故事。页面上标注「未收录」的 17 条（如活动预览）与「工具」15 条未入库（工具不是服饰）。脚本依赖 bwiki 版面结构，站点改版时需更新 `scripts/build-data.mjs` 的选择器。
- **未标注字段**：447 件服饰（含全部 37 套套装与部分早期物品）在 bwiki 没有尺码标签，入库为 `availableSizes: []`，图鉴详情显示「暂未标注尺码」、也无法按 S/M/L 筛到；「冬日雪宴鞋」的材质为 `[]`，界面显示「未标注」。这些都是源站原样，不是漏抓。**V1.6 起搭配工作区的筛选与物品卡（含图鉴列表卡）都不再显示友邻尺码**，只保留在图鉴详情页的词条与图鉴的「友邻尺码」筛选里。
- **妆发色盘仍是 V1 占位**：发色 7 / 眉色 4 / 瞳色 5 三个固定色盘沿用 V1 示例，每件妆发暂时支持所属色盘的全部色号（例如 29 款头发都显示 7 种可选色）。等拿到 bwiki 上每款妆发的真实色号表后，改 `scripts/build-data.mjs` 里的 `availableColorIds` 生成规则即可，store 与界面不用动。
- **图片为 bwiki 外链**：`image` 指向 patchwiki.biligame.com 的缩略图（套装 220px，其余 192px），未下载到仓库；断网 / 对方防盗链 / 改文件名时会回退到 `ItemGlyph` 占位插画。若之后要离线可用或换官方素材，把图片下载到 `public/`、更新 JSON 里的 `image` 路径即可；素材版权归原作与 bwiki 所有，本项目为非官方玩家工具。
- **分享码是工具内协议**：`XGYG2` 是「星谷衣橱」自己的短分享码，只能在星谷衣橱内往返，不是《星布谷地》游戏内官方星空码，也没有真实游戏跳转链接；旧版 `XGYG1` 仍可只读导入。接入官方协议时替换 `encodeShareCode` / `decodeShareCode` 即可（`OutfitSnapshot` 与物品 ID 不变）。
- **试衣间舞台还不是真正的 2D 叠图或 3D 模型**：现在是按真实物品图做的「拍立得拼贴」，2D 部件图（按身体部位分层、按 `LOOK_LAYER_Z` 叠）与 3D 模型尚未接入，「3D 建模」按钮是禁用占位。接入点：把舞台区域换成按槽位叠图的 `<img>` 层 / 3D 渲染器并启用模式切换——衣橱、store、分享码都不需要改；头发目前按整头一层占位。
- **没有账号与云同步**：当前搭配、主题与自定义套装（V1.7，最多 30 套）存在浏览器 `localStorage`，示例预览模式记在 `sessionStorage`；没有登录 / 云端收藏 / 搭配历史。V1.7 起试衣间可以把展示卡保存为 PNG（`html-to-image`，2x）并下载，但图片画进 canvas 依赖 patchwiki 的 CORS（当前为 `*`）；自定义套装与分享码都只在本机生效，社区套装入口目前只是占位，没有分享后端。
- **筛选条件、关键字与图鉴条件不持久化**（刷新后重置）；只有当前搭配、主题与开发预览的 `safe` 模式会被记住。分享码是纯前端可逆编码 + FNV-1a 校验，不是加密，也没有分享后端。
- **静态性能**：V1.7 起散件 / 套装 / 图鉴三处都用 `VirtualGrid` 窗口虚拟滚动（`@tanstack/vue-virtual`，不再有「加载更多」按钮），DOM 只保留视口附近的行；但 730 条数据与 JSON 仍一次性加载进内存（约 336KB / gzip 50KB），图片仍是外链、未做本地预加载 / 缓存策略（只是加了加载中的骨架占位与淡入）。
