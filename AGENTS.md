# 咫尺天涯 — Agent Instructions

修仙题材网页 galgame，使用 WebGAL 引擎，成品是静态网页。

## 1. 冷启动最小读入

新窗口接手本项目时，**只先读以下 3 个文件**：
1. 本文件（`AGENTS.md`）
2. `plans/SPEC.md`（目标、黄金样板与硬禁忌）
3. `plans/CURRENT.md`（当前任务与续接状态）

写剧情前再读 `docs/story.md`；动引擎、脚本或部署前再读 `docs/engine.md`。

## 2. 目录与上下文边界

- `plans/` 根目录只允许存在 `SPEC.md` 与 `CURRENT.md`；`plans/archive/` 默认不读取。
- `game/` 对应 WebGAL 的游戏目录：`scene/` 放剧情脚本，`background/`、`figure/`、`bgm/` 放素材。
- 开头 5 分钟（黄金样板）通过验收前，禁止写整章剧情、批量出图或铺写远期规划。

## 3. 协作规则

- 故事走向、人物动机和结局由用户拍板。`docs/story.md` 里标「暂定」「待定」的内容，不得当成已确认设定。
- 用户不熟悉网页开发。说明用大白话，技术选择直接给推荐和理由。
- 素材入库时，在 `docs/engine.md` 的素材表记下来源和授权。来源不明的不用。
- 旧仓库 `zhichi-tianya`（Python 版）只作教训参考，不搬代码、不搬人物数据、不改动、不往里推送。
- 建远端仓库、推送和部署都要先得到用户同意。

## 4. 常用命令与验收方式

- 预览：`node scripts/preview.mjs`，打开 http://localhost:8420（用户双击 `开始试玩.cmd`）。
- 改过剧情脚本后运行 `node scripts/check-script.mjs`：全部走法都要到结局，开场要和 `docs/opening-draft.md` 一致。运行前先执行 `node scripts/export-script.mjs`，更新可通读的全剧本 `docs/script.md`。
- 改过界面或准备打包时，再跑真浏览器检查，用法见 `docs/engine.md` 的「验证」。
- 下载、安装和大文件放 D 盘或 E 盘，不放 C 盘。
- 验收标准见 `plans/SPEC.md`。

## 5. 阶段收口自动归档

阶段完成或方案被替换时，核实待归档对象，再运行：

```powershell
pwsh.exe -NoProfile -File D:\agent-workbench\scripts\archive-plan.ps1 -ProjectPath "D:\zhichi-tianya" -ResetCurrent
```
