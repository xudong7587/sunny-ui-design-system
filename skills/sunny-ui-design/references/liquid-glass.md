# 液态玻璃接入

2.1 复用 SunnyTV 的圆角距离、法线与 circleMap 折射算法，将几何信息写进 SVG 位移纹理，再对元素背后的真实网页内容做柔化和折射。没有采集页面截图、读取业务内容或逐帧复制 DOM。浏览器滚动和背景变化不需要重新生成纹理。

React 项目使用完整 SunnyUI 样式：

```tsx
import { LiquidGlass } from "@xudong7587/sunny-ui-design-system";
import "@xudong7587/sunny-ui-design-system/styles.css";

<LiquidGlass className="sunny-glass-toolbar" radius={999} role="navigation" aria-label="主导航">
  <button aria-current="page">首页</button>
  <button>媒体库</button>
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

需要磨砂阅读区时，在玻璃外框内加入 `.sunny-glass-reading`。父框四边留相同间距，内层同心半径会由增强器计算；不要手写一个与外框无关的固定圆角。外框21%底色保留，阅读层65%底色帮助区分背景。

调用 `configureAppearance()` 后，`glass/frosted/aurora` 会自动增强 `.topbar`、`.sunny-picker`、`.task-dialog` 和 `dialog.detail`。其他材质不改变；原生 dialog 的焦点和 Esc 行为保留，玻璃弹窗外侧不压暗。没有调用此函数的宿主可自行调用 `installLiquidGlass()`，其返回值也是清理函数。

自动模式只在已验证的 Chromium 路径启用 SVG 背景折射。其他引擎使用原生背景模糊；没有背景滤镜、减少透明度或强制颜色时采用实色。实际浏览器视觉可能不同，不能把 Android 的 AGSL 性能或 Android 版本要求套在网页上。位移图片是本地生成的 `data:` URL；限制该图片来源的 CSP 宿主应使用 `renderer="blur"`，无需放宽脚本权限。

几何纹理最长边640像素，只在尺寸和圆角改变时更新；没有空闲帧循环。第三方来源、固定版本和修改范围见 `liquid-glass-NOTICE.txt`，Apache-2.0 许可全文随目录保留。

## SunnyTV Mac 玻璃不透明度同步（2026-11-01）

外观面板新增“玻璃不透明度”，默认 **11%**，0–100%、步长 1%。0% 移除表面底色，但保留折射、模糊、亮边；100% 使用实色底色。前景文字和图标不应用整体 opacity。液态、雾面、极光三种玻璃共用此偏好，其它材质不受影响；显式玻璃预览仍可调节。

原生 Mac 来源为 SunnyTV 的 `SunnySettingsView.swift`、`AppModel.swift`（默认 11、范围钳制与持久化），本次同步交互和表面不透明度契约，不把网页滤镜声称为 Metal 原生实现。保留能力回退、减少透明度与强制颜色的实色优先规则。

`configureAppearance({storagePrefix:"my-app"})` 在挂载前恢复 `<prefix>-glass-opacity`；默认前缀 `sunny-ui`。与明暗、材质、配色、圆角独立保存，同页组件与同源标签页同步，存储不可用时当前已挂载控件仍可调节。旧版未保存此项时采用 11%，替代玻璃原有的 4%/60%/弹层21%默认底色；原始生成 `preview.css` 和 `presets.ts` 不改。

可从包根导入 `GlassOpacityControl` 单独放在设置页；`AppearancePicker` 已内置。控制提供带标签原生滑块、百分比、方向键/Home/End、三材质实时预览和恢复默认。CSS 使用继承的 `--sunny-glass-user-opacity`（百分比），单个组件可用 `--sunny-glass-opacity` 覆盖。滑动只改变底色变量，不重建折射滤镜、不改变字体/布局缩放、不发起背景采样循环。
