# 咫尺天涯

> 我正往灯里添油，背后暗了一块。
> 回头看，三百多盏魂灯，少了一盏。

![雪阶上的来人](game/background/snow_steps.webp)

一部在电脑和手机浏览器里读的修仙悬疑视觉小说。你是守灯弟子何安。师姐许照的魂灯灭了，天亮时，她照常来送姜汤。

目前能玩到约五分钟的序章。查灯、认红泥，自己决定在谁面前说真话。五场戏有三次决定、十二种走法，两处不同的收尾。读完可以从灯阁、早课或回廊重走，也可以打开「此行画卷」，重看自己一路遇见的画面。

## 开始试玩

**收到单个 HTML 文件**　下载后用电脑浏览器直接打开。里面含插图、字体和完整序章，离线也能看。聊天软件的文件预览可能不支持交互。存档放在浏览器内，移动或改名后有可能找不到原进度。

**从源码运行**　电脑需要 Node.js 18 或更高版本。首次运行会自动下载并核对 WebGAL 4.7.1，下载失败时见[引擎说明](docs/engine.md)。

- Windows 电脑双击 `开始试玩.cmd`。其他系统运行 `node scripts/preview.mjs`，打开 http://localhost:8420 。
- 手机和电脑连同一个 Wi-Fi，在电脑双击 `手机试玩.cmd`，或运行 `node scripts/preview.mjs --lan`。用手机浏览器打开窗口中列出的地址，推荐横屏。
- 点击画面推进。两次查验可略过。手动存档和回望记录留在当前浏览器与网址，换设备不会自动同步。

**自己生成单文件**　需要 Node.js 18 以上。在项目目录执行 `npm ci` 和 `node scripts/build-reader.mjs`，取走 `dist/reader.html` 即可。单文件与 WebGAL 主版共用剧情和插图，存档各自独立。

**生成完整试玩包**　在项目目录执行 `npm ci` 和 `npm run package`，解压 `release/咫尺天涯-守灯试玩.zip` 后按「试玩说明.txt」操作。

## 项目内页（含剧透）

- [给下一位 AI 的交接文档](docs/HANDOFF.md)

- [本次玩法、镜头和试玩记录表](docs/playtest.md)
- [开头文字稿](docs/opening-draft.md)与[人物及尚未确定的故事问题](docs/story.md)
- [引擎、素材来源和测试](docs/engine.md)
- [当前进度](plans/CURRENT.md)与[验收底线](plans/SPEC.md)

剧情放在 `game/scene/`，演出图放在 `game/background/`，界面和回望放在 `game/template/`。改完正文运行 `node scripts/check-script.mjs`。本项目只沿用旧 Python 模拟器的名字，代码与角色数据独立。
