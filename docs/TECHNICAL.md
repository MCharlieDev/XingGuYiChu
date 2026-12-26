# 技术参考

> 对应软件版本：**v1.3.4**（2026-12-27） · 返回 [README](../README.md) · 使用说明见 [界面与交互指南](./USER-GUIDE.md) · 开发与部署见 [开发与部署](./DEVELOPMENT.md)
>
> **版号提醒**：本文里的「计划书阶段 V1.5–V1.8.2」是前期设计计划书 / 验收的阶段号，**不是软件发行版号**。软件发布版只有 v1.0.0–v1.3.4（当前 **v1.3.4**）；计划书阶段的内容已包含在首个软件版 v1.0.0 中。完整对照见 [版号说明](./VERSIONS.md)。

本文是给维护者 / 想读源码的人的技术说明，包含数据结构、数据导入、Pinia 状态、分享码与拥有码协议、预览层实现。只想了解怎么用请看 [界面与交互指南](./USER-GUIDE.md)。

**本文内容**：一、类型定义 · 二、数据（bwiki 导入与 Mock）· 三、Pinia 状态管理 · 四、分享码 XGYG2 · 五、拥有清单与 XGYG3 · 六、搭配卡预览层。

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
- 槽位：`ClothingSlot = GarmentSlot | \`accessory:${AccessorySlot}\``，共 **11 个**：5 个服装槽（上装 / 下装 / 连体衣 / 袜子 / 鞋子）+ 6 个饰品子槽（头 / 面 / 耳 / 背 / 手 / 手持物）。**计划书阶段 V1.6 起手套从「手持」拆出为「手饰」**（`hand` 18 件：手套；`held` 18 件：伞 / 扇子 / 手杖 / 提灯等手持物），其余饰品归类不变。`CLOTHING_SLOT_ORDER` 固定了槽位输出顺序（top → bottom → onepiece → socks → shoes → accessory:head → face → ear → back → hand → held）；`CLOTHING_SLOT_LABEL` 是槽位 → 中文标签（头饰 / 面饰 / 耳饰 / 背饰 / 手饰 / 手持物），搭配面板与展示卡共用。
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
| `WardrobeFilters` | 筛选条件：`{ styles; sources; sizes }`（部位 / 品类由当前的页签决定，不再是筛选项；妆发不参与），全都是多选数组。`sizes` 仍供图鉴的六维筛选与 store 规则使用；**搭配工作区界面从 计划书阶段 V1.6 起不再展示「友邻尺码」筛选**（工作区只会用到 `styles` / `sources`，另加饰品页签的 `accessoryFilter`） |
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
- 输出顺序：`clothing` 按大类（套装 → 连体衣 → 上装 → 下装 → 袜子 → 鞋子 → 头饰 → 面饰 → 耳饰 → 背饰 → 手饰 → 手持物）轮流取一件交错排列，前 48 条各品类都有（计划书阶段 V1.6 前供首屏 48 张卡混排用，计划书阶段 V1.7 起界面改为虚拟滚动，但数据仍保持这个交错顺序）；各品类内保持 bwiki 原顺序。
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
| `filters` | `WardrobeFilters` | 当前筛选条件（`styles` / `sources` / `sizes` 三个维度多选数组；不再含品类）。搭配工作区界面只用 `styles` 与 `sources`（**计划书阶段 V1.6 起不再展示尺码筛选**）；`sizes` 仍用于图鉴筛选与规则兼容 |
| `keyword` | `string` | 服饰搜索关键字（名称或编号，忽略大小写包含匹配） |
| `categoryTab` | `ClothingTab` | 散件页当前部位页签（默认 `'top'`；属于视图状态，不计入筛选条件、不持久化） |
| `accessoryFilter` | `AccessorySlot \| 'all'` | 散件「饰品」页签内的细分部位过滤（默认 `'all'`；只在饰品页签生效、不持久化；切页签 / 重置筛选时回到 `'all'`） |
| `colorFilter` | `ClothingColor \| null` | **V1.1** 颜色筛选（15 个固定标签之一或 `null`=全部；单选，与其它条件 AND） |
| `ownedFilter` | `'all' \| 'owned' \| 'unowned'` | **V1.1** 拥有状态筛选（默认 `'all'`） |
| `ownedIds` | `Set<string>` | **V1.1** 已拥有物品 ID 集合（可标 633 散件 + 60 妆发；本机持久化 `xgyc.wardrobe.owned.v1`） |
| `selectedClothing` | `Record<ClothingSlot, string \| null>` | 每个槽位当前选中的服饰 ID |
| `makeupSelection` | `Record<MakeupKind, MakeupChoice \| null>` | 头发/眉毛/眼睛各自的 `{ itemId, colorId }` |
| `customSuits` | `CustomSuit[]` | **计划书阶段 V1.7** 自定义套装列表（`{ id, name, snapshot: OutfitSnapshot, createdAt }`，来自本机 `localStorage` 的 `xgyc.customsuits.v1`，最多 `MAX_CUSTOM_SUITS = 30` 套；与主题 / 搭配存档相互独立） |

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
| `randomizeOutfit(random = Math.random)` | **计划书阶段 V1.7** 随机生成一整套并写入当前搭配，返回生成的 `OutfitSnapshot`（可注入 `random` 便于测试）：上装 / 下装或连体衣、袜鞋与六类饰品按候选随机，头发 / 眉毛 / 眼睛各 75% 概率出现，颜色在候选色内随机。 |
| `saveCustomSuit(name)` | **计划书阶段 V1.7** 把当前搭配存成自定义套装（空搭配 / 超 30 套抛中文错误；空名回退为「我的套装 N」），写回 `xgyc.customsuits.v1` 并返回新建的套装。 |
| `applyCustomSuit(id)` | **计划书阶段 V1.7** 把某套自定义套装写入当前搭配（走 `applySnapshot` 严格校验；颜色不被支持时回退 / 拒绝规则同快照导入），随后立即存档。 |
| `renameCustomSuit(id, name)` | **计划书阶段 V1.7** 重命名自定义套装（去空白后为空会抛错「给这套搭配起个名字吧」）。 |
| `removeCustomSuit(id)` | **计划书阶段 V1.7** 删除某套自定义套装并写回存档。 |

### 选择与筛选规则

- **同一槽位单选**：新物品直接替换旧物品。
- **上下装互斥**：选 `top`/`bottom` 会清掉 `onepiece`；选 `onepiece` 会清掉 `top`、`bottom`。袜子、鞋子不受影响。
- **套装是「一键穿上多件散件」**：`applySuit / toggleSuit / removeSuit` 只操作散件槽位；`applySnapshot`（分享码导入）与 `outfitSnapshot` 里不会出现套装 ID。同套里如果两件落在同一部位（如两顶头饰，或两件都归 `accessory:hand` / `accessory:held` 的部件），后出现的覆盖先出现的，并在返回值的 `conflicts` 里标明被覆盖的部位与数量（这套的「件数」按可穿戴件数算）。**计划书阶段 V1.6 起手套归 `accessory:hand`、手杖 / 伞 / 扇子等归 `accessory:held`，所以「手套 + 手杖」不再互斥，可以同时佩戴**（旧存档里手饰 ID 仍有效，仅槽位标签变为「手饰」）。
- **饰品分 6 个子槽**：头 / 面 / 耳 / 背 / 手（手套）/ 手持物各自独立，可同时佩戴，同一子槽内仍单选。
- **妆发三系统独立、且不占服装槽位**：头发、眉毛、眼睛各选一件；每系统内同时只能选一件，换物品时颜色重置为新物品的默认色（套装一键穿上时若该妆发已穿着则不重置颜色）。只有妆发能换色，且只能换到固定色盘中的颜色。妆发不算服装、不列入服装页签或筛选。
- **筛选是“同维度 OR、跨维度 AND”**：先由外层部位页签限定当前部位（饰品页签含头 / 面 / 耳 / 背 / 手 / 手持物六个子槽），饰品页签下再叠加 `accessoryFilter` 细分；页签内的风格 / 获取途径（以及 store 层的尺码）按「同维度 OR、跨维度 AND」叠加——如同时勾「浪漫」「趣味」→ 命中任一风格即可；再叠加尺码 M → 还必须支持 M。空数组维度不设限制。搜索关键字也只在当前页签内生效。妆发不参与这些筛选。**搭配工作区的界面只暴露「风格」与折叠后的「获取途径」两个筛选维度**，尺码筛选与卡片尺码只在图鉴中保留。
- **尺码**：物品的 `availableSizes` 与所选尺码集合有交集即命中（勾了多个尺码时任一命中即可）。store 的 `matchesClothingFilters` 仍支持尺码（图鉴筛选与旧用例依赖它）；搭配工作区不展示尺码筛选，也不在卡片上显示尺码。
- **搭配持久化**：当前搭配（已选服饰 ID + 妆发 `{itemId, colorId}`）自动写入 `localStorage` 的 `xgyc.wardrobe.outfit.v1`；下次打开自动恢复。筛选条件、搜索关键字与主题不写入这份存档（主题单独存在 `xgyc.theme`）。
- **存档容错**：存档损坏 / 版本不认识 / 形状不对时忽略；物品已不存在、颜色不再被支持、槽位冲突的旧存档会被**宽容裁剪**后回写。`localStorage` 不可用或写入抛错时不影响当前会话的选择。
- **清空与「继续」的边界**：清空搭配只移除搭配存档，不影响筛选、主题与图鉴条件；首页的「继续搭配 · 已选 N 件」由当前选择派生，刷新后仍成立。

## 四、分享码（XGYG2 二进制协议）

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
## 五、拥有清单与 XGYG3 拥有码（软件 v1.1.0）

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

## 六、搭配卡预览层（软件 v1.1.0）

试衣间「保存图片」不再直接下载，而是先生成并预览（`DisplayView.vue` + `src/lib/posterExport.ts`）：

- 点「保存图片」→ 按钮变成「正在生成…」并禁用 → 把 `.poster` 用 `html-to-image` 的 `toBlob(..., { pixelRatio: 2, width, height })` 生成 PNG（不透明度 / 图片仍来自已缓存的 bwiki 外链；生成前会临时展开搭配码、加 `is-exporting`）→ 成功后用 `URL.createObjectURL(file)` 得到预览图，打开 `ModalDialog`「搭配卡预览」（宽弹窗、吸底操作栏）。
- 预览层里是一张真实的 `<img class="preview__img">`，下方提示「长按图片可复制或保存到相册」；没有给图片加 `-webkit-touch-callout: none` 之类样式，iOS / Android 上可直接长按。
- 操作按钮（`.preview__foot`）：
  - **分享**：`navigator.canShare({ files: [file] })` 为真时显示；点击调 `navigator.share({ files, title })`。不支持 Web Share 的环境不渲染该按钮。生成的文件名 `星谷衣橱-搭配卡-MMDD-HHmm.png`（`buildPosterFileName`）。
  - **下载**：`<a download>` + Blob URL 触发；浏览器不支持 `download` 属性却成功新开窗口 → 在新窗口展示图片（提示长按保存）；新窗口也打不开（或下载与分享都不支持）→ 预览层切到全屏展示模式（提示「当前浏览器不支持下载或分享图片，请直接截屏保存下面这张搭配卡。」+ 底部「知道了，关闭预览」按钮）。
  - 右上角 ✕ / 点遮罩 / Esc 关闭预览并释放 object URL；关闭后搭配、当前页面滚动位置不变。
- 生成失败（图片跨域 / 网络等）→ toast「导出失败，请刷新后重试」，不进入预览层；导出期间不影响任务。
