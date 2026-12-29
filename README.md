# 咫尺天涯

> 我正往灯里添油，背后暗了一块。
> 回头看，三百多盏魂灯，少了一盏。

![雪阶上的来人](game/background/snow_steps.webp)

一部在电脑和手机浏览器里读的修仙悬疑视觉小说。你是守灯弟子何安。师姐许照的魂灯灭了，天亮时，她照常来送姜汤。

全剧从灯灭那天写到除夕夜，一趟约一小时，有五个结局。查灯、翻旧簿、当面对质，自己决定告诉谁、瞒着谁、夜里开不开门。读完可以从七个地方重走，也可以打开「此行画卷」，重看自己一路遇见的画面。

## 开始试玩

**在线直玩**　电脑和手机浏览器直接打开 [https://zhichi-tianya.cloud.run](https://zhichi-tianya.cloud.run) 即可游玩（推荐横屏并开启声音）。

**下载就能玩**　到 [Releases](https://github.com/Lucy77m/zhichi-tianya/releases) 下载压缩包，解压后按里面的「试玩说明.txt」操作，离线也能玩。

**从源码运行**　电脑需要 Node.js 18 或更高版本。首次运行会自动下载并核对 WebGAL 4.7.1，下载失败时见[引擎说明](docs/engine.md)。

- Windows 电脑双击 `开始试玩.cmd`。其他系统运行 `node scripts/preview.mjs`，打开 http://localhost:8420 。
- 手机和电脑连同一个 Wi-Fi，在电脑双击 `手机试玩.cmd`，或运行 `node scripts/preview.mjs --lan`。用手机浏览器打开窗口中列出的地址，推荐横屏。
- 点击画面推进。查验可略过。手动存档和回望记录留在当前浏览器与网址，换设备不会自动同步。

**生成完整试玩包**　在项目目录执行 `npm ci` 和 `npm run package`，解压 `release/咫尺天涯-完整版.zip` 后按「试玩说明.txt」操作。

## 项目内页（含剧透）

- [全剧本](docs/script.md)与[故事骨架](docs/outline.md)
- [本次玩法、镜头和试玩记录表](docs/playtest.md)
- [开场定稿](docs/opening-draft.md)与[人物设定](docs/story.md)
- [引擎、素材来源和测试](docs/engine.md)
- [当前进度](plans/CURRENT.md)与[验收底线](plans/SPEC.md)

剧情放在 `game/scene/`，演出图放在 `game/background/`，界面和回望放在 `game/template/`。改完正文运行 `node scripts/check-script.mjs`。本项目只沿用旧 Python 模拟器的名字，代码与角色数据独立。
