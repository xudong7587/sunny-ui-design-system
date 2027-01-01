# Sunny UI 2.5 项目指引

先读 `skills/sunny-ui-design/SKILL.md`。新项目使用 [Studio](skills/sunny-ui-design/references/studio.md)。`configureStudio` 初始化六档圆角、单层外观和 [液态玻璃](skills/sunny-ui-design/references/liquid-glass.md)。底栏默认清透 0/0/17/59/66/100，液态玻璃卡片与底栏共享磨砂、高光、阴影和边缘折射，使用独立不透明度与圆角。保留旧偏好。

`glass` 沿用原渲染。`glass2` 为独立的「液态玻璃 2.0」，由 React 和 DOM 共享上游 WebGL2 引擎。保留现有初始材质与存储前缀，两种材质分别保存参数。新项目可显式传 `initialMaterial: "glass2"`。修改共享镜片时检查 [接入与兼容](docs/LIQUID-GLASS.md)，同步核对两种材质的切换、刷新与回退。

新项目的按钮、搜索和滑块优先用 `StudioButton`、`StudioSearch`、`StudioSlider`，以便随材质自动切换。其他交互查 [22 类控件索引](skills/sunny-ui-design/references/glass-controls.md)。用 `useStudioGlassControls()` 读取当前设置，保持业务状态由宿主控制。修改控件后在构建完成时运行 `node docs/verify-glass-exports.mjs --consumer`，并对本地预览运行 `pnpm test:glass` 与 `pnpm test:gallery`。

兼容入口 `configureAppearance` 与 `AppearancePicker` 保留三档圆角。`?classic` 通过显式指定轻盈预设复现历史测试基线。新增独立扩展，不要手改原稿生成文件。

2026-11-19 用户选定从 SunnyTV 更新六种材质：`marble`、`metal`、`linen`、`duotone`、`clear`、`mesh`。2.2 的 `material-refinements.css/ts` 是这六项的当前设计依据，覆盖基础原稿中的对应材质规则；其余十种材质、配色目录、存储契约及既有玻璃行为保持。详见 `skills/sunny-ui-design/references/material-refinements.md`。

基础布局与预设来自用户指定的 MediaIndex-UI-Preview/index.html，提取于 `preview.css` 与 `presets.ts`；当前视觉以基础样式叠加上述授权扩展后的实际层叠结果为准。禁止恢复 Sunny UI 1.x 规则或用基础原稿回退已授权的扩展。

`preview.css` 与 `presets.ts` 通过 `docs/import-preview.cjs` 生成，不手改；2.2 保持两文件字节不变。材质更新放在独立扩展中，`appearance.css` 负责按顺序导入基础与扩展，并保留 React 容器/原生弹层机制适配；`demo/demo.css` 只放示例内容布局。`configureAppearance` 自动初始化纹理增强，直接加载 CSS 时仍有静态材质回退。

变更后本地运行 `pnpm typecheck`、`pnpm build`；六项更新按 2.2 规则检查，未选材质与改动前基线比较，另核对浅深、圆角、四维选择、刷新、跨标签、键盘与窄屏。以实际检出的源文件与提交记录指纹；历史 `docs/design-source.json` 不作为修复生成文件或伪造原始 HTML 一致性的理由。Studio 使用 `node docs/verify-studio.cjs` 测试响应式、卡片与底栏，兼容测试使用 `docs/verify-material-*.cjs`。检查结果写入版本验证记录。README 的影视海报、主视觉和缩略图必须高斯模糊。不得将宿主演示数据或静态界面说成实际业务验收。
