import { artUrl } from './paintings.mjs';
import { Gallery } from './gallery.js';
import { MusicRoom } from './musicRoom.js';
import { RouteMap } from './routeMap.js';
import { getLedgerState } from './ledger.js';
import { downloadCard, drawShareCard } from './shareCard.js';
import { playPageFlip, playUiClick, suppressEscapePanic } from './cues.js';

// 路线码十位：deng da meng tan zhou xian xin lin hall end
// end：1 熄灯，2 借火，3 长夜，4 破局，5 再点
const key = 'zcty2026:routes:v4';
// 路线码不记的两处小决定（姜汤、赵平），按路线码另存，重走时照原样接上。
const META_KEY = 'zcty2026:routeMeta:v1';
const RUN_METRICS_KEY = 'zcty2026:runstats:v1';
let sessionOnly = null;
export const validRoute = code => typeof code === 'string' && /^[12][123][123][12][12][12][12][12][12][1-5]$/.test(code);

export function startRunMetrics() {
  try {
    sessionStorage.setItem(RUN_METRICS_KEY, JSON.stringify({
      startedAt: Date.now(),
      linsuWrong: 0,
      hallWrong: 0,
    }));
  } catch {}
}

export function readRunMetrics() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(RUN_METRICS_KEY) || 'null');
    if (raw && typeof raw.startedAt === 'number') {
      return {
        startedAt: raw.startedAt,
        linsuWrong: Number(raw.linsuWrong) || 0,
        hallWrong: Number(raw.hallWrong) || 0,
      };
    }
  } catch {}
  return { startedAt: 0, linsuWrong: 0, hallWrong: 0 };
}

export function recordTrialMiss(trialKey) {
  try {
    const cur = readRunMetrics();
    const next = {
      startedAt: cur.startedAt || Date.now(),
      linsuWrong: cur.linsuWrong + (trialKey === 'linsu' ? 1 : 0),
      hallWrong: cur.hallWrong + (trialKey === 'hall' ? 1 : 0),
    };
    sessionStorage.setItem(RUN_METRICS_KEY, JSON.stringify(next));
  } catch {}
}

export function readRoutes() {
  if (sessionOnly) return sessionOnly;
  try {
    const history = JSON.parse(localStorage.getItem(key));
    return Array.isArray(history) ? [...new Set(history.filter(validRoute))] : [];
  } catch {
    return [];
  }
}

const validMeta = meta => [1, 2].includes(meta?.tang) && [1, 2].includes(meta?.zhao);
function readAllMeta() {
  try {
    const all = JSON.parse(localStorage.getItem(META_KEY));
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  } catch {
    return {};
  }
}
// 旧进度里没有这两处，用剧本开头的默认值。
export function readRouteMeta(code) {
  const meta = readAllMeta()[code];
  return validMeta(meta) ? { tang: meta.tang, zhao: meta.zhao } : { tang: 1, zhao: 2 };
}
function saveMeta(more) {
  const all = readAllMeta();
  for (const [code, meta] of Object.entries(more)) {
    if (validRoute(code) && validMeta(meta)) all[code] = { tang: meta.tang, zhao: meta.zhao };
  }
  try { localStorage.setItem(META_KEY, JSON.stringify(all)); } catch {}
}

// 导入备份用：两边走过的路合在一起，本机的排在前头。
export function rememberMany(codes, meta = {}) {
  const routes = [...new Set([...readRoutes(), ...(Array.isArray(codes) ? codes : []).filter(validRoute)])];
  try { localStorage.setItem(key, JSON.stringify(routes)); } catch {}
  saveMeta({ ...(meta && typeof meta === 'object' ? meta : {}), ...readAllMeta() });
}

export function remember(code, meta) {
  if (!validRoute(code)) return;
  if (meta) saveMeta({ [code]: meta });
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

const { createElement: h, useState, useEffect } = globalThis.__WEBGAL_UI_SDK__.react;

function buildPlaytestReport(code, end, lit, picks) {
  const choices = summaries.slice(0, picks.length).map(([loc, fn], i) => {
    const [action] = fn(picks[i]);
    return `${loc}：${action}`;
  }).join(' / ');
  const ledgerCount = getLedgerState()?.clues?.length ?? 0;
  const metrics = readRunMetrics();
  const elapsedMin = metrics.startedAt
    ? Math.max(1, Math.round((Date.now() - metrics.startedAt) / 60000))
    : 0;
  const durationLabel = elapsedMin ? `约 ${elapsedMin} 分钟` : '未计时';
  const w = typeof window !== 'undefined' ? window.innerWidth : 0;
  const hPx = typeof window !== 'undefined' ? window.innerHeight : 0;
  const isTouch = typeof navigator !== 'undefined' && (navigator.maxTouchPoints > 0 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
  const device = w && hPx ? `${isTouch ? '移动' : '桌面'} ${w}×${hPx}` : '未知';
  return [
    `《咫尺天涯》试玩简报`,
    `结局：${end.num} · ${end.title}（已亮 ${lit.size}/5）`,
    `路线码：${code}`,
    `本趟用时：${durationLabel}｜对质试错：药庐 ${metrics.linsuWrong} 次 / 大殿 ${metrics.hallWrong} 次`,
    `关键选择：${choices}`,
    `灯簿已录：${ledgerCount} 条｜画面：${device}`,
    `【盲测感受（选填）】`,
    `- 第一天夜里你觉得回来的是谁，什么时候改了主意：`,
    `- 药庐和大殿两场对质有没有卡住或乱试，卡在哪一问：`,
    `- 哪一段最触动或想跳过，结局后有没有想重走：`,
  ].join('\n');
}

async function copyText(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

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
  // 只有上过坡的两种结局才有这一条。
  ['红泥坡', v => v === '5' ? ['再点了一回', '你叫她，她应了。'] : ['灯交到她手里', '雪落到那儿，就化了。']],
];
const reachedSlope = code => code[9] === '2' || code[9] === '5';

const lanterns = [
  ['1', '熄灯'],
  ['2', '借火'],
  ['3', '长夜'],
  ['4', '破局'],
  ['5', '再点'],
];

export function Journal({ routes, onClose, onReplay, fromTitle = false }) {
  const [page, setPage] = useState(0);
  const [gallery, setGallery] = useState(false);
  const [music, setMusic] = useState(false);
  const [routeMapOpen, setRouteMapOpen] = useState(false);
  const [epilogueOpen, setEpilogueOpen] = useState(false);
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied'
  const [manualReport, setManualReport] = useState('');
  const [card, setCard] = useState(null); // null | 'drawing' | 'failed' | { dataUrl, blob, fileName }

  useEffect(() => {
    if (copyState !== 'copied') return;
    const t = setTimeout(() => setCopyState('idle'), 2600);
    return () => clearTimeout(t);
  }, [copyState]);

  useEffect(() => {
    if (!manualReport && !epilogueOpen && !card) return;
    const onKey = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        suppressEscapePanic();
        playPageFlip();
        if (manualReport) setManualReport('');
        if (epilogueOpen) setEpilogueOpen(false);
        if (card) setCard(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [manualReport, epilogueOpen, card]);

  const code = routes[page];
  const allSavedRoutes = [...new Set([...readRoutes(), ...routes])];
  if (gallery) return h(Gallery, { route: code, allRoutes: allSavedRoutes, onClose: () => setGallery(false) });
  if (music) return h(MusicRoom, { onClose: () => setMusic(false) });
  if (routeMapOpen) return h(RouteMap, {
    routes: allSavedRoutes,
    currentRoute: code,
    onClose: () => setRouteMapOpen(false),
    onReplay: onReplay ? (idx, targetCode) => { setRouteMapOpen(false); onReplay(idx, targetCode); } : null,
  });
  const end = endingOf(code);
  const lit = unlockedEndings(allSavedRoutes);
  const hint = hintFor(code, lit);
  // 对应 s9_end.txt 里的重回入口：平时七处，上过红泥坡的多一处
  const picks = [0, 1, 2, 4, 6, 7, 8, ...(reachedSlope(code) ? [9] : [])].map(i => code[i]);

  const onCopyReport = async () => {
    playUiClick();
    const report = buildPlaytestReport(code, end, lit, picks);
    const ok = await copyText(report);
    if (ok) setCopyState('copied');
    else setManualReport(report);
  };

  const onMakeCard = () => {
    playPageFlip();
    setCard('drawing');
    // 画的时候玩家可能已经关掉了，关掉就不再弹出来。
    drawShareCard({ code, ending: end, litCount: lit.size })
      .then(made => setCard(now => now === 'drawing' ? made : now), () => setCard(now => now === 'drawing' ? 'failed' : now));
  };
  const closeCard = () => { playPageFlip(); setCard(null); };

  return h('section', { className: 'journal journalFull journalFive', 'aria-label': '回望', 'data-route': code },
    h('img', { src: artUrl(end.art), alt: '' }),
    h('header', null,
      h('small', null, end.num + '　·　' + (onReplay && !fromTitle ? '完' : '五 盏 灯')),
      h('h2', null, end.title),
      h('p', null, end.quote),
      h('div', { className: 'lanternRow lanternRowFive', 'aria-label': '五结局灯谱' },
        ...lanterns.map(([id, label]) => h('span', { key: id, className: lit.has(id) ? 'lit' : 'dim' },
          (lit.has(id) ? '● ' : '○ ') + label)),
        h('em', null, lit.size + ' / 5')),
      lit.size >= 5 && h('button', {
        type: 'button',
        className: 'epilogueBtn',
        onClick: () => { playPageFlip(); setEpilogueOpen(true); },
      }, '五灯皆明 · 题跋')),
    h('div', { className: 'thread threadSeven' + (picks.length > 7 ? ' threadEight' : '') },
      ...summaries.slice(0, picks.length).map(([loc, fn], i) => {
        const [action, effect] = fn(picks[i]);
        return h('article', { key: loc },
          h('h3', null, h('span', null, loc), action),
          h('p', null, effect),
          onReplay && h('button', {
            type: 'button', 'aria-label': '重回' + loc,
            onClick: () => { playUiClick(); onReplay(i, code); },
          }, '重回', h('i', { 'aria-hidden': true }, '›')));
      }),
      h('div', { className: 'echo' }, hint)),
    h('footer', null,
      routes.length > 1 && h('div', { className: 'leaf' },
        h('button', { type: 'button', onClick: () => { playUiClick(); setPage((page + routes.length - 1) % routes.length); } }, '上一页'),
        h('span', { 'aria-live': 'polite' }, (page + 1) + ' / ' + routes.length),
        h('button', { type: 'button', onClick: () => { playUiClick(); setPage((page + 1) % routes.length); } }, '下一页')),
      h('button', {
        type: 'button',
        className: 'journalReportBtn' + (copyState === 'copied' ? ' copied' : ''),
        onClick: onCopyReport,
      }, copyState === 'copied' ? '已复制简报 ✓' : '复制简报'),
      h('button', { type: 'button', className: 'shareCardBtn', onClick: onMakeCard }, '生成藏书票'),
      h('button', { type: 'button', onClick: () => { playPageFlip(); setRouteMapOpen(true); } }, '命途图'),
      h('button', { type: 'button', onClick: () => { playPageFlip(); setMusic(true); } }, '古琴留声'),
      h('button', { type: 'button', onClick: () => { playPageFlip(); setGallery(true); } }, '此行画卷'),
      h('button', { type: 'button', onClick: () => { playPageFlip(); onClose(); } }, '返回标题')),
    epilogueOpen && h('div', {
      className: 'epilogueModal',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '五灯皆明题跋',
      onClick: e => { if (e.target === e.currentTarget) { playPageFlip(); setEpilogueOpen(false); } },
    },
      h('div', { className: 'epilogueBox' },
        h('div', { className: 'epilogueSeal', 'aria-hidden': true }, '题跋'),
        h('h3', null, '五灯皆明'),
        h('div', { className: 'epiloguePoem' },
          h('p', null, '三日雪歇，旧簿合卷。'),
          h('p', null, '熄的灯、借的火、守的长夜、众人的担，还有老松底下那一声回应——'),
          h('p', null, '原来从头到尾，没有什么邪祟借了人的皮囊。'),
          h('p', null, '山下的灯灭了，还能再点。谢你陪着何安，一盏一盏走到这里。')),
        h('div', { className: 'epilogueCredits' },
          h('small', null, '致谢'),
          h('p', null, '古琴演奏：Charlie Huang（Wikimedia Commons · CC BY 2.5 / CC BY-SA 2.5 / CC BY-SA 3.0）'),
          h('p', null, '环境与拟音：Lebrozu、ezwa、planish、Lukas Beck、cori、leonmire、gregoryweir、Matutinho、stephan'),
          h('p', null, '字库与引擎：Noto Serif CJK SC · 资源圆体 · 马善政楷书（SIL OFL 1.1）｜WebGAL 4.7.1（MPL-2.0）')),
        h('button', {
          type: 'button',
          className: 'epilogueClose',
          onClick: () => { playPageFlip(); setEpilogueOpen(false); },
        }, '合上题跋'))),
    card && h('div', {
      className: 'shareCardModal',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '藏书票',
      onClick: e => { if (e.target === e.currentTarget) closeCard(); },
    },
      card.dataUrl
        ? h('img', { className: 'shareCardImage', src: card.dataUrl, alt: `藏书票：${end.num} ${end.title}` })
        : h('div', { className: 'shareCardWait', 'aria-live': 'polite' }, card === 'failed' ? '没有画成。关上再试一回。' : '正在落墨'),
      h('div', { className: 'shareCardSide' },
        h('h3', null, '藏书票'),
        h('p', null, '这一趟的灯，留一张在手边。'),
        card.dataUrl && h('button', { type: 'button', className: 'shareCardSave', onClick: () => { playUiClick(); downloadCard(card); } }, '下载图片'),
        card.dataUrl && h('p', { className: 'shareCardHint' }, '手机上也可以长按图片保存。'),
        h('button', { type: 'button', className: 'shareCardClose', onClick: closeCard }, '收起'))),
    manualReport && h('div', {
      className: 'journalReportModal',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '试玩简报',
      onClick: e => { if (e.target === e.currentTarget) setManualReport(''); },
    },
      h('div', { className: 'journalReportBox' },
        h('h3', null, '长按或全选下方文字复制给作者'),
        h('textarea', {
          readOnly: true,
          value: manualReport,
          onFocus: e => e.target.select(),
        }),
        h('button', { type: 'button', onClick: () => { playUiClick(); setManualReport(''); } }, '关上'))));
}
