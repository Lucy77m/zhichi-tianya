// 静态试玩目录与发给朋友的离线压缩包。只从明确列出的游戏和引擎目录取文件。
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, zipSync } from 'fflate';
import { buildReader } from './build-reader.mjs';
import { engineDir, ensureEngine } from './setup-engine.mjs';
import { makeEntry, makeRuntime, makeServiceWorker, runtimePath } from './entry.mjs';
import { paintings } from '../game/template/paintings.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const game = join(root, 'game');
const dist = join(root, 'dist');
const cache = join(root, '.downloads');
const includeZip = process.argv.includes('--zip');

async function copyTo(output, from, to = from) {
  const dest = join(output, to);
  await mkdir(dirname(dest), { recursive: true });
  await cp(join(root, from), dest, { recursive: true, filter: name => !basename(name).startsWith('.') });
}

async function generate(output) {
  const runtime = await makeRuntime(engineDir);
  const reader = await buildReader();
  await mkdir(join(output, 'assets'), { recursive: true });
  // 引擎自带的大字库已换成本地子集。官方原始 CSS 在合成入口时处理。
  for (const name of await readdir(join(engineDir, 'assets'))) {
    if (!['.ttf', '.css'].includes(extname(name)) && name !== basename(runtimePath)) {
      await copyTo(output, 'engine/assets/' + name, 'assets/' + name);
    }
  }
  for (const part of ['animation', 'config.txt', 'icon.svg', 'reading.css', 'scene', 'template', 'userStyleSheet.css']) {
    await copyTo(output, 'game/' + part);
  }
  // 三条互补路线覆盖全部画面，再从脚本中自动补齐所有引用。
  const art = new Set([...paintings('111110'), ...paintings('232222'), ...paintings('111121')].map(([id]) => id + '.webp'));
  for (const name of await readdir(join(game, 'scene'))) {
    if (!name.endsWith('.txt')) continue;
    const scene = await readFile(join(game, 'scene', name), 'utf8');
    for (const [, image] of scene.matchAll(/(?:^changeBg:|-backgroundImage=)([\w-]+\.(?:webp|svg|png|jpg))/gm)) {
      art.add(image);
    }
  }
  for (const name of art) await copyTo(output, 'game/background/' + name);
  await copyTo(output, 'game/manifest.json', 'manifest.json');
  await copyTo(output, 'licenses');
  await copyTo(output, 'scripts/entry.mjs', 'licenses/scripts/entry.mjs');
  await writeFile(join(output, runtimePath), runtime);
  await writeFile(join(output, 'webgal-serviceworker.js'), await makeServiceWorker(engineDir, runtime));
  await writeFile(join(output, 'index.html'), await makeEntry(engineDir, game, { portable: true }));
  await writeFile(join(output, 'reader.html'), reader);
}

async function makeZip(folder) {
  const files = {};
  const add = async dir => {
    for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await add(path);
      else if (entry.isFile()) {
        const key = 'dist/' + relative(folder, path).split(sep).join('/');
        files[key] = await readFile(path);
      }
    }
  };
  await add(folder);
  files['scripts/preview.mjs'] = await readFile(join(root, 'scripts/preview.mjs'));
  const text = s => strToU8(s.trim().replace(/\r?\n/g, '\r\n') + '\r\n');
  for (const [name, lan] of [['开始试玩', ''], ['手机试玩', ' --lan']]) {
    files[name + '.cmd'] = text(`
@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 未找到 Node.js，正在打开免安装版。手机试玩请先安装 Node.js 18 或更高版本。
  start "" "dist\\reader.html"
  pause
  exit /b
)
node scripts\\preview.mjs --dist${lan} --open
pause`);
  }
  files['直接阅读.html'] = text(`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><title>咫尺天涯</title>
<meta http-equiv="refresh" content="0;url=dist/reader.html">
<a href="dist/reader.html">开始守灯</a></html>`);
  files['试玩说明.txt'] = text(`咫尺天涯　·　完整版

先完整解压。约十五至二十分钟可以走完一趟，共三个结局（熄灯 / 借火 / 再点）。

电脑免安装
双击「直接阅读.html」，或用浏览器打开 dist 里的 reader.html。
只想发给朋友试玩时，单独把 dist 里的 reader.html 发给对方就够了。

电脑网页版
已安装 Node.js 18 或更高版本的 Windows 电脑可以双击「开始试玩.cmd」。
其他系统运行 node scripts/preview.mjs --dist 后，打开 http://localhost:8420/ 。

手机网页版
让手机和电脑接入同一可信 Wi-Fi，在电脑上双击「手机试玩.cmd」。
其他系统运行 node scripts/preview.mjs --dist --lan 。
手机浏览器打开窗口列出的地址，推荐横拿手机。电脑要保持开启，结束时关掉命令窗口。

游玩
轻触画面读下一句。遇到查验和对照，可以动手看，也可以略过。
选择和存档由你决定。设置「播放」页可开关环境音效；读完后可在结局灯谱里查看提示，并从五处关键节点直接重走。
单文件版和 WebGAL 版的进度各自保存在当前浏览器，换设备不会自动同步。
文件预览器可能无法运行脚本，请用浏览器打开。文件改名、移动或隐私模式可能影响进度。
网页入口没有 3D 加速时会转到单文件版。浏览器工具与许可见 dist/licenses。
`);
  const archive = zipSync(files, { level: 6 });
  const release = join(root, 'release');
  await mkdir(release, { recursive: true });
  const filename = '咫尺天涯-完整版.zip';
  await writeFile(join(release, filename), archive);
  console.log('离线包 release/' + filename + '　' + (archive.length / 1048576).toFixed(1) + ' MiB');
}

await ensureEngine();
await mkdir(cache, { recursive: true });
const temp = await mkdtemp(join(cache, 'build-'));
try {
  const next = join(temp, 'dist');
  await generate(next);
  if (includeZip) await makeZip(next);
  // 出错时保留上次的成品。仅替换已有的试玩构建目录。
  const old = join(temp, 'previous');
  if (existsSync(dist)) {
    const entries = await readdir(dist);
    const launch = await readFile(join(dist, 'index.html'), 'utf8').catch(() => '');
    if (entries.some(name => name !== 'reader.html') && !launch.includes('id="zcty-scenes"')) {
      throw Error('dist 里有其他文件。请先把它们移到别处，再重新构建。');
    }
    await rename(dist, old);
  }
  try {
    await rename(next, dist);
  } catch (error) {
    if (existsSync(old)) await rename(old, dist);
    throw error;
  }
  console.log('网页版 dist/index.html　免安装版 dist/reader.html');
} finally {
  await rm(temp, { force: true, recursive: true });
}
