// 本地预览：把 engine/（引擎）和 game/（剧情与素材）拼成一个网站。
// 用法：node scripts/preview.mjs            只有本机能打开
//       node scripts/preview.mjs --lan      同一 Wi-Fi 下的手机也能打开
//       node scripts/preview.mjs --demo     跑引擎自带的示例
//       node scripts/preview.mjs --dist     只提供发行目录，不需要引擎原件或 npm 依赖
//       Windows 加 --open 会顺便打开浏览器
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const lan = args.includes('--lan');
const demo = args.includes('--demo');
const dist = args.includes('--dist');
if (demo && dist) throw Error('--demo 与 --dist 只能选一个。');
const port = Number(process.env.PORT) || (demo ? 8421 : 8420);
const openBrowser = () => {
  if (args.includes('--open') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', `http://localhost:${port}/`], { stdio: 'ignore' });
};

const engineDir = join(root, dist ? 'dist' : 'engine');
const gameDir = demo ? join(root, '.downloads/webgal-4.7.1/unzipped/game') : join(root, 'game');
const dynamic = !dist && !demo;
if (dist && !existsSync(join(engineDir, 'index.html'))) {
  console.error('请解压完整试玩包，或先运行 npm run build。');
  process.exit(1);
}
if (!dist) {
  const { ensureEngine } = await import('./setup-engine.mjs');
  await ensureEngine({ demo }).catch(error => {
    console.error(error.message);
    process.exit(1);
  });
}

const entry = dynamic && await import('./entry.mjs');
const runtime = dynamic && await entry.makeRuntime(engineDir);
const worker = dynamic && await entry.makeServiceWorker(engineDir, runtime);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.scss': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

// 发行目录不会变，脚本和文字类文件压缩一次就留着。图片、音乐和字体本来就是压缩过的。
const packed = new Map();
async function gzipped(file) {
  if (!packed.has(file)) packed.set(file, gzipSync(await readFile(file)));
  return packed.get(file);
}

const server = createServer(async (req, res) => {
  const fail = (code) => res.writeHead(code, { 'Content-Type': 'text/plain' }).end(String(code));
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405);
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return fail(400);
  }
  if (path.endsWith('/')) path += 'index.html';
  if (dynamic && path === '/manifest.json') path = '/game/manifest.json';
  const inGame = !dist && path.startsWith('/game/');
  const base = inGame ? gameDir : engineDir;
  const file = resolve(base, '.' + (inGame ? path.slice('/game'.length) : path));
  if (!file.startsWith(base + sep)) return fail(403);
  try {
    if (dynamic && (path === entry.runtimePath || path === '/webgal-serviceworker.js')) {
      res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : path === entry.runtimePath ? runtime : worker);
    }
    if (dynamic && file === join(engineDir, 'index.html')) {
      const html = await entry.makeEntry(engineDir, gameDir);
      res.writeHead(200, { 'Content-Type': types['.html'], 'Cache-Control': 'no-store' });
      return res.end(req.method === 'HEAD' ? undefined : html);
    }
    const info = await stat(file);
    if (!info.isFile()) return fail(404);
    const textual = dist && /\.(html|js|mjs|css|scss|txt|json|svg)$/.test(file);
    const small = textual && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '') ? await gzipped(file) : null;
    res.writeHead(200, {
      'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': small ? small.length : info.size,
      ...(textual && { Vary: 'Accept-Encoding' }),
      ...(small && { 'Content-Encoding': 'gzip' }),
      // 同一幅图会被预取、舞台和背景分别请求；音频也会在切曲后复用缓存。仅短暂缓存静态素材，脚本与样式始终重新验证。
      'Cache-Control': path.startsWith('/assets/') && !path.startsWith('/assets/index-') ? 'max-age=86400'
        : /\.(webp|woff2|mp3|png|jpg|jpeg)$/.test(path) ? 'private, max-age=300' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    if (small) return res.end(small);
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch {
    fail(404);
  }
});

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `端口 ${port} 已被占用，多半是已经开着一个试玩窗口，先关掉它再试。` : e);
  process.exit(1);
});

server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`电脑上打开：http://localhost:${port}`);
  if (lan) {
    console.log('手机要连同一个 Wi-Fi。下面有几个地址时，挨个试，能打开的就是。');
    for (const list of Object.values(networkInterfaces())) {
      for (const n of list ?? []) {
        if (n.family === 'IPv4' && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(n.address)) console.log(`手机上打开：http://${n.address}:${port}`);
      }
    }
  }
  console.log('关掉这个窗口就停止预览。');
  openBrowser();
});
