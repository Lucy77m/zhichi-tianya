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
- 路线码共 10 位，依次是 `deng da meng tan zhou xian xin lin hall end`，`end` 的 1～5 对应熄灯、借火、长夜、破局、再点。`tang`、`zhao`、`meng_ally`、`can_break`、`ways`、`path` 只在剧中使用，不进路线码。其中 `tang`（姜汤）和 `zhao`（赵平）按路线码另存在 `zcty2026:routeMeta:v1`，重走时照原样接上；旧进度没有这份记录，按 1 和 2 处理。`meng=3` 表示第二日雪亭才说实话。
- 两场对质在 `choose/watch/activities.js` 的 `TRIALS`：每一问认哪些证物（`accept`）、答错怎么回话（`replies`）都在里面；`focus` 是原话里划细线的几个字，必须是原话的一截，只提醒哪儿可疑，不说该拿什么。能出示的证物由选项文案里的路线码推出，不依赖浏览器里存的灯簿。
- 切图带 `-next`，避免多点一次。片名页和幕间卡显式指定 `black.svg`。查验和对照都可略过。从回望重走时，保留此前的决定。
- **`game/template/screens/title/watch`、`choose/watch` 分别管封面和互动**。正文使用修改后的 `textbox/black`，显示裙摆或靴子时把旁白移到画面上方；回忆场次叠旧纸暗角（三年前暖旧、三十年前苍青），春雨夜切雨丝粒子，舞台按剧情情绪自动切换四档克制运镜（`drift` 缓移 / `push` 微推近 / `still` 骤停定格 / `warmBloom` 暖金漫开，同步 `data-zcty-cam` 并严格尊重「关闭动态氛围」与系统减少动态设置）；剧中共提供 5 处非阻塞纸墨器物特写（第一夜旧灯簿竹签、第二日焦边霜引药封与药柜小签、第十三场许照字条、第十六场日头照图透字、《结局二·借火》桥上四折旧纸翻面）。底栏取消无配音可回放的按钮；手机横屏底栏主栏仅常驻 `灯簿 / 回想 / 存档 / 读档 / 更多` 五键，其余收进向上展开的暗墨抽屉。
- **取景、灯光与暗幕**（`cues.js` 的 `SHOT_RULES`、`LIGHT_RULES`、`lineMood`）都按台词触发。取景有 `wide / left / right / close` 四种，写在 `html[data-zcty-shot]`，用 `scale`、`translate` 叠在原有运镜上。灯光只管眼前这一句：地动时窗子暗下又亮、灯芯先红后着、一口吹灭。全剧只有五句会压暗画面、让字浮到正中，名单在 `isSpotlight`；「诸灯安好。」只认九年后那一句。关掉动态氛围或系统设了减少动态时，五句照常用文字框。
- **标点气口**（`textbox/black/breathing.js`）只改字上的动画延迟，不动引擎计时。引擎会把标点和前一个字并成一格，所以要逐字加。拉到最快或快进时不停顿，点一下立刻全句落定。
- **声场**：`cues.js` 的 `acoustics` 有 `clear / muffled / memory` 三档，隔着门发闷，回忆里发旧。进章后趁空闲预取下一章配乐，省流量模式不取。踏雪、剪灯花、炭火、帘子、碗、落笔、心跳、滴油都是 Web Audio 当场合成，没有新增音频文件；一句最多响两样，规则在 `FOLEY`。
- **五件器物可以上手**（`textbox/black/stageProp.js`）：图轻点举向日头，旧纸在桥上可以翻面，字条、竹签、药封轻点拿近。点在器物上不会读下一句。引擎的整屏点击层压在对话框上头，有器物时由 `userStyleSheet.css` 把对话框提上来。
- **音画与氛围全状态同步**：`cues.js` 将持久状态演化抽成纯函数 `computeCueTransition`，并提供 `syncAudioAndStageForTarget` 与 `syncStageForJump`，扫描页面内联 `#zcty-scenes`（含 `callScene` 展开）精确还原目标句所处的配乐、底噪、粒子、回忆暗角、镜头态并清空过期道具特写。普通读档（`slots.js`）、快捷读档（`bottomControlPanel`）、回想「回此句」（`backlog/watch`）、标题页「继续守灯」冷启动兜底（`textbox/black`）与「回望」直达重走均已接入。
- **书卷风回想页**使用 `game/template/screens/backlog/watch`，与正文共用 `game/template/speakers.js` 的 8 色角色名牌与菱形微印，点击「回此句」时联动 `ledger.js` 回溯时辰并触发 `cues.js` 音画与舞台状态同步。
- **桌面快捷键**：阅读态 `L`/`B` 开关随身灯簿，`M` 静音与开声（与底栏「静音」、设置页总开关是同一个状态）；灯签页 `1`～`4` 选甲乙丙丁；对质页 `Enter` 提交亮证或推进；`Escape` 统一关闭灯簿、更多抽屉、回想、画卷、古琴留声室、命途图、简报与题跋弹窗。
- **标题页直达重走**：`scripts/entry.mjs` 的 `sceneFetcher` 在消费 `window.__ZCTY_JUMP__` 时按 10 位路线码动态合成前置 `setVar` + `changeScene`，配合 `ledger.js` 的 `seedLedgerForJump()` 与 `cues.js` 的 `syncStageForJump()` 让标题页「回望」与「命途图」直达各个分支节点，不新增冗余 `.txt` 场景文件。平时七处；走到过借火或再点的（`path` 为 4）多一处红泥坡，别的路线看不到这个名字。在回望里从命途图点了另一趟的节点，也走这条路，换上那一趟的决定。
- **「关于」页**（`game/template/about.js`）从标题页打开，写明 AI 插图、古琴与音效的作者和许可、进度存在哪里、怎么给作者留言。版本号和留言地址是文件开头的 `VERSION` 与 `FEEDBACK`，换成问卷或群号只改那里。
- **标题页只取必需的**：界面模块由 `entry.mjs` 的 `modulePreloads` 提前列给浏览器，和引擎一起下载；图片只预取开场两张，其余等点了开始，由 `cues.js` 的 `CHAPTER_ART.c1` 接着取。
- **设置页使用 `options/watch`**。三档字号、三种字体、底色和播放参数走原有设置接口；古琴/环境/拟音三轨音量滑块松手或点击「试听」即时发声试听（静音状态下短暂淡入 2 秒后平滑还原）。存读档界面 `slots.js` 按六格一页排版，每格顶上写第几日、时辰和地点（`ledger.js` 的 `resolveTimePlaceForSave`），按原始槽位号读写，仍由 WebGAL 处理覆盖确认、导出和导入。存档管理里「导出 / 导入」只管引擎数据；「完整备份」（`fullBackup.js`）把引擎存档和全部 `zcty2026:` 本机数据装进一个文件，前半截和引擎导出的格式相同，新旧文件两边都认。导入前整份验过，存档换成文件里的，点亮过的灯两边合并。
- `game/template/journal.js` 把读完的路线码记到本站浏览器的 `zcty2026:routes:v4`，同一组合只保留最新一条。五结局全亮时点亮「五灯皆明 · 题跋」收束笺与致谢；底栏收纳「生成藏书票」（`shareCard.js`，在本机画一张 900×1420 的 PNG，页面有正式 `canonical` 才印网址）、「复制简报」（纯本地 `sessionStorage` 统计本趟用时与药庐/大殿对质试错次数，附 `docs/playtest.md` 盲测三问）、「命途图」（`game/template/routeMap.js`，聚合全部已通路线码展示四卷脉络，未走节点统一隐为「未曾行至」防剧透，已行锚点支持一键重走，红泥坡挂在借火和再点两格上）、「古琴留声」（`game/template/musicRoom.js` 试听全部 8 首原曲）与「此行画卷」（全屏赏画支持触屏左右横滑切幅）。WebGAL 自己保存游戏进度。换域名、浏览器或清站点数据会影响读取。
- `game/template/ledger.js` 是随身灯簿，记疑点和 6 人人物志，疑点录支持按日筛选（`全部 / 第一日 / 第二日 / 第三日`，仅计本趟已录数不露总分母），人物志对本趟新添条目加淡朱色「新录」小印。对质舞台（`choose/watch/activities.js`）左侧显示已破脉络签（药庐 2 问 / 大殿 3 问），右侧支持在「灯簿证物 / 人物志（只读参考）」间切换。灯簿按台词触发并存在浏览器里，不随 WebGAL 存档走；每换一个时辰按剧情时间对一次账，读旧档或重回时收起以后才知道的线索。改动被匹配的台词时，要同步改这里的规则。`cues.js` 的配乐、音效、时辰卡、道具特写也按台词触发，同样要对。
- 文字框高度固定。大字号下放不下的长句由 `textbox/black/index.js` 的 `fitSize` 单独缩小。
- `paintings.mjs` 导出 `ALL_PAINTINGS`（当前全部 53 张活跃水墨分镜真相清单）并决定这一趟能看到的画卷，`gallery.js` 支持「此行画卷」与「全画卷总览」（未见画卷以「未见」朱印留白占位不剧透）。每条路线的画卷顺序和实际切过的图都要一致。

## 验证

`check-script.mjs` 解析真实脚本，穷举全部走法（现为 12672 条），核对这些事：每条都能到结局，没有看不到的句子，开场定稿逐句都在脚本里，画卷和实际切过的图一致，灯簿的时辰不倒退、不提前剧透，每条路线在两场对质里都拿得出答案，七处重回（上过红泥坡的八处）之后和直接走过来结果相同，对质的点题短语确实在原话里，`docs/script.md` 是最新的。约需半分钟。

`check-browser.mjs` 用真浏览器从头点到结局，逐句核对台词、选项、玩法、结局、画卷、资源错误和文字是否溢出。它自己启动 `dist/` 的预览，所以先运行 `npm run package`。

| 参数 | 作用 |
| --- | --- |
| 不带参数 | 五个结局各走一条 |
| `1111111115` 这样的路线码 | 只走这条，须是代表路线之一 |
| `--all` | 全部 14 条代表路线 |
| `--phone` | 手机横屏，触屏点击 |
| `--large` | 大字号 |
| `--save` | 第八格存档、关页重开、读档，再核对灯簿收回 |
| `--replay` 或 `--replay=核灯,大殿` | 从回望重走各处或其中几处；`--replay=红泥坡` 只对结局二、五有效 |
| `--shots` | 截图到 `.downloads/shots/` |
| `--dev` | 测源文件，不用先打包 |

需要 Playwright 和 Chromium。不在默认位置时，用环境变量 `PLAYWRIGHT_DIR` 指定模块目录，`CHROME_BIN` 指定浏览器；`PORT` 改端口，`JOBS` 改同时走几条，默认 5。浏览器用 CPU 画画面，默认值会占满电脑；有人在用电脑时设 `JOBS=1`。一条路线约需 2～3 分钟；分几组同时跑时，先用 `node scripts/check-script.mjs --json` 导出一份路线，用 `ROUTES` 指给它们共用。这些结果只说明程序按稿演出。真机、Safari 和真人盲测须另行记录。

## 发行目录

> 正式网址是 `https://zhichi-tianya.pages.dev`（Cloudflare Pages，2026-12-30 起）。旧址 `https://zhichi-tianya.cloud.run` 停在 `v1.0.0`，在 Google Cloud Run 上，国内测不通；玩家进度跟着网址走，旧址上的进度要用「完整备份」搬过来。

`preview.mjs --dist` 会压缩脚本、样式和文本再发出去；图片、音乐、字体本来就压过，照原样发。

执行 `npm ci` 后运行 `npm run build` 生成静态目录 `dist/`（内含 Cloudflare Pages 防缓存头 `_headers`），或用 `npm run package` 同时生成离线 ZIP。运行 `npm run preview` 测发行目录。打包只带运行需要的引擎资源、游戏、许可和入口适配源码；`game/template/screens/` 只带 `template.json` 里启用的十二套界面，附赠样式留在仓库里不进成品。ZIP 另附本地预览脚本和说明。构建工具 `fflate` 仅用于打包 ZIP，不参与游戏运行。

### 上线步骤（Cloudflare Pages）

上线前先得到用户同意。

1. 带正式网址打包，分享卡片要用完整链接。不带 `PUBLIC_URL` 时用相对路径，适合本地试玩和离线包。

   ```powershell
   $env:PUBLIC_URL = 'https://zhichi-tianya.pages.dev'
   npm run build
   Remove-Item Env:PUBLIC_URL
   ```

2. 上传。没有登录时，先请用户运行 `npx --yes wrangler@4.177.0 login --scopes account:read user:read pages:write`，由用户在浏览器里点允许。

   ```powershell
   npx --yes wrangler@4.177.0 pages deploy dist --project-name zhichi-tianya --branch main --commit-dirty=true
   ```

3. 等一两分钟再自检：刚发布时，Cloudflare 可能还给旧首页，个别请求会超时（522）。逐个文件和 `dist/` 比对，再用真浏览器开局。

`dist/_headers` 管缓存：引擎和界面每次先核对有没有变，没变就不重下；字体存五分钟；画和音乐存一天，所以换图换曲最多晚一天看到。`dist/404.html` 必须在，否则不存在的文件会拿到整个首页。

### 旧址 Cloud Run（停在 v1.0.0，不再更新）

旧址是 [https://zhichi-tianya.cloud.run](https://zhichi-tianya.cloud.run)（Google Cloud 项目 `still-anvil-44flp`，区域 `asia-south1`，服务名 `zhichi-tianya`）。

万一要更新旧址：
1. 安装依赖并带正式网址构建：`npm ci && PUBLIC_URL=https://zhichi-tianya.cloud.run npm run build && npm prune --omit=dev`
2. 仓库根目录的 `Procfile` 会以 `node scripts/preview.mjs --dist --lan` 直接提供 `dist/` 静态文件，`.gcloudignore` 只上传运行所需文件。
3. 使用 `CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy zhichi-tianya --project=still-anvil-44flp --source . --no-build --base-image=nodejs22 --run-upload --region=asia-south1 --allow-unauthenticated --labels=managed-by=antigravity --max=1 --no-cpu-boost --quiet` 发布新版。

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
| `frost_wrist`、`master_confront`、`left_sword`、`red_mud_slope`、`fading_spirit`、`two_drops`、`empty_shelf`、`snow_ashes`、`lantern_market`、`relight_flame`、`reunion_pine` | 后半段摊牌、师尊威压、孟铎左手拔剑、红泥坡与三结局全套尾声（水墨分镜） | 本作生成图（Gemini Nano Banana，参照前序 22 张图风格生成，1672×941 WebP） |
| `zhouying_door`、`linsu_apothecary` | 2.5 小时完全版新配角首批定妆分镜：见习守灯小师妹周莹推门报封山、药庐女师叔林素寒泉药庐焚药渣 | 本作生成图（Gemini Nano Banana，参照 `ginger`、`frost_wrist`、`rival` 风格生成，1672×941 WebP） |
| `torn_ledger`、`no_shadow_snow`、`rain_duel`、`hall_confront`、`long_night`、`break_array` | 2.5 小时完全版核心新场景水墨分镜：夜翻旧灯簿撕页竹签、第三日日光无影雪坪、三年前春雨夜演武场废手、大殿林素拍卷问师尊、结局三《长夜》青丝早白守灯、结局四《破局》红泥坡群像分引破阵 | 本作生成图（Gemini Nano Banana，参照前序水墨分镜风格生成，1672×941 WebP） |
| `break_array`（重绘）、`mem_shenhe_door`、`supper_hall`、`fourth_move`、`master_sweep`、`cold_yard_axe`、`linsu_dumplings`、`reunion_pine`（精修）、`linsu_apothecary`（补绘脉案） | 2026-12-29 精品完整版阶段二美术升级（9 张，含 6 张新增专属分镜与 3 张重绘/精修：破局去特效群像分引、三十年前敲门声、大殿晚饭、演武场第四招、师尊清晨扫雪绕脚印、孟铎冷院劈柴动指、林素三副碗筷、上元老松重逢精修、药庐补绘摊开旧脉案） | 本作生成图（Gemini Nano Banana，参照 `ginger`、`no_shadow_snow` 等既有水墨分镜风格生成并经用户目检确认，1672×941 WebP） |
| `snow_pavilion`、`rabbit_needle`、`pillar_story`、`door_footprints`、`return_two_drops`、`master_cushion` | 2026-12-29 全面精品冲刺 M6 高潮新分镜（6 张：雪亭孟铎左手削枝、石凳补兔子灯穿红线、灯阁靠柱听话、天亮门外一夜双印、柱后添油还你两滴、大殿师尊走下台阶独坐蒲团） | 本作生成图（Gemini Nano Banana，参照 `rival`、`ginger`、`lotus`、`frost_wrist`、`master_sweep`、`assembly`、`master_confront` 风格生成并逐张目检确认，1672×941 WebP） |
| `game/bgm/tower.mp3` | 标题与灯阁守夜古琴 BGM（《平沙落雁》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Pingsha_Luoyan.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/warmth.mp3` | 楼下姜汤与上元之约古琴 BGM（《秋风词》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Qiu_Feng_Ci.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/hall.mp3` | 早课大殿与回廊暗涌古琴 BGM（《佩兰》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Pei_Lan.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/apothecary.mp3` | 寒泉药庐、雪亭与冷院古琴 BGM（《孔子读易》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Kongzi_Duyi.ogg`，天闻阁琴谱)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/trial.mp3` | 药庐与大殿对质古琴 BGM（《神人畅》紧促段剪辑循环） | Charlie Huang @ Wikimedia Commons (`Shenren_Chang.ogg`，西麓堂琴统)，[CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) |
| `game/bgm/clash.mp3` | 山门风雪与孟铎拔剑古琴 BGM（《流水》中段剪辑循环） | Charlie Huang @ Wikimedia Commons (`Liu_Shui.ogg`)，[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `game/bgm/farewell.mp3` | 摊牌、红泥坡与结局一/二古琴 BGM（《阳关三叠》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Guqin-Yangguan_Sandie.ogg`)，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `game/bgm/reunion.mp3` | 结局三《再点》老松下重逢古琴 BGM（《醉渔唱晚》剪辑循环） | Charlie Huang @ Wikimedia Commons (`Guqin-Zuiyu_Changwan.ogg`)，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `game/audio/amb_snow.mp3` | 寒山风雪环境底噪 | Lebrozu @ Wikimedia Commons (`Sonatema_-_Viento_helado.wav`)，CC0 |
| `game/audio/amb_tower.mp3` | 魂灯阁暖火噼啪环境底噪 | ezwa @ Wikimedia Commons (`Dry_grass_burning_in_open_fireplace.ogg`)，Public Domain |
| `game/audio/amb_rain.mp3` | 三年前春雨夜环境底噪（24 秒无缝循环滤波处理） | ezwa @ Wikimedia Commons (`Rain_(1).ogg`)，Public Domain |
| `game/audio/se_page.mp3` | 灯簿翻页与合卷声 | planish @ Wikimedia Commons (`Turning_a_page.ogg`)，Public Domain |
| `game/audio/se_snow.mp3` | 踩雪脚步声 | Lukas Beck @ Wikimedia Commons (`Walking_through_snow.mp3`)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `game/audio/se_pour.mp3` | 倒热姜汤声 | cori @ Wikimedia Commons (`Boiling_water_being_poured_into_a_mug_for_tea.ogg`)，Public Domain |
| `game/audio/se_door.mp3` | 推木门与落门闩声 | leonmire @ Wikimedia Commons (`Squeaky_door.ogg`)，Public Domain |
| `game/audio/se_knock.mp3` | 木门三下轻敲（精剪三声） | stephan @ Wikimedia Commons (`Knocking_on_wood_or_door.ogg`)，Public Domain |
| `game/audio/se_firecracker.mp3` | 除夕山下远处闷炮仗声（低通柔和化） | ezwa @ Wikimedia Commons (`Fireworks_in_distance_2.ogg`)，Public Domain |
| `game/audio/se_thud.mp3` | 经书掉落与砚台摔碎闷响 | gregoryweir @ Wikimedia Commons (`Dull_thud.ogg`)，Public Domain |
| `game/audio/se_bell.mp3` | 青铜古钟回响（降调延音处理） | Matutinho @ Wikimedia Commons (`Barrierenglocke_gross_Bronze_Ob_00934.ogg`)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `game/audio/se_note.mp3`、`se_click.mp3` | 灯簿新录古琴泛音与灯签轻拨反馈 | Charlie Huang @ Wikimedia Commons (`Fanyin.ogg` / `Ceshang_diao.ogg`)，Public Domain |
| `game/template/cues.js`、`ledger.js`、`speakers.js`、`musicRoom.js`、`routeMap.js`、`shareCard.js`、`fullBackup.js`、`about.js`、`textbox/black/breathing.js`、`stageProp.js` | 三层声音与 Web Audio 程序合成拟音（含铜铃、裁纸、吹灯、对质击破/驳回、设置页音量试听）、音画全状态同步、舞台氛围/年代暗角/分情绪镜头/5 处纸墨器物特写、场景图预加载、随身灯簿、防剧透书卷命途图、古琴留声室、藏书票、完整备份、标点气口；踏雪、剪灯花、炭火、帘子、碗、落笔、心跳、滴油的声音均为程序合成 | 本项目自研代码 |
| `game/icon.svg`、`apple-touch-icon.png`、`og-cover.jpg` | 网页图标、iOS 主屏图标（180×180）与社交分享封面（1200×630） | 本项目自绘矢量图及基于 `snow_steps.webp` 合成 |
| `black.svg` | 片名底色 | 本项目自制纯色 |
| `game/template/assets/story.woff2` | 灯阁宋体 | [Noto Serif CJK SC](https://github.com/notofonts/noto-cjk/tree/main/Serif)，SIL OFL 1.1 子集 |
| `game/template/assets/round.woff2` | 界面圆体 | [资源圆体](https://github.com/CyanoHao/Resource-Han-Rounded) 的 WebGAL 4.7.1 随附版本，SIL OFL 1.1 子集 |
| `game/template/assets/title.woff2` | 题字 | [马善政楷书](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，SIL OFL 1.1 子集 |
| `game/template/` 官方模板与改写部分、`game/animation/`、`game/userStyleSheet.css` | 界面及演出 | [OpenWebGAL/WebGAL 4.7.1](https://github.com/OpenWebGAL/WebGAL/tree/4.7.1)，MPL-2.0 |

三份字库的版权和许可文本在 `game/template/assets/*-OFL.txt`。不分发原始整套 TTF。引擎与改写的模板沿用 MPL-2.0。

## 追加文字时检查字体

日常游玩不需要 Python。检查使用 Python 3、FontTools 与 Brotli，执行 `python scripts/art/fonts.py` 即可校验已提交的三份子集。构建用的字库原件和 WebGAL 源码放在项目本地缓存，勿提交。

重建时执行 `python scripts/art/fonts.py --rebuild --serif <NotoSerifCJKsc-Regular.otf> --title <MaShanZheng-Regular.ttf> --translations <WebGAL源码/packages/webgal/src/translations/zh-cn.ts>`。参数替换为实际文件路径，先按上文准备引擎以读取其中的资源圆体。亦支持 NotoSerifCJK-Regular.ttc 的第 3 个字面。脚本在临时目录裁切，汉字覆盖检查通过后才替换字库。题字只保留书名四字。

只加了正文用字时，`--title` 和 `--translations` 可以省略，脚本会沿用现有子集里的界面字和题字。

复查记录见 `plans/CURRENT.md`。
