// 2.5 小时完全版静态发行目录与离线便携压缩包构建脚本（WebGAL 网页主版为唯一正式版）。
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, zipSync } from 'fflate';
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
  await mkdir(join(output, 'assets'), { recursive: true });
  for (const name of await readdir(join(engineDir, 'assets'))) {
    if (!['.ttf', '.css'].includes(extname(name)) && name !== basename(runtimePath)) {
      await copyTo(output, 'engine/assets/' + name, 'assets/' + name);
    }
  }
  for (const part of ['animation', 'audio', 'bgm', 'config.txt', 'icon.svg', 'reading.css', 'scene', 'template', 'userStyleSheet.css']) {
    if (existsSync(join(game, part))) await copyTo(output, 'game/' + part);
  }
  // 收集全部 5 结局画卷与场景脚本中引用的全部背景图，一张不漏
  const art = new Set([
    ...paintings('11111111'),
    ...paintings('23222222'),
    ...paintings('12111113'),
    ...paintings('22112114'),
    ...paintings('11111115'),
  ].map(([id]) => id + '.webp'));
  art.add('snow_steps.webp');
  art.add('black.svg');
  for (const name of await readdir(join(game, 'scene'))) {
    if (!name.endsWith('.txt')) continue;
    const scene = await readFile(join(game, 'scene', name), 'utf8');
    for (const [, image] of scene.matchAll(/(?:^changeBg:|-backgroundImage=)([\w-]+\.(?:webp|svg|png|jpg))/gm)) {
      art.add(image);
    }
  }
  for (const name of art) {
    if (existsSync(join(game, 'background', name))) {
      await copyTo(output, 'game/background/' + name);
    }
  }
  await copyTo(output, 'game/manifest.json', 'manifest.json');
  await copyTo(output, 'licenses');
  await copyTo(output, 'scripts/entry.mjs', 'licenses/scripts/entry.mjs');
  await writeFile(join(output, runtimePath), runtime);
  await writeFile(join(output, 'webgal-serviceworker.js'), await makeServiceWorker(engineDir, runtime));
  await writeFile(join(output, 'index.html'), await makeEntry(engineDir, game, { portable: false }));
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
  echo 未找到 Node.js 18 或更高版本。请先安装 Node.js 后再双击运行，或将 dist 目录部署至任意静态网页空间打开。
  pause
  exit /b
)
node scripts\\preview.mjs --dist${lan} --open
pause`);
  }
  files['试玩说明.txt'] = text(`咫尺天涯　·　2.5 小时完全版（灯灭后三日三夜）

先完整解压后再启动。单周目约 2～2.5 小时，包含「灯灭后三日三夜」+ 两段三年前旧日回忆 + 随身灯簿查验与亮证对质 + 五大结局（熄灯 / 借火 / 长夜 / 破局 / 再点）。

电脑游玩
已安装 Node.js 18 或更高版本的 Windows 电脑，直接双击「开始试玩.cmd」即可自动打开浏览器畅玩。
其他系统运行 node scripts/preview.mjs --dist 后，打开 http://localhost:8420/ 。

手机游玩
让手机和电脑接入同一可信 Wi-Fi，在电脑上双击「手机试玩.cmd」（或运行 node scripts/preview.mjs --dist --lan）。
手机浏览器打开窗口列出的地址即可，推荐横屏游玩并开启声音体验三层古琴配乐与雪夜拟音。

在线部署
dist/ 目录为纯静态网页成品，可直接拖入 Cloudflare Pages、itch.io、GitHub Pages 等任意静态网站托管，电脑与手机点开即玩。

游玩提示
轻触画面读下一句。底栏「灯簿」随时可翻阅 20 条疑点录与 6 位山门人物志；第三日药庐与大殿对质时，可直接从灯簿中挑选铁证「出示此证」反驳对方。
读完任一结局后，可在「五结局灯谱」里查看提示、赏览此行水墨画卷，并从六处关键节点直接回溯重走。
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
  console.log('正式网页版已构建：dist/index.html');
} finally {
  await rm(temp, { force: true, recursive: true });
}
