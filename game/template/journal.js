import { artUrl } from './paintings.mjs';
import { Gallery } from './gallery.js';

// 只记已经读完的三个选择。读档和回溯的真实进度始终由 WebGAL 管理。
const key = 'zcty2026:routes:v1';
let sessionOnly = null;
export const validRoute = code => typeof code === 'string' && /^[12][123][12]$/.test(code);
export function readRoutes() {
  if (sessionOnly) return sessionOnly;
  try {
    const history = JSON.parse(localStorage.getItem(key));
    return Array.isArray(history) ? [...new Set(history.filter(validRoute))] : [];
  } catch {
    return [];
  }
}
export function remember(code) {
  if (!validRoute(code)) return;
  const routes = readRoutes().filter(old => old !== code);
  const next = [code, ...routes];
  try { localStorage.setItem(key, JSON.stringify(next)); sessionOnly = null; }
  catch { sessionOnly = next; }
}

const { createElement: h, useState } = globalThis.__WEBGAL_UI_SDK__.react;

// 回望只复述走过的片段，不给动机下定论，也不展示未见分支。
const records = [
  [
    ['记下灯灭', '许照念出了灯簿上的八个字。'],
    ['拿油灯顶上', '她对着灶间的油灯吹了一大口。'],
  ],
  [
    ['诸灯安好', '今晚，师尊要亲自守灯。'],
    ['单独禀报', '师尊让我入夜后独自去见他。'],
    ['灭了一盏', '午时以前，我得把灯带给师尊。'],
  ],
  [
    ['告诉孟铎', '他说别给。她当真来要了。'],
    ['瞒着孟铎', '「我从前，用这只手握剑。」'],
  ],
];
const locations = ['灯阁', '早课', '回廊'];

export function Journal({ routes, onClose, onReplay }) {
  const [page, setPage] = useState(0);
  const [gallery, setGallery] = useState(false);
  const code = routes[page];
  if (gallery) return h(Gallery, { route: code, onClose: () => setGallery(false) });
  const ledger = code[0] === '1';
  const echoed = code.startsWith('23');
  const art = ledger ? 'candle' : 'lamp';
  return h('section', { className: 'journal', 'aria-label': '回望', 'data-route': code },
    h('img', { src: artUrl(art), alt: '' }),
    h('header', null,
      h('small', null, '序 章　·　' + (onReplay ? '完' : '回 望')),
      h('h2', null, ledger ? '灯簿' : '油灯'),
      h('p', null, ledger ? '「这一页，还有谁看过？」' : '「真的吹不灭。」')),
    h('div', { className: 'thread' },
      ...[...code].map((pick, i) => {
        const [action, effect] = records[i][Number(pick) - 1];
        return h('article', { key: i },
          h('h3', null, h('span', null, locations[i]), action),
          h('p', null, effect),
          onReplay && h('button', {
            type: 'button', 'aria-label': '重回' + locations[i],
            onClick: () => onReplay(i),
          }, '重回', h('i', { 'aria-hidden': true }, '›')));
      }),
      echoed && h('div', { className: 'echo' }, '「都亮着呀。小安，灭的是哪一盏？」')),
    h('footer', null,
      routes.length > 1 && h('div', { className: 'leaf' },
        h('button', { type: 'button', onClick: () => setPage((page + routes.length - 1) % routes.length) }, '上一页'),
        h('span', { 'aria-live': 'polite' }, (page + 1) + ' / ' + routes.length),
        h('button', { type: 'button', onClick: () => setPage((page + 1) % routes.length) }, '下一页')),
      h('button', { type: 'button', onClick: () => setGallery(true) }, '此行画卷'),
      h('button', { type: 'button', onClick: onClose }, '返回标题')));
}
