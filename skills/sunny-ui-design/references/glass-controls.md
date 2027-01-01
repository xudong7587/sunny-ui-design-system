# Sunny UI 2.5 · 液态玻璃控件

[桌面实图](images/glass-wide.png) · [手机实图](images/glass-narrow.png) · [上游文档](https://liquidglass.onemorethink.dev/docs)

## 先选交互

工作区保留原有布局。用 `StudioButton` 做新建、保存和取消，用 `StudioSearch` 就地过滤结果，用 `StudioSlider` 编辑数值。这三项在 `glass` 与 `glass2` 两种材质下使用玻璃控件，其他材质、强制色和减少透明度沿用普通控件。玻璃中的一组工具共用一个 `GlassButtonGroup`。阅读面只处理外层。原有 `GlassDock` 负责底栏、图标取色与「更多」，不再叠加另一条 `GlassTabBar`。

需要多来源搜索、带弹性的标签栏或浮层等特定交互时，直接使用下表的 React 组件。显式组件始终采用玻璃样式，按需用 `controls.enabled` 切换为已有原生控件。使用同一份受控输入、选中值和草稿，不能在切换材质时清空它们。

## 接入

组件包要求 React 和 React DOM 19。完整工作区从包根导入，只需上游控件时从 `/glass-controls` 导入。在支持 `browser` 条件的打包器中，两者分别自动加载完整样式和控件样式。手动管理时按需导入 `/styles.css` 或 `/glass-controls.css`。基础按钮的 `tinted` 用自定义类设置背景色和文字色。工具类已经生成，宿主无需安装 Tailwind。

复制源码时保留完整 `assets/appearance/` 及其中的 `glass-ui/`，引入 `appearance.css`。下方命令安装源码方式所需的依赖，已有项目先核对 React 版本。使用组件包时 UI SDK 由包引入。

```sh
pnpm add react@19 react-dom@19 @phosphor-icons/react@2.1.10 @ui-sdk/core@0.1.0-beta.13 @ui-sdk/react@0.1.0-beta.13
```

```tsx
import { useState } from "react";
import { configureStudio } from "./appearance/AppearancePicker";
import { StudioButton, StudioSearch, StudioSlider, useStudioGlassControls } from "./appearance/StudioControls";
import "./appearance/appearance.css";

// 在客户端入口初始化一次，沿用宿主的存储前缀。
configureStudio({ storagePrefix: "my-app", initialMaterial: "glass2" });

export function Tools({ names, create }: { names: string[]; create: () => void }) {
  const [query, setQuery] = useState("");
  const [scale, setScale] = useState(100);
  const controls = useStudioGlassControls();
  return <>
    <div className="sunny-actions">
      <StudioSearch label="搜索项目" placeholder="搜索项目" value={query} onChange={setQuery}/>
      <StudioButton primary onClick={create}>新建项目</StudioButton>
    </div>
    <StudioSlider controls={controls} label="文字大小" min={80} max={160} value={scale} onChange={setScale}/>
    <ul style={{fontSize: scale + "%"}}>
      {names.filter(name => name.includes(query.trim())).map(name => <li key={name}>{name}</li>)}
    </ul>
  </>;
}
```

## 控件索引

| 使用场景 | 从 `GlassControls.ts` 导入 | 连接宿主 |
| --- | --- | --- |
| 单次操作 | `GlassButton` | `onClick`，支持图标、禁用、链接和异步等待 |
| 异步主操作 | `GlassActionButton` | `onAction` 返回实际任务，提供等待、成功和失败文案 |
| 分段选择 | `GlassTabs` | `options`、`value`、`onValueChange`、`aria-label` |
| 可拖动导航 | `GlassTabBar`、`GlassTabBarPanel` | `items` 和受控选中值，面板值与项目键一致 |
| 流动文字 | `GlassBadge` | 简短状态词，计数继续用 `StudioBadge` |
| 滑动确认 | `GlassSlideToConfirm` | `onConfirm`，保留键盘路径和错误处理 |
| 独立小卡片 | `GlassCard` | 放在画面上，避免给已有 `.panel` 添加第二片镜片 |
| 滑块 | `RangeSlider` | `min/max/step`、`value`、`onChange`、`label`、可选 `valueText` |
| 开关 | `Switch` | `checked` 与 `onChange`，描述放在 `description` |
| 勾选 | `Checkbox` | `checked`、`onChange` 和表单 `name` |
| 选项列表 | `GlassSelect` | `options` 传值与标签，可用 `search` 开启搜索 |
| 工具组 | `GlassButtonGroup` | `GlassButtonGroupItem`、`GlassButtonGroupSeparator`，组内支持方向键 |
| 下拉操作 | `GlassDropdownMenu` | 同前缀的 Trigger、Content、Item，操作用 `onSelect` |
| 就地说明 | `GlassPopover` | Trigger、Content、Title、Description、Close |
| 分组菜单 | `GlassMenu` | 支持子菜单、单选和复选项 |
| 多来源搜索 | `GlassSearch` | `layers` 提供 `items` 或带 AbortSignal 的 `search`，选择后执行 `onAction` |
| 受控输入 | `GlassInput`、`GlassInputError` | `value` 与 `onValueChange`，为清空按钮提供中文 `clearLabel` |
| 模态确认 | `GlassDialog` | Trigger、Content、Title、Footer、Close，复杂编辑仍用 `StudioEditor` |
| 折叠内容 | `GlassAccordion` | Item、Trigger、Content，设置稳定的 `value` |
| 通知 | `GlassToaster`、`toast` | 在宿主根挂载一次，实际成功后才发成功提示 |
| 日期与时间 | `GlassDateReel` | `mode`、`locale`、`value` 和 `onValueChange`，按业务处理时区 |
| 页面转场 | `sweepPage`、`sweepFrom` | 返回 false 时直接执行页面变更。尊重减少动态 |

## 参数、降级和验证

- 「主按钮微调」的六项比例、默认值、旧键和恢复逻辑见[光学设置](liquid-glass.md)。`useStudioGlassControls()` 读取当前材质的设置。`enabled` 决定是否使用玻璃控件，`glass2` 表示当前选中了新版材质。`field` 可传给按钮、输入和分层搜索，`slider` 可传给滑块，`color` 供开关和复选框使用。滑块高光和折射作用在按住时的镜片。背景色、卡片和底栏各自的不透明度保持独立。
- `field` 的清透预设将高光、阴影、折射映射为上游的 1 倍。高光按百分比与 17 的比值开方，阴影和折射分别除以 59 和 66，磨砂共用 `glassFrostPx`。直接使用其他原版控件时沿用其原有光学参数。需要全组统一玻璃类型可用 `GlassSurfaceProvider`。
- 新控件的 WebGL2 渲染会在浏览器本地用 DOM 绘制近似背景。受跨域限制的图片可能略过，伪元素、旋转和滤镜无法完全还原。敏感区域可用 `data-glass-skip` 排除常规镜片采样，不要在含敏感内容的页面使用整页转场。无 WebGL2 时仍保留 CSS 表面和交互。新版 `glass2` 的底栏、卡片、弹层和独立 DOM 镜片共用同一引擎。原 `glass` 的底栏和卡片保留 SVG/CSS 路径。
- 在工作区分别切到两种液态玻璃后测试搜索、清空、编辑保存和键盘调节，切回普通材质确认查询仍在。演示站 `?glass` 为明信片工作室，搜索「海岸」并调整色相，预览后保存快照，再编辑并滑动还原。示例数据只在本次页面内保留。
- 源码来自 [Liquid Glass UI v4.0 Beta](https://github.com/bilalgursen/liquid-glass)。固定来源、MIT 许可证和适配范围见 [NOTICE](../assets/appearance/glass-ui/NOTICE.txt)。不可用上游整目录直接覆盖带样式标记和类型适配的文件。
