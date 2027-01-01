# 来源与许可

2.5 的「液态玻璃 2.0」和 2.4 引入的 22 类控件使用 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) v4.0 Beta。原生与 React 共用同一套镜片逻辑。上游为 MIT 许可，详见 [NOTICE](../skills/sunny-ui-design/assets/appearance/glass-ui/NOTICE.txt) 与[授权全文](../skills/sunny-ui-design/assets/appearance/glass-ui/LICENSE.txt)。更新时保留组件注释中的第三方授权以及 Tailwind、UI SDK 声明。导入与校验步骤见[开发说明](LIQUID-GLASS.md)。

下文为原版材质和基础样式的来源记录。

2.1 的液态玻璃是用户新增授权的设计扩展，来自SunnyTV中已注明来源的圆角透镜数学。上游compose-miuix-ui/miuix固定于153920c7e196de1f1c8188e16162f3ce4864b016，并保留Kyant0/AndroidLiquidGlass来源。仅移植几何算法到网页位移纹理，不复制Android平台或业务代码。独立NOTICE及Apache-2.0全文在玻璃资源目录；其它SunnyUI代码继续GPL-3.0-only。

Sunny UI 2.0 的唯一视觉来源为用户指定的 MediaIndex-UI-Preview/index.html（2026-10-21 提取）。原始 CSS 完整保存在 skills/sunny-ui-design/assets/appearance/preview.css，材质样本、配色目录和圆角来自同一文件，指纹见 design-source.json。

旧 Sunny UI 仓库仅作为 React/Vite 工程与许可基础；其旧设计规则、示意图、主题实现不作为 2.0 的依据。没有复制 MediaIndex 后台、账户、业务 API 或本地调试身份。

README 截图来自该静态预览，全部海报、主视觉画面和缩略图经高斯模糊后保存。截图只说明设计，不代表实际 MediaIndex 业务已经完成或通过验收。

保留 GPL-3.0-only 和 LICENSE。React、Vite、Phosphor Icons 等依赖遵守各自许可；Catppuccin、Nord 等是原稿预设名称，不意味着本项目由这些项目官方提供。
