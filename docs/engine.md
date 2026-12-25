# 引擎与技术记录

## 选型：WebGAL

| 项目 | 内容 |
| --- | --- |
| 官方仓库 | https://github.com/OpenWebGAL/WebGAL |
| 可视化编辑器 | https://github.com/OpenWebGAL/WebGAL_Terre |
| 许可证 | MPL-2.0 |
| 本项目锁定版本 | 4.7.1（2026-12-22 发布） |

**选它的理由**：专门做网页视觉小说，自带对话、立绘、选项、存档和变量；成品是静态文件，不需要服务器程序。4.7 起可以自定义界面。

**没选 Ren'Py**：它的网页版在图片加载、视频和多线程上有限制。

## 怎么跑起来

| 想做什么 | 怎么做 |
| --- | --- |
| 在电脑上玩 | 双击 `开始试玩.cmd`，或运行 `node scripts/preview.mjs`，打开 http://localhost:8420 |
| 在手机上玩 | 双击 `手机试玩.cmd`，手机连同一个 Wi-Fi，打开窗口里列出的地址 |
| 核对剧情脚本和定稿 | `node scripts/check-script.mjs`，12 种走法都要显示「和定稿一致」 |
| 重画占位图 | `python scripts/art/make_placeholders.py`，需要 Pillow 和 numpy |
| 看引擎自带示例 | `node scripts/preview.mjs --demo` |

预览服务把 `engine/`（引擎）和 `game/`（剧情与素材）拼成一个网站，不用先构建。

## 目录和引擎文件

- `engine/`：官方压缩包里除 `game/` 以外的全部文件，没有改动。约 39 MB，其中 38 MB 是 3 个中文字体。不提交进仓库。
- `.downloads/`：官方压缩包、解压后的原件、文档副本和测试截图。不提交进仓库。
- `game/template/`、`game/animation/`、`game/userStyleSheet.css`：从官方压缩包复制来的界面和动画文件。
- `game/scene/`：`start.txt` 是第一场，`s2_louxia.txt` 到 `s5_dengge.txt` 是第二到第五场。

**换电脑时重新放引擎**：

1. 从 https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.1 下载 `WebGAL-4.7.1-web.zip`（50.6 MB）。
2. 核对 SHA-256：`b2eb0b474cc585ea17e9108392130d0442cb76db427106ce34ff5ba18c270271`。
3. 解压到 `.downloads/webgal-4.7.1/unzipped/`，再把里面除 `game/` 以外的文件复制到 `engine/`。

**对官方界面做过的改动**：

- `game/template/template.json`：对话框、选项、标题页换成引擎自带的 `black`、`sleek-dark`、`classic` 样式。
- `game/template/screens/textbox/black/style.scss`：对话框底色加深，否则在雪地和大殿这种亮背景上看不清白字。

## 写脚本时要记住的

- 入口是 `game/scene/start.txt`，配置是 `game/config.txt`。语法以官方文档为准：https://docs.openwebgal.com
- 每句用英文冒号和英文分号；正文里的中文标点不用转义。旁白写成 `:文字;`。
- 图片切换后面要加 `-next`，不然玩家要多点一下。
- `:;` 会等玩家点一下。黑屏字幕 `intro` 本身会盖住画面，前面不要再加 `:;`。
- 用 `setVar` 设的变量换场景后还在，也会跟着存档。本项目用 `deng`、`da`、`meng` 记三次选择，含义写在 `start.txt` 开头。
- 检查工具只认识本项目用到的语法，条件只支持「变量==数字」。用到新命令时要同时改 `scripts/check-script.mjs`。

## 试过的和没试过的（2026-12-25）

**已试**（电脑上的 Chrome，自动点击）：

- 12 种走法都能从头走到结尾并回到标题，屏幕上的字和定稿一致。
- 存档后关掉网页，重新打开再读档，能从原处接着玩，前面的选择还记得。
- 用 Chrome 模拟手机：安卓横屏、iPhone 横屏各走完一整条；安卓竖屏会自动转成横向画面；iPhone 竖屏不会转，画面只占中间一条，要把手机横过来。

**没试**：

- 真手机、Safari、微信里打开。
- 网速慢时的首次加载。中文字体有 38 MB，发布前要查实际会下载多少，必要时精简字体。

**已知但不影响玩**：引擎会去找 Live2D 文件和编辑器连接，找不到时控制台有报错。本项目不用这两样。

## 发布前要办的事

- [ ] 怎样满足 MPL-2.0 的要求
- [ ] 引擎自带的 3 个字体各自的许可证
- [ ] 部署位置（倾向 Cloudflare 静态托管，部署前要用户同意）
- [ ] 开头的英文提示页「PRESS THE SCREEN TO START」要不要换成中文

## 素材来源登记

| 文件 | 用途 | 来源 / 生成工具 | 授权 |
| --- | --- | --- | --- |
| `game/background/*.webp` | 占位背景 | `scripts/art/make_placeholders.py` 用代码画的，没用外部图片 | 本项目自有 |
| `game/figure/*.webp` | 占位剪影 | 同上 | 本项目自有 |
| 标题图、名牌和灯簿上的字 | 图片里的文字 | 引擎自带的思源宋体 | 发布前核对许可证原文 |
| `game/template/`、`game/animation/`、`game/userStyleSheet.css` | 界面和动画 | WebGAL 4.7.1 官方压缩包 | MPL-2.0 |
