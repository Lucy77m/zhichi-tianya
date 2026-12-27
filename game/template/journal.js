import { artUrl } from './paintings.mjs';
import { Gallery } from './gallery.js';

// 2.5 小时完全版 8 位路线码：deng da meng zhou xin lin hall end
// end: 1=熄灯 2=借火 3=长夜 4=破局 5=再点
const key = 'zcty2026:routes:v3';
let sessionOnly = null;
export const validRoute = code => typeof code === 'string' && /^[12][123][123][12][12][12][12][1-5]$/.test(code);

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

const ENDINGS = {
  '1': { id: '1', num: '结局一', title: '熄灯', art: 'empty_shelf', quote: '「也好。小安，守好你的灯。」' },
  '2': { id: '2', num: '结局二', title: '借火', art: 'lantern_market', quote: '「今年上元，替我下山多看两盏灯。」' },
  '3': { id: '3', num: '结局三', title: '长夜', art: 'long_night', quote: '「守灯师兄，昨夜……诸灯可安好？」' },
  '4': { id: '4', num: '结局四', title: '破局', art: 'break_array', quote: '「这一回，三百零七盏灯，一盏也没少。」' },
  '5': { id: '5', num: '真结局五', title: '再点', art: 'reunion_pine', quote: '「山下的灯，灭了还能再点。」' },
};

export function endingOf(code) {
  return ENDINGS[code[7]] || ENDINGS['1'];
}

export function unlockedEndings(routes) {
  return new Set(routes.map(r => r[7]));
}

function hintFor(code, unlocked) {
  if (unlocked.size >= 5) return '五盏终局灯已全明。可在右侧任选节点重游，重温三日三夜的每一处伏笔。';
  const [, , meng, zhou, xin, lin, hall] = [...code];
  if (!unlocked.has('5')) {
    if (meng === '2') return '灯谱提示：若对孟铎说实话（回廊或次日雪亭），第三夜山口或许有人左手拔剑断后。';
    if (zhou === '2') return '灯谱提示：若在灯阁暗中护住周莹、叮嘱她避开净灵脉排查，后山便无后顾之忧。';
    if (xin === '2') return '灯谱提示：若在第二夜摊出寒膏残封彻底交心，红泥坡上或许来得及以活火续引。';
    return '灯谱提示：人手与交心皆已齐备，大殿选择闯向红泥坡，即可亲手点亮真结局《再点》。';
  }
  if (!unlocked.has('4')) {
    if (lin === '2') return '灯谱提示：在第三日寒泉药庐用「霜引寒膏残封」与「旧簿缺页/周莹阵图」攻破林素心防，可获祖师《分引残卷》。';
    if (hall === '2') return '灯谱提示：带着林素的《分引残卷》在大殿连环亮证全中，便能解锁群像结局《破局》。';
    return '灯谱提示：条件齐备时，在大殿定局选择启用《分引残卷》，可迎战群像结局《破局》。';
  }
  if (!unlocked.has('3')) return '灯谱提示：大殿定局时以守灯人身份主动请命接下百年禁约，可走入孤勇宿命结局《长夜》。';
  return '灯谱提示：可在下方六处节点回溯重走，点亮其余尚未触发的结局灯火。';
}

const { createElement: h, useState } = globalThis.__WEBGAL_UI_SDK__.react;

const summaries = [
  ['灯阁', v => v === '1' ? ['记下灯灭', '白纸黑字记进灯簿，袖口蹭了墨。'] : ['油灯顶上', '灶间油灯怕风，窗缝塞了一团旧布。']],
  ['早课', v => [
    ['诸灯安好', '第一夜师尊亲自坐镇魂灯阁。'],
    ['单独禀报', '第一夜孤身入大殿与师尊心理交锋。'],
    ['灭了一盏', '师尊看破灭灯却反常封山压钟三日。'],
  ][Number(v) - 1]],
  ['回廊', v => [
    ['坦诚相告', '早早赢下孟铎信任，第三夜左手拔剑守山口。'],
    ['一路隐瞒', '错失孟铎同盟，山口空无一人。'],
    ['雪亭补救', '第二日冷亭摊牌，终换得孟铎回心转意。'],
  ][Number(v) - 1]],
  ['核灯', v => v === '1' ? ['暗护周莹', '点醒净灵之脉风险，替小师妹留住生路。'] : ['严厉支走', '把她推开，却令她毫无防备落入师尊算计。']],
  ['药庐', v => v === '1' ? ['亮证攻心', '击穿林素三年心防，拿到《旧脉录》与《分引残卷》。'] : ['未能攻破', '林素冷硬闭口，错失祖师分引古法。']],
  ['大殿', v => v === '1' ? ['连环问心', '当众戳破百年填阵酷规，动摇师尊四十年铁律。'] : ['威压难破', '证据未齐，大殿之上被师尊灵压逼入绝境。']],
];

const lanterns = [
  ['1', '熄灯'],
  ['2', '借火'],
  ['3', '长夜'],
  ['4', '破局'],
  ['5', '再点'],
];

export function Journal({ routes, onClose, onReplay }) {
  const [page, setPage] = useState(0);
  const [gallery, setGallery] = useState(false);
  const code = routes[page];
  if (gallery) return h(Gallery, { route: code, onClose: () => setGallery(false) });
  const end = endingOf(code);
  const lit = unlockedEndings([...readRoutes(), ...routes]);
  const hint = hintFor(code, lit);
  // 展示 6 处核心节点（对应 s9_end.txt 里的 6 个重回入口）
  const picks = [code[0], code[1], code[2], code[3], code[5], code[6]];
  return h('section', { className: 'journal journalFull journalFive', 'aria-label': '回望', 'data-route': code },
    h('img', { src: artUrl(end.art), alt: '' }),
    h('header', null,
      h('small', null, end.num + '　·　' + (onReplay ? '完' : '五 灯 谱')),
      h('h2', null, end.title),
      h('p', null, end.quote),
      h('div', { className: 'lanternRow lanternRowFive', 'aria-label': '五结局灯谱' },
        ...lanterns.map(([id, label]) => h('span', { key: id, className: lit.has(id) ? 'lit' : 'dim' },
          (lit.has(id) ? '● ' : '○ ') + label)),
        h('em', null, lit.size + ' / 5'))),
    h('div', { className: 'thread threadSix' },
      ...summaries.map(([loc, fn], i) => {
        const [action, effect] = fn(picks[i]);
        return h('article', { key: loc },
          h('h3', null, h('span', null, loc), action),
          h('p', null, effect),
          onReplay && h('button', {
            type: 'button', 'aria-label': '重回' + loc,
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
