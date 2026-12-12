# 液态玻璃 · Studio 2.3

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

## 实时黑白图标

`GlassDock` 和 `createGlassDock` 自动接入 `dock-ink.ts`，桌面预览与窄屏底栏共用同一个渲染器。将自包含的内联 SVG 和纯文字 span 直接放入按钮，图标保留 viewBox，按钮提供可访问名称。外部精灵图、图片及自定义复杂图标沿用宿主前景色。

底栏的唯一镜片位于 `::before`，高光由 `::after` 绘制。保持父级透明，避免再加背景滤镜隔断取色。浏览器在每个图标和可见标签的蒙版内处理已呈现的背景，按 `blur(3px) grayscale(1) brightness(1.09) contrast(1000) invert(1)` 将明亮区域映为黑色、暗区映为白色。3px 平滑只影响字形内的取色，不改变玻璃的磨砂设置。滚动、图像解码或背景切换时由浏览器自动更新，脚本不读取页面像素，不运行逐帧采样。

在同一主题下依次滚过亮色卡片、暗色插图和明暗并排的内容，再让图片延迟加载。确认各入口与选中文字独立反色，内容变化后仍清晰。强制颜色及减少透明度时使用实色模式。图片安全策略阻止蒙版时，保留原本图标和文字，避免前景消失。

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
