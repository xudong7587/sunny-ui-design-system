# SunnyTV Mac 玻璃不透明度同步

本地工作区：`/Users/sunnydunn/Documents/ChatGPT/SunnyUI`。基线：`e44fc8823599c7158a43d6952d1bd521b2895b0c`，已通过 `git ls-remote origin HEAD` 核对。以上验证在提交前完成。用户随后授权将本批改动提交并推送到 GitHub；本次仅同步源码，不创建新版发行或覆盖 2.1.0 发行资产。远端 CI 结果以对应提交的 Actions 记录为准。

来源：SunnyTV Mac 的 AppModel.swift、SunnySettingsView.swift、SunnyGlass.swift。同步默认11%、0–100%/步长1%、即时预览、三种光学材质和独立持久化；不复制播放器、账号、媒体素材或私有业务代码。网页沿用原有SVG/blur/solid路径，不声称与原生Metal逐像素相同。

## 本地验证

- `pnpm install --frozen-lockfile`：通过，依赖版本与锁文件未变。本机 pnpm 11.25.0，CI声明11.7.0，未运行云端CI。
- `pnpm typecheck`：通过。
- `pnpm build`：组件库及demo通过。
- `NODE_PATH=/Users/sunnydunn/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules node docs/verify-opacity.cjs`：通过默认值、0/100边界、方向键/Home/End、刷新恢复、跨标签、异常输入、三种材质×深浅、320/390/700/1440宽度、强制颜色，无浏览器错误。
- 原 `docs/verify-glass.cjs` 本地副本仅将 msedge channel 改为已安装 Chromium：通过真实背景像素折射、前景清晰、实时背景变化、弹层外侧不压暗、圆角、持久化、跨标签、窄屏和回退检查。
- 原 `docs/verify-base-styles.cjs` 首次失败：历史 design-source.json 指纹 `68be78a4…` 与基线自带 preview.css `40f48d68…` 不一致。已确认当前 CSS 与 `git show HEAD:skills/sunny-ui-design/assets/appearance/preview.css` 完全一致。未修改历史指纹或生成CSS来制造通过。
- 将上述基础样式测试的本地副本明确改为 Git HEAD 的CSS基线后，2496组计算样式比较通过。它证明与当前已提交基线一致，不证明与缺失的原始设计HTML指纹一致。
- `git diff --check`：通过。预览截图 `.local-tests/opacity-control.png` 已人工查看。

未覆盖：Safari/Firefox、Mac原生与网页像素一致性、实体TV。临时本地Vite服务在验证后停止。
