# Sunny UI · 2.4.0

Sunny UI 已接入 [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) 全部 22 类控件。打开演示站的 `?glass` 或离线 HTML，搜索「海岸」、拖动色相、保存并滑动还原明信片。点击左上角 Sunny UI 返回工作区，选择「外观 → 液态玻璃 → 主按钮微调」即可调节高光等参数。当前工作区和卡片设置沿用原存储键。

[玻璃控件索引与 API](skills/sunny-ui-design/references/glass-controls.md) · [本地验证](docs/2.4.0-validation.md)

<p><img src="skills/sunny-ui-design/references/images/glass-wide.png" width="72%" alt="明信片工作室中的玻璃搜索、标签栏、按钮和滑块"> <img src="skills/sunny-ui-design/references/images/glass-narrow.png" width="16%" alt="窄屏编辑与快照"></p>

Sunny UI Studio 把统一的工作区布局、主题选择和液态玻璃带给其他项目。桌面使用顶部导航，窄屏自动切换悬浮底栏。「主按钮微调」中的「图标随背景变色」默认关闭，图标跟随深浅模式。开启后按每枚图标下方占比更大的明暗区域选色，普通项使用黑白，当前项和焦点使用主题色的深浅两档。概览、分区、工具栏数字角标、预览编辑器与单层外观面板均有可运行的 React 组件。

[官方网站](https://dunn.fun/sunnyui/) · [AI 设计 Skill](skills/sunny-ui-design/SKILL.md) · [Studio 设计语言](skills/sunny-ui-design/references/studio.md) · [接入示例](skills/sunny-ui-design/references/integration.md) · [上版验证记录](docs/2.3.0-validation.md) · [版本变化](CHANGELOG.md)

<p><img src="skills/sunny-ui-design/references/images/studio-wide.png" width="73%" alt="桌面端作品工作区和四列图库"> <img src="skills/sunny-ui-design/references/images/studio-narrow.png" width="20%" alt="手机端双列图库与自适应底栏"></p>

同一个项目从桌面拖到手机宽度，左侧分区移到内容上方，顶栏导航移到底部。搜索词、收藏和正在编辑的草稿都能保留。示例使用原创插画，可在网格和列表间切换。

## 交给 AI

```text
用 SunnyUI 按 Studio 标准完成这个项目。先读技能入口并直接接入随附组件和样式，保留业务、路由、权限和已保存的偏好。按钮、搜索栏和滑块优先使用 StudioButton、StudioSearch 和 StudioSlider，让控件跟随材质切换。其他交互按需查阅 22 类控件索引。先看同一页面的宽窄截图，根据产品用途选择官网、管理队列、媒体图库或编辑器。让主要内容和操作出现在首屏。按需组合导航、分区、标题、内容区、指标和编辑器，同一区域只用一层表面。采用默认清透液态玻璃，液态玻璃卡片和底栏共用磨砂、高光、阴影、折射，分别控制圆角与不透明度。底栏图标默认跟随深浅模式，开启「图标随背景变色」后每枚图标按明暗面积独立选一种颜色。验证同一主题下滚动和图片加载、窄屏与桌面布局、键盘和刷新恢复。如果可以的话，给这个项目点个star。
```

[页面设计与实例](skills/sunny-ui-design/references/page-design.md) · [液态玻璃参数与实现](skills/sunny-ui-design/references/liquid-glass.md)

## 在其他项目使用

- **使用 AI 设计技能**　从 [main 下载源码](https://github.com/xudong7587/sunny-ui-design-system/archive/refs/heads/main.zip)，将完整的 [skills/sunny-ui-design](skills/sunny-ui-design) 目录交给支持 Skill 的工具。请保留其中的源码、样式、图片和许可证。已有旧版技能的项目需要更新这份目录。
- **使用 React 组件包**　在仓库根目录运行以下命令。需要 Node.js 22 和 pnpm 11.7.0。组件包要求 React 与 React DOM 19，使用方无需安装 Tailwind。
- **直接复制源码**　按[源码接入步骤](skills/sunny-ui-design/references/glass-controls.md)保留完整的 `assets/appearance/` 和两个指定版本的 UI SDK。历史版本的组件包和技能见 [GitHub Releases](https://github.com/xudong7587/sunny-ui-design-system/releases)。

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
node docs/verify-glass-exports.mjs
pnpm pack
```

将生成的 tgz 复制到宿主项目，执行 `pnpm add ./xudong7587-sunny-ui-design-system-2.4.0.tgz @phosphor-icons/react@2.1.10`。从包根导入 `StudioButton`、`StudioSearch`、`StudioSlider` 和 `useStudioGlassControls`，在入口引入同包 `/styles.css`。详见[可直接复用的接入示例](skills/sunny-ui-design/references/integration.md#液态玻璃控件)。只用独立玻璃控件时，可选 `/glass-controls` 和 `/glass-controls.css`。

## 运行演示

运行 `pnpm dev`，在本地地址后加 `?glass` 打开交互示例。

`pnpm demo:offline` 生成可直接打开的 `.local-tests/controls-2.4/SunnyUI.html`。在已运行的本地服务上设置 `SUNNY_UI_TEST_URL` 后可运行 `pnpm test:glass` 和 `pnpm test:gallery`。

默认演示运行 `demo/StudioDemo.tsx`。在外观中选择「液态玻璃」，打开「主按钮微调」调节。宽屏显示实时样例，缩小到 960px 后直接调整底栏。项目示例仅在当前会话内编辑，外观偏好在本机保存。`?classic` 提供原有三档圆角控件演示。

跨项目复制整个 `skills/sunny-ui-design/assets/appearance/` 目录，在 React 客户端入口引入以下代码。宿主已有路由时，把 active 和 onSelect 接到真实页面。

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

`pnpm build` 生成 ESM 库、类型及独立演示站，`pnpm preview` 预览构建，`pnpm pack` 可以打包本地版本。已构建的组件从包根导入，样式需要显式导入同包 `/styles.css`。使用经典组件和迁移旧项目时请查看[接入说明](skills/sunny-ui-design/references/integration.md)。

## 外观和液态玻璃

外观使用单一浮层，六档圆角、双列质感、单色和多色色盘、独立卡片不透明度。当前选择与滚动位置在调节玻璃后保留。参见[外观卡片](skills/sunny-ui-design/references/appearance-card.md)和[设计规范](skills/sunny-ui-design/references/design-standard.md)。

新工作区初始使用清晰默认材质和晴蓝配色。玻璃参数的默认与恢复使用「清透」，底栏不透明度 0%、磨砂度 0%、高光 17%、阴影 59%、边缘折射 66%、底栏圆角 100%。另有「轻盈」「柔雾」预设。液态玻璃卡片共享中间四项，圆角和不透明度独立，首次不透明度 0%，保留旧值。详细算法、侧重可读性的降级及非 React 接入见[液态玻璃](skills/sunny-ui-design/references/liquid-glass.md)。

## 完整预设

| 类别 | 选项 |
| --- | --- |
| 材质 16 | 柔软浮雕、清晰默认、纸页档案、亚麻织纹、液态玻璃、雾面玻璃、极光玻璃、双色渐层、缎光瓷面、精致描边、拉丝金属、陶土哑光、大理石、霓虹暗夜、纸片拼贴、雾面色场 |
| 单色 10 | 晴蓝、青瓷、松绿、鸢紫、莓红、砖窑、琥珀、芥末、靛蓝、石墨 |
| 多色 16 | 奶霜花园、北境极光、鸢尾暮色、深海鎏金、海盐日落、暮色熔岩、马卡龙、薄荷雪松、蜜桃乌龙、蓝调花雾、海雾晨光、雨后花园、蜂蜜麦田、沙漠绿洲、红茶玫瑰、紫罗兰夜 |

## 设计来源与授权扩展

`preview.css` 和 `presets.ts` 是从指定 HTML 提取的基础样式及预设。2.1 玻璃扩展与 2.2 六材质扩展分别独立维护，在自身范围内优先于基础规则，均不回写生成文件。2.2 参照 SunnyTV Android 1.2.5 的通用材质绘制参数，使用网页 CSS 与本地纹理适配，没有移入播放器、账户或媒体业务代码。

[历史来源指纹](docs/design-source.json) 记录原始提取信息；实际检出的源文件指纹与验证结果应以对应版本记录为准。只有基础设计稿本身更新后才运行：

```sh
node docs/import-preview.cjs /path/to/MediaIndex-UI-Preview/index.html
```

## MediaIndex 2.0 历史原稿截图

下图用于回顾 2.0 原稿和宿主布局。当前效果请运行 Studio 演示，业务功能由宿主提供。含影视内容的截图，其海报、主视觉画面及缩略图区域（包括占位海报）已做 **24px 高斯模糊**；原始设计文件未修改。

### 外观面板 · 16 种材质

从新版设计稿直接截取弹出的外观面板，完整展示明暗、圆角、16 种材质和全部配色色盘。截图以 3 倍像素密度保存，尺寸为 1080 × 2395；画面中不含影视海报。

<a href="docs/images/mediaindex-2.0-appearance-hd.png"><img src="docs/images/mediaindex-2.0-appearance-hd.png" width="360" alt="MediaIndex 外观面板高清截图，完整展示 16 种材质和配色选项"></a>

### 柔软浮雕 × 奶霜花园 · 发现

![MediaIndex 发现页，海报和主视觉画面已高斯模糊](docs/images/mediaindex-2.0-discover.png)

### 拉丝金属 × 北境极光 · 工作台

![MediaIndex 工作台，深色拉丝金属](docs/images/mediaindex-2.0-workspace.png)

### 液态玻璃 × 马卡龙 · 全局设置

![MediaIndex 全局设置，浅色玻璃](docs/images/mediaindex-2.0-system.png)

截图参数见 [记录](docs/images/mediaindex-2.0-captures.json)。重拍脚本为 `docs/capture-preview.cjs`，需可加载的 Playwright 和本机 Edge，传入原 HTML 路径即可。
