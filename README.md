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

**软件版本 v1.3.5** · 桌面筛选栏重排与细分条统一 · 2026-12-28

</div>

> [!IMPORTANT]
> 星谷衣橱是**玩家自制的非官方工具**，与《星布谷地》官方无关。站内「分享码」「套装码」「拥有码」都是本工具自己的约定格式（`XGYG2` / `XGYSUIT1` / `XGYG3`），**不是游戏内官方星空码**；服饰数据与图片来自 bwiki，版权归原作与 bwiki 所有。

## 目录

- [软件版号与计划书版号](#软件版号与计划书版号) · [最近更新](#最近更新) · [一眼看看](#一眼看看) · [可以做什么](#可以做什么)
- [在线体验与安装](#在线体验与安装) · [快速开始](#快速开始) · [项目文档](#项目文档) · [许可与署名](#许可与署名)

## 软件版号与计划书版号

星谷衣橱有两套都长成「V1.x」的编号，**请区分清楚**：

| | 软件发布号（下载 / 安装认这个） | 设计计划书阶段号（历史阶段，不是发布号） |
| --- | --- | --- |
| 当前 | **v1.3.5** · 2026-12-28 | **V1.8.2** · 已封存 |
| 这是什么 | 实际可用的版本，对应 GitHub Release、git tag、`package.json` | 前期设计计划书与验收的阶段编号 |
| 在哪里看 | 本 README、[CHANGELOG](docs/CHANGELOG.md) 上半部分 | [CHANGELOG](docs/CHANGELOG.md) 下半部分「计划书阶段记录」 |
| 独立安装包 | 有 | 没有；阶段成果都在首个软件版里 |

**软件版本现在只到 v1.3.5，从未发布过 v1.4–v1.8。** 设计计划书阶段 V1.3–V1.8.2 的成果已经全部包含在首个软件版 **v1.0.0（2026-12-20）** 中；之后新增的功能与修复只按小写软件发布号递增。完整的阶段对照与文档写法约定见 **[版号说明](docs/VERSIONS.md)**。

## 最近更新

| 软件版本 | 更新内容 |
| --- | --- |
| **v1.3.5** · 2026-12-28 | 桌面端搭配工作区筛选栏重排为「**细分（仅饰品页签）→ 颜色 → 风格（含更多筛选）**」；桌面端「细分」条统一为「颜色」条的单行横向 chip 版式（不换行、同一套容器与 chip 尺寸 / 选中态；仍不带色点），手机端保持不变 |
| **v1.3.4** · 2026-12-27 | 修复「浏览器开深色、工具固定晨光」时颜色被算法压暗成棕色的串色问题：晨光在 CSS、`<meta name="color-scheme">`、首屏脚本与运行时切换处统一声明 `only light`，并加 `darkreader-lock` |
| **v1.3.3** · 2026-12-27 | 主题新增第三态「跟随浏览器」（默认固定晨光，手动选定后不再受系统切换影响）；修复从很深的滚动位置回顶时被虚拟列表行高补偿打断的问题 |
| **v1.3.2** · 2026-12-26 | TapTap 特调包（编译期物理移除星光小站外链）；右下角「回到顶部」；无下载 / 分享能力时隐藏保存图片入口 |

更早的 v1.0.0–v1.3.1 更新、每个软件版本的验收记录，以及计划书阶段历史档案见 [版本记录](docs/CHANGELOG.md)。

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

逐项操作、安全区、主题、响应式与无障碍细节在 **[界面与交互指南](docs/USER-GUIDE.md)**。

**👗 衣橱与搭配**

- **730 条真实数据**：670 件服饰（37 套套装、633 件散件）+ 60 项妆发，带图片、颜色、材质、风格、获取途径、友邻尺码与稀有度。
- **散的归散，套的归套**：散件按上装 / 下装 / 连体衣 / 袜子 / 鞋子 / 饰品分页签；游戏套装、社区套装与自定义套装（本机保存、可导出 `XGYSUIT1` 套装码）分开管理。
- **妆发固定色盘**：头发 / 眉毛 / 眼睛可换款换色，颜色来自游戏固定色号而不是连续调色盘；换色、换款都在「更换」弹窗里即时生效。
- **当前搭配**：点选散件或整套穿上，右侧面板 / 手机底栏实时显示已选；支持随机一套、清空。

**🔎 找到想穿的那件**

- **搭配工作区**：搜索名称或编号；按风格、获取途径、拥有状态、15 种颜色与饰品细分筛选；桌面端筛选条从上到下为 **细分（仅饰品）→ 颜色 → 风格**，其中细分与颜色共用同一套单行横向 chip 条；手机端走筛选抽屉。
- **图鉴查询**：全部 / 散件 / 套装 / 妆发四个入口，按名称、颜色、材质、风格、获取途径、尺码与拥有状态筛选。
- **已拥有清单**：633 件散件 + 60 项妆发共 693 件可标；套装按整套组件统计。拥有清单会存本机，可复制 / 导入 **XGYG3 拥有码**（合并或替换），也可「备份并清空」。图鉴与工作区都支持只看已拥有 / 未拥有。
- **卡片翻面**：工作区卡片右下角可翻到背面，直达详情或一键标记已拥有；桌面端和手机端都不再让物品图压住分类角标。

**🖼️ 展示与分享**

- **试衣间**：台上 2D 拼搭展示整套穿搭，台下衣橱立即换装；「服装列表」弹窗列清本套每件服饰。
- **搭配卡**：一键生成搭配卡 PNG，真实图片预览可长按保存；支持系统分享 / 下载，两者都不可用时提示截图保存。
- **分享码**：`XGYG2` 短码记录服饰 + 妆发颜色，首页粘贴即还原；旧的 `XGYG1` 码仍可读取。
- **星光小站**：格连商店购买的服饰可直达星光小站搜索；部分内置浏览器自动隐藏入口。**TapTap 特调包**在编译期把入口彻底移除。
- **回到顶部**：向下滑一段后右下角浮出按钮（自动避开手机底栏），一键平滑回顶。

**📱 用起来**

- **晨光 / 星夜 / 跟随浏览器**：默认固定晨光；选择会记住；晨光退出浏览器算法强制深色，避免被压暗串色。
- **新应用图标**：马卡龙星球衣架，已用于 favicon、PWA、Apple 图标、内页顶栏与首页窗景；源文件与色卡见 [设计说明](design/icon/README.md)。
- **PWA 离线**：可安装到桌面，Service Worker 预缓存全部页面、资源与数据；离线也能查图鉴、搭衣服。
- **细节**：晨光 / 星夜双主题、手机安全区避让、44px 触控热区、键盘可达、虚拟滚动长列表、数据每周自动检查更新。

## 在线体验与安装

| 平台 | 怎么用 |
| --- | --- |
| **手机 / 电脑浏览器** | 打开 <https://mcharliedev.github.io/XingGuYiChu/>，数据保存在本机浏览器，无需账号。 |
| **安装成桌面应用（PWA）** | Chrome / Edge 地址栏点「安装」；Android 可「添加到主屏幕」；iOS Safari：「分享 → 添加到主屏幕」。离线可用，有新版本时站内会提示「立即更新」。 |
| **TapTap 活动包** | 使用 `xinggu-yichu-v1.3.5-taptap.zip`（GitHub Release 资产，根目录直接是 `index.html` 与 `assets/`）；**只有特调包不含星光小站外链**。普通 zip 继续用于网页 / 其他渠道。 |

## 快速开始

环境要求：Node.js ≥ 20.19（Vite 7 要求）+ npm。

```bash
npm install
npm run dev        # 本地开发（http://localhost:5173/）
npm run typecheck  # 类型检查
npm run test       # Vitest 单元测试：当前 13 个文件 216 例
npm run build      # 普通版构建 → dist/
npm run build:taptap   # TapTap 特调版构建 → dist-taptap/（编译期移除星光小站外链）
```

**完整命令表**（数据更新 `data:update` / `data:check`、本地预览、`BASE_PATH`、打包 `pack:dist` / `pack:taptap`）、PWA 离线、GitHub Pages 与 TapTap 发布流程、目录结构、自动化验收脚本与已知限制，统一见 **[开发与部署](docs/DEVELOPMENT.md)**。

## 项目文档

| 文档 | 内容 |
| --- | --- |
| [界面与交互指南](docs/USER-GUIDE.md) | 逐页操作、路由、首页、搭配工作区、套装、试衣间、图鉴、主题、无障碍与响应式 |
| [技术参考](docs/TECHNICAL.md) | 类型定义、数据导入与 Mock、Pinia store、XGYG2 分享码、XGYG3 拥有码、搭配卡预览层 |
| [开发与部署](docs/DEVELOPMENT.md) | 快速开始完整命令、PWA、GitHub Pages / TapTap 打包发布、目录结构、测试与验证、已知限制 |
| [版号说明](docs/VERSIONS.md) | 软件发布号 vs 设计计划书阶段号：对照表、写法约定、当前版本以什么为准 |
| [版本记录](docs/CHANGELOG.md) | 软件发布版本变更（v1.0.0–v1.3.5）与计划书阶段历史档案 |
| [应用图标设计](design/icon/README.md) | 主图标 / maskable 源文件、色卡、导出物、四款改色提案与改色说明 |

## 许可与署名

- **数据**：来自 [星布谷地 WIKI（bwiki）](https://wiki.biligame.com/xbgd/)，遵循 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)；物品图片与美术版权归米哈游所有。本工具与官方无关，为非商业的玩家自制辅助工具。
- **本项目代码**：[MIT License](./LICENSE)。
- **应用图标**：为本项目原创设计（马卡龙星球衣架），源文件在 [`design/icon/`](design/icon/README.md)；请勿用于冒充官方应用。
