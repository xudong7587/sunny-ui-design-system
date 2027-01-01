# Sunny UI 2.4 设计规范

默认使用 [Studio 页面与交互](studio.md)，对应 `StudioShell`、`StudioSections`、`StudioMetrics`、`StudioEditor` 和 `StudioAppearancePicker`。旧版布局只供既有项目兼容。

2.2 根据用户选定范围更新 `marble/metal/linen/duotone/clear/mesh`，六项以独立 `material-refinements.css/ts` 为当前依据，详见[六材质扩展](material-refinements.md)。原稿生成文件保留，未选十项继续原有规则。

2.4 的 [玻璃控件](glass-controls.md) 覆盖常用操作、滑块、搜索、选择、弹层和过渡。宿主使用 `glass` 时优先接入，其他材质保留对应控件。调节面板与业务控件读取同一份玻璃设置。

2.1 玻璃扩展继续用于 `glass/frosted/aurora` 的指定导航、弹层及显式 `LiquidGlass` 组件。内外圆角保持同心，前景清晰，弹窗外侧不压暗；底栏与 液态玻璃卡片由 [2.3 光学实现](liquid-glass.md) 优先控制，初始和恢复默认使用「清透」。

## 设计依据与优先级

基础样式来自用户指定的 MediaIndex-UI-Preview/index.html，位于 `../assets/appearance/preview.css`，预设位于同目录 `presets.ts`。2.2 六材质扩展和 2.1 玻璃扩展分别在自身范围内覆盖基础规则，当前表现以组合后的实际 CSS 层叠结果为准。**旧 Sunny UI 1.x 规范全部弃用**，不能用旧规则或基础原稿回退已授权的扩展。

## 四维模型

Studio 默认 light / clear / blue / 舒展。圆角为 6 / 10 / 14 / 18 / 22 / 28px 六档，`data-corner="custom"`，比例为半径除以 22。

经典宿主 `html` 使用 `data-theme="light|dark"`、`data-material`、`data-color`、`data-corner="tight|default|round"`。默认 light / soft / blue / default。每个选择单独保存，切换时不重置其他维度；材质可按原稿定义自己的阅读底色，例如 neon 自带暗底，但不修改 theme 选择值。

经典圆角系数 0.42 / 1 / 1.9。面板用 `calc(var(--mat-radius,22px) * var(--corner-scale,1))`；2.2 六材质的面板基础半径统一 18px，其他材质保留各自原值。六项的 `.panel/.appearance-pop/.popover/.task-dialog/dialog.detail` 使用 `corner-shape:round` 对应 Compose 普通圆角；Studio 液态玻璃卡片、底栏及其高光轮廓统一 `corner-shape:round`，其余组件保留原有几何，支持时继续使用基础 `superellipse(1.35)`，不支持时退回 border-radius。按钮等组件仍使用自身半径，不能将面板半径套到所有组件。原稿 pill、status-chip 等包含缩放，圆形色盘保持 50%。

## 16 种材质

| ID | 名称 | 当前设计 |
| --- | --- | --- |
| `soft` | 柔软浮雕 | 连续基底上的连续凸起，控件按下会凹 |
| `clear` | 清晰默认 | 2.2：中性实色阅读面与主题色柔影，内容优先 |
| `paper` | 纸页档案 | 暖纸、纤维、内嵌压痕 |
| `linen` | 亚麻织纹 | 2.2：放大的交叉斜织纹，浅深均可辨识、哑光无釉 |
| `glass` | 液态玻璃 | 清透中心、亮边、悬浮投影 |
| `frosted` | 雾面玻璃 | 更雾更厚，整块贴在墙上 |
| `aurora` | 极光玻璃 | 三色柔光在玻璃后流动 |
| `duotone` | 双色渐层 | 2.2：主题色参与方向渐变，区分单色/多色与浅深阅读底色 |
| `satin` | 缎光瓷面 | 斜向釉光，细腻高光 |
| `outline` | 精致描边 | 只有线和一点底部厚度 |
| `metal` | 拉丝金属 | 2.2：细密不规则横向拉丝、宽斜高光，浅冷银与深蓝灰 |
| `clay` | 陶土哑光 | 暖色、颗粒、影子里没有高光 |
| `marble` | 大理石 | 2.2：冷白/深色石面配自然弯曲主脉、次脉与分支 |
| `neon` | 霓虹暗夜 | 深色面板、边缘发光 |
| `cutout` | 纸片拼贴 | 硬投影和实边线，像贴上去 |
| `mesh` | 雾面色场 | 2.2：表面上的三点柔和色场，深色保留色彩层次 |

材质令牌覆盖整个界面：

| 角色 | Token |
| --- | --- |
| 页面与外壳 | `--mat-page`、`--mat-sidebar`、`--mat-sidebar-shadow`、`--mat-chrome` |
| 面板 | `--mat-fill`、`--mat-edge`、`--mat-shadow`、`--mat-radius`、`--mat-blur` |
| 控件 | `--mat-control`、`--mat-control-edge`、`--mat-control-shadow` |
| 输入 | `--mat-input-shadow` |
| 选中 | `--mat-active-bg`、`--mat-active-shadow` |

各材质可以改变 `--bg` / `--surface` 等阅读基底。不要只换外层阴影，也不要给所有内层补同一种凹陷；内层卡片、输入和按钮按各自组件职责表达层次。2.2 六项移除装饰描边、采用主题色柔影，保留键盘焦点和选中提示；语义主按钮与状态色保持自身颜色，不铺材质纹理。未选十项不套用这些新规则。

## 配色目录

`--accent` 为主色，`--accent-2`、`--accent-3` 为辅助与点缀。单色预设仍包含辅助装饰色，不能折叠成同一主色。成功、警告和错误分别使用 --success / --warning / --danger。浅深基础文字、背景与状态色直接采用原稿；不额外加入旧版自动按钮反色算法。

以下是原稿选择器目录。实际页面色值由 preview.css 中 data-color 和 data-theme 的规则决定；原稿少数色盘元数据与 CSS 有细微差异，保留原状，不自行“校正”。

| 类型 | ID | 名称 |
| --- | --- | --- |
| 单色 | `blue` | 晴蓝 |
| 单色 | `celadon` | 青瓷 |
| 单色 | `green` | 松绿 |
| 单色 | `violet` | 鸢紫 |
| 单色 | `rose` | 莓红 |
| 单色 | `brick` | 砖窑 |
| 单色 | `amber` | 琥珀 |
| 单色 | `mustard` | 芥末 |
| 单色 | `indigo` | 靛蓝 |
| 单色 | `slate` | 石墨 |
| 多色 | `catppuccin` | 奶霜花园 |
| 多色 | `nord` | 北境极光 |
| 多色 | `iris` | 鸢尾暮色 |
| 多色 | `deepsea` | 深海鎏金 |
| 多色 | `coast` | 海盐日落 |
| 多色 | `lava` | 暮色熔岩 |
| 多色 | `macaron` | 马卡龙 |
| 多色 | `cedar` | 薄荷雪松 |
| 多色 | `peach` | 蜜桃乌龙 |
| 多色 | `lavender` | 蓝调花雾 |
| 多色 | `mist` | 海雾晨光 |
| 多色 | `forest` | 雨后花园 |
| 多色 | `honey` | 蜂蜜麦田 |
| 多色 | `oasis` | 沙漠绿洲 |
| 多色 | `ruby` | 红茶玫瑰 |
| 多色 | `nightviolet` | 紫罗兰夜 |

单色色盘为圆点，多色色盘采用主色 → 辅色 → 点缀 → 主色的 conic-gradient。选中使用双层环线。材质选择复用现有缩略图结构；2.2 六项以扩展后的实际表现为准，其余保留原稿 sample，不恢复旧版手绘示意。

## 字体、尺寸与节奏

字体顺序为 PingFang SC、Microsoft YaHei、Noto Sans SC、平台系统字体。正文 14.5px / 1.6；页面 h1 为 clamp(26px,2.4vw,32px)、字重 760；模块 h2 通常 15–16px、字重 700；说明多为 11–13.5px。各组件数值以原稿为准，不叠加其他旧字体规范。

顶栏 70px，主区宽度 93%，上限 1560px，常规顶距 24px。控件随内容与触控需要调整。标题与主要操作同排。

## 组件组合

- 外壳由 `StudioShell` 管理，一级导航不重复出现在侧栏。二级导航用 `StudioSections`。
- 概览共用 `StudioMetrics`，数据定义、操作和状态归宿主。多项指标在单张表面内对齐并用细线分隔。
- 内层：entry-card、step-card、task-card 等按内容选择，不为所有内层添加相同投影。
- 控件：input、btn primary/ghost、mini-btn、icon-btn、switch；输入、次要按钮、主按钮有不同表面处理。
- 状态：pill 的 ok / warn / err / info / idle；进度有轨道和数值，不能用装饰配色替代状态含义。
- 表格：tbl-wrap 内横向滚动，tbl 保持信息对齐。任务卡保留路径、状态、失败原因和操作，局部展开只针对对应项目。
- 外观：采用 [MediaIndex 外观卡片标准](appearance-card.md)：360px 浮层、16px 内边距，质感两列、单色与多色色盘换行，统一缩略图、选中态与窄屏规则。业务弹窗使用 task-dialog 或 detail 的独立结构，不借用外观弹层定位。

## 弹层滚动条

沿用 MediaIndex 弹出卡片的滚动条。轨道与转角透明，滑块取当前主题的 `--muted` 颜色，默认混合 28%，仅在支持精确悬停的设备上加深为 46%。支持 `::-webkit-scrollbar` 时，横纵槽宽均为 10px，滑块留 3px 透明边、圆头，纵向最小高度为 34px，隐藏两端箭头。其余浏览器使用原生 `thin` 滚动条，强制色彩模式交由系统色显示。

`appearance.css` 自动应用到外观浮层、通知与任务浮层及任务详情内容。自定义弹窗在实际滚动容器上加 `.sunny-scroll-area`，并由宿主提供内容高度和 `overflow: auto`。保留原生触摸、滚轮和键盘滚动。

## 响应式与交互

≤1199px 分区转横排，≤960px 主导航转底栏，≤835px 编辑器单列，≤720px 外观底部单层弹出。容器 ≤714px 时概览转两列。使用动态视口和安全区，保留键盘焦点。

通用缓动 `cubic-bezier(.22,.61,.36,1)`，普通反馈约 140–180ms，按压约 .97。仅指定实际变化的属性，悬停限支持悬停的设备。

保留 `prefers-reduced-motion`、`prefers-reduced-transparency`、`forced-colors` 的可读回退，扩展也遵守这些偏好。接入后需验证键盘可达性、焦点、可滚动区域和真实内容阅读；样式一致性不等于全部无障碍指标已认证。

## 截图与验收

README 截图必须来自新版样式。影视海报、主视觉画面、缩略图做高斯模糊，只保存处理后的图像。静态稿截图与真实业务验收应分开说明。

记录实际检出的基础与扩展文件指纹，六项按 2.2 规则验证，未选材质与改动前基线比较。检查 16 材质、浅深、配色与圆角组合，以及 320/390/700/1440 宽度、四维独立、刷新恢复、跨标签同步和未知值回退。历史来源清单与当前源文件不一致时如实记录，不修改生成文件来制造一致。测试结果单独记录，不把规范写成测试通过证明。
