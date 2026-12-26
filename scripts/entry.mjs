// 只在合成试玩入口时替换 4.7.1 的依赖，engine/ 原件仍可独立跑示例。
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function makeEntry(engine) {
  const html = await readFile(join(engine, 'index.html'), 'utf8');
  const sheet = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/index-[\w-]+\.css)">/);
  if (!sheet || !html.includes('lib/live2d.min.js') || !html.includes('PRESS THE SCREEN TO START')) {
    throw new Error('请使用项目锁定的 WebGAL 4.7.1 web 版。');
  }
  // 4.7.1 的样式表仅引用三个字体文件。去掉整套 TTF，改用本地子集。
  const css = (await readFile(join(engine, sheet[1]), 'utf8')).replace(/@font-face\{[^}]+\}/g, '');
  if (css.includes('url(')) throw new Error('引擎样式含有其他资源，请先核查版本。');
  return html
    .replace('<title>WebGAL</title>', '<title>咫尺天涯</title>')
    .replace('PRESS THE SCREEN TO START', '轻触屏幕，进入灯阁')
    .replace(sheet[0], () => `<style>${css}</style>
    <link rel="stylesheet" href="./game/reading.css" />
    <link rel="preload" as="image" href="./game/background/snow_steps.webp" />`)
    // 本篇没有 Live2D 模型，不发起 SDK 请求。
    .replace("loadIifePlugin('lib/live2d.min.js')", 'false')
    .replace("loadIifePlugin('lib/live2dcubismcore.min.js')", 'false');
}
