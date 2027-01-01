# Sunny UI 2.4 接入说明

新项目先阅读 [Studio 页面与交互](studio.md)。完整复制 `assets/appearance/`（含纹理、许可证与 NOTICE），在客户端挂载前调用一次 `configureStudio`，设置项目专属前缀。源码使用 React 与 React DOM 19、TypeScript、`@phosphor-icons/react`，还需要 `@ui-sdk/core@0.1.0-beta.13` 和 `@ui-sdk/react@0.1.0-beta.13`，要求支持原生 popover、dialog 的现代浏览器。老项目沿用自己的存储前缀和路由，SSR 放到客户端入口。

```tsx
import { useState } from "react";
import { Folders, Star } from "@phosphor-icons/react";
import { configureStudio } from "./appearance/AppearancePicker";
import { StudioShell } from "./appearance/Studio";
import "./appearance/appearance.css";

configureStudio({ storagePrefix: "my-app" });
const pages = [
  { id: "projects", label: "项目", icon: <Folders/> },
  { id: "favorites", label: "收藏", icon: <Star/> },
];
export function App() {
  const [active, setActive] = useState("projects");
  return <StudioShell brand="我的工作区" items={pages} active={active} onSelect={setActive}>
    <section className="panel panel-pad"><h1>{pages.find(p => p.id === active)?.label}</h1></section>
  </StudioShell>;
}
```

使用 2.4 构建包时，组件和配置函数统一从 `@xudong7587/sunny-ui-design-system` 导入，样式改为同包 `/styles.css`。不要同时引入源目录和构建样式。仓库的 `demo/StudioDemo.tsx` 包含可运行的编辑、预览、筛选、状态和数字角标示例，数据仅保存在本次演示内。

| 用途 | 接入点 |
| --- | --- |
| 外壳 | `StudioShell` 接收 `brand/items/active/onSelect`，`tools/footer` 可选。`items` 为 `{id,label,icon}[]`，用宿主路由驱动，自动包含外观与移动底栏 |
| 页面标题 | `StudioPageHeader` 接收 `title`、可选的 `description` 和 `actions`。操作空间不足会换行 |
| 结果区 | `StudioCollection` 接收 `title`、`count`、`tools`、`empty` 和 `view`（grid 或 list）。直接传入项目子元素，在同一表面处理筛选和空结果。用 `--sunny-item-min` 调整网格最小列宽 |
| 分区 | `StudioSections` 接受同一 `items/active/onSelect` 契约，子元素为当前内容。主导航及分区分别保持可返回的真实页面状态 |
| 常用操作 | `StudioButton`、`StudioSearch`、`StudioSlider` 自动跟随材质切换，使用下方接入示例 |
| 数字与指标 | `StudioBadge count={n}` 放入工具栏按钮；`StudioMetrics items` 每项含 `label/value/icon`，可选 `detail/progress/onClick`，progress 为 0–100 |
| 编辑器 | 条件挂载 `StudioEditor`，`title/preview/actions/onClose` 由宿主传入，子元素是参数区。草稿、保存、关闭和错误恢复归宿主 |
| 单独外观 | `StudioAppearancePicker` 已内置主题切换。独立集成时传入 `sample` 作为桌面样例中的按钮组，从 `useStudioAppearance()` 读取 `dock` 和 `dynamicInk`，移动底栏用 `<GlassDock settings={dock} dynamicInk={dynamicInk}>`。详见[外观卡片](appearance-card.md) |
| 玻璃 | [底栏与卡片](liquid-glass.md) 统一参数和清理接口，提供非 React 接入示例。现成应用可在顶层阅读面加 `data-sunny-card`，避免内部重复镜片 |

## 液态玻璃控件

[控件索引和示例](glass-controls.md) 覆盖 22 类交互。整站导入 `/styles.css` 已包含局部样式。单独使用 `/glass-controls` 时导入 `/glass-controls.css`。使用包的应用自行提供 React 与 React DOM 19 以及 `@phosphor-icons/react`。旧版 React 宿主可在升级之前继续使用 2.3，纯 DOM 玻璃入口保持原有依赖。

在已调用 `configureStudio` 的应用中，普通工作区和液态玻璃共用下面这组控件。将 `names` 接到数据源，传入真实的 `onCreate` 操作。宿主拥有搜索词和缩放比例，切换材质时无需迁移这些值。

```tsx
import { useState } from "react";
import {
  StudioButton, StudioSearch, StudioSlider, useStudioGlassControls,
} from "@xudong7587/sunny-ui-design-system";
import "@xudong7587/sunny-ui-design-system/styles.css";

export function ProjectList({ names, onCreate }: { names: string[]; onCreate: () => void }) {
  const [query, setQuery] = useState("");
  const [scale, setScale] = useState(100);
  const controls = useStudioGlassControls();
  const results = names.filter(name => name.includes(query.trim()));
  return <>
    <div className="sunny-actions">
      <StudioSearch label="搜索项目" placeholder="搜索项目" value={query} onChange={setQuery}/>
      <StudioButton primary onClick={onCreate}>新建项目</StudioButton>
    </div>
    <StudioSlider controls={controls} label="文字大小" min={80} max={160}
      value={scale} onChange={setScale}/>
    <ul style={{ fontSize: scale + "%" }}>
      {results.map(name => <li key={name}>{name}</li>)}
    </ul>
  </>;
}
```

## 兼容既有宿主

保留 `configureAppearance` 和 `AppearancePicker` 的经典接口，供已有三档圆角和宿主主题回调使用。`?classic` 演示显式传入 `initialGlass: "light"` 供旧版比对。Studio 直接使用默认「清透」。
2.2 新增[六材质扩展](material-refinements.md)：`marble/metal/linen/duotone/clear/mesh` 使用 `material-refinements.css/ts`，由 `appearance.css` 与 `configureAppearance` 自动接入，直接加载 CSS 的宿主保留静态材质回退。其余十种材质、配色和下方存储契约保持。

2.1 玻璃扩展继续使用 `liquid-glass.ts/css`、`LiquidGlass.tsx` 和对应 NOTICE/LICENSE。`configureAppearance` 仍自动增强玻璃导航/弹层；显式组件和独立网页入口见[玻璃接入](liquid-glass.md)。六材质更新不改动玻璃路径。

## 文件与职责

完整复制 `assets/appearance/`：`preview.css` 是基础原稿样式，`presets.ts` 是生成的预设；`appearance.css` 按顺序导入基础、玻璃和六材质扩展，并适配原生 popover 位置；`AppearancePicker.tsx` 负责 React 行为。按本页开头安装匹配版本的 React、图标库与 UI SDK。不要只复制两个生成文件而遗漏扩展。

```tsx
import { AppearancePicker, configureAppearance, useAppearanceTheme } from "./appearance/AppearancePicker";
import "./appearance/appearance.css";
configureAppearance({ storagePrefix: "my-app" });
function Toolbar() {
  const [theme, setTheme] = useAppearanceTheme();
  return <AppearancePicker theme={theme} onThemeChange={() => setTheme(theme === "light" ? "dark" : "light")} />;
}
```

`configureAppearance` 在 React 挂载前调用，同时初始化玻璃与六材质纹理增强。SSR 框架中组件放客户端入口。构建包导入 `@xudong7587/sunny-ui-design-system`，并显式导入同包 `/styles.css`。

独立宿主若自行管理四个 `data-*` 属性，可从包根导入 `installMaterialRefinements` 初始化六材质纹理；它返回清理函数，卸载宿主时调用。不使用 JavaScript 时直接加载 `appearance.css` 即可显示 CSS 静态回退。增强按布局、主题和配色变化更新本地纹理，不请求网络或启动持续逐帧循环；仍需由宿主管理自己的外观选择与存储。

## 样式范围

基础 CSS 包含 body、button、h1、table.tbl 及 app / panel 等全局类，适合全站接入。不要在现有宿主中盲目追加：先检查类名冲突、字体和层叠，再映射现有组件结构。业务内容和布局扩展放宿主文件；视觉以基础样式叠加授权扩展后的实际结果为准，六项材质使用 2.2 规则，玻璃底栏与 液态玻璃卡片使用 2.3 扩展，原有浮层和显式组件保留 2.1 能力，其余保持基础样式。不要补回 Sunny UI 1.x 样式。

```tsx
<section className="panel panel-pad">
  <header className="panel-head"><div><h2>标题</h2><small>说明</small></div></header>
  <p>当前内容</p>
  <label className="field">名称<input className="input" /></label>
  <button className="btn primary">保存</button>
</section>
```

## 四维与持久化

Studio 初始为 light / clear / blue / 舒展。六档圆角存储在 <prefix>-corner-level，根节点标为 data-corner="custom" 并写入半径和比例。点击其他选项不重置玻璃值。

经典接口的旧契约如下。

DOM：data-theme / data-material / data-color / data-corner。存储键：<prefix>-theme/material/color/corner；默认前缀 sunny-ui。默认 light / soft / blue / default。旧 accent 存储键仅作为 color 缺失时的回退；旧材质 default → clear、blocks → satin。未知项分别回退 light / soft / blue / default。

选择即时写 DOM 并通过事件同步同页实例，storage 事件同步同源标签页。存储被禁止时只保证当前标签会话选择，无法刷新恢复。theme hook 的 setter 接收 Theme 值；外观 UI 由 onThemeChange 回调同步。

## 1.x 迁移：视觉不保留

| 原入口 | 2.0 对应 |
| --- | --- |
| .appearance-surface | .panel；根据内容加 .panel-pad |
| .appearance-surface-inner | 根据内容选 .entry-card / .step-card 等，不再有统一内层材质 |
| .appearance-control | 输入用 .input，按钮用 .mini-btn / .btn，图标用 .icon-btn |
| .appearance-sidebar | .sidebar（含原稿布局） |
| .appearance-dialog | 业务弹窗用 .task-dialog / dialog.detail；外观由组件负责 |
| --material-fill / edge / blur | --mat-fill / edge / blur |
| --shadow-card | --mat-shadow |
| --material-control / control-shadow | --mat-control / control-shadow |
| data-accent | data-color |

Studio 的 `studioMaterials` 使用最新展示名「液态玻璃」，ID 仍为 `glass`。导出 materials / single / multi / corners 来自原稿；accents 是 single 与 multi 的联合，多色 light/dark 是三元组，单色是色值字符串。Material 正式 ID 为 clear，旧 default 只在读存储时兼容。新增 Corner / Color / Material 类型。经典接口保留 soft 和 1.9 圆角比例。

原生 popover 需要支持该 API 的现代浏览器。面板支持原生外部点击和 Esc 关闭；移动端遵循原稿底部浮层。它不使用模态焦点陷阱，Tab 按页面顺序操作。业务确认弹窗使用原生 dialog，按宿主行为处理。

## 更新设计来源

只有基础设计稿本身更新时，才在仓库中运行 `node docs/import-preview.cjs <已确认的HTML路径>` 重新生成 `preview.css`、`presets.ts` 与来源指纹。导入只执行预设数组字面量，不执行 HTML 的业务脚本。2.2 六材质更新单独维护 `material-refinements.css/ts`，保持生成文件字节不变；2.1 玻璃扩展继续独立维护。运行类型检查、构建和相关浏览器检查后再交付，分别记录更新项与保留项的实际结果。
