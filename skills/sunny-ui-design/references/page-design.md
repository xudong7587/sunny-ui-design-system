# 按用户要做的事组织页面

先从项目里找出一个真实对象、一条最常用的操作路径和操作成功后的结果。画首屏时，先放用户做决定需要看的内容，再放操作。试着去掉摘要、标签和外框，逐项加回能帮助识别、比较或操作的部分。沿用宿主路由和权限，示例中的业务名换成项目自己的词。

## 先选结构

| 用户此刻要做什么 | 首屏主体 | 什么时候换布局 |
| --- | --- | --- |
| 了解产品，决定是否试用 | 一句具体用途、产品实景、一个下一步 | 用户已经登录并且有未完成工作时，直接回到工作区 |
| 找出哪条记录需要处理 | 查询条件和按优先级排列的记录 | 靠图像辨认时用图库，需逐列比较时用表格 |
| 调整内容并看效果 | 预览与影响结果的参数 | 只改名称等少量字段时，就地编辑 |
| 浏览作品并查看细节 | 封面、标题和区分同名作品的字段 | 打开详情后突出当前作品，缩减周边推荐 |

下列尺寸是宿主内容区的起点，按最长文本、素材比例和可用宽度调整。全局导航和面板尺寸沿用 [Studio](studio.md)。

### 产品官网 · 让访客看懂一次操作

以排版工具为例。首屏左侧用「把一篇文章排成可打印的小册子」作标题，下方给出支持的输入和输出，主操作连到真实的「导入文稿」。右侧展示同一份文稿的编辑画面与排版结果。若产品只能下载，主操作改为对应平台的下载链接。缺少可公开素材时，展示真实输入与输出的文本对照。

宽屏用 `minmax(0, 5fr) minmax(0, 7fr)`，间距 `clamp(24px, 4vw, 64px)`。内容宽度不足 760px 时按标题、操作、示例顺序单列。下一段围绕用户最关心的问题展开，例如装订前如何检查跨页效果。单页官网保留锚点导航，不给每段文案套面板，也不添加后台式统计、虚构客户或无去向的按钮。

### 管理队列 · 让数字直接通向记录

在 `StudioShell` 内放「导入任务」和「新建导入」。把搜索、状态筛选、排序与表格放在同一块 `.panel` 内。行内按文件名、状态、更新时间、可执行操作对齐。窄屏把时间移到文件名下，仍需比较的列允许在表格内横向滚动。多选后再显示批量操作。

如果用户经常按状态排查，用一组 `StudioMetrics` 代替重复的筛选卡。下面接收当前查询范围内、分页前的完整数据。服务端分页时改用同一查询返回的汇总值。把 `select` 绑定到宿主的状态筛选和页码重置操作，另保留清除筛选的入口。

```tsx
import { CheckCircle, Clock, Hourglass, Warning } from "@phosphor-icons/react";
import { StudioMetrics } from "./appearance/Studio";

type Status = "waiting" | "running" | "done" | "failed";
const groups = [
  ["waiting", "排队中", Hourglass], ["running", "处理中", Clock],
  ["done", "已完成", CheckCircle], ["failed", "失败", Warning],
] as const;

export function QueueSummary({ rows, select }: {
  rows: readonly { status: Status }[];
  select: (status: Status) => void;
}) {
  if (!rows.length) return null;
  const totals = { waiting: 0, running: 0, done: 0, failed: 0 };
  for (const row of rows) totals[row.status]++;
  return <StudioMetrics items={groups.map(([key, label, Icon]) => ({
    label, value: totals[key], icon: <Icon/>,
    onClick: totals[key] ? () => select(key) : undefined,
  }))}/>;
}
```

只有一个总数时放在列表标题旁。无结果时区分「还没有导入过文件」和「没有符合筛选条件的记录」，分别提供首次导入和清除条件。请求失败保留条件并给出重试入口。

### 视觉编辑 · 让改动能被核对

以海报制作为例。条件挂载 `StudioEditor`，把与导出共用同一份草稿的画布传入 `preview`。输出 1200 × 1600 像素时，用 `aspect-ratio: 3 / 4` 等比缩放预览。右侧按画面裁切、标题排版、导出设置分组，使用小标题和间距分隔。缺图和文字超出安全区时，在对应字段旁提示。

编辑器上限 1080px，左右约 1.32∶1。≤835px 时全屏，先预览再调参数。将「取消」「保存」传入 `actions`，关闭与 Escape 共用 `onClose` 的草稿逻辑。保存失败保留输入。只有产品具备独立发布流程时，才另外提供发布操作。

### 媒体目录 · 让图片承担识别工作

同级栏目交给 `StudioSections`，排序和过滤放在结果前。海报用 2∶3，横向视频用 16∶9。同一列表统一比例并预留缺图位置。标题最多两行，下方只留年份、作者或进度等辨别信息。用真实链接进入详情，返回时恢复搜索、滚动位置和焦点。

以下网格放在内容区，直接以链接作为子项。列数随可用宽度变化，320px 窄屏的常规主区可排两列，结果只有一条时保留正常海报宽度。

```css
.catalogue {
  display: grid;
  gap: 20px 12px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 156px), 1fr));
}
.catalogue > a { min-width: 0; color: var(--text); overflow-wrap: anywhere; }
.catalogue img { display: block; width: 100%; aspect-ratio: 2 / 3; object-fit: cover; }
@media (max-width: 475px) {
  .catalogue { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
```

## 保持共用质感

- 保留 [17 种材质、10 种单色和 16 种多色](design-standard.md)。用 `clear` 配 `blue` 检查密集表格，用 `paper` 配 `celadon` 检查长文，分别用 `glass` 和 `glass2` 配 `catppuccin` 检查图文混排。这些是验收组合，切换页面时保留用户选择。
- 正文、次要信息和主操作分别使用 `--text`、`--text-2`、`--accent`。状态同时写明文字。一个独立阅读区域只给最外层加 `.panel` 或 `data-sunny-card`，里面用留白、对齐或 `--rule` 分隔。图片网格直接排列图文，避免给每张海报、标题和按钮重复套玻璃。
- 在 1440、960、390、320px 下走完主要操作，再用空数据、单条、长标题、缺图和失败重试复查。检查最后一项能否点到、键盘焦点是否清楚、同一主题滚动时[玻璃底栏](liquid-glass.md)在明暗背景上是否可读。
