// 在源码目录第一次启动时准备官方引擎。引擎只写到 engine/，不从示例复制游戏。
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, rename, rm, rmdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));
const url = 'https://github.com/OpenWebGAL/WebGAL/releases/download/4.7.1/WebGAL-4.7.1-web.zip';
const sha256 = 'b2eb0b474cc585ea17e9108392130d0442cb76db427106ce34ff5ba18c270271';
const cache = join(root, '.downloads/webgal-4.7.1');
const archive = join(cache, 'webgal.zip');
const original = join(cache, 'unzipped');
const win = process.platform === 'win32';
export const engineDir = join(root, 'engine');
export const demoDir = join(original, 'game');

async function verify(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  if (hash.digest('hex') !== sha256) {
    throw Error('引擎压缩包与官方 4.7.1 不符。未解压，请先核对 .downloads/webgal-4.7.1/webgal.zip。');
  }
}

async function preparePackage(temp) {
  if (existsSync(archive)) return verify(archive);
  console.log('首次启动需要联网下载 WebGAL 4.7.1，约 51 MB。以后打开可直接使用本地文件。');
  const file = join(temp, 'download.zip');
  try {
    await exec(win ? 'curl.exe' : 'curl', [
      '--fail', '--location', '--proto', '=https', '--retry', '2', '--max-time', '300',
      '--silent', '--show-error', '--output', file, url,
    ]);
  } catch {
    throw Error('自动下载没有成功。请参照 docs/engine.md 手动下载到 .downloads/webgal-4.7.1/webgal.zip 再启动。');
  }
  await verify(file);
  await rename(file, archive);
}

export async function ensureEngine({ demo = false } = {}) {
  const ready = existsSync(join(engineDir, 'index.html'));
  const hasDemo = existsSync(join(demoDir, 'config.txt'));
  if (ready && (!demo || hasDemo)) return;
  if (!ready && existsSync(engineDir) && (await readdir(engineDir)).length) {
    throw Error('engine 文件夹里已有文件但缺少 index.html。请先把它改名留作备份，再重新启动。');
  }
  await mkdir(cache, { recursive: true });
  const temp = await mkdtemp(join(cache, 'setup-'));
  try {
    await preparePackage(temp);
    const unpack = join(temp, 'web');
    await mkdir(unpack);
    try {
      if (win) await exec('tar.exe', ['-xf', archive, '-C', unpack]);
      else await exec('unzip', ['-q', archive, '-d', unpack]);
    } catch {
      throw Error('解压失败。请确认系统有 tar.exe（Windows）或 unzip（其他系统），也可按 docs/engine.md 手动解压。');
    }
    if (!ready) {
      const runtime = join(temp, 'engine');
      await mkdir(runtime);
      for (const item of ['assets', 'icons', 'index.html', 'manifest.json', 'webgal-engine.json', 'webgal-serviceworker.js']) {
        await cp(join(unpack, item), join(runtime, item), { recursive: true });
      }
      // Windows 不允许直接用 rename 替换空文件夹。
      if (existsSync(engineDir)) await rmdir(engineDir);
      await rename(runtime, engineDir);
    }
    if (!existsSync(original)) await rename(unpack, original);
    else if (demo && !hasDemo) throw Error('已有示例文件夹不完整。请备份并移走 .downloads/webgal-4.7.1/unzipped 后再运行 --demo。');
    console.log('压缩包已核对，WebGAL 4.7.1 准备完毕。');
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await ensureEngine({ demo: process.argv.includes('--demo') }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
