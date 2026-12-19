# 星谷衣橱 · V1

《星布谷地》玩家的辅助搭配工具：浏览服饰、按多维度筛选、组合搭配、生成可分享的搭配码。
纯前端 SPA，Vue 3（Composition API）+ TypeScript（strict）+ Vite + Pinia + Vue Router，数据驱动，不含任何后端逻辑。

> V1.3：在 V1.2 的四个页面之上，把 `/display` 从静态「搭配展示卡」升级成可交互的**「试衣间」**——左边舞台展示整套穿搭，右边衣橱随时换装（点台上单品跳到对应部位、妆发固定色盘换色、点已穿着的单品可取下、手机端「回台上看看」），并为之后的 **2D 图片拼搭 / 3D 建模展示**预留了模式切换（3D · 即将开放）与图层顺序 `LOOK_LAYER_Z`。核心骨架（类型定义、Mock 数据、Pinia store）与**首页**（星谷的窗 + 导入搭配码 + 动态收录数量）、**搭配工作区**（筛选 / 搜索 / 卡片网格 / 当前搭配 / 分享码 / 清空确认）、**图鉴**（全部 / 服饰 / 妆发入口 + 六维筛选 + 详情 + 带入搭配）保持原有能力；搭配面板与试衣间里的物品都用「小图 + 文字」显示（`ItemThumb`，数据里的 `image` 字段为可选图片地址，缺省时显示占位插画）；支持**晨光 / 星夜**双主题与 **localStorage 搭配持久化**。搭配码仍是 V1 演示占位协议，不是游戏内官方星空码。

## 快速开始

环境要求：Node.js ≥ 20.19（Vite 7 的要求；本机用 Node 24 验证）+ npm。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 启动 Vite 开发服务器（默认 <http://localhost:5173>） |
| `npm run typecheck` | `vue-tsc --noEmit` 全量类型检查（含 `.vue` 模板） |
| `npm run test` | 运行 Vitest 单元测试（3 个文件，79 个用例） |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/` |
| `npm run preview` | 本地预览生产构建 |

## 目录结构

```
星谷衣橱/
├─ index.html                # 挂载点 + 首屏前内联主题脚本（避免闪屏）
├─ vite.config.ts            # Vue 插件 + Vitest 配置（node 环境）+ 关闭小资源内联
├─ tsconfig.json             # strict / noUncheckedIndexedAccess / verbatimModuleSyntax 等
├─ package.json
└─ src/
   ├─ main.ts                # createApp + Pinia + Router 挂载
   ├─ App.vue                # 壳：初始化主题 / 加载衣橱数据 / 路由过渡 / Toast 容器
   ├─ router.ts              # 哈希路由：/ 首页、/wardrobe 工作区、/wiki 图鉴、/wiki/:id 详情、/display 试衣间
   ├─ types.ts               # ★ 核心模块 1：类型定义 + 中文标签映射 + 槽位规则
   ├─ mock/
   │  └─ data.json           # ★ 核心模块 2：Mock 数据（颜色 + 服饰 + 妆发）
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
   │  ├─ demoLook.ts         # 试衣间示例快照 DEMO_SNAPSHOT（奶油泡泡袖衬衫 + 星屑贝雷帽 + 双马尾 · 樱粉）与示例码 DEMO_CODE
   │  ├─ clipboard.ts        # copyText：剪贴板复制（Clipboard API + execCommand 兜底）
   │  └─ appMeta.ts          # 应用名、存储 key 等常量
   ├─ styles/global.css      # 设计令牌（日 / 夜）+ 通用按钮 / 卡片 / 动效
   ├─ __tests__/
   │  ├─ wardrobe.spec.ts    # 48 个核心用例
   │  ├─ interfaceState.spec.ts  # 20 个界面状态用例
   │  ├─ itemVisuals.spec.ts     # 11 个物品小图 / image 字段 / 展示快照用例
   │  └─ lookStage.spec.ts       # 6 个试衣间图层顺序 / 部位判定用例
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
  availableSizes: Size[];          // 可穿友邻尺码：此物品支持的所有 S/M/L（空数组不合法）
  source: AcquisitionChannel;      // 'gelianShop' | 'gacha' | 'event' | 'quest' | 'other'
}
interface AccessoryItem extends ClothingBase {
  category: 'accessory';
  accessorySlot: AccessorySlot;    // 'head' | 'face' | 'hand' | 'back' | 'held'，饰品必须声明
}
interface GarmentItem extends ClothingBase {
  category: GarmentSlot;           // 非饰品分类：'top' | 'bottom' | 'onepiece' | 'suit' | 'socks' | 'shoes'
}
type ClothingItem = AccessoryItem | GarmentItem;   // 可辨识联合，按 category 收窄
```

- 服饰类型上**没有** `colorId` / `setColor` 之类的入口，颜色/材质不可动态修改。
- 槽位：`ClothingSlot = GarmentSlot | \`accessory:${AccessorySlot}\``，共 11 个：6 个服装槽 + 5 个饰品子槽（头/面/手/背/手持）。`CLOTHING_SLOT_ORDER` 固定了槽位输出顺序（top → bottom → onepiece → suit → socks → shoes → accessory:head → face → hand → back → held）；`CLOTHING_SLOT_LABEL` 是槽位 → 中文标签（头饰 / 面饰 / 手饰 / 背饰 / 手持…），搭配面板与展示卡共用。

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

## 二、Mock 数据（`src/mock/data.json`）

一份 JSON 同时承载色盘、服饰、妆发，`schemaVersion: 1`：

- `colors.hair`：7 种发色，覆盖 7 大色系（墨黑 `hair-black`、栗棕、蜜金、绯红、樱粉、雾蓝、星紫）；`colors.brow`：4 种眉色；`colors.eye`：5 种瞳色。
- `clothing`（3 件）：
  - `top-001` 奶油泡泡袖衬衫：上装，白色 / 棉 / 甜美+优雅 / 尺码 S、M / 格连商店；
  - `top-002` 暮色工装马甲：上装，棕色 / 牛仔 / 酷感+复古 / 尺码 M、L / 卡池；
  - `accessory-001` 星屑贝雷帽：饰品，`accessorySlot: "head"`，黑色 / 羊毛 / 甜美+复古 / 全尺码 / 活动。
- `makeup.hair`：`hair-001` 微卷双马尾，可在 4 个发色间切换（栗棕 / 蜜金 / 樱粉 / 雾蓝）；`brow`、`eye` 留空（类型允许空数组）。
- `image`（可选字段）：服饰与妆发都可以填一个图片地址。当前 Mock 没有填，所以界面统一显示按风格 / 妆发系统着色的 `ItemGlyph` 占位小图；把官方图片 URL 填进 `image` 后，物品小图、搭配面板与展示卡会直接显示真实图片，图片加载失败时自动回退到占位插画。

加载方式：store 默认 loader 用 `import wardrobeDataUrl from '../mock/data.json?url'` 取到资源地址，再 `fetch` 异步拉取，**不会把 JSON 直接打进业务代码**。`vite.config.ts` 中设置了 `build.assetsInlineLimit: 0`，保证生产构建也会把 `data.json` 作为独立的静态 JSON 输出（`dist/assets/data-*.json`），而不是内联成 data URL。开发态访问 `/src/mock/data.json`，生产态访问 `/assets/data-*.json`。

数据在进入 store 前会经过 `parseWardrobeData(raw)` 做运行时校验（`src/lib/wardrobeData.ts`）：schema 版本、色盘 hex 格式与色系、ID 全局唯一、分类/槽位/标签枚举、饰品必须且只能带 `accessorySlot`、妆发 `kind` 与分组一致、`availableColorIds` 非空且都存在于对应色盘、可选 `image` 若提供则必须是非空字符串等。校验失败抛出 `Error("服饰数据格式不正确：<字段路径> …")`，由 store 的 `loadWardrobe` 捕获后写入 `error`。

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
| `loadWardrobe(loader = defaultLoader): Promise<void>` | 加载并校验数据。`loader` 可注入（默认用 `fetch` 取 `src/mock/data.json`）；内置请求序号防竞态，后发请求的结果覆盖先发请求，过期请求的错误被忽略。**失败不向外抛出**，而是置 `status='error'`、写 `error` 并清空当前数据/所选搭配/筛选条件。加载期间保留旧数据直到新数据就绪。成功后调用 `reconcileSelections()`，把数据里已不存在的已选项剔除（例如热更新数据后）。 |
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
- **饰品分 5 个子槽**：头 / 面 / 手 / 背 / 手持各自独立，可同时佩戴，同一子槽内仍单选。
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

## 界面（V1.3）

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

- 收录数量由衣橱数据动态计算：`已收录 N 件服饰`（只数 `allClothing`，Mock 数据是 3 件）；加载中显示「正在清点衣橱…」，失败显示「重新加载」。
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
- 2D 舞台（`.poster__stage`）：圆角渐变底 + 中央虚线拱窗 + 顶部和纸胶带 + 四角星；每件已选单品是一张「拍立得」小卡——`ItemThumb` 方形图（有 `image` 显示真图，缺省用 `ItemGlyph` 占位插画）+ 左上角部位/类别胶囊 + 下方名称（妆发再带色点与色名）。顺序：头发 → 眉毛 → 眼睛 → 头饰 → 面饰 → 上装 → 下装 → 连体衣 → 套装 → 袜子 → 鞋子 → 手饰 → 背饰 → 手持；上装/下装/连体衣/套装最大，头发与饰品次之，眉眼袜鞋最小；≤3 件时 `is-sparse` 再放大一档。
- **台上与衣橱联动**：台上的每张单品卡都是按钮（aria-label「换一件：部位 名称」）。点一下 → 衣橱跳到对应部位并高亮该候选；当前正在编辑的部位在台上有一圈主色描边（`is-active`）。点衣橱里一件候选 → 立刻换上（`toggleClothing` / `toggleMakeup`，写入 localStorage）；再点一次已穿着的候选 → 取下。换上的妆发默认色 / 冲突部位替换都沿用 store 规则，工作区与这里读的是同一份状态。
- **衣橱栏（`WardrobeRail.vue`）**：标题「衣橱 / 点一件换上，台上的你会立刻更新」。两级导航：`服饰` / `妆发` 两组 → 部位 chips（服饰 11 个槽位按 `CLOTHING_SLOT_ORDER`，妆发 头发 / 眉毛 / 眼睛；当前穿着该部位的 chip 带小圆点）。下方是当前部位的候选清单：每条 = `ItemThumb` 46px + 名称 + 副信息（服饰是风格标签，如「甜美 · 优雅」；妆发是「可选 N 种固定颜色」）+ 勾选圆标（已穿着高亮）。空部位显示「这个部位还没有可选的单品，等数据补全后会出现在这里。」。妆发已选物品时在清单下方出现「换色 · 头发」固定色盘：只亮起当前物品支持的颜色，不支持的置灰禁用，点一下 `setMakeupColor` 立即换色；服饰没有色盘（颜色 / 材质由游戏固定）。底部提示「妆发颜色可从固定色盘里换；服饰的颜色、材质由游戏固定。」。
- **手机端「回台上看看」**：窄屏时点台上单品会平滑滚到衣橱并定位部位；在衣橱里换完 / 换色后，底部浮出主色胶囊「↑ 回台上看看」（5 秒后自动消失，再次操作会重新计时），点一下平滑滚回舞台。悬浮胶囊位于底部安全区之上。
- 舞台卡其余部分：加载中 spinner +「正在整理你的衣橱…」；失败显示错误 + 重新加载；空搭配显示「这件还没开始搭」+ 说明 +「去搭配工作区」「看看示例效果」，同时右侧衣橱仍可直接点选（点第一件，台上立刻出现它）。非空时有「妆发配色」区（色点 + 色名 + 头发/眉毛/眼睛）与页脚（「搭配码」、`N 件服饰 · M 项妆发`、可换行的代码框、占位码声明，文案同前：「星谷衣橱 · 玩家自制非官方工具 ｜ 搭配码为演示占位，仅在本工具内还原」）。
- **示例模式**：`/#/display?demo=1`（空态里的「看看示例效果」也指向它）使用内置示例快照（`src/lib/demoLook.ts`：奶油泡泡袖衬衫 + 星屑贝雷帽 + 微卷双马尾 · 樱粉）展示完整舞台，印章为「示例搭配」；衣橱里的「已穿着 / 当前发色」也按示例显示（上装与头饰已穿着、头发当前色樱粉），台上台下勾选一致。在衣橱里第一次动手就会退出示例：如果你还没有自己的搭配，衣橱先把示例整套落成真实搭配再执行这次换上 / 取下 / 换色——例如在示例里点「换上：暮色工装马甲」只会把上装换掉，星屑贝雷帽和双马尾会保留下来；点「雾蓝」同理，整套示例保留、发色变为雾蓝。此后就是你的真实搭配（写入 localStorage，提示「已退出示例，现在可以按自己的喜好继续换装」）。如果本地本来就有自己的搭配，示例不会覆盖它，点衣橱会直接退出示例、改你自己那套。示例码 `DEMO_CODE` 仅用于示例模式下的复制按钮。
- 入口：顶栏「展示」、分享码弹窗「去试衣间看看」、空态「看看示例效果」；直接刷新 `/#/display` 时会自己拉一次数据并还原 localStorage 里的搭配。
- **为 2D 拼搭 / 3D 建模预留**：`src/lib/lookStage.ts` 定义 `LookSlotKey`（服饰槽位 ∪ 妆发类别）、`isMakeupKey()` 与 `LOOK_LAYER_Z`（从小到大叠放：背饰 10 → 袜 14 → 鞋 16 → 下装 20 → 上装 22 → 连体衣 24 → 套装 26 → 眼睛 40 → 眉毛 42 → 头发 44 → 面饰 48 → 头饰 50 → 手饰 54 → 手持 56；头发目前占一层整头，拿到后发/前发分层素材后可再拆）。等 2D 部件图到位后，舞台按部位的 `item.image` + `LOOK_LAYER_Z` 叠进同一坐标系即可上身；之后把舞台区域换成 3D 渲染器并启用「3D 建模」切换，衣橱、store 与分享码都不需要改。当前阶段舞台上仍是占位插画按「拍立得拼贴」摆放，不是真正的叠图角色。

### 图鉴（`/wiki`、`/wiki/:id`）

- 图鉴是**只读查询**，不改动当前搭配；搜索与筛选状态放在独立的 `useWikiStore` 中，不污染工作区的筛选条件。
- 入口 tab：**全部 / 服饰 / 妆发**（带数量）。全部与服饰入口可叠加服饰的六维筛选（品类 / 风格 / 材质 / 颜色 / 获取途径 / 友邻尺码）；妆发入口只按关键词查找，且不受服饰维度筛选影响；在「全部」入口下只要选了任一服饰维度，妆发条目就不出现在结果里（并有提示说明）。
- 搜索框同时匹配服饰与妆发的名称 / 编号（如 `top-001`）；筛选条件以可移除的 chips 展示，支持「重置全部」；空结果有空态。
- 卡片（`ItemTile`）展示部位 / 类别胶囊、内联 SVG 图标、名称、风格标签、固定颜色与尺码，妆发展示「可换色」徽标与可选色点；点整张卡片进入详情。
- 详情页：面包屑 + 返回；左侧 tint 插画，右侧名称 / 编号 / 说明与字段表（服饰：部位、固定颜色、固定材质、风格标签、获取途径、友邻尺码可穿 / 不可穿；妆发：类别、可选颜色 + 固定色盘色号卡（发色带色系））；「用它去搭配 / 已带入搭配 · 去工作区」按钮会把物品带入当前搭配并跳转工作区（带入妆发时如果已经是同一件，不会重置用户挑好的颜色；带入服饰只替换冲突部位）；底部有上一件 / 下一件；找不到条目有兜底页。
- 说明文案强调：服饰颜色 / 材质是固定词条；妆发颜色来自固定色盘，不是连续调色盘。

### 主题与视觉

- **晨光（day）/ 星夜（night）** 两套语义化设计令牌（`src/styles/global.css`），通过 `<html data-theme>` 切换；默认跟随系统 `prefers-color-scheme`，用户手动切换后存 `localStorage` 的 `xgyc.theme`（`index.html` 里有首屏前内联脚本防止闪屏）。
- 首页插画（`WindowScene.vue`）是纯内联 SVG：晨光模式是太阳、云、晾衣绳与粉上衣 / 奶油裙；星夜模式是月亮、星星与同一扇窗。
- 没有引入 UI 组件库、字体包或外部图片；图标全部为内联 SVG（`ItemGlyph` 等），风格是奶油手帐：暖奶油底 + 陶土粉 / 蜜黄 / 灰蓝 / 灰绿的风格 tint。
- 模态框（`ModalDialog`）支持 `role="dialog"`、Esc 关闭、点击遮罩关闭、焦点圈闭（Tab / Shift+Tab）、关闭后焦点归还、打开时锁定页面滚动；Toast（`ToastHost`）用于复制成功、带入搭配、导入还原、清空完成等轻提示。

### 无障碍与响应式

- 语义化标签：`main` / `nav` / `aside` / `section` / `h1~h3` / `role="group"` / `aria-label`；可点选项都是 `<button>` 并带 `aria-pressed`；输入框有 label；错误提示 `role="alert"`；图标 `aria-hidden`。
- 桌面 1440 与手机 390 宽度实测均无横向溢出（`scrollWidth === clientWidth`）。
- 在 `prefers-reduced-motion` 下关闭过渡与动画（全局样式处理）。

## 测试与验证

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过（`vue-tsc --noEmit` 无输出） |
| `npm run test` | 4 个测试文件，**85 个用例全部通过**（`wardrobe.spec.ts` 48 + `interfaceState.spec.ts` 20 + `itemVisuals.spec.ts` 11 + `lookStage.spec.ts` 6） |
| `npm run build` | 通过；首页 / 工作区 / 图鉴 / 详情 / 试衣间按路由代码分割，`data-*.json` 仍是独立的静态数据文件 |

用例覆盖：

- `wardrobe.spec.ts`（48）：`parseWardrobeData` 正向 / 负向校验（非法 hex、重复 ID、错误 kind、饰品缺 `accessorySlot`、引用不存在的颜色等）；`loadWardrobe` 的状态流转、并发竞态、失败清空与重载后剔除失效选择；筛选的各维度 OR / 跨维度 AND / 尺码 / 空条件 / 重置；槽位互斥、饰品子槽、输出顺序；妆发默认色、换色校验、非法输入不改状态；分享码的空搭配 / 完整往返 / 确定性 / 篡改检测 / 版本与载荷负向用例。
- `interfaceState.spec.ts`（20）：`localStorage` 存档写入 / 还原 / 清空、无 `window` 静默降级、存储写入抛错不影响会话、损坏存档忽略、旧存档宽容裁剪并回写；`applySnapshot` 严格导入的合法替换、空快照、幽灵物品、不支持的颜色、同槽位冲突、未加载时拒绝，失败不改动现有搭配或存档；`setKeyword` 匹配规则与 `hasActiveFilters`；`hasAnySelection`；图鉴 store 的入口 tab、妆发入口忽略服饰筛选、六维筛选叠加、关键字与重置。
- `itemVisuals.spec.ts`（11）：`glyphKindForItem`（普通服饰直取 category、饰品拆到 `accessory:head`、妆发按 kind）；`tintForItem`（服饰取首个风格对应 tint、头发 clay / 眉毛 honey / 眼睛 violet、带 image 的服饰仍能取占位形状与底色）；`parseWardrobeData` 的可选 `image`（缺省不产生该键、服饰与妆发都能带 image 且原样保留、空字符串 / 数字 / null 报带路径的错误、妆发 image 错误带 makeups 路径）；展示卡依赖的 store 快照字段（`selectedClothingItems` 名称、`selectedHair`、`selectedHairColor` 的名称与色值、`generateShareCode()` 前缀）。
- `lookStage.spec.ts`（6）：`LOOK_LAYER_Z` 恰好覆盖 11 个服饰槽位 + 3 个妆发类别、z 值唯一且为正数、完整升序链（背饰 → 袜 → 鞋 → 下装 → 上装 → 连体衣 → 套装 → 眼 → 眉 → 头发 → 面饰 → 头饰 → 手饰 → 手持）、袜在鞋下 / 鞋在裤脚之下 / 上装盖住下装、头发压住眉眼且面饰头饰再压在头发之上；`isMakeupKey` 只认 hair / brow / eye，并在混合列表里能收窄出妆发键。

此外在真实 Chrome（Playwright 驱动、headless）里做过一轮冒烟验证（1440×1000 桌面与 390×844 手机、日间 / 夜间）：首页收录数量显示、开始搭配、选服饰并换发色、生成 / 复制搭配码（剪贴板内容与展示一致）、清空确认取消 / 确认、刷新后搭配仍在、首页导入还原、非法码内联报错、图鉴搜索 / 筛选 / 详情 / 带入搭配、手机端筛选抽屉 / 搭配抽屉 / 分享码弹窗；控制台无报错，页面无横向溢出。

V1.2 新增的截图验收（`.research/visual2.mjs`）：`/#/display` 在 1440×1000、390×844、360×760 三种宽度与日 / 夜 / 空搭配状态下均无控制台报错、`scrollWidth === clientWidth`；搭配面板的桌面侧栏与手机抽屉里能清楚看到「部位名 + 小图 + 服饰名 / 未选」以及妆发物品卡（小图 + 名称 + 选中圆标）。

V1.3 试衣间验收（`.research/room.mjs`，真实 Chrome headless，全部检查通过）：桌面 1440×1000 日 / 夜两态无溢出、无控制台报错；默认衣橱落在「上装 · 2 件可选」，点台上「换一件：头饰 星屑贝雷帽」→ 衣橱跳到头饰且候选标为已穿着 → 点「取下：星屑贝雷帽」从台上消失 → 在衣橱点「换上：暮色工装马甲」→ 台上的奶油泡泡袖衬衫被替换、localStorage 存档 `clothing` 变为 `['top-002']` → 切「妆发」自动落到已穿着的头发、7 个发色里 3 个不支持置灰 → 点「雾蓝」换色并写回存档 `hair-blue` → 眉毛空态显示提示且没有色盘 → 「复制搭配码」剪贴板内容为 `XGYG1…`、按钮变「已复制」；空搭配时标题「这件还没开始搭」、复制禁用，直接从衣橱点一件后舞台出现单品；示例 `?demo=1` 印章「示例搭配」、台上 3 件、出现「看我的搭配」、衣橱里奶油泡泡袖衬衫标为已穿着且头发当前色樱粉——在示例里点「雾蓝」→ 整套示例保留、发色变雾蓝并退出示例（印章回「晨光衣帽间」、示例链接消失、存档写入 `top-001 + accessory-001 + hair-blue`），随后换上「暮色工装马甲」只把上装换成 `top-002`；另开一次空存档示例直接点「换上：暮色工装马甲」→ 台上保留双马尾 + 星屑贝雷帽 + 暮色工装马甲 3 件并写入存档；手机 390×844 无横向溢出、衣橱位于舞台下方、点台上头饰后滚动到衣橱并定位「头饰」、换装后出现「回台上看看」胶囊且点击滚回舞台并消失、切妆发点「蜜金」舞台色名同步更新；360×760、夜间手机与空态手机三张截图也无溢出、无报错；从 `/wardrobe` 打开分享码弹窗点「去试衣间看看」→ 到达 `/#/display`，台上 3 件 + 衣橱可见。截图存于 `.research/shots/room-*.png`。

## 已知限制与后续

- Mock 只有 4 件物品（2 上装 + 1 饰品 + 1 头发），不是 690 件全量数据；但结构按全量设计，补齐 `src/mock/data.json`（或拆成多个 JSON 后合并传入 `parseWardrobeData`）即可扩展。枚举标签（颜色/材质/风格/获取途径中文名）目前是有限的示例集合，扩充全量数据时需要同步增补 `types.ts` 里的枚举与 `*_LABEL` 映射。
- 分享码是占位协议，不是官方星穹码，也没有做真实游戏跳转链接。
- 收藏 / 关注、搭配历史、更多动效与灵感内容（如今日一搭）等留待后续迭代；当前没有账号体系，也不需要登录。
- 分享码仍是 `XGYG1` 演示占位协议，不能直接用于游戏内；接入官方星空码或跳转链接时替换 `encodeShareCode` / `decodeShareCode` 即可。
- 筛选条件、关键字与图鉴条件不持久化（刷新后重置）；只有当前搭配与主题会被记住。
- 当前 Mock 还没有真实的服饰 / 妆发图片：小图与试衣间舞台上的物品图是按风格 / 妆发系统着色的 `ItemGlyph` 占位插画（放在 `ItemThumb` 的粉彩小方块里）。`image` 字段与渲染链路已就绪，把图片 URL 填进数据即可显示真图；图鉴的卡片与详情目前仍只用分类图标，没有切到 `ItemThumb`。
- 试衣间的 2D 舞台目前是「占位插画拼贴」（拍立得小卡），还不是真正的纸娃娃叠图；2D 部件图与 3D 模型尚未接入，「3D 建模」按钮目前是禁用占位。接入点：给物品填 `image`、按 `LOOK_LAYER_Z` 叠层、把舞台区域替换为 3D 渲染器并启用模式切换——衣橱、store 与分享码无需改动。
- 上一版那张可截图的静态「搭配手帐卡」已让位给交互式试衣间，暂时没有独立入口；「保存为图片 / 导出」也还没做，后续可基于舞台做 html-to-image / 离屏 canvas 导出。
