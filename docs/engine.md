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

首次运行由 `scripts/setup-engine.mjs` 自动下载、校验并解压。电脑需有 curl 和 unzip（Windows 使用 curl.exe 与 tar.exe）。若自动下载失败，可将官方包放到 `.downloads/webgal-4.7.1/webgal.zip` 后重试。完全手动的步骤如下。

1. 从 [官方发布页](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.1) 下载 `WebGAL-4.7.1-web.zip`。
2. 核对 SHA-256 为 `b2eb0b474cc585ea17e9108392130d0442cb76db427106ce34ff5ba18c270271`。
3. 解压到项目内 `.downloads/webgal-4.7.1/unzipped/`，把里面除 `game/` 以外的文件复制到 `engine/`。保留本项目自己的 `game/`。

`engine/` 和 `.downloads/` 均不入库。入口由 `scripts/entry.mjs` 在内存合成，官方原件不改。校验官方主脚本指纹，通过后去掉 Live2D 请求和整套 TTF 的声明，载入 `game/reading.css` 及本地 WOFF2 子集。改动入口后须重启本地服务。模板的 `.mjs` 必须以 JavaScript 类型提供。

### 读档后立即推进

WebGAL 4.7.1 的 `loadGameFromStageData` 在场景文件返回前就会显示存档文字。在子场景里存档、关页、重开、读档并立即点下一句，曾经跳回第一场。现在 `makeEntry` 将小体积的场景文本作为 JSON 随 HTML 送达，`makeRuntime` 让原有的 `sceneFetcher` 先读这份内容，仍走引擎自己的解析、调用栈、变量和存档逻辑。未收录的路径沿用原读取方式。编辑文本后刷新入口即可。

脚本适配只接受原版 4.7.1 的 SHA-256 和唯一替换点。引擎换版时重新验证，上游修复问题后可以去掉这一步。手机版保留 4.7.1 横屏缩放，让竖拿的 iPhone 与安卓采用同一旋转方式。缓存版本跟随合成后的主脚本。源码和许可说明见 `licenses/`。

## 从剧本到画面

- `docs/opening-draft.md` 是逐句校对用的原稿，故事设定见 `docs/story.md`。改字先改稿，再改 WebGAL 脚本。每句用英文冒号和分号界定，旁白省略人名。语法见 [WebGAL 文档](https://docs.openwebgal.com)。
- 从 `game/scene/start.txt` 到 `s5_dengge.txt` 共五场。用 `callScene` 进小场景切镜头或查验，用 `return` 回原处。切图带 `-next`，避免多点一次。片名页显式指定 `black.svg`，避免把背景目录当作图片请求。
- `deng`、`da`、`meng` 依次记下灯阁、早课、回廊的选择。查窗和对照红泥都可略过，略过不影响后续台词。重新走一场时，保留此前决定。角色选择仍由 WebGAL 原生 `choose` 处理。
- `game/template/screens/title/watch`、`choose/watch` 分别管封面和互动。正文使用修改后的 `textbox/black`，显示裙摆或靴子时把旁白移到画面上方。底栏取消无配音可回放的按钮。
- 设置页使用 `options/watch`。三档字号、三种字体、底色和播放参数走原有设置接口。存读档界面 `slots.js` 按六格一页排版，按原始槽位号读写，仍由 WebGAL 处理覆盖确认、导出和导入。存档管理中的操作只管理引擎数据。
- `game/template/journal.js` 只把读完的三次决定组合记到本站浏览器的 `zcty2026:routes:v1`，同一组合只保留最新的一条，最多 12 条。WebGAL 自己保存游戏进度。换域名、浏览器或清站点数据会影响读取。
- `paintings.mjs` 决定这一趟能看到的画卷，`gallery.js` 负责查看、翻页、无字赏画。每条路线的画卷顺序和实际切过的图都要一致。

## 单文件试读

`npm ci` 之后执行 `node scripts/build-reader.mjs` 得到 `dist/reader.html`，独立构建这一个文件不需要下载 WebGAL。可以改名再分发，建议在电脑浏览器打开。移动设备若只显示系统文件预览，请用网页入口。

`scripts/check-script.mjs --frames` 先对稿，再给出每条路线的镜头、台词、选择、查验与片名。构建脚本核对每次选择以前的内容完全一致，再合并相同片段。未选的路径不会出现在回想里。插图、字库、许可与共用组件均内嵌，打开时没有联网请求。渲染层使用 Preact，标题、查验、选择、回望、画卷、设置与存档格复用项目界面。普通浏览器不需要 3D 加速。

单文件版进度保存在 `zcty2026:reader:<剧本版本>`，和引擎的存档不互通。这里只保留路径、页码、已读位置、设置和时间，截图从原画提取。无按键音与引擎存档导入导出。与主版同域打开时可以共用已走完的回望。浏览器禁止本地存储时，记录仅在当前页有效。文件改名、移动、切换浏览器或剧本更新可能导致旧进度不可见。

键盘可用向右键前进、向左键回想、Esc 退出菜单。点击未显示完的句子会立即显示整句。自动播放和快进在查验、对照和选择前停下。读完后返回标题，重来保留已解锁的回望。

## 验证

`check-script.mjs` 从文字稿单独推导预期，核对三组按钮文案、12 条路径、每条 3 个回走位置及画卷列表。检查器只解析本项目使用的命令，条件只支持变量等于数字。增加新语法时同步补测试。

`check-browser.mjs` 运行实际网页。可给出三位走法，或加 `--all` 全跑。附加 `--iphone`、`--android`、`--portrait` 模拟不同屏幕，`--shots` 输出到 `.downloads/shots/`。加 `--save` 在早课子场景内的第八格存档、取消覆盖、关页重开并读档，之后逐句核对到最后。加 `--replay` 再分别从回廊、早课、灯阁改一次决定，并核对标题回望的顺序。用 `PLAY_URL` 指定网址，`CHROME_BIN` 指定浏览器。结果只说明程序是否按稿演出。真机、Safari 和真人盲测须另行记录。合成入口关闭了编辑器同步请求。

使用 Playwright 自带的 Firefox 测本地文件时，设 `PLAY_URL` 为 `dist/reader.html` 的绝对 file URL，再运行 `node scripts/check-browser.mjs --firefox --controls --save --replay 121`。脚本会检查是否额外请求其他文件或网络资源。Chromium 禁止打开本地文件时，改用本机 HTTP 服务下的 `/reader.html` 路径测试。

## 发行目录

执行 `npm ci` 后运行 `npm run build` 生成静态目录，或用 `npm run package` 同时生成离线 ZIP。运行 `npm run preview` 测发行目录。入口可在 WebGL 不可用时转到同目录的 reader.html。打包只带运行需要的引擎资源、游戏、许可和入口适配源码。ZIP 另附本地预览脚本和说明。构建工具 esbuild 与 fflate 不参与游戏运行。

## 素材来源登记

新插图均为本次按本作文字稿逐镜生成的试演图，工具为 OpenAI ImageGen。人物和道具的一致性参考本次生成的前序画面。竞品截图只作观察，未作为原图、贴图或局部素材使用。生成图按账户适用的 [OpenAI 条款](https://openai.com/policies/terms-of-use/) 使用，不声称独占。入库格式为 WebP。下表图名省略 `game/background/` 和 `.webp`。

| 文件 | 用途 | 来源与许可 |
| --- | --- | --- |
| `snow_steps` | 雪阶和标题底图 | 本作生成图 |
| `lotus`、`embers`、`cold`、`ink`、`kitchen` | 灯阁前后、灯簿、替灯 | 本作生成图 |
| `ginger`、`hands`、`look_back` | 姜汤、烫伤、上山 | 本作生成图 |
| `assembly`、`master`、`whisper`、`worried` | 早课、问灯、耳语和反应 | 本作生成图 |
| `rival`、`boots`、`right_hand` | 孟铎、红泥和旧伤 | 本作生成图 |
| `visitor`、`lamp`、`still`、`smile`、`candle`、`question` | 登阁、两段悬念 | 本作生成图（OpenAI ImageGen） |
| `frost_wrist`、`lamp_handover`、`master_confront`、`left_sword`、`red_mud_slope`、`fading_spirit`、`two_drops`、`empty_shelf` | 后半段摊牌、师尊威压、孟铎左手拔剑、红泥坡与三结局 | 本作生成图（Gemini Nano Banana，参照前序 22 张图风格生成，1672×941 WebP） |
| `game/template/cues.js` | 轻量程序化环境风雪/灯阁音效、关键拟音与抽声 | 本项目自研 Web Audio API 合成代码，无外部音频素材 |
| `scripts/reader/`、单文件版 | 共享界面所用 Preact 10.29.8 | [Preact](https://github.com/preactjs/preact)，MIT，见 `licenses/Preact-MIT.txt` |
| `game/icon.svg` | 网页图标和加载标记 | 本项目自绘矢量图形 |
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

2026-12-26 复查中，桌面 Chromium 从 121 的早课子场景手动存档、取消覆盖并关页，重新打开后从第八格读回，保留大字号。走完后依次回到回廊、早课、灯阁，走出 122、132、232，逐句、画卷和回望顺序一致。另用 Chromium 模拟 iPhone 竖屏跑过 212。测试使用隔离的浏览器数据，未操作用户的实际存档。

2026-12-26 单文件复查中，Firefox 直接打开本地 HTML，在 121 存读档，依次改走 122、132、232，全程没有额外请求。Chromium 经本机 HTTP 在模拟 iPhone 竖屏跑过 232，在模拟 Pixel 5 横屏从 111 改走 112、122、222。另测隐藏对白、已读快进、在选择处停下、覆盖一格存档、关页后继续与改选。浏览器的真机体验仍待验证。
