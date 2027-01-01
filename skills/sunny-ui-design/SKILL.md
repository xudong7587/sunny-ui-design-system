---
name: sunny-ui-design
description: 在用户指定 SunnyUI、Sunny UI、液态玻璃 2.0、玻璃按钮、滑块或分层搜索时使用。为新项目或已有应用实现 Studio 布局、明暗与材质配色、一级和二级导航、指标、编辑器、单层外观面板及液态玻璃，保留宿主业务和已保存的个性化设置。
---

# Sunny UI 2.5 · Studio

先看 [桌面](references/images/studio-wide.png) 和 [手机](references/images/studio-narrow.png) 的同一份界面，再读 [页面设计](references/page-design.md)、[尺寸与交互](references/studio.md) 和 [接入代码](references/integration.md)。复用 Studio 组件。保留现有数据、路由、权限、未保存的内容和异常处理。示例插画仅用于展示版式。

## SunnyUI 项目的默认控件

使用 SunnyUI 时直接查 [22 类控件和代码示例](references/glass-controls.md)，参考 [桌面](references/images/glass-wide.png) 和 [窄屏](references/images/glass-narrow.png) 实图。保留「液态玻璃」(`glass`) 和「液态玻璃 2.0」(`glass2`) 两个相邻选项。使用新版时选择「外观 → 液态玻璃 2.0」，或在新项目首次配置时传 `initialMaterial: "glass2"`。保留用户已选材质和原存储前缀，分别保存两种玻璃的参数。

- React 19 工作区优先使用 `StudioButton`、`StudioSearch` 和 `StudioSlider`。用 `useStudioGlassControls()` 读取光学参数并把结果传给滑块。选择其他材质、减少透明度或使用强制色时，保留普通控件和相同的业务状态。
- 多来源搜索用 `GlassSearch`。需要开关、标签、菜单或日期选择等交互时，从 `GlassControls.ts` 按需选择，按 `controls.enabled` 切换到已有控件。跨材质共用查询、选择、草稿和事件处理。验证无 WebGL2 时的 CSS 回退。
- 浏览器打包器支持 `browser` 条件时，React 包根自动引入全站样式，单独使用 `/glass-controls` 自动引入控件样式。SSR 或自行管理 CSS 时按需加载 `/styles.css` 或 `/glass-controls.css`。复制源码时保留完整 `assets/appearance/`、`glass-ui/` 和授权文件，并手动加载 `appearance.css`。依赖版本见 [接入说明](references/integration.md)。
- 原生页面使用 `/liquid-glass` 和 `/liquid-glass.css`。单节点绑定显式传 `variant: "glass2"`。批量接入时在根上设置 `data-material="glass2"`，用 `data-sunny-surface` 标记容器。新版原生与 React 共用上游引擎。按[宿主样式排查步骤](references/liquid-glass.md#处理已有样式)清理同一表面的旧背景、伪元素和模糊。

## 开工时先决定首屏

- 先找使用者进来要看什么、要做什么。官网以产品实景和一个主要入口开场，工作台让待处理内容和主操作出现在首屏，媒体页用真实封面组织浏览，编辑器提供实时预览。选适合这个项目的一种。首页已有明确用途时保留原结构。
- 首屏先排出一个明确标题、一处主要操作和一块有实际用途的内容。让正文、控件、图片共享对齐线。去掉无用的欢迎语、虚构数字、重复标题、多层描边和装饰性图标底座。短标签旁不再配一段同义说明。
- 打开 `assets/appearance/Studio.tsx`、`studio.css` 和 [光学实现](references/liquid-glass.md)。能直接接入就复用组件，其他框架逐项移植交互、底栏和过滤器。内容区独立于共用材质，只有最外层阅读面使用 `.panel` 或 `data-sunny-card`。缩略图、行和分隔线直接落在这一面上。
- 以同一份真实数据先检查 1440 和 390px 两张截图，再拖动到断点前后。首屏若只剩导航和统计，压缩或删除次要信息。检查最窄宽度能否看清内容、点击操作、打开再关闭菜单和回到之前的位置。

## 默认实现

1. 新项目从 `configureStudio`、`StudioShell` 开始。完整复制 `assets/appearance/` 或导入匹配版本的组件包与样式。已有应用将真实页面接到这些插槽，自定义框架按同一结构、令牌和交互移植。不要引入示例业务或编造指标。
2. 桌面用通栏顶导航。工作区按需选用 `StudioPageHeader`、`StudioSections`、`StudioCollection`。搜索、筛选和列表或网格共用一个内容区。有可比较的统计时再放 `StudioMetrics` 整卡，细线分栏，窄屏折为两列或使用四个短值的 compact 模式。工具栏数字统一用 `StudioBadge`。
3. 宽度 ≤960px 时一级导航移到固定底栏，超过四项用前三项和「更多」。保留当前项文字和语义，选中与悬停共用浅色填充，禁止光晕。「主按钮微调」中的「图标随背景变色」默认关闭，图标跟随深浅模式。开启后按每枚图标下方占比更大的明暗区域选色，普通项使用黑白，当前项和焦点使用主题色的深浅两档。复用 `dock-ink.ts`、`ink-filters.ts` 和配套样式，每个图标只用一种颜色，标签单独判断。给内容留底栏和安全区空间。二级导航仍在内容区。
4. 复杂编辑采用 `StudioEditor` 的预览与参数双栏、固定标题和底部操作。小屏预览在上，操作可达。外观使用 `StudioAppearancePicker`，单层面板内部切换调节页，保留焦点和滚动位置。详见 [外观卡片](references/appearance-card.md)。
5. 用 [液态玻璃](references/liquid-glass.md) 的真实单镜片实现。首次及恢复默认用「清透」，底栏不透明度 0%、磨砂度 0%、高光 17%、阴影 59%、边缘折射 66%、底栏圆角 100%。液态玻璃卡片共享中间四项，另有独立不透明度 0% 和六档圆角。保留用户旧值，外观浮层也采用卡片参数，零磨砂直接折射背景，不加固定模糊、亮度、对比度、内层白底或第二片镜片。
6. 两种液态玻璃的参数入口及子页标题统一为「主按钮微调」。保持单条连续边缘，原版高光蒙版跟随外轮廓，新版的边缘由镜片绘制。弹层文字保留原色，不加描边、发光或文字阴影。浅色通知和任务详情避免厚暗遮罩。
7. 新工作区从清晰默认与晴蓝开始，玻璃光学预设为「清透」。媒体浏览可以用液态玻璃与奶霜花园，已有主题不重置。用主色表达操作和选中，正文用主题文字色，状态配可读文字。保留 [设计规范](references/design-standard.md) 中 17 种质感、10 单色、16 多色、明暗与圆角。`marble/metal/linen/duotone/clear/mesh` 按 [六材质扩展](references/material-refinements.md) 处理。不要手改 `preview.css`、`presets.ts`，或用基础原稿覆盖当前扩展。
8. 测试桌面和 320/390px 窄屏、键盘焦点、暗色、长文案、滚动、保存刷新、减少动态/透明度和强制色。分别检查取色开关两种状态。保持主题不变，滚过浅色卡片与深色图片，验证关闭时颜色稳定，开启后不同图标可以黑白并存、同一图标跨明暗边界仍为单色。验证操作结果与错误恢复，报告实际检查及未覆盖环境。对外展示含影视内容的截图时，高斯模糊海报、主视觉和缩略图。

## 交付前亲自走通

验证 1200/1199 的分区转换、961/960 的主导航、835 的编辑器、390/320px 的触控与安全区。保持输入框内容、当前栏目和草稿后切换宽窄。检查玻璃弹层覆盖图文的实图，启用独立卡片不透明度 0% 和 100%，确保底栏未变化，再单独调底栏。选择一种纸面、两种液态玻璃、一种纹理和一组多色分别看浅深两种主题。分别调整两套高光和透明度，切换、刷新后确认互不覆盖。报告实测浏览器、功能结果和仍未覆盖的平台。
