# 引擎与素材记录

《咫尺天涯》用 [WebGAL 4.7.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.1) 做成静态网页。引擎负责逐句显示、存读档、回想和变量。故事、分支、画面和字体都放在本地，游玩时不调用 AI。

## 运行

| 想做什么 | 怎么做 |
| --- | --- |
| 电脑试玩 | 双击 `开始试玩.cmd`，或用 Node.js 运行 `node scripts/preview.mjs` 后打开 http://localhost:8420 |
| 手机试玩 | 在电脑上双击 `手机试玩.cmd`，手机连同一 Wi-Fi，用浏览器打开窗口列出的地址 |
| 检查剧本 | `node scripts/check-script.mjs`，最后要显示全部走法都能到结局 |
| 浏览器复查 | `node scripts/check-browser.mjs`，五个结局各走一遍，用法见「验证」 |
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

- **`game/scene/` 是唯一底稿**，改字直接改这里，再运行 `node scripts/export-script.mjs` 更新可通读的 `docs/script.md`。只有开场五场另有用户确认过的 `docs/opening-draft.md`，改开场要两边一起改。每句用英文冒号和分号界定，旁白省略人名。语法见 [WebGAL 文档](https://docs.openwebgal.com)。
- 场景文件：开头是 `start.txt`、`s2`～`s5`，其后按幕命名：`a1_`、`a2_`、`a3_`、`a4_`，五个结局是 `a4_e1`～`a4_e5`，回望在 `s9_end.txt`。先后次序见 `scripts/export-script.mjs` 的 `ORDER`。
- 路线码共 10 位，依次是 `deng da meng tan zhou xian xin lin hall end`，`end` 的 1～5 对应熄灯、借火、长夜、破局、再点。`tang`、`zhao`、`meng_ally`、`can_break`、`ways`、`path` 只在剧中使用，不进路线码。`meng=3` 表示第二日雪亭才说实话。
- 两场对质在 `choose/watch/activities.js` 的 `TRIALS`：每一问认哪些证物、答错怎么回话都在里面，不给玩家提示。能出示的证物由选项文案里的路线码推出，不依赖浏览器里存的灯簿。
- 切图带 `-next`，避免多点一次。片名页和幕间卡显式指定 `black.svg`。查验和对照都可略过。从回望重走时，保留此前的决定。
- `game/template/screens/title/watch`、`choose/watch` 分别管封面和互动。正文使用修改后的 `textbox/black`，显示裙摆或靴子时把旁白移到画面上方。底栏取消无配音可回放的按钮。
- 设置页使用 `options/watch`。三档字号、三种字体、底色和播放参数走原有设置接口。存读档界面 `slots.js` 按六格一页排版，按原始槽位号读写，仍由 WebGAL 处理覆盖确认、导出和导入。存档管理中的操作只管理引擎数据。
- `game/template/journal.js` 把读完的路线码记到本站浏览器的 `zcty2026:routes:v4`，同一组合只保留最新一条。WebGAL 自己保存游戏进度。换域名、浏览器或清站点数据会影响读取。
- `game/template/ledger.js` 是随身灯簿，记疑点和 6 人人物志。它按台词触发，存在浏览器里，不随 WebGAL 存档走；每换一个时辰按剧情时间对一次账，读旧档或重回时收起以后才知道的线索。改动被匹配的台词时，要同步改这里的规则。`cues.js` 的配乐、音效、时辰卡也按台词触发，同样要对。
- 文字框高度固定。大字号下放不下的长句由 `textbox/black/index.js` 的 `fitSize` 单独缩小。
- `paintings.mjs` 决定这一趟能看到的画卷，`gallery.js` 负责查看、翻页、无字赏画。每条路线的画卷顺序和实际切过的图都要一致。

## 单文件试读（已停更）

`plans/SPEC.md` 已定网页主版为唯一正式版。下面的单文件版只适用于旧的五场试玩稿，现在的检查脚本不再提供它需要的 `--frames`，`npm run build:reader` 不可用。以下内容留作记录。

`npm ci` 之后执行 `node scripts/build-reader.mjs` 得到 `dist/reader.html`，独立构建这一个文件不需要下载 WebGAL。可以改名再分发，建议在电脑浏览器打开。移动设备若只显示系统文件预览，请用网页入口。

`scripts/check-script.mjs --frames` 先对稿，再给出每条路线的镜头、台词、选择、查验与片名。构建脚本核对每次选择以前的内容完全一致，再合并相同片段。未选的路径不会出现在回想里。插图、字库、许可与共用组件均内嵌，打开时没有联网请求。渲染层使用 Preact，标题、查验、选择、回望、画卷、设置与存档格复用项目界面。普通浏览器不需要 3D 加速。

单文件版进度保存在 `zcty2026:reader:<剧本版本>`，和引擎的存档不互通。这里只保留路径、页码、已读位置、设置和时间，截图从原画提取。无按键音与引擎存档导入导出。与主版同域打开时可以共用已走完的回望。浏览器禁止本地存储时，记录仅在当前页有效。文件改名、移动、切换浏览器或剧本更新可能导致旧进度不可见。

键盘可用向右键前进、向左键回想、Esc 退出菜单。点击未显示完的句子会立即显示整句。自动播放和快进在查验、对照和选择前停下。读完后返回标题，重来保留已解锁的回望。

## 验证

`check-script.mjs` 解析真实脚本，穷举全部走法（现为 12672 条），核对这些事：每条都能到结局，没有看不到的句子，开场定稿逐句都在脚本里，画卷和实际切过的图一致，灯簿的时辰不倒退、不提前剧透，每条路线在两场对质里都拿得出答案，七处重回之后和直接走过来结果相同，`docs/script.md` 是最新的。约需半分钟。

`check-browser.mjs` 用真浏览器从头点到结局，逐句核对台词、选项、玩法、结局、画卷、资源错误和文字是否溢出。它自己启动 `dist/` 的预览，所以先运行 `npm run package`。

| 参数 | 作用 |
| --- | --- |
| 不带参数 | 五个结局各走一条 |
| `1111111115` 这样的路线码 | 只走这条，须是代表路线之一 |
| `--all` | 全部 14 条代表路线 |
| `--phone` | 手机横屏，触屏点击 |
| `--large` | 大字号 |
| `--save` | 第八格存档、关页重开、读档，再核对灯簿收回 |
| `--replay` 或 `--replay=核灯,大殿` | 从回望重走七处或其中几处 |
| `--shots` | 截图到 `.downloads/shots/` |
| `--dev` | 测源文件，不用先打包 |

需要 Playwright 和 Chromium。不在默认位置时，用环境变量 `PLAYWRIGHT_DIR` 指定模块目录，`CHROME_BIN` 指定浏览器；`PORT` 改端口，`JOBS` 改同时走几条，默认 5。一条路线约需 2～3 分钟；分几组同时跑时，先用 `node scripts/check-script.mjs --json` 导出一份路线，用 `ROUTES` 指给它们共用。这些结果只说明程序按稿演出。真机、Safari 和真人盲测须另行记录。

## 发行目录

执行 `npm ci` 后运行 `npm run build` 生成静态目录，或用 `npm run package` 同时生成离线 ZIP。运行 `npm run preview` 测发行目录。打包只带运行需要的引擎资源、游戏、许可和入口适配源码。ZIP 另附本地预览脚本和说明。构建工具 esbuild 与 fflate 不参与游戏运行。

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
| `frost_wrist`、`lamp_handover`、`master_confront`、`left_sword`、`red_mud_slope`、`fading_spirit`、`two_drops`、`empty_shelf`、`snow_ashes`、`lantern_market`、`relight_flame`、`reunion_pine` | 后半段摊牌、师尊威压、孟铎左手拔剑、红泥坡与三结局全套尾声（共 34 张水墨分镜） | 本作生成图（Gemini Nano Banana，参照前序 22 张图风格生成，1672×941 WebP） |
| `zhouying_door`、`linsu_apothecary` | 2.5 小时完全版新配角首批定妆分镜：见习守灯小师妹周莹推门报封山、药庐女师叔林素寒泉药庐焚药渣 | 本作生成图（Gemini Nano Banana，参照 `ginger`、`frost_wrist`、`rival` 风格生成，1672×941 WebP） |
| `torn_ledger`、`no_shadow_snow`、`rain_duel`、`hall_confront`、`long_night`、`break_array` | 2.5 小时完全版核心新场景水墨分镜：夜翻旧灯簿撕页竹签、第三日日光无影雪坪、三年前春雨夜演武场废手、大殿林素拍卷问师尊、结局三《长夜》青丝早白守灯、结局四《破局》红泥坡群像分引破阵（累计 42 张水墨分镜） | 本作生成图（Gemini Nano Banana，参照前序水墨分镜风格生成，1672×941 WebP） |
| `game/bgm/tower.mp3` | 标题与灯阁守夜古琴 BGM（《平沙落雁》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Pingsha_Luoyan.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/warmth.mp3` | 楼下姜汤与上元之约古琴 BGM（《秋风词》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Qiu_Feng_Ci.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/hall.mp3` | 早课大殿与回廊暗涌古琴 BGM（《佩兰》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Pei_Lan.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/clash.mp3` | 山门风雪与孟铎拔剑古琴 BGM（《流水》中段剪辑循环） | Charlie Huang @ Wikimedia Commons (`Liu_Shui.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/farewell.mp3` | 摊牌、红泥坡与结局一/二古琴 BGM（《阳关三叠》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Guqin-Yangguan_Sandie.ogg`)，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `game/bgm/reunion.mp3` | 结局三《再点》老松下重逢古琴 BGM（《醉渔唱晚》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Guqin-Zuiyu_Changwan.ogg`)，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `game/audio/amb_snow.mp3` | 寒山风雪环境底噪 | Lebrozu @ Wikimedia Commons (`Sonatema_-_Viento_helado.wav`)，CC0 |
| `game/audio/amb_tower.mp3` | 魂灯阁暖火噼啪环境底噪 | ezwa @ Wikimedia Commons (`Dry_grass_burning_in_open_fireplace.ogg`)，Public Domain |
| `game/audio/se_page.mp3` | 灯簿翻页与合卷声 | planish @ Wikimedia Commons (`Turning_a_page.ogg`)，Public Domain |
| `game/audio/se_snow.mp3` | 踩雪脚步声 | Lukas Beck @ Wikimedia Commons (`Walking_through_snow.mp3`)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `game/audio/se_pour.mp3` | 倒热姜汤声 | cori @ Wikimedia Commons (`Boiling_water_being_poured_into_a_mug_for_tea.ogg`)，Public Domain |
| `game/audio/se_door.mp3` | 推木门与落门闩声 | leonmire @ Wikimedia Commons (`Squeaky_door.ogg`)，Public Domain |
| `game/audio/se_thud.mp3` | 经书掉落与砚台摔碎闷响 | gregoryweir @ Wikimedia Commons (`Dull_thud.ogg`)，Public Domain |
| `game/audio/se_bell.mp3` | 青铜古钟回响（降调延音处理） | Matutinho @ Wikimedia Commons (`Barrierenglocke_gross_Bronze_Ob_00934.ogg`)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `game/audio/se_note.mp3`、`se_click.mp3` | 灯簿新录古琴泛音与灯签轻拨反馈 | Charlie Huang @ Wikimedia Commons (`Fanyin.ogg` / `Ceshang_diao.ogg`)，Public Domain |
| `game/template/cues.js`、`ledger.js` | 三层声音调度、骤然抽声、舞台动态氛围与随身灯簿系统 | 本项目自研代码 |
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

只加了正文用字时，`--title` 和 `--translations` 可以省略，脚本会沿用现有子集里的界面字和题字。

复查记录见 `plans/CURRENT.md`。
