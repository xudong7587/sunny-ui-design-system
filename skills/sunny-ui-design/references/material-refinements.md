# Sunny UI 2.2 六材质扩展

2026-11-19 用户对比 SunnyUI 与 SunnyTV 后选定更新六项：`marble` 大理石、`metal` 拉丝金属、`linen` 亚麻织纹、`duotone` 双色渐层、`clear` 清晰默认、`mesh` 雾面色场。这些规则在对应范围内优先于基础 `preview.css`。材质 ID 和选择方式保留，未选十项继续原有表现。

## 来源与实现边界

设计参照 SunnyTV Android 1.2.5 的 `NativeAppearance.kt` 与 `Theme.kt`。两文件与本轮对比使用的 1.2.4 材质实现相同。网页使用 CSS 与本地生成的纹理适配原生绘制，不把浏览器结果声称为 Android 逐像素渲染或实体电视验收。

`assets/appearance/material-refinements.css` 提供六项的阅读底色、渐变、纹理回退及面板/控件样式；`material-refinements.ts` 负责纹理增强。静态纹理文件放在同目录的 `textures/`，完整复制 appearance 目录时一并带上。`appearance.css` 导入扩展，`configureAppearance` 自动初始化。仅参考通用绘图参数，不搬入 SunnyTV 业务代码。原始 `preview.css`、`presets.ts` 保持字节不变。

| ID | 当前设计要点 |
| --- | --- |
| `marble` | 冷白石面与深色石面分别定义，少量自然弯曲主脉、次脉和分支；避免旧版以扇形色带代替石纹。纹理克制，文字保持清晰。 |
| `metal` | 冷银与蓝灰金属基底，细密、不规则的横向拉丝叠加宽斜高光；避免粗而等距的条带。深色保留可辨识的金属层次。 |
| `linen` | 放大可见的交叉斜织纹，浅色柔和、深色仍可区分；表面维持哑光，不叠金属釉光。 |
| `duotone` | 配色中的主色、辅色与点缀参与方向渐变，单色与多色按现有配色含义处理；浅深分别保持阅读底色，不改色盘 ID 或存储值。 |
| `clear` | 中性实色作为内容阅读面，以主题色柔影表达层次，移除装饰描边。 |
| `mesh` | 将主色、辅色、点缀形成的三处柔和色场落到材质表面；与方向渐变区分，深色仍能看到色场。 |

六项面板采用 18px 基础半径再乘 `--corner-scale`，继续响应 `tight/default/round`。`.panel/.appearance-pop/.popover/.task-dialog/dialog.detail` 采用 `corner-shape:round` 对应 Compose 普通圆角，其余组件保留原有几何；不将面板半径套给所有按钮。表面使用主题色柔影，移除装饰描边；键盘焦点、选中状态、输入可辨识性仍须保留。语义主按钮和状态色不涂材质纹理，次要按钮可使用增强。

## 接入与回退

现有 React 接入只需完整复制 appearance 目录，并在挂载前调用 `configureAppearance`。不要只复制生成的两个基础文件而遗漏扩展。支持 `browser` 条件的打包器从包根导入组件时自动加载完整样式，其他环境按需加载 `/styles.css`。

自行管理外观的独立宿主可从包根导入 `installMaterialRefinements()`，其返回清理函数 `()=>void`。常规接入已由 `configureAppearance` 自动调用，无需重复初始化。

仅用静态 HTML/CSS 时可直接加载 `appearance.css`，以原有四个 `data-*` 属性选择外观；JavaScript 增强不可用时仍显示内置 SVG 纹理的 CSS 静态回退。运行时为真实面板和控件添加 `data-sunny-material` 标记与 `--sunny-material-face` 静态 SVG 背景，不替换业务内容或用户的外观选择。

仓库内修改纹理绘制参数后运行 `pnpm textures:materials`，从同一纯绘制函数重新生成 `textures/` 中的六个静态 SVG；独立复制 Skill 时直接带上这些资产，无需运行仓库脚本。

纹理增强响应布局、主题与配色变化，并使用有界缓存；更新可合并到单次 `requestAnimationFrame`，空闲时不持续绘制，不发起网络请求。保留减少透明度、减少动态效果与强制颜色的可读回退；这些模式可以降低纹理和光影。

显式 `.sunny-glass` 或 `[data-sunny-glass]` 组件及其后代的普通面板和控件不附加这六项的纹理增强，Hero 操作同样保留原样。带 `data-sunny-material-preview` 的六种缩略图是独立预览，即使位于玻璃外观浮层内仍显示自己的材质。自定义 CSS 配色先转换到 sRGB，再参与原生参数对应的混色。增强纹理使用 `data:image/svg+xml`；宿主 CSP 不允许该图片来源时保留底层 CSS 回退和不透明阅读底色。同源静态 SVG 也不可加载时保留实色，文字和控件仍可读。

## 保持的契约

- 其余十种材质不套用六项的新阴影、边线或圆角规则。
- `glass/frosted/aurora` 继续既有玻璃路径，新增 `glass2` 由独立引擎处理。两种液态玻璃均不叠加六材质的纹理。具体规则见[光学与存储](liquid-glass.md#光学与存储)。
- 明暗、材质、配色、圆角继续独立保存；已有 `<prefix>-theme/material/color/corner/glass-opacity` 值、旧值兼容和跨标签同步保留，不新增迁移要求。
- 配色预设、字体、业务布局与交互职责保持；缩略图属于材质选择提示，实际验收以真实面板与控件为准。

本文件规定设计与接入契约，实际执行的本地检查及未覆盖浏览器应写入单独版本验证记录。
