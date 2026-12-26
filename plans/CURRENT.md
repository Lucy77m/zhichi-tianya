# 当前阶段计划与状态（CURRENT）

> 更新日期：2026-12-26

## 当前阶段目标

已按用户拍板的「方案 A」完成《咫尺天涯》完整版（15～20 分钟、8 场戏、6 次选择、3 个结局、30 张水墨分镜配图、轻量程序化环境音效/拟音、微震/慢吐字节奏与结局灯谱），待用户亲自试玩并决定是否进一步微调或补齐剩余 4 张可选终局尾声插图。

## 本阶段范围与不做项

- **本阶段已完成**：
  - 按 `docs/part2-outline.md` 锁定后半段四大悬念与三结局设定（同步至 `docs/story.md`）；
  - 润色开头温情细节（姜汤红糖、床头旧兔子灯）与查灯/红泥对照交互反馈；
  - 写出完整后半段逐句稿 `docs/part2-draft.md` 与 WebGAL 脚本（`s6_duizhi.txt`、`s7_fengxue.txt`、`s7_da1.txt`、`s8_hongni.txt`、`s9_end.txt`）；
  - 生成并入库 8 张同画风水墨新分镜图（共 30 张 WebP，登记于 `docs/engine.md`）；
  - 加入零外部素材的程序化环境风雪/灯阁音效、关键拟音、抽声（突然静音）与微震/慢吐字节奏（`game/template/cues.js`，可在设置「播放」页开关）；
  - 升级「回望 · 结局灯谱」（三盏结局灯状态、无剧透提示、5 处节点一键重走）与 54 条走法自动对稿校验；
  - 重建 `story.woff2` 与 `round.woff2` 字库子集（1363 字齐全），打包网页版、免安装单文件版与离线压缩包。
- **本阶段暂不做**：配音、公开部署、合并 `main`（`main` 保持原样，所有改动留在 `codex/lantern-watch`）。

## 进度勾选（Progress）

- [x] 建立项目骨架与开头 5 分钟样板（2026-12-25）
- [x] 在 `codex/lantern-watch` 完成开头 22 张水墨插图、查灯、红泥对照与单文件版（2026-12-26）
- [x] 体检开头 5 分钟、优化画卷解码并拟定后半段完整大纲与三结局方案（2026-12-26）
- [x] 用户确认按「方案 A」全套完成完整版（2026-12-26）
- [x] 补全 6～9 场完整剧情、3 个结局（《熄灯》《借火》《再点》）与 8 张新水墨分镜图
- [x] 加入轻量程序化环境音/拟音/抽声、冲击微震、慢吐字与结局灯谱（5 处重走）
- [x] 重建字库子集，通过全部 54 条走法对稿与浏览器端到端实测
- [ ] 用户在电脑 / 手机上试玩完整版
- [ ] （可选）图像生成额度恢复后，视试玩反馈决定是否补绘 4 张尾声插图（`snow_ashes`、`lantern_market`、`relight_flame`、`reunion_pine`）

## 踩坑与发现（Findings）

- 图像生成（Gemini Nano Banana）在本轮成功生成 8 张高一致性新分镜图后触发 5 小时额度上限，剩余 4 张尾声插图暂用风格完全一致的已有镜头回环呈现（`two_drops`、`fading_spirit`、`red_mud_slope`、`snow_steps`、`look_back`），待额度恢复后可随时无缝替换。
- 端到端实测发现结局灯谱首次渲染早于 `useEffect(remember)` 导致新结局灯未即时点亮，已在 `game/template/journal.js` 合并当前路线即时点亮并复测通过。
- 本机 `D:\Tools\py311-venv` 已补充 `brotli`，`python scripts/art/fonts.py` 校验全部通过。

## 关键决策与验证证据（Decisions & Verification）

- **2026-12-26 用户确认**：采用「方案 A」全套制作完整版，四大悬念与三结局按 `docs/part2-outline.md` 执行。
- **自动验证**：`npm test` 全部 54 条走法、3 结局、30 张画卷顺序与 5 处重走校验通过；`python scripts/art/fonts.py` 三份字库 100% 覆盖；`npm run build:reader`（`dist/reader.html` 11.4 MiB）与 `npm run package`（`release/咫尺天涯-完整版.zip` 17.9 MiB）构建成功。
- **浏览器实测**：在桌面 Chrome（1280×720）跑通单文件版完整 8 场戏至真结局《再点》，再通过结局灯谱「重回风雪」打出结局一《熄灯》，并打开 WebGAL 网页版验证开场与设置页，均 0 控制台报错、0 请求失败。

## 下个窗口续接一句话（Next Handoff）

- 在 `codex/lantern-watch` 收集用户对完整版（`dist/reader.html` / `release/咫尺天涯-完整版.zip`）的试玩反馈；如需补齐 4 张尾声新图或提交推送，再按用户确认执行。
