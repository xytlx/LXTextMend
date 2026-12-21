> 以下为 0.1.0 版的历史记录，保留当时的项目名、文件名与测试范围。新版请参阅[使用说明](../README.md)和[权利说明](../RIGHTS.md)。

# 开发与验证

运行成品无需安装依赖。使用 Node.js 20 或更高版本修改源码。

- `src/clean.mjs` 按原始位置记录不重叠的空白修改。统一换行后再计算偏移。忽略全部编辑应恢复统一为 LF 的原文。
- `ui/` 存放 HTML、CSS、图标和页面逻辑。修改后运行 `node scripts/build.mjs` 同步生成单文件和扩展页面。仅在修改矢量图标后，需要让 Node 能导入 sharp，再运行 `node scripts/icons.cjs`。
- 运行 `node --test` 测试排版、撤销、边界输入和扩展清单，`node scripts/build.mjs --check` 检查生成文件。测试使用合成样例，无需网络。
- 浏览器测试需 Playwright 和本机 Edge。运行 `node scripts/browser.cjs`，也可用环境变量 BROWSER=chrome 检查 Chrome。测试使用隔离的模拟剪贴板和不可用两种情况，避免触碰真实剪贴板。导入、下载、键盘和布局使用实际浏览器操作。截图在 .qa/。
- `node scripts/extension-check.cjs` 在 Edge 临时配置中加载扩展，验证监听器已注册并打开扩展页面测试。不会写入个人浏览器配置。实际工具栏点击、系统剪贴板弹窗、读屏器和触屏手势仍需在目标设备上确认。

## Packaging

With Node 20+ run `node scripts/build.mjs --check` and `node --test`. Browser checks additionally need Playwright and Edge. Regenerate toolbar icons with sharp only when the SVG changes. Only distribute the self-contained HTML, reviewed source archive and optional unpacked extension. Keep the extension manifest at the archive root. Include the license. Do not distribute .qa/ or local settings.
