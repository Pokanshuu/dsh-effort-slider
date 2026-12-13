# dsh-effort-slider

把 DeepSeek Harness 输入框模型菜单里的「推理等级」列表换成一条 **Codex 风格**的内联滑块。

原来的菜单里，推理等级是一行列表；这个插件把它换成了直接长在菜单里的滑块：上面是当前档位名，下面是模型入口，再下面是滑道。拖动只预览，松手才提交一次；拉满时整条转紫，带一道扫光，圆钮背后有柔和粒子在滑道内向后流动、到末端渐隐。

| 关闭 | Low |
| --- | --- |
| ![关闭](assets/state-off.png) | ![Low](assets/state-low.png) |

| High | Max |
| --- | --- |
| ![High](assets/state-high.png) | ![Max](assets/state-max.png) |

最高档近看一下流动粒子：

![最高档粒子](assets/preview-2.png)

## 它做了什么

- 「推理等级」一行变成内联滑块块，档位名居中（非最高档为蓝色，最高档为紫色）。
- 模型入口（`DeepSeek-V4.1-Flash ›`）并入这一块，菜单里只剩这一个二级入口，点它进模型列表。
- 档位来自当前模型适配器公布的能力：公布几档就画几个点，包括 `off`（显示为「关闭」）；适配器没有默认档时，最前面补一档「默认」。
- 拖动只改预览，松手（或松开方向键）才通过会话目录提交一次选择，所以触发按钮上的文案和 `/model` 弹窗同步。
- 按压反馈（圆钮放大、滑道压暗）、阻尼跟随（每帧 0.34）、松手吸附最近档位。
- 最高档：紫色渐变 + 扫光带 + 圆钮身后流动的柔和粒子，粒子被裁在滑道内并在末端渐隐。

## 安装

市场安装：通过 [dsh-market](https://github.com/dsh-market/dsh-market) 或 `dsh plugin add`。

从仓库安装：

```sh
dsh plugin add github:Pokanshuu/dsh-effort-slider
```

也可以本地目录安装（插件 → 添加插件 → 本地文件夹）。

没有构建步骤：浏览器侧是现成的 `client.js` 模块，Host 侧是空的 `apply()`，这个 bundle 只提供 UI。

## 已知限制

- 菜单卡片宽度 240px，滑块跟随该宽度。
- 内置的「模型」「推理等级」两行仍由核心渲染，插件无法注销，只能在自己的块挂载期间隐藏它们（通过 label slot 的 `data-provider-id` 与相邻行定位），卸载时恢复。DSH 若调整菜单结构，可能出现重复行，但滑块本身不受影响。
- 关闭团队协作仍走官方的「智能体团队协作」行：客户端插件在这里拿不到 `remote.agentTeams`（`ctx.get('remote')` 不可用，把 `remote` 加进插件依赖又会让整个插件挂起），所以内联开关没有硬上，避免"点了没反应"。
- 系统开启「减少动态效果」时关闭扫光与粒子。

## 开发

`client.js` 就是全部 UI，它挂在模型菜单的两个扩展点上：

- `conversation.input.model.options` — 内联块（`order: -1`）；
- 样式通过 `ctx.effect` 一次性注入，没有 CSS Module。

插件目录被链接进 profile，改 `client.js` 会热更新菜单。`docs/DETAIL.md` 记录了布局数值与选择该 slot 的理由。

## 可选：`apply-codex-ui-patches.ps1`

不属于本插件的功能。这个脚本给已安装的 `@michengai/dsh-codex-ui` 打两个与本插件无关的外观补丁（行内补全的 Tab 键帽字体与内边距、输入栏底色 64% 且三圈描边叠成粗线）。幂等、会在同目录留一份 `.bak`、并打印改了哪些项。codex-ui 升级或重装后再跑一次即可：

```powershell
pwsh -NoProfile -File ./apply-codex-ui-patches.ps1
```

两处都已反馈给上游；等 codex-ui 自己修好，这个脚本就是空操作。
