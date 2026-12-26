import { artUrl } from './paintings.mjs';
import { Gallery } from './gallery.js';

// 记录已经走完的六位路线码（deng da meng xin jiao jie）。读档和回溯始终由 WebGAL 管理。
const key = 'zcty2026:routes:v2';
let sessionOnly = null;
export const validRoute = code => typeof code === 'string' && /^[12][123][12][12][12][012]$/.test(code);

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

export function endingOf(code) {
  const jie = code[5];
  if (jie === '0') return { id: '0', num: '结局一', title: '熄灯', art: 'empty_shelf', quote: '「也好。小安，守好你的灯。」' };
  if (jie === '1') return { id: '1', num: '结局三', title: '再点', art: 'two_drops', quote: '「今晚不上早课，下山看灯去。」' };
  return { id: '2', num: '结局二', title: '借火', art: 'fading_spirit', quote: '「今年上元，替我下山多看两盏灯。」' };
}

export function unlockedEndings(routes) {
  return new Set(routes.map(r => r[5]));
}

function hintFor(code, unlocked) {
  if (unlocked.has('1')) return '三盏灯已明其真。可在下方任选节点重游，细看各路伏笔。';
  const [, , meng, xin, jiao] = [...code];
  if (jiao === '1') return '灯谱提示：若未把魂灯交给师尊，后山红泥坡或许还有另一条路。';
  if (meng === '2') return '灯谱提示：若在回廊对孟铎说了实话，山口或许有人替你争出一炷香。';
  if (xin === '2') return '灯谱提示：若在灯阁里没有与她争执伤了残魂，红泥坡上或许来得及。';
  return '灯谱提示：人手与神智皆已齐备，红泥坡上还可再试一次续火。';
}

const { createElement: h, useState } = globalThis.__WEBGAL_UI_SDK__.react;

const records = [
  [
    ['记下灯灭', '白纸黑字记在灯簿上，袖口蹭了墨。'],
    ['拿油灯顶上', '灶间油灯怕风，窗缝里塞了一团旧布。'],
  ],
  [
    ['诸灯安好', '师尊察觉异样，傍晚提前推开了灯阁门。'],
    ['单独禀报', '入夜未至，师尊已堵在灯阁石阶下。'],
    ['灭了一盏', '午时钟响，执事围楼索灯。'],
  ],
  [
    ['告诉孟铎', '山口风雪里，他用左手拔剑挡下了师尊。'],
    ['瞒着孟铎', '回廊尽头空无一人，孤身面对师尊威压。'],
  ],
  [
    ['交灯交心', '「你今早还记得我怕辣，姜汤里多放了半勺糖。」'],
    ['扣灯逼问', '灯架前争执，砚台摔碎，她残魂剧烈耗损。'],
  ],
  [
    ['交出魂灯', '全山三百盏灯安然无恙，第三层第七格永远空了。'],
    ['带灯闯山', '拉起她冰凉的手，冲向后山红泥坡。'],
  ],
];
const locations = ['灯阁', '早课', '回廊', '摊牌', '风雪'];
const lanterns = [
  ['0', '熄灯'],
  ['2', '借火'],
  ['1', '再点'],
];

export function Journal({ routes, onClose, onReplay }) {
  const [page, setPage] = useState(0);
  const [gallery, setGallery] = useState(false);
  const code = routes[page];
  if (gallery) return h(Gallery, { route: code, onClose: () => setGallery(false) });
  const end = endingOf(code);
  const lit = unlockedEndings([...readRoutes(), ...routes]);
  const hint = hintFor(code, lit);
  return h('section', { className: 'journal journalFull', 'aria-label': '回望', 'data-route': code },
    h('img', { src: artUrl(end.art), alt: '' }),
    h('header', null,
      h('small', null, end.num + '　·　' + (onReplay ? '完' : '灯 谱')),
      h('h2', null, end.title),
      h('p', null, end.quote),
      h('div', { className: 'lanternRow', 'aria-label': '结局灯谱' },
        ...lanterns.map(([id, label]) => h('span', { key: id, className: lit.has(id) ? 'lit' : 'dim' },
          (lit.has(id) ? '● ' : '○ ') + label)),
        h('em', null, lit.size + ' / 3'))),
    h('div', { className: 'thread' },
      ...[0, 1, 2, 3, 4].map(i => {
        const pick = Number(code[i]);
        const [action, effect] = records[i][pick - 1];
        return h('article', { key: i },
          h('h3', null, h('span', null, locations[i]), action),
          h('p', null, effect),
          onReplay && h('button', {
            type: 'button', 'aria-label': '重回' + locations[i],
            onClick: () => onReplay(i),
          }, '重回', h('i', { 'aria-hidden': true }, '›')));
      }),
      h('div', { className: 'echo' }, hint)),
    h('footer', null,
      routes.length > 1 && h('div', { className: 'leaf' },
        h('button', { type: 'button', onClick: () => setPage((page + routes.length - 1) % routes.length) }, '上一页'),
        h('span', { 'aria-live': 'polite' }, (page + 1) + ' / ' + routes.length),
        h('button', { type: 'button', onClick: () => setPage((page + 1) % routes.length) }, '下一页')),
      h('button', { type: 'button', onClick: () => setGallery(true) }, '此行画卷'),
      h('button', { type: 'button', onClick: onClose }, '返回标题')));
}
