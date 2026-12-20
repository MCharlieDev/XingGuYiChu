# Chrome 89 调试版（vConsole）

> 仅存在于 `debug/vconsole` 分支的调试构建，**不并入主链**。基础版本：`main` 的 v1.0.2（`9ed19ce`）。

## 这个版本改了什么

只加了两样东西，没有改任何业务代码：

1. **悬浮 vConsole**：右下角（已上移到 `bottom: calc(120px + env(safe-area-inset-bottom))`，不压底栏箭头；按钮可拖动）
   出现一个绿色 `vConsole` 胶囊，点开后可在 **Log / System / Network / Element / Storage** 里看日志与报错。
2. **启动兜底面板**：如果 4 秒后 `#app` 仍是空的（应用模块脚本没有跑起来），屏幕底部会出现一块深色面板，
   列出 Chrome 主版本、完整 UA 与已捕获的错误；点「隐藏」可以关掉，再去点 vConsole 按钮看 Console。
   应用正常启动时这块面板不会出现，不影响页面上的任何按钮。

vConsole 是用一条独立的旧式 `<script src="./debug/vconsole.min.js">` 加载的（不是 Vite 打包进主 bundle 的），
所以**即使应用自己的模块脚本在 Chrome 89 里解析失败，vConsole 与兜底面板仍然能加载**，正好用来看那种白屏的报错。

## 使用方法

1. 把 zip 解压，静态服务器指向 `dist/`（或按平时的方式上传这个包）。入口是 `dist/index.html`，相对路径可直接放在任意子目录。
2. 在 Chrome 89 / TapTap 测试环境里打开，等 3~5 秒。
3. 点屏幕右侧的绿色 **vConsole** 按钮 → 进入 **Console** 或 **Log**，把红色报错（以及 System 里的 UA）截图发回来。
4. 如果连 vConsole 按钮都没有，请看底部是否出现了「调试版：页面没有启动起来」面板，把面板内容截图。

## 本地验证（本机 Chrome 159 已测）

- 悬浮按钮出现、位置 `fixed`、不上挡底栏（390×844 下按钮 bottom 724，dock top 767）。
- 点开后 vConsole 面板正常显示，Log 里能看到 `[debug] vConsole 已启动，UA：…`。
- 人为拦截 `assets/index-*.js` 模拟主脚本加载失败：1.8 秒后底部兜底面板出现，显示 UA 与「资源加载失败：…index-….js」，
  vConsole 的脚本仍然加载成功。

## 清理

验证完成后，删除本分支即可（`git push origin --delete debug/vconsole`）。主链 `main` 上没有这些改动。
