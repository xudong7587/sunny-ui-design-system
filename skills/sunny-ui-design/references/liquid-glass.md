# 液态玻璃 · Studio 2.4

[玻璃控件](glass-controls.md) 使用 Liquid Glass UI 的 React 与 WebGL2 实现。下文的单镜片、SVG 位移和不复制 DOM 的说明适用于原有底栏、卡片和经典接口。控件采用独立绘制方式，通过同一份设置读取高光、磨砂、阴影和边缘折射。

在 React 中使用 `configureStudio` 与 `StudioShell`，外观中的「主按钮微调」在同一浮层原位调节。桌面即时显示不可交互的彩色样例，窄屏直接展示当前底栏。用 `useStudioAppearance()` 读取 `dock`、`cardOpacity`、`cornerLevel`，调用 `setGlass(partial)`、`setCardOpacity(number)` 和 `setCorner(index)`。值按 0–100 的整数百分比保存，卡片圆角索引 0–5。

| 设置 | 清透（首次、恢复默认） | 轻盈 | 柔雾 | 适用范围 |
| --- | ---: | ---: | ---: | --- |
| 底栏不透明度 `opacity` | 0 | 11 | 26 | 只改底栏底色 |
| 磨砂度 `frost` | 0 | 15 | 55 | 底栏与液态玻璃卡片 |
| 高光 `highlight` | 17 | 34 | 40 | 同上 |
| 阴影 `shadow` | 59 | 31 | 38 | 同上 |
| 边缘折射 `depth` | 66 | 66 | 48 | 同上 |
| 底栏圆角 `radius` | 100 | 100 | 88 | 底栏，8–27px 并受短边限制 |

外观页最下方的「卡片不透明度」独立，首次为 0%，在此恢复 0% 不改变底栏。卡片圆角为 6/10/14/18/22/28px 六档。底栏预设与恢复默认都不覆盖这两项。`glass` 材质的 `.sunny-main .panel`、`.sunny-more.panel` 或显式 `data-sunny-card` 增强为卡片，子卡片跳过。外观与「更多」浮层采用相同的卡片圆角、不透明度及光学设置。内部滚动区、分组和头部保持透明，零磨砂直接使用 SourceGraphic，不加固定模糊、亮度、对比度或白色阅读底。其他材质、顶部工具保留自己的表面。

每个宿主沿用其 `storagePrefix`。底栏键是 `<prefix>-glass-` 加上表中的英文名。卡片使用 `<prefix>-card-opacity` 和 `<prefix>-corner-level`。卡片值缺失时沿用旧的 `<prefix>-glass-opacity`，第一次独立写入底栏前保留卡片旧值。显式 0 有效，不用真假判断覆盖它。明暗、材质、配色、圆角和玻璃参数独立。不要在升级时统一清空或覆盖偏好。

## 单镜片

`dock-glass.ts/css` 使用与 SunnyTV 同源的圆角距离和法线位移。底栏和卡片各自只处理一个外表面，背景通过 `feDisplacementMap` 折射，在四角和直边连续衰减。卡片、底栏和对应的 `::after` 使用相同 `corner-shape: round` 与实时半径，圆弧蒙版不与 squircle 叠用。无第二圈描边、嵌套镜片、背后截图或空闲帧循环。前景字图不变透明、不位移。选中、展开、悬停使用相同的浅色填充，保留清晰焦点。

磨砂百分数 f 对应 `0.04f + 0.0008f²` 像素，0 时完全绕开模糊。阴影 0 不投影，高光 0 不绘制可见亮边，折射 0 跳过位移。底栏圆角先按短边钳制，再扣除 5px 内距得到选中块圆角。背景纹理最长边 640 像素，仅几何变化重绘。卡片通过 IntersectionObserver 延迟挂载，切换材质或移除节点会释放。

## 透明弹层的阅读空间

外观和「更多」保留单一表面。宽屏在顶栏下方打开，常规窄屏给顶部导航、底栏和安全区留出空间，内容过长时在面板内部滚动。不要为解决文字叠加再加一层白底、文字阴影或全屏遮罩。

`glass-foreground.ts` 使用 IntersectionObserver 跟踪弹层覆盖的工作区内容。仅相交的文字、图标、按钮与缩略图降低到 19% 强度，页面底色、分组轮廓与未覆盖内容保持原样。滚动时由浏览器更新交集，关闭或切回实色时清理 `data-under-glass`。检查明暗两种模式、滚动和强制色，保证不透明度与磨砂都为零时读数依然清晰。

## 图标随背景变色

「主按钮微调」中的「图标随背景变色」默认关闭，图标跟随深浅模式。开启后按每枚图标下方占比更大的明暗区域选色，普通项使用黑白，当前项和焦点使用主题色的深浅两档。可见标签独立判断。切换「清透」「轻盈」「柔雾」只改六项光学参数。点「恢复默认」会关闭开关，并把六项参数恢复为清透。卡片设置保持原值。

- Studio 通过 `useStudioAppearance()` 的 `dynamicInk` 和 `setDynamicInk(boolean)` 读写独立键 `<prefix>-glass-ink`。仅字符串 `true` 表示开启，缺失或无效值沿用深浅模式。桌面预览和窄屏底栏共用此偏好。独立 React 底栏使用 `<GlassDock settings={dock} dynamicInk={dynamicInk}>`。纯 DOM 宿主调用 `toolbar.setDynamicInk(true)` 启用，传入 `false` 停用。
- 保持单镜片位于 `::before`、高光位于 `::after`。按钮直接包含 22px 的自包含内联 SVG 与纯文字 span，保留 viewBox 和可访问名称。SVG 形状用作蒙版，图标和标签分别按自身矩形下方的真实背景投票。浏览器先按 sRGB 亮度阈值 0.5/1.09 分类，再用水平和垂直箱式卷积统计面积。整枚图标只用得票较多的一色，少量高亮不影响深色多数。滚动和图片解码由浏览器合成器更新，无截图、页面像素回读或脚本轮询。
- Chromium 开启 SVG 背景滤镜时应用。未开启、浏览器不支持、外部精灵图无法生成蒙版或图片策略阻止蒙版时保留主题前景。强制色或减少透明度时停用取色并使用实色。关闭开关时移除取色滤镜和蒙版。
- 验证同一主题下滚动、延迟载图、单枚图标内 65% 与 35% 的明暗区域反转，以及相邻图标和键盘焦点。再验证关掉开关后背景变化不影响图标颜色。

## 非 React 宿主

使用支持 TypeScript 的构建器，复制完整 `assets/appearance/`，加载 `appearance.css`。以下做法适用于自己管理生命周期的节点，不要对已由 `configureStudio` 增强的卡片重复安装。

```ts
import { createGlassDock, createGlassCard, glassPresets } from "./appearance/dock-glass";
import "./appearance/appearance.css";
const settings = { ...glassPresets.clear };
const toolbar = createGlassDock(document.querySelector<HTMLElement>("#mobile-nav")!, settings);
const card = createGlassCard(document.querySelector<HTMLElement>("#summary")!, { ...settings, opacity: 0 }, 18);
function setFrost(frost: number) {
  toolbar.update({ frost });
  card.update({ frost });
}
function unmount() { toolbar.dispose(); card.dispose(); }
```

底栏以普通 button 作直接子项，每个按钮有 `aria-label`、SVG 图标和 span 文本，当前项 `aria-current="page"`。宿主提供位置和业务事件。非 React 项目自行接入设置控件、持久化和无障碍反馈，沿用上表参数。`createGlassDock(el, settings, "blur")` 或 `createGlassCard(el, settings, 18, "blur")` 可显式选择无位移路径。自动模式仅在支持的 Chromium 启用 SVG 背景位移，其他引擎使用原生滤镜。无背景滤镜、减少透明度或强制色时实色回退。限制 data: 图像的 CSP 站点选择无位移路径，保留脚本权限策略。

## 经典接口兼容
2.1 复用 SunnyTV 的圆角距离、法线与 circleMap 折射算法，将几何信息写进 SVG 位移纹理，再对元素背后的真实网页内容做柔化和折射。没有采集页面截图、读取业务内容或逐帧复制 DOM。浏览器滚动和背景变化不需要重新生成纹理。

React 项目使用完整 SunnyUI 样式：

```tsx
import { LiquidGlass } from "@xudong7587/sunny-ui-design-system";
import "@xudong7587/sunny-ui-design-system/styles.css";

<LiquidGlass className="sunny-glass-toolbar" radius={999} role="navigation" aria-label="主导航">
  <button aria-current="page">首页</button>
  <button>项目</button>
</LiquidGlass>
```

内部按钮保持普通 HTML。`variant` 支持 `glass`、`frosted`、`aurora`；`renderer` 默认 `auto`，也可显式设为 `blur`。`radius` 是 CSS 像素。工具栏内边距保持四边相等，内层实际半径为外框经过胶囊钳制后的半径减去内边距与边框。例如外框33px、间距7px，内层26px。

已有按钮、弹窗或原生 popover 可使用 `useLiquidGlass<HTMLDialogElement>()`；纯网页可只导入没有 React 依赖的入口：

```js
import { enhanceLiquidGlass } from "@xudong7587/sunny-ui-design-system/liquid-glass";
import "@xudong7587/sunny-ui-design-system/liquid-glass.css";
const dispose = enhanceLiquidGlass(document.querySelector(".my-glass"));
// 移除组件时调用 dispose()，释放观察器、SVG 和媒体查询监听。
```

单独导入玻璃 CSS 不会引入全站预览样式。宿主需提供 `--surface`、`--text`，极光还使用 `--accent`、`--accent-2`。可将构建的 `dist/liquid-glass.js` 和玻璃 CSS 作为静态文件使用；SunnyTV 官网即采用同一份构建。注意宿主类名冲突。

需要磨砂阅读区时，在玻璃外框内加入 `.sunny-glass-reading`。父框四边留相同间距，内层同心半径会由增强器计算；不要手写一个与外框无关的固定圆角。阅读层65%底色帮助区分背景。

调用 `configureAppearance()` 后，`glass/frosted/aurora` 会自动增强 `.topbar`、`.sunny-picker`、`.task-dialog` 和 `dialog.detail`。其他材质不改变；原生 dialog 的焦点和 Esc 行为保留，玻璃弹窗外侧不压暗。没有调用此函数的宿主可自行调用 `installLiquidGlass()`，其返回值也是清理函数。

自动模式只在已验证的 Chromium 路径启用 SVG 背景折射。其他引擎使用原生背景模糊；没有背景滤镜、减少透明度或强制颜色时采用实色。实际浏览器视觉可能不同，不能把 Android 的 AGSL 性能或 Android 版本要求套在网页上。位移图片是本地生成的 `data:` URL；限制该图片来源的 CSP 宿主应使用 `renderer="blur"`，无需放宽脚本权限。

几何纹理最长边640像素，只在尺寸和圆角改变时更新；没有空闲帧循环。第三方来源、固定版本和修改范围见 `liquid-glass-NOTICE.txt`，Apache-2.0 许可全文随目录保留。
