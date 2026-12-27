import { artUrl } from './paintings.mjs';
import { Gallery } from './gallery.js';

// 路线码十位：deng da meng tan zhou xian xin lin hall end
// end：1 熄灯，2 借火，3 长夜，4 破局，5 再点
const key = 'zcty2026:routes:v4';
let sessionOnly = null;
export const validRoute = code => typeof code === 'string' && /^[12][123][123][12][12][12][12][12][12][1-5]$/.test(code);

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
  '1': { id: '1', num: '结局一', title: '熄灯', art: 'empty_shelf', quote: '「贴着线裁。裁齐些。」' },
  '2': { id: '2', num: '结局二', title: '借火', art: 'lantern_market', quote: '「小安写的。留着。」' },
  '3': { id: '3', num: '结局三', title: '长夜', art: 'long_night', quote: '「今年的兔子扎得丑，你凑合着挂。」' },
  '4': { id: '4', num: '结局四', title: '破局', art: 'break_array', quote: '「记上吧。写整齐些。」' },
  '5': { id: '5', num: '真结局', title: '再点', art: 'reunion_pine', quote: '「昨晚睡得好不好？」' },
};

export function endingOf(code) {
  return ENDINGS[code[9]] || ENDINGS['1'];
}

export function unlockedEndings(routes) {
  return new Set(routes.map(r => r[9]));
}

// 只说这一趟差在哪儿，不说怎么答。
function hintFor(code, unlocked) {
  if (unlocked.size >= 5) return '五盏灯都亮了。';
  const [, , meng, , zhou, , xin, lin, hall] = [...code];
  if (!unlocked.has('5')) {
    if (xin === '2') return '那天夜里，门外的人说她冷。';
    if (meng === '2') return '除夕夜，山口的石墩子上没有人坐。孟铎问过你两回。';
    if (zhou === '2') return '你叫周莹什么都别问。她就什么都不知道。';
    return '她伸手要灯的时候，你还可以不给。';
  }
  if (!unlocked.has('4')) {
    if (lin === '2') return '林素桌上摆着三副碗筷。她在等有人问对那句话。';
    if (hall === '2') return '大殿里那三句话，每一句都有一件东西接得住。';
    if (meng === '2' || zhou === '2') return '林素念完那几页，三百多个人都在等别人先开口。';
    return '一盏灯担不动，可以去问问别人。';
  }
  if (!unlocked.has('3')) return '师尊说，他那年二十二，他不敢。';
  if (!unlocked.has('2')) return '不是每一回，都来得及再点。';
  return '「弟子遵命。」这四个字，你还没有说过。';
}

const { createElement: h, useState } = globalThis.__WEBGAL_UI_SDK__.react;

const summaries = [
  ['灯阁', v => v === '1' ? ['写进了灯簿', '「照」字底下洇成了一团。'] : ['拿油灯顶上', '那盏灯怕风。']],
  ['早课', v => [
    ['「诸灯安好。」', '夜里，师尊来替你守灯。'],
    ['「想单独禀报。」', '夜里，你去了大殿。话到嘴边，咽了回去。'],
    ['「灭了一盏。」', '师尊看过那盏灯，没有敲钟。'],
  ][Number(v) - 1]],
  ['回廊', v => [
    ['跟孟铎说了实话', '他说，姜汤还没熬。'],
    ['一直瞒着孟铎', '他问了你两回。'],
    ['第二回才说', '「我还当这山上，就我一个疯了。」'],
  ][Number(v) - 1]],
  ['核灯', v => v === '1' ? ['告诉周莹一半', '她病了两天，吐了执事一鞋。'] : ['把周莹赶下楼', '最前头给她留了个位子。']],
  ['敲门', v => v === '1' ? ['开了门', '你跟她说了一夜的话。'] : ['没有开', '她在门外站了一夜。']],
  ['药庐', v => v === '1' ? ['问开了林素', '三副碗筷，有一副是沈禾的。'] : ['没问出来', '她把门拉开，请你回去。']],
  ['大殿', v => v === '1' ? ['问开了师尊', '「裁得齐不齐？」'] : ['没有问倒他', '「有谁不肯，站出来。」']],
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
  // 对应 s9_end.txt 里的七个重回入口
  const picks = [0, 1, 2, 4, 6, 7, 8].map(i => code[i]);
  return h('section', { className: 'journal journalFull journalFive', 'aria-label': '回望', 'data-route': code },
    h('img', { src: artUrl(end.art), alt: '' }),
    h('header', null,
      h('small', null, end.num + '　·　' + (onReplay ? '完' : '五 盏 灯')),
      h('h2', null, end.title),
      h('p', null, end.quote),
      h('div', { className: 'lanternRow lanternRowFive', 'aria-label': '五结局灯谱' },
        ...lanterns.map(([id, label]) => h('span', { key: id, className: lit.has(id) ? 'lit' : 'dim' },
          (lit.has(id) ? '● ' : '○ ') + label)),
        h('em', null, lit.size + ' / 5'))),
    h('div', { className: 'thread threadSeven' },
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
