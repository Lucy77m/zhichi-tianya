# 引擎与素材记录

《咫尺天涯》用 [WebGAL 4.7.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.1) 做成静态网页。引擎负责逐句显示、存读档、回想和变量。故事、分支、画面和字体都放在本地，游玩时不调用 AI。

## 运行

| 想做什么 | 怎么做 |
| --- | --- |
| 电脑试玩 | 双击 `开始试玩.cmd`，或用 Node.js 运行 `node scripts/preview.mjs` 后打开 http://localhost:8420 |
| 手机试玩 | 在电脑上双击 `手机试玩.cmd`，手机连同一 Wi-Fi，用浏览器打开窗口列出的地址 |
| 对稿 | `node scripts/check-script.mjs`，每种走法都要显示「和定稿一致」 |
| 浏览器复查 | 本地服务开着时运行 `node scripts/check-browser.mjs 112 231 --shots`，需要 Playwright 和 Chromium |
| 看引擎示例 | `node scripts/preview.mjs --demo`，需保留下面提到的原件 |

**换电脑时准备引擎**

1. 从 [官方发布页](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.1) 下载 `WebGAL-4.7.1-web.zip`。
2. 核对 SHA-256 为 `b2eb0b474cc585ea17e9108392130d0442cb76db427106ce34ff5ba18c270271`。
3. 解压到项目内 `.downloads/webgal-4.7.1/unzipped/`，把里面除 `game/` 以外的文件复制到 `engine/`。保留本项目自己的 `game/`。

`engine/` 和 `.downloads/` 均不入库。入口由 `scripts/entry.mjs` 在内存合成，官方原件不改。只对这一版引擎去掉 Live2D 请求和整套 TTF 的声明，载入 `game/reading.css` 及本地 WOFF2 子集。改动入口后须重启本地服务。模板的 `.mjs` 必须以 JavaScript 类型提供。

## 从剧本到画面

- `docs/opening-draft.md` 是逐句校对用的原稿，故事设定见 `docs/story.md`。改字先改稿，再改 WebGAL 脚本。每句用英文冒号和分号界定，旁白省略人名。语法见 [WebGAL 文档](https://docs.openwebgal.com)。
- 从 `game/scene/start.txt` 到 `s5_dengge.txt` 共五场。用 `callScene` 进小场景切镜头或查验，用 `return` 回原处。切图带 `-next`，避免多点一次。片名页显式指定 `black.svg`，避免把背景目录当作图片请求。
- `deng`、`da`、`meng` 依次记下灯阁、早课、回廊的选择。查窗和对照红泥都可略过，略过不影响后续台词。重新走一场时，保留此前决定。角色选择仍由 WebGAL 原生 `choose` 处理。
- `game/template/screens/title/watch`、`choose/watch` 分别管封面和互动。正文使用修改后的 `textbox/black`，显示裙摆或靴子时把旁白移到画面上方。底栏取消无配音可回放的按钮。
- `game/template/journal.js` 只把读完的三次决定组合记到本站浏览器的 `zcty2026:routes:v1`，同一组合只保留最新的一条，最多 12 条。WebGAL 自己保存游戏进度。换域名、浏览器或清站点数据会影响读取。
- `paintings.mjs` 决定这一趟能看到的画卷，`gallery.js` 负责查看、翻页、无字赏画。每条路线的画卷顺序和实际切过的图都要一致。

## 验证

`check-script.mjs` 从文字稿单独推导预期，核对三组按钮文案、12 条路径、每条 3 个回走位置及画卷列表。检查器只解析本项目使用的命令，条件只支持变量等于数字。增加新语法时同步补测试。

`check-browser.mjs` 运行实际网页。可给出三位走法，或加 `--all` 全跑。附加 `--iphone`、`--android`、`--portrait` 模拟不同屏幕，`--shots` 输出到 `.downloads/shots/`。用 `PLAY_URL` 指定网址，`CHROME_BIN` 指定浏览器。结果只说明程序是否按稿演出。真机、Safari 和真人盲测须另行记录。引擎会探测 WebGAL 编辑器的本地同步连接，纯静态预览无需启动编辑器。

## 素材来源登记

新插图均为本次按本作文字稿逐镜生成的试演图，工具为 OpenAI ImageGen。人物和道具的一致性参考本次生成的前序画面。竞品截图只作观察，未作为原图、贴图或局部素材使用。生成图按账户适用的 [OpenAI 条款](https://openai.com/policies/terms-of-use/) 使用，不声称独占。入库格式为 WebP。下表图名省略 `game/background/` 和 `.webp`。

| 文件 | 用途 | 来源与许可 |
| --- | --- | --- |
| `snow_steps` | 雪阶和标题底图 | 本作生成图 |
| `lotus`、`embers`、`cold`、`ink`、`kitchen` | 灯阁前后、灯簿、替灯 | 本作生成图 |
| `ginger`、`hands`、`look_back` | 姜汤、烫伤、上山 | 本作生成图 |
| `assembly`、`master`、`whisper`、`worried` | 早课、问灯、耳语和反应 | 本作生成图 |
| `rival`、`boots`、`right_hand` | 孟铎、红泥和旧伤 | 本作生成图 |
| `visitor`、`lamp`、`still`、`smile`、`candle`、`question` | 登阁、两段收尾 | 本作生成图 |
| `black.svg` | 片名底色 | 本项目自制纯色 |
| `game/template/assets/story.woff2` | 灯阁宋体 | [Noto Serif CJK SC](https://github.com/notofonts/noto-cjk/tree/main/Serif)，SIL OFL 1.1 子集 |
| `game/template/assets/round.woff2` | 界面圆体 | [资源圆体](https://github.com/CyanoHao/Resource-Han-Rounded) 的 WebGAL 4.7.1 随附版本，SIL OFL 1.1 子集 |
| `game/template/assets/title.woff2` | 题字 | [马善政楷书](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，SIL OFL 1.1 子集 |
| `game/template/` 官方模板与改写部分、`game/animation/`、`game/userStyleSheet.css` | 界面及演出 | [OpenWebGAL/WebGAL 4.7.1](https://github.com/OpenWebGAL/WebGAL/tree/4.7.1)，MPL-2.0 |
| `close_*`、`lamps_*`、`corridor`、`hall`、`path_night`、`title`、`tower_foot`、`game/figure/*.webp` | 旧版占位图和剪影，新脚本不再调用 | 本项目 `scripts/art/make_placeholders.py` 绘制，字形来自引擎内思源宋体 |

三份字库的版权和许可文本在 `game/template/assets/*-OFL.txt`。不分发原始整套 TTF。引擎与改写的模板沿用 MPL-2.0。此分支只供试玩，未公开部署。

## 追加文字时检查字体

日常游玩不需要 Python。检查使用 Python 3、FontTools 与 Brotli，执行 `python scripts/art/fonts.py` 即可校验已提交的三份子集。构建用的字库原件和 WebGAL 源码放在项目本地缓存，勿提交。

重建时执行 `python scripts/art/fonts.py --rebuild --serif <NotoSerifCJKsc-Regular.otf> --title <MaShanZheng-Regular.ttf> --translations <WebGAL源码/packages/webgal/src/translations/zh-cn.ts>`。参数替换为实际文件路径，先按上文准备引擎以读取其中的资源圆体。亦支持 NotoSerifCJK-Regular.ttc 的第 3 个字面。脚本在临时目录裁切，汉字覆盖检查通过后才替换字库。题字只保留书名四字。
