# 星谷衣橱 · V1.4

《星布谷地》玩家的辅助搭配工具：浏览服饰、按多维度筛选、组合搭配、生成可分享的搭配码。
纯前端 SPA，Vue 3（Composition API）+ TypeScript（strict）+ Vite + Pinia + Vue Router，数据驱动，不含任何后端逻辑。

> **V1.4：接入星布谷地 bwiki 真实数据。** `scripts/fetch-wiki.mjs` 抓取「服饰筛选」「服饰套装」两个列表页并落盘缓存，`scripts/build-data.mjs` 解析成 `src/data/wardrobe.json`：**730 个条目 = 670 件服饰（含 37 套套装）+ 60 项妆发（头发 29 / 眉毛 8 / 眼睛 23）**，带真实物品图地址、稀有度、二级分类、获取途径原文、限时活动、相关友邻、套装组件等字段。store 默认加载真实数据；服饰卡片、图鉴、详情、搭配面板与试衣间都显示 bwiki 物品图（失败自动回退占位字形），搭配工作区与图鉴首屏只渲染 48 条、底部「加载更多」。`types.ts` 词表按 bwiki 实际词条重写，饰品槽位以「耳饰」替代「手饰」，尺码 / 颜色 / 材质允许空数组（未标注）。
>
> V1.3（历史）：把 `/display` 从静态「搭配展示卡」升级成可交互的**「试衣间」**——左边舞台展示整套穿搭，右边衣橱随时换装（点台上单品跳到对应部位、妆发固定色盘换色、点已穿着的单品可取下、手机端「回台上看看」），并为之后的 **2D 图片拼搭 / 3D 建模展示**预留了模式切换（3D · 即将开放）与图层顺序 `LOOK_LAYER_Z`。核心骨架（类型定义、数据、Pinia store）与**首页**、**搭配工作区**（筛选 / 搜索 / 卡片网格 / 当前搭配 / 分享码 / 清空确认）、**图鉴**保持原有能力；支持**晨光 / 星夜**双主题、**localStorage 搭配持久化**与手机安全区避让。搭配码仍是 V1 演示占位协议，不是游戏内官方星空码。

## 快速开始

环境要求：Node.js ≥ 20.19（Vite 7 的要求；本机用 Node 24 验证）+ npm。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 启动 Vite 开发服务器（默认 <http://localhost:5173>） |
| `npm run typecheck` | `vue-tsc --noEmit` 全量类型检查（含 `.vue` 模板） |
| `npm run test` | 运行 Vitest 单元测试（5 个文件，91 个用例） |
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
   ├─ router.ts              # 哈希路由：/ 首页、/wardrobe 工作区、/wiki 图鉴、/wiki/:id 详情、/display 试衣间
   ├─ data/
   │  └─ wardrobe.json        # bwiki 真实数据（730 条，由 scripts/build-data.mjs 生成），store 默认加载它
   ├─ types.ts               # ★ 核心模块 1：类型定义 + 中文标签映射 + 槽位规则
   ├─ mock/
   │  └─ data.json           # ★ 核心模块 2：V1 Mock 数据（现为测试夹具 + 占位色盘来源；运行时不加载）
   ├─ stores/
   │  ├─ wardrobe.ts         # ★ 核心模块 3：搭配状态（筛选 / 搜索 / 选择 / 存档 / 导入导出）
   │  └─ wiki.ts             # 图鉴只读查询状态（六维筛选 + 关键字 + 入口 tab）
   ├─ views/
   │  ├─ HomeView.vue        # 首页：品牌海报 + 导入搭配码
   │  ├─ WardrobeView.vue    # 搭配工作区：筛选 / 网格 / 当前搭配 / 底部操作栏与抽屉
   │  ├─ WikiView.vue        # 图鉴查询：搜索 + 全部/服饰/妆发 + 筛选 + 网格
   │  ├─ WikiDetailView.vue  # 图鉴详情：固定词条 / 固定色盘 / 上下件 / 带入搭配
   │  └─ DisplayView.vue     # 试衣间（展示）：2D 占位舞台 + 衣橱联动换装 + 妆发配色 + 搭配码 + 示例模式
   ├─ components/            # SiteHeader、ThemeToggle、WindowScene、FilterPanel、ClothingCard、
   │                         # MakeupPicker、OutfitPanel、ShareCodeDialog、ModalDialog、
   │                         # ToastHost、ItemGlyph、ItemTile、ItemThumb（物品小图：真图 / 占位插画）、
   │                         # WardrobeRail（试衣间衣橱栏：服饰 / 妆发 → 部位 → 候选清单 + 固定色盘）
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
   │  ├─ wardrobe.spec.ts    # 48 个核心用例
   │  ├─ interfaceState.spec.ts  # 20 个界面状态用例
   │  ├─ itemVisuals.spec.ts     # 11 个物品小图 / image 字段 / 展示快照用例
    │  ├─ lookStage.spec.ts       # 6 个试衣间图层顺序 / 部位判定用例
    │  └─ wikiData.spec.ts        # 6 个 bwiki 真实数据契约用例（730 条、套装组件、图片规格、首屏混排…）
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
  category: ClothingCategory;      // 'top' | 'bottom' | 'onepiece' | 'suit' | 'socks' | 'shoes' | 'accessory'
  colors: ClothingColor[];         // 固定颜色词条（数组，一件衣服可同时带多个词条）
  materials: Material[];           // 固定材质词条
  styles: StyleTag[];              // 固定风格标签
  availableSizes: Size[];          // 可穿友邻尺码（S/M/L）；bwiki 有 447 件未标注 → 空数组表示「未标注」
  source: AcquisitionChannel;      // 获取途径归类：格连商店 / 络米电视购 / 星海唤舟 / 奇物商城 / 星空街市 / 万礼馆 / 友邻 / 活动 / 任务 / 初始解锁 / 其他
}
interface AccessoryItem extends ClothingBase {
  category: 'accessory';
  accessorySlot: AccessorySlot;    // 'head' | 'face' | 'ear' | 'back' | 'held'，饰品必须声明
}
interface GarmentItem extends ClothingBase {
  category: GarmentSlot;           // 非饰品分类：'top' | 'bottom' | 'onepiece' | 'suit' | 'socks' | 'shoes'
}
type ClothingItem = AccessoryItem | GarmentItem;   // 可辨识联合，按 category 收窄
```

- bwiki 实际词表（`ClothingColor` / `Material` / `StyleTag` / `AcquisitionChannel`）：
  - 固定颜色 15：白 / 黑 / 灰 / 棕 / 红 / 粉 / 橙 / 黄 / 绿 / 青 / 蓝 / 紫 / 银 / 金 / 彩色；
  - 固定材质 11：布艺 / 牛仔布 / 毛绒 / 丝绸 / 金属 / 皮革 / 针织 / 橡胶 / 塑料 / 藤草 / 纸制；
  - 风格 8：趣味 / 青春 / 浪漫 / 帅气 / 职业 / 古典 / 运动 / 艺术；
  - 获取途径 11：格连商店 / 络米电视购 / 星海唤舟 / 奇物商城 / 星空街市 / 万礼馆 / 友邻 / 活动 / 任务 / 初始解锁 / 其他。
- `ItemMeta`（服饰与妆发共用，全部可选）：`rarity`（1–6 星）、`subCategory`（二级分类：连体裤 / 连衣裙 / 帽子…）、`sourceText`（bwiki 原表获取途径原文）、`limited`（限时）、`activity`（活动名）、`relatedNeighbors`（相关友邻）、`setName`（所属套装名）、`components`（仅套装：组件名称列表）。
- 服饰类型上**没有** `colorId` / `setColor` 之类的入口，颜色/材质不可动态修改。
- 槽位：`ClothingSlot = GarmentSlot | \`accessory:${AccessorySlot}\``，共 11 个：6 个服装槽 + 5 个饰品子槽（头 / 面 / 耳 / 背 / 手持；bwiki 里手套归手持）。`CLOTHING_SLOT_ORDER` 固定了槽位输出顺序（top → bottom → onepiece → suit → socks → shoes → accessory:head → face → ear → back → held）；`CLOTHING_SLOT_LABEL` 是槽位 → 中文标签（头饰 / 面饰 / 耳饰 / 背饰 / 手持…），搭配面板与展示卡共用。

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
| `WardrobeFilters` | 筛选条件：`{ categories; styles; sources; sizes }`，全都是多选数组 |
| `FilterValueMap` / `FilterDimension` | 维度 → 可选值类型 的映射，供泛型 `toggleFilterValue` 使用 |
| `MakeupChoice` / `OutfitSnapshot` | `{ itemId, colorId }`；快照 `{ clothing: string[]; hair: MakeupChoice \| null; brow: MakeupChoice \| null; eye: MakeupChoice \| null }` |
| `*_LABEL` 常量 | 英文枚举码 → 中文展示名（如 `STYLE_LABEL`、`ACCESSORY_SLOT_LABEL`、`CLOTHING_SLOT_LABEL`、`HAIR_COLOR_FAMILY_LABEL`…），界面只通过映射表显示中文 |
| `MAKEUP_KINDS` / `CLOTHING_SLOT_ORDER` | 遍历用的固定顺序常量 |

> 设计取舍：存储与分享码里一律用**英文枚举码**，中文只作为展示层映射，避免文案调整破坏数据/分享码兼容性。

## 二、数据：bwiki 导入（`src/data/wardrobe.json`）与 V1 Mock（`src/mock/data.json`）

### 真实数据（store 默认加载）

- 生成脚本：`npm run data:fetch`（`scripts/fetch-wiki.mjs`）抓取星布谷地 bwiki 的「服饰筛选」与「服饰套装」两个列表页存入 `.cache/wiki/`（已被 git 忽略；抓取时校验页面大小与标记，遇到 WAF 拦截不会覆盖旧缓存，`-- --force` 可强制重抓），再 `npm run data:build`（`scripts/build-data.mjs`）解析成 `src/data/wardrobe.json`。网络访问 bwiki 需要代理时：`$env:HTTPS_PROXY='http://127.0.0.1:7897'; $env:NODE_USE_ENV_PROXY='1'; npm run data:fetch`。
- 规模：**730 条 = 服饰 670 + 妆发 60**。服饰：套装 37 / 连体衣 53 / 上装 135 / 下装 103 / 袜子 58 / 鞋子 79 / 饰品 205；饰品按槽位：头饰 112 / 面饰 33 / 耳饰 9 / 背饰 15 / 手持 36；妆发：头发 29 / 眉毛 8 / 眼睛 23。抓到的「服饰筛选」表 708 行中 15 条「工具」被跳过；表上另有 17 条「未收录」的服饰（如活动预览）不予入库；与「服饰套装」页匹配到套组的服饰 171 件。
- 字段：每条都有 `id`、`name`、`image`（bwiki patchwiki 缩略图 URL：非套装 192px，套装页只生成 220px 规格）、`rarity`、`source`（归类后的枚举）+ `sourceText`（原文）、`limited`、`activity`、`relatedNeighbors`；服饰另有 `colors` / `materials` / `styles` / `availableSizes`（447 件未标注尺码 → `[]`；仅「冬日雪宴鞋」未标注材质 → `[]`）、`subCategory`、`setName`；套装另有 `components`（组件名称列表，可展示所属套组）；妆发由 `availableColorIds` 指向占位色盘。
- ID 规则（按各品类在 bwiki 页面里的出现顺序编号）：`suit-001…037`、`onepiece-001…053`、`top-001…135`、`bottom-001…103`、`socks-001…058`、`shoes-001…079`、`acc-head-001…112`、`acc-face-001…033`、`acc-ear-001…009`、`acc-back-001…015`、`acc-held-001…036`、`hair-001…029`、`brow-001…008`、`eye-001…023`。例：`onepiece-001` 一筒空竹服、`top-001` 一起出发上衣、`acc-head-012` 千禧果帽子、`hair-004` 云摇晴空双马尾。
- 输出顺序：`clothing` 按大类（套装 → 连体衣 → 上装 → 下装 → 袜子 → 鞋子 → 头饰 → 面饰 → 耳饰 → 背饰 → 手持）轮流取一件交错排列，首屏 48 张卡各品类都有；各品类内保持 bwiki 原顺序。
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
| `filters` | `WardrobeFilters` | 当前筛选条件（四个维度多选数组） |
| `keyword` | `string` | 服饰搜索关键字（名称或编号，忽略大小写包含匹配） |
| `selectedClothing` | `Record<ClothingSlot, string \| null>` | 每个槽位当前选中的服饰 ID |
| `makeupSelection` | `Record<MakeupKind, MakeupChoice \| null>` | 头发/眉毛/眼睛各自的 `{ itemId, colorId }` |

### Getters（常用）

| Getter | 说明 |
| --- | --- |
| `allClothing` / `clothingIndex` | 全部服饰（只读数组）/ `Map<id, ClothingItem>` |
| `palette` / `hairItems` / `browItems` / `eyeItems` / `allMakeupItems` | 色盘与妆发列表 |
| `isLoading` / `isReady` | 加载状态派生 |
| `filteredClothing` | 应用 `filters` **与 `keyword`** 后的服饰网格数据源 |
| `hasActiveFilters` | 是否存在任何激活的筛选条件或非空关键字 |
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
| `resetFilters()` | 清空全部筛选项**与关键字**。 |
| `selectClothing(id)` | 选中一件服饰：ID 不存在抛错；先清掉互斥槽位（见下），再写入该服饰所在槽位。 |
| `toggleClothing(id)` | 同槽位已选中同一件则取消，否则等同 `selectClothing(id)`。 |
| `clearClothingSlot(slot)` | 只清空某个槽位。 |
| `clearOutfit()` | 清空全部服饰与妆发选择（不动筛选条件），并移除 localStorage 存档。 |
| `selectMakeup(kind, itemId)` | 选中某系统的妆发物品；ID 不存在或不属于该系统抛错；颜色自动落到「该物品可用颜色中、在系统色盘里排最前」的一个作为默认色。 |
| `toggleMakeup(kind, itemId)` | 同系统已选中同一件则取消（置 `null`），否则 `selectMakeup`。 |
| `setMakeupColor(kind, colorId)` | 只切换**颜色**，不换物品。未选中该系统的妆发、颜色不在色盘、或物品 `availableColorIds` 不含该色，都会抛出带中文说明的 `Error` 且保持原选择不变。 |
| `generateShareCode()` | 返回 `encodeShareCode(outfitSnapshot)` 生成的分享码字符串（见下）。 |
| `applySnapshot(snapshot)` | **严格**导入一份搭配快照并整体替换当前选择：校验 ID 是否存在、槽位是否冲突、妆发颜色是否被该物品支持；任何一项不合法则抛 `Error("无法导入这套搭配：…")` 且不改动当前搭配 / 存档。成功后写入存档。首页导入搭配码走这条路径。 |

### 选择与筛选规则

- **同一槽位单选**：新物品直接替换旧物品。
- **上下装互斥**：选 `top`/`bottom` 会清掉 `onepiece` 与 `suit`；选 `onepiece` 或 `suit` 会清掉 `top`、`bottom` 以及另一件连体/套装。袜子、鞋子不受影响。
- **饰品分 5 个子槽**：头 / 面 / 耳 / 背 / 手持各自独立，可同时佩戴，同一子槽内仍单选。
- **妆发三系统独立**：头发、眉毛、眼睛各选一件；每系统内同时只能选一件，换物品时颜色重置为新物品的默认色。只有妆发能换色，且只能换到固定色盘中的颜色。
- **筛选是“同维度 OR、跨维度 AND”**：如同时勾「甜美」「酷感」→ 命中任一风格即可；再叠加尺码 M → 还必须支持 M。空数组维度不设限制。
- **尺码**：物品的 `availableSizes` 与所选尺码集合有交集即命中（勾了多个尺码时任一命中即可）。
- **搭配持久化**：当前搭配（已选服饰 ID + 妆发 `{itemId, colorId}`）自动写入 `localStorage` 的 `xgyc.wardrobe.outfit.v1`；下次打开自动恢复。筛选条件、搜索关键字与主题不写入这份存档（主题单独存在 `xgyc.theme`）。
- **存档容错**：存档损坏 / 版本不认识 / 形状不对时忽略；物品已不存在、颜色不再被支持、槽位冲突的旧存档会被**宽容裁剪**后回写。`localStorage` 不可用或写入抛错时不影响当前会话的选择。
- **清空与「继续」的边界**：清空搭配只移除搭配存档，不影响筛选、主题与图鉴条件；首页的「继续搭配 · 已选 N 件」由当前选择派生，刷新后仍成立。

## 分享码（V1 自定义占位协议）

`generateShareCode` 目前是 `encodeShareCode(outfitSnapshot)` 的薄封装，编解码在 `src/lib/shareCode.ts`：

```
XGYG1.<base64url(JSON 载荷，无填充)>.<FNV-1a 32 位校验，8 位小写十六进制>
```

- 载荷字段：`{ v: 1, c: string[], h: [itemId, colorId] | null, b: ... | null, e: ... | null }`（服饰 ID 列表 + 三系统妆发选择）。
- 校验值是对 base64url 数据段文本计算的 FNV-1a（UTF-8 字节），不是对 JSON 原文。
- `decodeShareCode(code)` 返回 `OutfitSnapshot`；失败抛 `ShareCodeError`，`code` 区分 `INVALID_FORMAT` / `UNSUPPORTED_VERSION` / `CHECKSUM_MISMATCH` / `INVALID_PAYLOAD`（格式、版本、校验和、载荷结构/取值非法）。
- 编解码是确定性的：同一组合无论点击顺序如何，得到同一个分享码；`decodeShareCode` 只做协议层校验，导入时再由 `store.applySnapshot` 对照当前数据做严格校验（物品 / 颜色 / 槽位），所以不依赖旧数据或伪造的码不会破坏当前搭配。
- ⚠️ **这不是《星布谷地》游戏内真实星穹码 / 跳转链接格式**，只是 V1 本地闭环的占位实现。接入官方方案时替换 `encodeShareCode` / `decodeShareCode`（或 `generateShareCode` 内部实现）即可，store 的其余部分与界面不受影响。

## 界面（V1.4）

路由使用 **hash 模式**（`createWebHashHistory`），静态托管无需服务端重写规则：`/#/` 首页、`/#/wardrobe` 搭配工作区、`/#/wiki` 图鉴查询、`/#/wiki/:id` 图鉴详情、`/#/display` 试衣间（示例展示：`/#/display?demo=1`）。内页顶栏导航为「搭配 / 图鉴 / 展示」三项。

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

### 首页（`/`）

一张「品牌海报」：星谷的窗（随主题切换晨光 / 星夜的内联 SVG 插画）→ 字标「星谷衣橱」→ 副标「星布谷地 · 玩家搭配手帐」→ 钩子「今天，想穿成什么样子？」→ 两个等宽大按钮（**开始搭配 / 继续搭配** · 已选 N 件、**图鉴查询**）→ 导入搭配码胶囊输入框 → 收录数量 → 一行声明。

- 收录数量由衣橱数据动态计算：`已收录 N 件服饰`（只数 `allClothing`，当前真实数据为 670 件）；加载中显示「正在清点衣橱…」，失败显示「重新加载」。
- 首页不写「无需登录」等字样。
- 输入搭配码点「导入」：先 `decodeShareCode` 解码，再 `store.applySnapshot` 严格校验并整体替换当前搭配，成功后跳转工作区并提示；失败只在输入框下方显示原因（格式 / 校验值 / 物品不存在 / 颜色不支持…），不改动现有搭配。
- 右上角有晨光 / 星夜主题切换开关。

### 搭配工作区（`/wardrobe`）

- **页面头**：eyebrow「WARDROBE」、标题「搭配工作区」、说明 + 搜索框（名称或 ID）。
- **桌面（≥1100px）三栏**：左筛选卡片；中结果区（结果计数、已选筛选 chips、卡片网格、空态）；右「当前搭配」卡片（服饰按 `CLOTHING_SLOT_ORDER` 逐槽列出、已选妆发、固定色盘、生成搭配码、清空搭配）。
- **搭配面板的每一项都是「小图 + 文字」**：已选服饰槽位行 = 部位名 + `ItemThumb` 小图（34px）+ 服饰名称 + 取下按钮；未选槽位 = 部位名 + 虚线占位小图（同形状的 `ItemGlyph`）+「未选」；妆发物品改成整行物品卡 = `ItemThumb` 小图（46px）+ 名称 + 选中圆标，再点一次取消；固定色盘、生成与清空操作不变。手机端「当前搭配」抽屉复用同一组件。
- **筛选**：品类 / 风格 / 获取途径 / 友邻尺码四组多选（与 store 规则一致：同组 OR、跨组 AND），已选条件上方有可一键移除的 chips，可「重置全部」。
- **手机 / 平板（<1100px）**：筛选收进「筛选服饰」底部抽屉；右侧搭配面板改为固定在底部的「我的搭配」操作条，点开「当前搭配」抽屉，里面同样是服饰槽位 + 妆发换色 + 生成 / 清空。
- **妆发颜色**：只有选中妆发后才出现固定色盘；当前物品不支持的色号置灰禁用；换物品时颜色重置为新物品的默认色。
- **生成搭配码**：弹出对话框展示 `XGYG1` 占位码，可一键复制（`copyText`：Clipboard API，失败时退回 `execCommand`；都失败会提示手动长按复制），并明确说明「并非游戏内官方星空码」；复制按钮下方新增**「去试衣间看看」**入口，点了直接跳到 `/display`（同一套搭配在试衣间里带影像显示，还可以继续换装）。
- **清空搭配**：先弹确认框（取消 / 确认清空），确认后清空全部服饰与妆发、移除存档并提示，不影响筛选、搜索、主题与图鉴。
- 空搭配时「生成搭配码」与「清空搭配」置灰；加载中 / 加载失败（带重新加载按钮）都有对应状态页；网格无结果时为空态并给「清空筛选条件」。

### 试衣间（`/display`，顶栏「展示」）

- 定位：工作区负责「挑」，试衣间（展示页）负责「穿」——在 `/wardrobe` 一件件选好的搭配会穿戴在这里；这一页本身也能随时看、随时换：舞台在变，衣橱就在旁边，点一件立刻上身，刷新后仍保留。页面同时预留了 **2D 图片拼搭 / 3D 建模展示** 两种展示方式。
- 页头：eyebrow「DRESSING ROOM」、标题「试衣间」、说明「在搭配工作区选好的一整套会穿戴在这里；想换哪件，就在衣橱里点一件，台上立刻更新。」；右侧按钮：**返回搭配工作区**、**复制搭配码**（复制当前搭配的 `XGYG1` 占位码，成功提示并把按钮字改成「已复制」2 秒，空搭配时置灰）；示例模式下多一个「看我的搭配」回到真实搭配。
- 布局：桌面（≥1100px）两栏——左边舞台卡（约 860px），右边 **344px 衣橱栏**（sticky、内部可滚动，舞台滚动时衣橱一直在）；平板 / 手机（<1100px）单列——舞台在上，衣橱整张卡片排在下面；390 与 360 宽无横向溢出。
- 舞台卡（`article.poster`，aria-label「试衣台」）：卡头左侧 `TODAY'S OUTFIT` / 「今天，这样穿。」/ 已选服饰的风格标签（去重）；右侧是衣帽间印章（晨光衣帽间 / 星夜衣橱；示例模式显示「示例搭配」）与 **展示方式切换**：`2D 拼搭`（当前可用，`aria-pressed="true"`）、`3D 建模`（禁用，带「即将开放」小标与 title，说明这是规划中的建模展示位）。
- 2D 舞台（`.poster__stage`）：圆角渐变底 + 中央虚线拱窗 + 顶部和纸胶带 + 四角星；每件已选单品是一张「拍立得」小卡——`ItemThumb` 方形图（有 `image` 显示 bwiki 真图，缺省或失败用 `ItemGlyph` 占位插画）+ 左上角部位/类别胶囊 + 下方名称（妆发再带色点与色名）。顺序：头发 → 眉毛 → 眼睛 → 头饰 → 面饰 → 耳饰 → 上装 → 下装 → 连体衣 → 套装 → 袜子 → 鞋子 → 背饰 → 手持；上装/下装/连体衣/套装最大，头发与饰品次之，眉眼袜鞋最小；≤3 件时 `is-sparse` 再放大一档。
- **台上与衣橱联动**：台上的每张单品卡都是按钮（aria-label「换一件：部位 名称」）。点一下 → 衣橱跳到对应部位并高亮该候选；当前正在编辑的部位在台上有一圈主色描边（`is-active`）。点衣橱里一件候选 → 立刻换上（`toggleClothing` / `toggleMakeup`，写入 localStorage）；再点一次已穿着的候选 → 取下。换上的妆发默认色 / 冲突部位替换都沿用 store 规则，工作区与这里读的是同一份状态。
- **衣橱栏（`WardrobeRail.vue`）**：标题「衣橱 / 点一件换上，台上的你会立刻更新」。两级导航：`服饰` / `妆发` 两组 → 部位 chips（服饰 11 个槽位按 `CLOTHING_SLOT_ORDER`，妆发 头发 / 眉毛 / 眼睛；当前穿着该部位的 chip 带小圆点）。下方是当前部位的候选清单：每条 = `ItemThumb` 46px + 名称 + 副信息（服饰是风格标签，如「甜美 · 优雅」；妆发是「可选 N 种固定颜色」）+ 勾选圆标（已穿着高亮）。空部位显示「这个部位还没有可选的单品，等数据补全后会出现在这里。」。妆发已选物品时在清单下方出现「换色 · 头发」固定色盘：只亮起当前物品支持的颜色，不支持的置灰禁用，点一下 `setMakeupColor` 立即换色；服饰没有色盘（颜色 / 材质由游戏固定）。底部提示「妆发颜色可从固定色盘里换；服饰的颜色、材质由游戏固定。」。
- **手机端「回台上看看」**：窄屏时点台上单品会平滑滚到衣橱并定位部位；在衣橱里换完 / 换色后，底部浮出主色胶囊「↑ 回台上看看」（5 秒后自动消失，再次操作会重新计时），点一下平滑滚回舞台。悬浮胶囊位于底部安全区之上。
- 舞台卡其余部分：加载中 spinner +「正在整理你的衣橱…」；失败显示错误 + 重新加载；空搭配显示「这件还没开始搭」+ 说明 +「去搭配工作区」「看看示例效果」，同时右侧衣橱仍可直接点选（点第一件，台上立刻出现它）。非空时有「妆发配色」区（色点 + 色名 + 头发/眉毛/眼睛）与页脚（「搭配码」、`N 件服饰 · M 项妆发`、可换行的代码框、占位码声明，文案同前：「星谷衣橱 · 玩家自制非官方工具 ｜ 搭配码为演示占位，仅在本工具内还原」）。
- **示例模式**：`/#/display?demo=1`（空态里的「看看示例效果」也指向它）使用内置示例快照（`src/lib/demoLook.ts`：千禧果上衣 + 千禧果帽子 + 云摇晴空双马尾 · 樱粉）展示完整舞台，印章为「示例搭配」；衣橱里的「已穿着 / 当前发色」也按示例显示（上装与头饰已穿着、头发当前色樱粉），台上台下勾选一致。在衣橱里第一次动手就会退出示例：如果你还没有自己的搭配，衣橱先把示例整套落成真实搭配再执行这次换上 / 取下 / 换色——例如在示例里换另一件上装，只会把上装换掉，帽子和双马尾会保留下来；换一个发色同理，整套示例保留、只变颜色。此后就是你的真实搭配（写入 localStorage，提示「已退出示例，现在可以按自己的喜好继续换装」）。如果本地本来就有自己的搭配，示例不会覆盖它，点衣橱会直接退出示例、改你自己那套。示例码 `DEMO_CODE` 仅用于示例模式下的复制按钮。
- 入口：顶栏「展示」、分享码弹窗「去试衣间看看」、空态「看看示例效果」；直接刷新 `/#/display` 时会自己拉一次数据并还原 localStorage 里的搭配。
- **为 2D 拼搭 / 3D 建模预留**：`src/lib/lookStage.ts` 定义 `LookSlotKey`（服饰槽位 ∪ 妆发类别）、`isMakeupKey()` 与 `LOOK_LAYER_Z`（从小到大叠放：背饰 10 → 袜 14 → 鞋 16 → 下装 20 → 上装 22 → 连体衣 24 → 套装 26 → 眼睛 40 → 眉毛 42 → 头发 44 → 面饰 48 → 耳饰 49 → 头饰 50 → 手持 56；头发目前占一层整头，拿到后发 / 前发分层素材后可再拆）。等 2D 部件图到位后，舞台按部位的 `item.image` + `LOOK_LAYER_Z` 叠进同一坐标系即可上身；之后把舞台区域换成 3D 渲染器并启用「3D 建模」切换，衣橱、store 与分享码都不需要改。当前阶段舞台上是真实物品图（bwiki 缩略图）按「拍立得拼贴」摆放，还没按部位叠成纸娃娃，也不是 3D 模型。

### 图鉴（`/wiki`、`/wiki/:id`）

- 图鉴是**只读查询**，不改动当前搭配；搜索与筛选状态放在独立的 `useWikiStore` 中，不污染工作区的筛选条件。
- 入口 tab：**全部 / 服饰 / 妆发**（带数量）。全部与服饰入口可叠加服饰的六维筛选（品类 / 风格 / 材质 / 颜色 / 获取途径 / 友邻尺码）；妆发入口只按关键词查找，且不受服饰维度筛选影响；在「全部」入口下只要选了任一服饰维度，妆发条目就不出现在结果里（并有提示说明）。
- 搜索框同时匹配服饰与妆发的名称 / 编号（如 `top-001`）；筛选条件以可移除的 chips 展示，支持「重置全部」；空结果有空态。
- 卡片（`ItemTile`）展示部位 / 类别胶囊、真实物品图（bwiki 缩略图，失败回退内联 SVG 图标）、名称、风格标签、固定颜色（多色时显示「主色 +N」，完整色名在 title 里）与尺码（未标注尺码的服饰不显示 S/M/L 小方块），妆发展示「可换色」徽标与可选色点；点整张卡片进入详情。首屏只渲染 48 条，底部「加载更多」每次追加 48 条（筛选或搜索变化时回到 48）。
- 详情页：面包屑 + 返回；左侧 tint 插画底 + 真实物品大图（失败回退占位字形），右侧名称 / 编号 / 说明与字段表——服饰：部位、细分类别（如 连体裤）、固定颜色、固定材质（未标注显示「未标注」）、风格标签、套装组件（仅套装）、友邻尺码（`S、M 码可穿 · L 码不可穿` 或「暂未标注尺码」）、稀有度（★）、获取途径原文、活动、相关友邻、所属套装（可点进套装详情）；妆发：类别、可选颜色 + 固定色盘色号卡（发色带色系）、稀有度、获取途径、活动、相关友邻；「用它去搭配 / 已带入搭配 · 去工作区」按钮会把物品带入当前搭配并跳转工作区（带入妆发时如果已经是同一件，不会重置用户挑好的颜色；带入服饰只替换冲突部位）；底部有上一件 / 下一件；找不到条目有兜底页。
- 说明文案强调：服饰颜色 / 材质是固定词条；妆发颜色来自固定色盘，不是连续调色盘。

### 主题与视觉

- **晨光（day）/ 星夜（night）** 两套语义化设计令牌（`src/styles/global.css`），通过 `<html data-theme>` 切换；默认跟随系统 `prefers-color-scheme`，用户手动切换后存 `localStorage` 的 `xgyc.theme`（`index.html` 里有首屏前内联脚本防止闪屏）。
- 首页插画（`WindowScene.vue`）是纯内联 SVG：晨光模式是太阳、云、晾衣绳与粉上衣 / 奶油裙；星夜模式是月亮、星星与同一扇窗。
- 没有引入 UI 组件库或字体包；界面图标为内联 SVG（`ItemGlyph` 等），物品图来自 bwiki/patchwiki 外链（失败回退内联 SVG 占位）。视觉风格是奶油手帐：暖奶油底 + 陶土粉 / 蜜黄 / 灰蓝 / 灰绿的风格 tint。
- 模态框（`ModalDialog`）支持 `role="dialog"`、Esc 关闭、点击遮罩关闭、焦点圈闭（Tab / Shift+Tab）、关闭后焦点归还、打开时锁定页面滚动；Toast（`ToastHost`）用于复制成功、带入搭配、导入还原、清空完成等轻提示。

### 无障碍与响应式

- 语义化标签：`main` / `nav` / `aside` / `section` / `h1~h3` / `role="group"` / `aria-label`；可点选项都是 `<button>` 并带 `aria-pressed`；输入框有 label；错误提示 `role="alert"`；图标 `aria-hidden`。
- 桌面 1440 与手机 390 宽度实测均无横向溢出（`scrollWidth === clientWidth`）。
- 在 `prefers-reduced-motion` 下关闭过渡与动画（全局样式处理）。

## 测试与验证

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过（`vue-tsc --noEmit` 无输出） |
| `npm run test` | 5 个测试文件，**91 个用例全部通过**（`wardrobe.spec.ts` 48 + `interfaceState.spec.ts` 20 + `itemVisuals.spec.ts` 11 + `lookStage.spec.ts` 6 + `wikiData.spec.ts` 6） |
| `npm run build` | 通过；首页 / 工作区 / 图鉴 / 详情 / 试衣间按路由代码分割，`wardrobe-*.json` 仍是独立的静态数据文件（约 336 KB / gzip 约 50 KB） |

用例覆盖：

- `wardrobe.spec.ts`（48）：`parseWardrobeData` 正向 / 负向校验（非法 hex、重复 ID、错误 kind、饰品缺 `accessorySlot`、引用不存在的颜色等）；`loadWardrobe` 的状态流转、并发竞态、失败清空与重载后剔除失效选择；筛选的各维度 OR / 跨维度 AND / 尺码 / 空条件 / 重置；槽位互斥、饰品子槽、输出顺序；妆发默认色、换色校验、非法输入不改状态；分享码的空搭配 / 完整往返 / 确定性 / 篡改检测 / 版本与载荷负向用例。
- `interfaceState.spec.ts`（20）：`localStorage` 存档写入 / 还原 / 清空、无 `window` 静默降级、存储写入抛错不影响会话、损坏存档忽略、旧存档宽容裁剪并回写；`applySnapshot` 严格导入的合法替换、空快照、幽灵物品、不支持的颜色、同槽位冲突、未加载时拒绝，失败不改动现有搭配或存档；`setKeyword` 匹配规则与 `hasActiveFilters`；`hasAnySelection`；图鉴 store 的入口 tab、妆发入口忽略服饰筛选、六维筛选叠加、关键字与重置。
- `itemVisuals.spec.ts`（11）：`glyphKindForItem`（普通服饰直取 category、饰品拆到 `accessory:head`、妆发按 kind）；`tintForItem`（服饰取首个风格对应 tint、头发 clay / 眉毛 honey / 眼睛 violet、带 image 的服饰仍能取占位形状与底色）；`parseWardrobeData` 的可选 `image`（缺省不产生该键、服饰与妆发都能带 image 且原样保留、空字符串 / 数字 / null 报带路径的错误、妆发 image 错误带 makeups 路径）；展示卡依赖的 store 快照字段（`selectedClothingItems` 名称、`selectedHair`、`selectedHairColor` 的名称与色值、`generateShareCode()` 前缀）。
- `lookStage.spec.ts`（6）：`LOOK_LAYER_Z` 恰好覆盖 11 个服饰槽位 + 3 个妆发类别、z 值唯一且为正数、完整升序链（背饰 → 袜 → 鞋 → 下装 → 上装 → 连体衣 → 套装 → 眼 → 眉 → 头发 → 面饰 → 耳饰 → 头饰 → 手持）、袜在鞋下 / 鞋在裤脚之下 / 上装盖住下装、头发压住眉眼且面饰 / 耳饰 / 头饰再压在头发之上；`isMakeupKey` 只认 hair / brow / eye，并在混合列表里能收窄出妆发键。
- `wikiData.spec.ts`（6）：用真实的 `src/data/wardrobe.json` 校验 `parseWardrobeData` 通过、服饰 670 / 妆发 60（头发 29、眉毛 8、眼睛 23）与各服饰大类数量、饰品五个槽位与 11 个槽位都有条目、套装 37 件都有组件且不带尺码、`onepiece-001` 一筒空竹服的全部字段（连体裤 / 绿色 / 橡胶 / 趣味 / 络米电视购 / ★★★ / 所属套装 一筒空竹）、`shoes-006` 冬日雪宴鞋无材质；妆发条目都带足色号；所有 ID 唯一且符合编号格式、图片为 192px（套装 220px）patchwiki 地址、限时/活动/友邻字段解析正确、**首屏 48 张按大类轮流混排**（前 11 件覆盖 11 个槽位，不会一整屏都是套装）。

此外在真实 Chrome（Playwright 驱动、headless）里做过一轮冒烟验证（1440×1000 桌面与 390×844 手机、日间 / 夜间）：首页收录数量显示、开始搭配、选服饰并换发色、生成 / 复制搭配码（剪贴板内容与展示一致）、清空确认取消 / 确认、刷新后搭配仍在、首页导入还原、非法码内联报错、图鉴搜索 / 筛选 / 详情 / 带入搭配、手机端筛选抽屉 / 搭配抽屉 / 分享码弹窗；控制台无报错，页面无横向溢出。

V1.2 新增的截图验收（`.research/visual2.mjs`）：`/#/display` 在 1440×1000、390×844、360×760 三种宽度与日 / 夜 / 空搭配状态下均无控制台报错、`scrollWidth === clientWidth`；搭配面板的桌面侧栏与手机抽屉里能清楚看到「部位名 + 小图 + 服饰名 / 未选」以及妆发物品卡（小图 + 名称 + 选中圆标）。

> 说明：下面 V1.3 段是当时基于旧 Mock 词表与 ID 的历史验收记录（旧枚举如甜美 / 优雅 / 酷感、旧示例物品与「手饰」槽位都已按 bwiki 词表替换），脚本 `.research/room.mjs` 仅供追溯，不再对应当前数据。

V1.3 试衣间验收（历史，`.research/room.mjs`）：桌面 1440×1000 日 / 夜两态无溢出、无控制台报错；默认衣橱落在「上装 · 2 件可选」，点台上「换一件：头饰 星屑贝雷帽」→ 衣橱跳到头饰且候选标为已穿着 → 点「取下：星屑贝雷帽」从台上消失 → 在衣橱点「换上：暮色工装马甲」→ 台上的奶油泡泡袖衬衫被替换、localStorage 存档 `clothing` 变为 `['top-002']` → 切「妆发」自动落到已穿着的头发、7 个发色里 3 个不支持置灰 → 点「雾蓝」换色并写回存档 `hair-blue` → 眉毛空态显示提示且没有色盘 → 「复制搭配码」剪贴板内容为 `XGYG1…`、按钮变「已复制」；空搭配时标题「这件还没开始搭」、复制禁用，直接从衣橱点一件后舞台出现单品；示例 `?demo=1` 印章「示例搭配」、台上 3 件、出现「看我的搭配」、衣橱里奶油泡泡袖衬衫标为已穿着且头发当前色樱粉——在示例里点「雾蓝」→ 整套示例保留、发色变雾蓝并退出示例（印章回「晨光衣帽间」、示例链接消失、存档写入 `top-001 + accessory-001 + hair-blue`），随后换上「暮色工装马甲」只把上装换成 `top-002`；另开一次空存档示例直接点「换上：暮色工装马甲」→ 台上保留双马尾 + 星屑贝雷帽 + 暮色工装马甲 3 件并写入存档；手机 390×844 无横向溢出、衣橱位于舞台下方、点台上头饰后滚动到衣橱并定位「头饰」、换装后出现「回台上看看」胶囊且点击滚回舞台并消失、切妆发点「蜜金」舞台色名同步更新；360×760、夜间手机与空态手机三张截图也无溢出、无报错；从 `/wardrobe` 打开分享码弹窗点「去试衣间看看」→ 到达 `/#/display`，台上 3 件 + 衣橱可见。截图存于 `.research/shots/room-*.png`。

V1.4 真实数据验收（`.research/full-data.mjs`，真实 Chrome headless，**40/40 全部通过**，截图在 `.research/shots/full-*.png`）：桌面 1440×900 与手机 390×844 下，搭配工作区显示「全部 670 件服饰」且首屏 48 张都是真实 bwiki 图片（`naturalWidth > 0`，无回退占位）、卡片图 192px 规格；图鉴显示「730 条已收录 · 服饰 670 · 妆发 60」、首屏 48 张真实图；搜索「马甲」命中「暮色工装马甲」，搜索不存在的词显示空态；「筛选条件」里点「浪漫」后 chip 为「风格：浪漫」、计数「找到 133 条」、首屏仍 48 张；点开详情 `onepiece-001` 一筒空竹服：大图、部位 连体衣、细分类别 连体裤、固定颜色 绿色、固定材质 橡胶、风格 趣味、友邻尺码 暂未标注尺码、稀有度 ★★★、获取途径 络米电视购、所属套装 一筒空竹（链接可进套装详情）；套装 `suit-001` 大图（220px 规格）真实加载并列出组件；妆发 `hair-004` 云摇晴空双马尾详情大图真实加载、可选颜色「共 7 种」列出 7 个色号卡；移动端三页无横向溢出；全程无 JS 运行时错误、无 `console.error`。另外用 `node .research/safe-persist.mjs` 复测：带 `safe=1` / `safe=landscape` 时顶栏、底部 dock、抽屉、Toast、试衣间页与「回台上看看」胶囊的安全区避让数值仍然生效，`safe=0` 立刻清除，`sessionStorage` 记住预览模式使工作台刷新后不丢。

## 已知限制与后续

- **数据只来自两个列表页**：bwiki「服饰筛选」与「服饰套装」，不抓详情页正文；因此没有物品描述 / 背景故事。页面上标注「未收录」的 17 条（如活动预览）与「工具」15 条未入库（工具不是服饰）。脚本依赖 bwiki 版面结构，站点改版时需更新 `scripts/build-data.mjs` 的选择器。
- **未标注字段**：447 件服饰（含全部 37 套套装与部分早期物品）在 bwiki 没有尺码标签，入库为 `availableSizes: []`，界面显示「暂未标注尺码」且不显示 S/M/L 小方块，也无法按 S/M/L 筛到；「冬日雪宴鞋」的材质为 `[]`，界面显示「未标注」。这些都是源站原样，不是漏抓。
- **妆发色盘仍是 V1 占位**：发色 7 / 眉色 4 / 瞳色 5 三个固定色盘沿用 V1 示例，每件妆发暂时支持所属色盘的全部色号（例如 29 款头发都显示 7 种可选色）。等拿到 bwiki 上每款妆发的真实色号表后，改 `scripts/build-data.mjs` 里的 `availableColorIds` 生成规则即可，store 与界面不用动。
- **图片为 bwiki 外链**：`image` 指向 patchwiki.biligame.com 的缩略图（套装 220px，其余 192px），未下载到仓库；断网 / 对方防盗链 / 改文件名时会回退到 `ItemGlyph` 占位插画。若之后要离线可用或换官方素材，把图片下载到 `public/`、更新 JSON 里的 `image` 路径即可；素材版权归原作与 bwiki 所有，本项目为非官方玩家工具。
- **搭配码仍是占位协议**：`XGYG1` 只能在本工具内往返，不是游戏内官方星空码，也没有真实游戏跳转链接；接入官方协议时替换 `encodeShareCode` / `decodeShareCode` 即可（`OutfitSnapshot` 与物品 ID 不变）。
- **试衣间舞台还不是真正的 2D 叠图或 3D 模型**：现在是按真实物品图做的「拍立得拼贴」，2D 部件图（按身体部位分层、按 `LOOK_LAYER_Z` 叠）与 3D 模型尚未接入，「3D 建模」按钮是禁用占位。接入点：把舞台区域换成按槽位叠图的 `<img>` 层 / 3D 渲染器并启用模式切换——衣橱、store、分享码都不需要改；头发目前按整头一层占位。
- **没有账号与云同步**：当前搭配与主题存在浏览器 `localStorage`，示例预览模式记在 `sessionStorage`；没有登录 / 导出 / 收藏 / 搭配历史 / 多套搭配保存，也没有「保存为图片」导出（后续可基于舞台做 html-to-image / 离屏 canvas）。
- **筛选条件、关键字与图鉴条件不持久化**（刷新后重置）；只有当前搭配、主题与开发预览的 `safe` 模式会被记住。分享码是纯前端可逆编码 + FNV-1a 校验，不是加密，也没有分享后端。
- **静态性能**：670 件服饰与 730 条图鉴记录已做首屏 48 条 + 「加载更多」按钮，图片是外链、没有做预加载 / 缓存策略；自动无限滚动尚未做。
