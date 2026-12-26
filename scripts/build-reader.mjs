// 单文件版只共享画面和小组件，不加载 WebGAL。数据由对稿器生成，禁止另写剧情。
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = name => readFile(resolve(root, name), 'utf8');
const screens = ['title/watch', 'choose/watch', 'options/watch', 'load/watch', 'save/watch',
  'textbox/black', 'bottomControlPanel/default', 'menuPanel/default', 'globalDialog/default'];

function storyData() {
  const json = execFileSync(process.execPath, [resolve(root, 'scripts/check-script.mjs'), '--frames'], {
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
  const version = createHash('sha256').update(json.trim()).digest('hex').slice(0, 12);
  const frames = [], seen = new Map(), paths = {};
  const prefix = new Map();
  for (const [route, steps] of Object.entries(JSON.parse(json))) {
    const ids = paths[route] = [];
    for (const frame of steps) {
      const key = JSON.stringify(frame);
      if (!seen.has(key)) seen.set(key, frames.push(frame) - 1);
      ids.push(seen.get(key));
      if (frame.type !== 'decision') continue;
      // 切换目标路线时，已读的部分须完全相同，连插图与选择题也一样。
      const branch = route.slice(0, frame.index);
      if (!prefix.has(branch)) prefix.set(branch, [...ids]);
      else assert.deepEqual(prefix.get(branch), ids, route + ' 在选择前使用了未决定的分支');
    }
  }
  assert.equal(Object.keys(paths).length, 54);
  return { version, frames, paths };
}

async function styleSheet(art) {
  const files = [
    'game/reading.css',
    ...screens.map(name => 'game/template/screens/' + name + '/style.scss'),
    'game/userStyleSheet.css', 'game/template/panels.css', 'scripts/reader/reader.css',
  ];
  const all = (await Promise.all(files.map(read))).join('\n')
    .replace('@import url("./template/panels.css");', '')
    .replace(/@font-face\s*\{[^}]+}/g, '')
    .replaceAll('思源宋体', '灯阁宋体')
    .replace(/url\("[^"]*\/([\w-]+)\.webp"\)/g, (_, id) => {
      if (!art[id]) throw Error('没有内嵌图片 ' + id);
      return 'var(--url-' + id + ')';
    });
  if (/@import|url\(/i.test(all)) throw Error('样式表中还有外部资源');
  const fonts = await Promise.all([['灯阁宋体', 'story'], ['题字', 'title'], ['资源圆体', 'round']]
    .map(async ([family, name]) => {
      const data = await readFile(resolve(root, 'game/template/assets/' + name + '.woff2'), 'base64');
      return '@font-face{font-family:"' + family + '";src:url(data:font/woff2;base64,' + data + ') format("woff2");font-display:swap}';
    }));
  return fonts.join('\n') + '\n' + all;
}

const escapeScript = text => text.replace(/<\/script/ig, '<\\/script');
const jsonTag = (id, obj) => '<script type="application/json" id="' + id + '">' +
  JSON.stringify(obj).replaceAll('<', '\\u003c') + '</script>';

export async function buildReader() {
  const story = storyData();
  const ids = [...new Set(story.frames.map(frame => frame.image))];
  const art = Object.fromEntries(await Promise.all(ids.map(async id =>
    [id, await readFile(resolve(root, 'game/background/' + id + '.webp'), 'base64')])));
  const bundle = await build({
    absWorkingDir: root, entryPoints: ['scripts/reader/app.js'], bundle: true, format: 'iife',
    write: false, target: 'es2020', legalComments: 'inline', charset: 'utf8',
    define: { 'globalThis.__WEBGAL_UI_SDK__': 'readingUI' }, inject: ['scripts/reader/adapter.js'],
  });
  // 附带许可及改写过的共享组件源码，单独传这一份 HTML 也能查看。
  const source = ['licenses/Preact-MIT.txt', 'licenses/WebGAL-NOTICE.txt', 'licenses/WebGAL-MPL-2.0.txt',
    'game/template/assets/ReadingFonts-OFL.txt', 'game/template/assets/MaShanZheng-OFL.txt',
    ...screens.slice(0, 5).map(name => 'game/template/screens/' + name + '/index.js'),
    'game/template/screens/choose/watch/compare.js', 'game/template/slots.js', 'game/template/paintings.mjs',
    'game/template/cues.js', 'game/template/gallery.js', 'game/template/journal.js'];
  const notice = (await Promise.all(source.map(async path => path + '\n' + await read(path)))).join('\n\n');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0c1119">
<link rel="icon" href="data:image/svg+xml;base64,${await readFile(resolve(root, 'game/icon.svg'), 'base64')}">
<title>咫尺天涯</title>
<style>${await styleSheet(art)}</style>
</head>
<body>
<div id="root"><noscript>请在支持 JavaScript 的浏览器中打开本文件。</noscript></div>
${jsonTag('reader-story', story)}
${jsonTag('reader-art', art)}
<script>${escapeScript(bundle.outputFiles[0].text)}</script>
<script type="text/plain" id="licenses">${escapeScript(notice)}</script>
</body></html>\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = await buildReader();
  await mkdir(resolve(root, 'dist'), { recursive: true });
  await writeFile(resolve(root, 'dist/reader.html'), html);
  console.log('单文件版 dist/reader.html　' + (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB');
}
