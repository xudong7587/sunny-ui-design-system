# Sunny UI 2.5 玻璃接入与排查

工作区的「液态玻璃」和「液态玻璃 2.0」分别使用 `glass` 和 `glass2`。升级保留原选择。新版由 [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) 的 WebGL2 引擎处理，原生 DOM 与 React 使用同一份镜片代码。

## 选择入口

- **完整工作区**　从 `@xudong7587/sunny-ui-design-system` 导入 `configureStudio` 与 `StudioShell`。新工作区若要初次使用新版，传 `initialMaterial: "glass2"`。已有用户从「外观」手动切换。参见[接入说明](../skills/sunny-ui-design/references/integration.md)。
- **局部控件**　从同包 `/glass-controls` 导入 `GlassButton`、`GlassSearch`、`RangeSlider` 等。完整清单见 [22 类控件](../skills/sunny-ui-design/references/glass-controls.md)。支持 `browser` 条件的打包器会自动加载对应 CSS。Node 与 SSR 入口不导入 CSS，按需在客户端布局载入 `/styles.css` 或 `/glass-controls.css`。
- **独立镜片**　给 `LiquidGlass` 或 `useLiquidGlass` 传 `variant: "glass2"`。原生网页使用 `/liquid-glass` 和 `/liquid-glass.css`。支持单节点挂载和按属性批量接入，见[示例与选择器](../skills/sunny-ui-design/references/liquid-glass.md#原生网页批量接入)。
- **复制源码**　保留完整 `skills/sunny-ui-design/assets/appearance/`。在应用入口加载 `appearance.css`。构建后的静态站点要一起复制所有依赖分块，并从 HTTP 服务验证带子目录的页面。

## 检查玻璃表面

1. 先确认根上的 `data-material` 或显式组件的 `variant` 是 `glass2`。未指定 `variant` 的独立组件继续走原版。检查两套设置的[存储键](../skills/sunny-ui-design/references/liquid-glass.md#光学与存储)。
2. 检查样式和分块请求。原生镜片会添加画布，首帧完成后标记 `data-glass-ready`。对照无 WebGL2、减少透明度和强制色的回退结果。保留宿主安全策略。
3. 排除原生输入框上的不透明底色、重复的阴影或高光伪元素。只给外层容器添加镜片。检查宿主是否通过全局规则给所有画布强制设置了尺寸。见[宿主样式处理](../skills/sunny-ui-design/references/liquid-glass.md#处理已有样式)。
4. 在有滚动、固定栏、弹层或 CSS `zoom` 的页面检查相邻文字和图片。新版在浏览器本地按 DOM 绘制近似背景，跨域图片、伪元素和复杂滤镜可能与实际画面有差异。敏感区域用 `data-glass-skip` 排除。独立镜片可指定 `except` 跳过选中的前景子树。
5. 切换两种玻璃、切回普通材质并刷新。确认高光、卡片不透明度、底栏圆角及图标取色的值互不覆盖。检查键盘焦点、触控、搜索内容和未保存的草稿。

## 更新上游代码

固定来源和指纹见 [NOTICE](../skills/sunny-ui-design/assets/appearance/glass-ui/NOTICE.txt)。使用与记录匹配的本地注册表快照进行校验。

```sh
node docs/import-glass-controls.mjs registry.json --check
pnpm typecheck
pnpm build
node docs/verify-glass-exports.mjs --consumer
```

需要重新生成时，在审核源文件与授权后去掉 `--check`。导入脚本调用 `docs/split-glass-layer.mjs` 提取共享的 `layer-runtime.ts` 和 `surface-runtime.ts`。保留上游着色器与许可证。CSS 缩放只换算视口采样区域和画布坐标，悬停与拖动的形变仍由引擎处理。

## 版本兼容

2.1 的圆角法线与 SVG 位移纹理、2.3 的底栏和卡片设置在原版中保留。2.4 引入 22 类控件。新增材质独立于原有 16 项基础预设，原来的 `glass`、`frosted` 和 `aurora` 标识保持有效。历史算法的来源及授权见[来源与许可](sources.md)。
