# 液态玻璃 · Studio 2.5

在「外观 → 质感」中选择两种玻璃之一。两种材质保留各自的微调设置，切换时保留输入、焦点、当前路由和草稿。

| 界面选项 | 材质 ID | 使用场景 |
| --- | --- | --- |
| 液态玻璃 | `glass` | 继续使用既有镜片实现和原偏好。保留 2.4 的卡片、底栏与弹层表现 |
| 液态玻璃 2.0 | `glass2` | React 和原生网页共用 Liquid Glass UI 的镜片、光照与 WebGL2 渲染器，适合需要背景折射和动态控件的页面 |

旧项目升级时保留 `storagePrefix` 和已选材质。首次进入就要使用新版的项目可以在客户端挂载前调用 `configureStudio({ storagePrefix: "my-app", initialMaterial: "glass2" })`。已有有效选择优先。经典 `configureAppearance` 与三档圆角继续兼容。

## 光学与存储

在「外观 → 主按钮微调」中调整参数。桌面看彩色底栏预览，窄屏直接看底栏。React 使用 `useStudioAppearance()` 读取 `dock`、`cardOpacity`、`cornerLevel`，通过 `setGlass(partial)`、`setCardOpacity(number)` 和 `setCorner(index)` 更新。示例预设中百分数的取值范围是 0–100，独立镜片 API 的 `tint` 使用 0–1。

| 设置 | 清透（首次、恢复默认） | 轻盈 | 柔雾 | 适用范围 |
| --- | ---: | ---: | ---: | --- |
| 底栏不透明度 `opacity` | 0 | 11 | 26 | 只改底栏底色 |
| 磨砂度 `frost` | 0 | 15 | 55 | 底栏与液态玻璃卡片 |
| 高光 `highlight` | 17 | 34 | 40 | 同上 |
| 阴影 `shadow` | 59 | 31 | 38 | 同上 |
| 边缘折射 `depth` | 66 | 66 | 48 | 同上 |
| 底栏圆角 `radius` | 100 | 100 | 88 | 底栏，8–27px 并受短边限制 |

卡片不透明度默认 0%，独立于底栏。卡片圆角按索引 0–5 对应 6、10、14、18、22、28px。底栏圆角按短边钳制。重置底栏保留卡片设置。磨砂度 `f` 换算成 `0.04f + 0.0008f²` 个 CSS 像素。数值为零时不额外模糊背景。

| 偏好 | 原液态玻璃 | 液态玻璃 2.0 |
| --- | --- | --- |
| 六项参数 | `<prefix>-glass-<参数名>` | `<prefix>-glass2-<参数名>` |
| 卡片不透明度 | `<prefix>-card-opacity` | `<prefix>-glass2-card-opacity` |
| 图标随背景变色 | `<prefix>-glass-ink` | `<prefix>-glass2-ink` |

前缀默认为 `sunny-ui`，参数名见上表英文列。例如 `sunny-ui-glass2-highlight` 保存新版高光。明暗、配色、当前材质和圆角沿用宿主偏好。旧版卡片单独设置缺失时会兼容原透明度，显式的 0 是有效值。升级时无需清空存储或把 `glass` 改写成 `glass2`。

## 工作区与弹层

- `configureStudio` 管理工作区卡片。默认选择器是 `.sunny-main .panel`、`.sunny-more.panel` 和 `[data-sunny-card]`。只给最外层阅读面添加标记。子卡片、缩略图和已挂载的镜片避免重复增强。切换材质或移除节点会释放对应视图。
- 底栏使用 `GlassDock`。已有 `StudioShell` 的页面直接复用其中的底栏。不要在同一块导航上再套 `GlassTabBar` 或第二个玻璃容器。
- 透明浮层的内容只在内部滚动。保留原有关闭、焦点、Esc 和安全区处理。新版可用 `except` 传入有效的 CSS 选择器，跳过不该折射到浮层中的前景文字，如 `except=".results,.footer"`。不要给内层分组再铺不透明底色。
- `glass2` 的表面、光照及折射通过上游引擎绘制。每个表面前景仍是普通 DOM。CSS 负责首帧、无 WebGL2 回退及无障碍外观。原 `glass` 的几何位移与蒙版留在兼容实现中。

## 图标随背景变色

「主按钮微调」中的开关默认关闭，图标跟随深浅模式。启用后单独判断每枚图标或标签下方占比更大的明暗区域，普通项用黑白，当前项与焦点用主题色的深浅两档。切换预设保留开关，点击「恢复默认」会关闭开关。React 使用 `dynamicInk` 与 `setDynamicInk(boolean)`，自行创建的底栏实例使用 `setDynamicInk(boolean)`。

保留按钮的可访问名称、内联 SVG 的 viewBox 和标签文本。蒙版或滤镜不可用时保留原前景。取色所用的 SVG 蒙版与新版 WebGL2 表面属于不同功能。用同一主题检查滚动、延迟加载图片和键盘焦点，确认每枚图标只显示一种颜色。

## React 接入

使用支持 `browser` 导出条件的打包器时，React 组件包自动加载 CSS。使用源码时显式加载 `appearance.css`。样式范围和依赖见[项目接入](integration.md)。

```tsx
import { LiquidGlass } from "@xudong7587/sunny-ui-design-system";

export function Toolbar({ save }: { save: () => void }) {
  return (
    <LiquidGlass variant="glass2" radius={999} tint={0} blur={0}
      className="sunny-glass-toolbar" role="toolbar" aria-label="编辑操作">
      <button type="button" onClick={save}>保存</button>
    </LiquidGlass>
  );
}
```

显式 `LiquidGlass`、`useLiquidGlass` 和 `enhanceLiquidGlass` 未传 `variant` 时沿用 `glass`。要用新版需传 `variant: "glass2"`。需要控件交互时看 [22 类控件](glass-controls.md)，例如普通筛选框使用 `StudioSearch`，分层结果使用 `GlassSearch`。

## 原生网页批量接入

可使用打包器导入以下两个路径，运行时不需要 React。把材质标记放在传给 `installLiquidGlass` 的根元素上。根元素默认是 `document.documentElement`。

```html
<section id="workspace" data-material="glass2">
  <nav data-sunny-surface aria-label="视图切换">
    <button type="button">列表</button>
    <button type="button">网格</button>
  </nav>
  <div data-sunny-surface><label>搜索 <input type="search"></label></div>
</section>
```

```js
import { installLiquidGlass } from "@xudong7587/sunny-ui-design-system/liquid-glass";
import "@xudong7587/sunny-ui-design-system/liquid-glass.css";

const root = document.querySelector("#workspace");
const dispose = installLiquidGlass(root);
// 工作区卸载时调用 dispose()
```

批量接入只处理根节点下匹配的元素。挂载范围如下。

| 范围 | 匹配元素 |
| --- | --- |
| 两种液态玻璃、雾面和极光 | `.topbar`、`.sunny-picker`、`.task-dialog`、`dialog.detail` |
| 仅 `glass2` 新增 | `.sunny-editor`、`[data-sunny-surface]`、Studio 的导航选中项、分区选中项、外观入口、按钮组和主按钮微调 |
| `glass2` 的 `.sunny-studio` 内 | `button.btn`、`button.icon-btn`、`.sunny-glass-open`、`.seg button`、`.sunny-dock-face button[aria-current]`、`.sunny-dock-face button[aria-expanded=true]` |

如果已有项目的按钮类名不同，在挂载前传入 `configureStudio({ glass2Selector: "button.action, .filter-bar" })`，也可在原生网页传 `installLiquidGlass(root, "button.action, .filter-bar")`。选择器只在 2.0 下生效。优先指定稳定的类名，避免把整页或长列表中的每项都做成独立镜片。

自定义容器优先使用 `data-sunny-surface`。批量接入会跳过已挂载的镜片、原版控件标记 `.sui-lg` 和由卡片控制器管理的 `[data-sunny-card]`。每组操作只标记最外层。输入框、图片等不能容纳画布的节点，请给可定位的包裹元素加标记，并让内部输入区背景透明。新增节点、移除节点或切换根材质后会重新匹配。已调用 `configureStudio` 的项目无需再次安装全局监听。

自行管理底栏或卡片时，可从源码 `./appearance/dock-glass` 导入 `createGlassDock`、`createGlassCard` 和 `glassPresets`，同时加载完整 `appearance.css`。先在 `document.documentElement` 选择 `data-material="glass2"` 再创建实例。挂载后调用 `update(partial)`，切换渲染方式或卸载前调用 `dispose()`。

仅挂载一个已有节点时，在挂载后执行以下代码。元素移除前调用返回的清理函数。

```js
import { enhanceLiquidGlass } from "@xudong7587/sunny-ui-design-system/liquid-glass";
import "@xudong7587/sunny-ui-design-system/liquid-glass.css";

const dispose = enhanceLiquidGlass(document.querySelector(".toolbar"), {
  variant: "glass2", radius: 22, tint: 0, blur: 0, swell: false,
  except: ".underlay-text"
});
```

无打包器时，完整复制构建产物 `dist/` 到站点目录，通过 `<link rel="stylesheet" href="./dist/dom-styles.css">` 引入样式，在 `<script type="module">` 中从 `./dist/liquid-glass.js` 导入函数。保留同次构建的依赖分块和相对目录。使用本地 HTTP 服务验证，双击查看时可用仓库的离线演示。

## 处理已有样式

1. 先检查处理对象的外层定位、尺寸、圆角和层叠上下文。用一个可容纳画布的节点承载镜片，保留其原来的 `fixed`、`sticky` 或 `absolute` 定位。普通块可用 `position: relative`。
2. 只在这个节点上清理宿主旧版的实色背景、重复的 `backdrop-filter`、内阴影与模拟高光的伪元素。业务文本、可点击图标及焦点提示放在前景。避免用全局 `canvas` 规则强制宽高或隐藏画布。
3. 新版完成首帧后，镜片节点带有 `data-glass-ready`。遇到看不到折射的情况，先检查材质 ID 和实际导入入口，再检查样式与资源是否加载、宿主能否显示画布、是否启用了回退。首帧前保留可读的 CSS 表面。
4. 独立批量接入与单节点绑定选一种。热更新、路由切换和卸载时释放旧绑定。只在背景持续运动时开启 `live: true`，普通滚动无需开启。

## 采样、可读性与回退

新版在浏览器内根据 DOM 近似绘制背景。动态内容通过共享的 WebGL2 上下文处理。跨域图片可能因 CORS 限制被略过，复杂滤镜、旋转、蒙版和伪元素不会完整复现。常规镜片可用 `data-glass-skip` 排除特定子树。敏感页面避免整页转场。使用 CSS `zoom` 的宿主应检查相邻文字、弹层及固定工具条的采样位置。

在原生增强器上，文档根元素的 `data-low="true"`、`data-playing="true"` 或 `data-glass-suspended="true"` 会请求 CSS 回退。排查时核对这些状态是否已随宿主业务恢复。

无 WebGL2 时回退到 CSS。使用 `renderer="blur"` 可给显式镜片选择 CSS 路径。浏览器不支持背景滤镜、启用减少透明度或强制色时，应保证内容在实色表面上清晰可读。独立使用原版时，宿主需提供 `--surface` 和 `--text`。极光玻璃还使用 `--accent` 和 `--accent-2`。保留宿主现有内容安全策略。

## 历史实现

2.1 引入圆角法线与 SVG 位移纹理，2.3 将底栏与卡片的四项光学参数联动，2.4 接入 22 类玻璃控件。旧 `glass` 的 SVG 处理仍用于兼容已有页面。新版 `glass2` 的引擎与镜片共享代码见 `glass-ui/engine.ts`、`glass-ui/layer-runtime.ts` 及 [NOTICE](../assets/appearance/glass-ui/NOTICE.txt)。保留目录中的全部授权文件。
