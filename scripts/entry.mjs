// 只在合成试玩入口时替换 4.7.1 的依赖，engine/ 原件仍可独立跑示例。
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

// 只适配官方 4.7.1。保持包内的相互引用和文件名，通过 Service Worker 版本区分缓存。
export const runtimePath = '/assets/index-Cali6nkF.js';
const runtimeHash = 'b3c028160dbf5ba31a02c97c789753f141dbf1438184706ced850044d501879c';

export async function makeRuntime(engine) {
  const js = await readFile(join(engine, runtimePath), 'utf8');
  if (createHash('sha256').update(js).digest('hex') !== runtimeHash) {
    throw new Error('引擎文件与 WebGAL 4.7.1 不符，已停止合成。请核对官方压缩包。');
  }
  // WebGAL 的 loadGameFromStageData 会先显示存档，后等待场景请求。此时推进会读到旧场景。
  // 只调整 sceneFetcher 内的读文件一步，保留 URL 检查、Promise 约定及未知文件的原始路径。
  const fetchScene = 'Vr.get(r).then(o=>{const a=o.data.toString();t(a)})';
  const phoneAlert = 'xk&&window.innerWidth<=window.innerHeight&&alert(';
  const editor = 'Yhe(),tme()};function _me(';
  if (js.split(editor).length !== 2) throw Error('找不到 WebGAL 编辑器预览连接的入口。');
  if (js.split(fetchScene).length !== 2 || js.split(phoneAlert).length !== 2) {
    throw new Error('找不到唯一的场景读取点或竖屏提示，请检查引擎版本。');
  }
  return `const zctyScenes = JSON.parse(document.getElementById("zcty-scenes").textContent);\n` + js
    // 成品没有编辑器，避免反复请求同一地址上的 /api/webgalsync。
    .replace(editor, 'Yhe()};function _me(')
    .replace(fetchScene, `if(Object.hasOwn(zctyScenes,r)){t(zctyScenes[r]);return;}${fetchScene}`)
    .replace(phoneAlert, '!window.__WEBGAL_DEVICE_INFO__.isIOSPhone&&' + phoneAlert);
}

export async function makeServiceWorker(engine, runtime) {
  const source = await readFile(join(engine, 'webgal-serviceworker.js'), 'utf8');
  const version = createHash('sha256').update(runtime).digest('hex').slice(0, 12);
  return source.replace('webgal-build-assets-v1', 'webgal-lantern-' + version);
}

async function sceneData(game) {
  const dir = join(game, 'scene');
  const names = (await readdir(dir)).filter(name => name.endsWith('.txt')).sort();
  const entries = await Promise.all(names.map(async name =>
    ['./game/scene/' + name, await readFile(join(dir, name), 'utf8')]));
  // 存放纯数据，避免剧本中的 HTML 字样提前结束 script 元素。
  return JSON.stringify(Object.fromEntries(entries)).replaceAll('<', '\\u003c');
}

// 仅在同时带 reader.html 的发行目录启用。单 HTML 不需要服务器，可直接用文件方式打开。
function loadEdition(runtime) {
  const read = () => location.replace('./reader.html');
  if (location.protocol === 'file:') return read();
  let supported = false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    supported = !!context;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* 浏览器可通过隐私设置禁用三维画布。 */ }
  if (!supported) return read();
  import(runtime).catch(read);
}

function launch(html, portable) {
  const tag = '<script type="module" crossorigin src=".' + runtimePath + '"></script>';
  if (!html.includes(tag)) throw Error('找不到 WebGAL 主脚本。');
  const link = portable ? '<a href="./reader.html">加载太久？直接试读</a>' : '';
  const splash = `<div id="lantern-load" role="status">
      <img src="./game/icon.svg" alt="" />正在点灯${link}
    </div>`;
  return html
    .replace(tag, () => portable ?
      `<script type="module">(${loadEdition.toString()})(".${runtimePath}");</script>` : tag)
    .replace('<body>', () => '<body>\n    ' + splash)
    .replace('<link rel="icon" type="image/x-icon" href="./icons/favicon.ico" />',
      '<link rel="icon" type="image/svg+xml" href="./game/icon.svg" />')
    .replace('<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />',
      '<meta name="theme-color" content="#0c1119" />');
}

export async function makeEntry(engine, game, { portable = false } = {}) {
  const scenes = await sceneData(game);
  const html = await readFile(join(engine, 'index.html'), 'utf8');
  const sheet = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/index-[\w-]+\.css)">/);
  if (!sheet || !html.includes('lib/live2d.min.js') || !html.includes('PRESS THE SCREEN TO START')) {
    throw new Error('请使用项目锁定的 WebGAL 4.7.1 web 版。');
  }
  // 4.7.1 的样式表仅引用三个字体文件。去掉整套 TTF，改用本地子集。
  const css = (await readFile(join(engine, sheet[1]), 'utf8')).replace(/@font-face\{[^}]+\}/g, '');
  if (css.includes('url(')) throw new Error('引擎样式含有其他资源，请先核查版本。');
  // 沿用官方已计算的竖屏旋转结果，避免 iPhone 竖拿时只用到屏幕中间一小条。
  return launch(html, portable)
    .replace(/if \(isIOS\) \{(\s+const zoomWi = w \/ targetWidth;)/, 'if (deviceInfo.isIPad) {$1')
    .replace('<title>WebGAL</title>', () => `<title>咫尺天涯</title>
    <script type="application/json" id="zcty-scenes">${scenes}</script>`)
    .replace('PRESS THE SCREEN TO START', '轻触屏幕，进入灯阁')
    .replace(sheet[0], () => `<style>${css}</style>
    <link rel="stylesheet" href="./game/reading.css" />
    <link rel="preload" as="image" href="./game/background/snow_steps.webp" />`)
    // 本篇没有 Live2D 模型，不发起 SDK 请求。
    .replace("loadIifePlugin('lib/live2d.min.js')", 'false')
    .replace("loadIifePlugin('lib/live2dcubismcore.min.js')", 'false');
}
