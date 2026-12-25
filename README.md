# 咫尺天涯

> 创建日期：2026-12-25 · 状态：开头 5 分钟可以玩了，等试玩反馈

## 项目一句话目标

一部点开链接就能玩的修仙题材网页 galgame，重点是剧情和人物恩怨。

> 你是宗门里看守魂灯的弟子。人死，灯灭。
> 昨夜，师姐的魂灯灭了。今天早上，她照常来上早课。

## 目录说明

- `AGENTS.md`：给 AI 看的项目边界和工作规则
- `plans/SPEC.md`：目标、禁忌和验收标准
- `plans/CURRENT.md`：现在做到哪、下一步做什么
- `plans/archive/`：历史计划归档
- `docs/story.md`：故事、人物和待定问题（含剧透）
- `docs/opening-draft.md`：开头 5 分钟的定稿文字
- `docs/engine.md`：WebGAL 引擎的用法、验证结果和素材来源
- `engine/`：WebGAL 引擎文件，不进仓库
- `scripts/`：本地预览、对稿检查和占位图生成
- `game/scene/`：剧情脚本
- `game/background/`、`game/figure/`、`game/bgm/`：背景、立绘、音乐（目前是占位图，没有音乐）

## 运行 / 预览 / 验证方式

- 电脑上玩：双击 `开始试玩.cmd`
- 手机上玩：双击 `手机试玩.cmd`，手机连同一个 Wi-Fi，打开窗口里列出的地址

需要电脑上装有 Node.js。更多命令见 `docs/engine.md`。

## 和旧项目的关系

GitHub 上已有一个同名私有仓库 `zhichi-tianya`，是 2026 年 6 月的 Python 修仙模拟器。本项目只沿用名字，不沿用它的代码和人物数据。
