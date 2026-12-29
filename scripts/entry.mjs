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
  const jumpHelper = `if(r==="./game/scene/start.txt"&&window.__ZCTY_JUMP__){const j=window.__ZCTY_JUMP__;window.__ZCTY_JUMP__=null;const okR=typeof j.route==="string"&&/^[12][123][123][12][12][12][12][12][12][1-5]$/.test(j.route);const okT=["s3_zaoke.txt","s4_huilang.txt","a2_s10_check.txt","a2_s15_array.txt","a3_s17_linsu.txt","a3_s20_hall.txt"].includes(j.target)||(j.target==="a4_s23_cliff.txt"&&/[25]$/.test(j.route));if(okR&&okT){const two=(v,d)=>v===1||v===2?v:d;const ks=["deng","da","meng","tan","zhou","xian","xin","lin","hall","end"];const ls=ks.map((k,i)=>"setVar:"+k+"="+j.route[i]+";");ls.push("setVar:meng_ally="+(j.route[2]==="2"?0:1)+";","setVar:tang="+two(j.tang,1)+";","setVar:zhao="+two(j.zhao,2)+";","setVar:path=4;","changeScene:"+j.target+";");t(ls.join("\\n"));return;}}`;
  return `const zctyScenes = JSON.parse(document.getElementById("zcty-scenes").textContent);\n` + js
    // 成品没有编辑器，避免反复请求同一地址上的 /api/webgalsync。
    .replace(editor, 'Yhe()};function _me(')
    .replace(fetchScene, `${jumpHelper}if(Object.hasOwn(zctyScenes,r)){t(zctyScenes[r]);return;}${fetchScene}`)
    // 竖屏提示已改由水墨引导浮层承担，彻底关闭原生 alert 弹窗。
    .replace(phoneAlert, 'false&&' + phoneAlert);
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

// 界面模块一层套一层，浏览器要读完上一层才知道下一层。先列出来，让它们和引擎一起下载。
async function modulePreloads(game) {
  const dir = join(game, 'template');
  const { screens } = JSON.parse(await readFile(join(dir, 'template.json'), 'utf8'));
  const list = (await readdir(dir)).filter(name => /\.m?js$/.test(name));
  for (const [screen, variant] of Object.entries(screens)) {
    // index.js 由引擎带着版本号请求，这里不列，免得下两遍。
    for (const name of await readdir(join(dir, 'screens', screen, variant))) {
      if (/\.m?js$/.test(name) && name !== 'index.js') list.push(`screens/${screen}/${variant}/${name}`);
    }
  }
  return list.sort().map(name => `\n    <link rel="modulepreload" href="./game/template/${name}" />`).join('');
}

const ORIENT_HTML = `<div id="lantern-orient" role="dialog" aria-modal="true" aria-label="建议横屏游玩" hidden>
      <div class="orientCard">
        <div class="orientSeal" aria-hidden="true">灯</div>
        <svg class="orientIcon" viewBox="0 0 88 88" aria-hidden="true">
          <rect x="24" y="14" width="40" height="60" rx="6" fill="none" stroke="currentColor" stroke-width="2.4" />
          <circle cx="44" cy="66" r="2.4" fill="currentColor" />
          <g transform="matrix(-1 0 0 1 88 0)">
          <path d="M68 24c7 6 11 15 10 25" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          <path d="M74 44l4 6 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </g>
        </svg>
        <h2>横执灯卷 · 观画更佳</h2>
        <p>请将手机横过来，伴古琴雪夜全屏细读</p>
        <p class="orientTip">手机锁着竖屏也不要紧。点下面这个，画面会先横过来，再把手机往左横着拿。</p>
        <button type="button" id="lantern-orient-skip">锁着竖屏，也横着看</button>
      </div>
    </div>
    <script>
      (() => {
        const el = document.getElementById('lantern-orient');
        const skip = document.getElementById('lantern-orient-skip');
        if (!el || !skip) return;
        let dismissed = false;
        const isTouch = () => (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
        const sync = () => {
          const portraitPhone = window.innerHeight > window.innerWidth && window.innerWidth <= 900 && isTouch();
          el.hidden = !portraitPhone || dismissed;
        };
        skip.addEventListener('click', () => { dismissed = true; el.hidden = true; });
        window.addEventListener('resize', sync, { passive: true });
        window.addEventListener('orientationchange', () => setTimeout(sync, 120), { passive: true });
        sync();
      })();
    </script>`;

function normalizePublicUrl(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:') return '';
    return s;
  } catch {
    return '';
  }
}

function buildShareMeta(publicUrl) {
  const base = normalizePublicUrl(publicUrl);
  const ogImg = base ? `${base}/game/og-cover.jpg` : './game/og-cover.jpg';
  const extraUrlMeta = base
    ? `\n    <meta property="og:url" content="${base}/" />\n    <link rel="canonical" href="${base}/" />`
    : '';
  return `<title>咫尺天涯</title>
    <meta name="description" content="师姐的魂灯灭了。天亮时，她照常来送姜汤。中式水墨悬疑文字冒险《咫尺天涯》，三日三夜、六位人物、五个结局，浏览器点开即玩。" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="咫尺天涯" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:site_name" content="咫尺天涯" />
    <meta property="og:title" content="咫尺天涯 · 灯灭人未归" />
    <meta property="og:description" content="师姐的魂灯灭了。天亮时，她照常来送姜汤。中式水墨悬疑文字冒险，五结局完全版，点开即玩。" />${extraUrlMeta}
    <meta property="og:image" content="${ogImg}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="咫尺天涯 · 灯灭人未归" />
    <meta name="twitter:description" content="师姐的魂灯灭了。天亮时，她照常来送姜汤。中式水墨悬疑文字冒险，五结局完全版。" />
    <meta name="twitter:image" content="${ogImg}" />`;
}

function launch(html) {
  const tag = '<script type="module" crossorigin src=".' + runtimePath + '"></script>';
  if (!html.includes(tag)) throw Error('找不到 WebGAL 主脚本。');
  const splash = `<div id="lantern-load" role="status">
      <img src="./game/icon.svg" alt="" />
      <span>正在点灯</span>
      <div id="lantern-load-slow" class="loadSlow" hidden>
        <p>风雪较紧，载入稍慢，请静候片刻</p>
        <button type="button" id="lantern-load-retry">轻点重试</button>
      </div>
    </div>
    <script>
      // 本作只有中文。引擎要等 config.txt 到了才知道，那一下没取到就会弹出选语言的面板盖住标题页。
      try { localStorage.getItem('lang') ?? localStorage.setItem('lang', '0'); } catch {}
      (() => {
        const slow = document.getElementById('lantern-load-slow');
        const retry = document.getElementById('lantern-load-retry');
        if (!slow) return;
        const timer = setTimeout(() => {
          if (document.getElementById('lantern-load')) {
            slow.hidden = false;
            slow.classList.add('show');
          }
        }, 8000);
        if (retry) retry.addEventListener('click', () => location.reload());
        new MutationObserver((_, obs) => {
          if (!document.getElementById('lantern-load')) {
            clearTimeout(timer);
            obs.disconnect();
          }
        }).observe(document.body, { childList: true });
      })();
    </script>`;
  return html
    .replace('<body>', () => '<body>\n    ' + splash + '\n    ' + ORIENT_HTML)
    .replace('<link rel="icon" type="image/x-icon" href="./icons/favicon.ico" />',
      '<link rel="icon" type="image/svg+xml" href="./game/icon.svg" />')
    .replace('<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />',
      '<link rel="apple-touch-icon" sizes="180x180" href="./game/apple-touch-icon.png" />\n    <meta name="theme-color" content="#0c1119" />');
}

export async function makeEntry(engine, game, { publicUrl = process.env.PUBLIC_URL || '' } = {}) {
  const scenes = await sceneData(game);
  const shareMeta = buildShareMeta(publicUrl);
  const preloads = await modulePreloads(game);
  const html = await readFile(join(engine, 'index.html'), 'utf8');
  const sheet = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/index-[\w-]+\.css)">/);
  if (!sheet || !html.includes('lib/live2d.min.js') || !html.includes('PRESS THE SCREEN TO START')) {
    throw new Error('请使用项目锁定的 WebGAL 4.7.1 web 版。');
  }
  const landscapeBlock = `          if (w > h) {
            if (effectBackground) {
              effectBackground.style.height = \`100vh\`;
              effectBackground.style.width = \`100vw\`;
              effectBackgroundTransform = '';
            }
            mw = -mw;
            mh = -mh;
            if (w * (9 / 16) >= h) {
              transform = \`translate(\${mw}px, \${mh}px) \` + \`scale(\${zoomH}, \${zoomH}) \`;
            }
            if (w * (9 / 16) < h) {
              transform = \`translate(\${mw}px, \${mh}px) \` + \`scale(\${zoomW}, \${zoomW}) \`;
            }
          }`;
  if (!html.includes(landscapeBlock)) {
    throw new Error('找不到横屏缩放逻辑，请核对 WebGAL 4.7.1 入口文件。');
  }
  const safeLandscapeBlock = `          if (w > h) {
            const cs = getComputedStyle(document.documentElement);
            const px = (k) => Math.max(0, parseFloat(cs.getPropertyValue(k)) || 0);
            const sat = px('--sat'), sar = px('--sar'), sab = px('--sab'), sal = px('--sal');
            const safeW = Math.max(w - sal - sar, 1);
            const safeH = Math.max(h - sat - Math.max(layoutConfig.bottomInset, sab), 1);
            const sZoomH = safeH / targetHeight;
            const sZoomW = safeW / targetWidth;
            const tx = sal + safeW / 2 - targetWidth / 2;
            const ty = sat + safeH / 2 - targetHeight / 2;
            if (effectBackground) {
              effectBackground.style.height = \`100vh\`;
              effectBackground.style.width = \`100vw\`;
              effectBackgroundTransform = '';
            }
            const s = safeW * (9 / 16) >= safeH ? sZoomH : sZoomW;
            transform = \`translate(\${tx}px, \${ty}px) scale(\${s}, \${s}) \`;
          }`;
  // 4.7.1 的样式表仅引用三个字体文件。去掉整套 TTF，改用本地子集。
  const css = (await readFile(join(engine, sheet[1]), 'utf8')).replace(/@font-face\{[^}]+\}/g, '');
  if (css.includes('url(')) throw new Error('引擎样式含有其他资源，请先核查版本。');
  // 沿用官方已计算的竖屏旋转结果，避免 iPhone 竖拿时只用到屏幕中间一小条；横屏按安全区居中缩放避让刘海与底条。
  return launch(html)
    .replace(
      "viewport: 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no'",
      "viewport: 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'",
    )
    .replace(landscapeBlock, () => safeLandscapeBlock)
    .replace(
      'window.onresize = scheduleResize;',
      'window.onresize = scheduleResize; window.addEventListener("orientationchange", scheduleResize, { passive: true }); window.visualViewport?.addEventListener("resize", scheduleResize, { passive: true });',
    )
    .replace(/if \(isIOS\) \{(\s+const zoomWi = w \/ targetWidth;)/, 'if (deviceInfo.isIPad) {$1')
    .replace('<title>WebGAL</title>', () => `${shareMeta}
    <script type="application/json" id="zcty-scenes">${scenes}</script>`)
    .replace('PRESS THE SCREEN TO START', '轻触屏幕，进入灯阁')
    .replace(sheet[0], () => `<style>${css}</style>
    <link rel="stylesheet" href="./game/reading.css" />
    <link rel="preload" as="font" href="./game/template/assets/story.woff2" type="font/woff2" crossorigin />
    <link rel="preload" as="image" href="./game/background/snow_steps.webp" />${preloads}`)
    // 本篇没有 Live2D 模型，不发起 SDK 请求。
    .replace("loadIifePlugin('lib/live2d.min.js')", 'false')
    .replace("loadIifePlugin('lib/live2dcubismcore.min.js')", 'false');
}
