// 剧中的几处互动：查旧灯簿、周莹核灯、查药庐、两场对质、盏底的油。

import { artUrl } from '../../../paintings.mjs';
import {
  enterTrialAudio,
  exitTrialAudio,
  playClueChime,
  playOilDrop,
  playPageFlip,
  playTrialBreak,
  playTrialMiss,
  playUiClick,
} from '../../../cues.js';
import { ensureCluesUnlocked, evidenceAt, PEOPLE_CATALOG, recordClueById } from '../../../ledger.js';
import { recordTrialMiss } from '../../../journal.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect, useRef } = sdk.react;

// ---------- 通用多热点场景查验 ----------
function HotspotInspect({ title, bg, spots, onDone, finish }) {
  const [checked, setChecked] = useState([]);
  const [active, setActive] = useState(null);
  const doneAll = checked.length >= spots.length;

  const hitSpot = spot => {
    playClueChime();
    setActive(spot);
    if (spot.clueId) recordClueById(spot.clueId);
    if (!checked.includes(spot.id)) {
      const next = [...checked, spot.id];
      setChecked(next);
    }
  };

  const leave = () => {
    playUiClick();
    if (onDone) onDone();
    finish();
  };

  return h('section', {
    className: 'inspect inspectMulti',
    'aria-label': title,
    style: { backgroundImage: `url("${artUrl(bg)}")` },
  },
    ...spots.map(spot => {
      const seen = checked.includes(spot.id);
      return h('button', {
        key: spot.id,
        type: 'button',
        className: 'point' + (seen ? ' pointSeen' : '') + (spot.labelPos === 'top' ? ' pointLabelTop' : ''),
        style: { left: spot.x, top: spot.y },
        onClick: () => hitSpot(spot),
        'aria-label': '查验' + spot.label,
      }, h('span', null, (seen ? '✓ ' : '') + spot.label));
    }),
    h('div', { className: 'instruction instructionMulti', 'aria-live': 'polite' },
      h('small', null, `${title}　·　已查 ${checked.length} / ${spots.length}`),
      h('div', { className: 'inspectMsg' }, active ? active.text : '亮着的地方，挨个儿点开看看。')),
    h('button', {
      className: 'skip' + (doneAll ? ' skipReady' : ''),
      type: 'button',
      onClick: leave,
    }, doneAll ? '收好，往下看' : '略过查验'));
}

export function InspectOldLedger({ finish }) {
  return h(HotspotInspect, {
    title: '旧 灯 簿',
    bg: 'torn_ledger',
    spots: [
      { id: 'stub', label: '毛边', x: '59%', y: '48%', clueId: 'torn_page',
        text: '三年前，腊月十九，我自己记的那页。撕得很急，毛边上有两点褐色，是苦的。' },
      { id: 'cut', label: '裁口', x: '49%', y: '28%', clueId: 'cut_pages',
        text: '三十年前，六十年前，各少一页。这两页是拿刀裁的，很齐。' },
      { id: 'slip', label: '竹签', x: '53.5%', y: '80.5%', labelPos: 'top', clueId: 'bamboo_slip',
        text: '「朔月子时，寒潮将起。」收笔都带个小钩。' },
    ],
    finish,
  });
}

// late：先去了雪亭，药庐里的东西已经烧完了。
export function InspectApothecary({ late, finish }) {
  return h(HotspotInspect, {
    title: '寒 泉 药 庐',
    bg: 'linsu_apothecary',
    spots: [
      late
        ? { id: 'seal', label: '火盆', x: '52.5%', y: '83%', labelPos: 'top', text: '只剩一把冷灰。她烧得很干净。' }
        : { id: 'seal', label: '火盆', x: '52.5%', y: '83%', labelPos: 'top', clueId: 'frost_seal',
            text: '抢出来半张纸。「霜引。敷心口。无痛，无息。」腊月二十七，亥时，取两瓶。' },
      { id: 'shelf', label: '药柜', x: '13%', y: '48%', clueId: 'three_slots',
        text: late ? '三只空格子。右边那只，跟坡上捡的药瓶正好合上。' : '三只空格子。两只是新空的，还有一只，灰都积平了。' },
      { id: 'pulse', label: '脉案', x: '76%', y: '74%', labelPos: 'top', clueId: 'pulse_record',
        text: '许照。「腊月十九，寒脉入骨。」后头的字，都拿墨涂了。' },
    ],
    finish,
  });
}

// ---------- 周莹核灯：她看见了什么 ----------
export function CompareZhou({ mode, finish }) {
  const isOil = mode === 'oil';
  const items = isOil
    ? [
        { id: 'window', label: '窗缝', bg: 'cold', detail: '塞窗缝的布条露出来一截。她的手已经搭上了插销。窗子一开，这盏灯就要灭。' },
        { id: 'oil', label: '灯油', bg: 'lamp', detail: '菜油。跟旁边三百多盏，不是一个味道。' },
        { id: 'shelf', label: '名牌', bg: 'lotus', detail: '许照。她还没有低头看。' },
      ]
    : [
        { id: 'ink', label: '灯簿', bg: 'ink', detail: '寅时三刻，许照，灯灭。我忘了合上，她已经念出声了。' },
        { id: 'slot', label: '灯墙', bg: 'embers', detail: '第七格黑着。她还没有往那边看。' },
        { id: 'candle', label: '蜡烛', bg: 'candle', detail: '昨天许照举过的那支。烧剩了半截。' },
      ];
  const targetId = isOil ? 'window' : 'ink';
  const [picked, setPicked] = useState(null);
  const matched = picked?.id === targetId;

  return h('section', { className: 'compare compareAct2', 'aria-label': '周莹核灯' },
    h('small', { className: 'compareTag' }, '核 灯'),
    h('h2', null, isOil ? '她闻出来了。先拦住哪一处？' : '她站在桌子跟前。她在看哪儿？'),
    h('div', { className: 'pair' },
      h('figure', null,
        h('div', { className: 'detail detailFull' },
          h('img', { alt: '周莹在灯阁核灯', src: artUrl('zhouying_door') })),
        h('figcaption', null, '周莹')),
      h('figure', null,
        picked
          ? h('div', { className: 'detail detailFull' }, h('img', { alt: picked.label, src: artUrl(picked.bg) }))
          : h('div', { className: 'detail blurred' }, '选一处细看'),
        h('figcaption', null,
          ...items.map(it => h('button', {
            key: it.id, type: 'button', 'aria-pressed': it === picked,
            onClick: () => {
              setPicked(it);
              if (it.id === targetId) playClueChime();
              else playUiClick();
            },
          }, it.label))))),
    h('div', { className: 'line' + (matched ? ' matched' : ''), 'aria-live': 'polite' }, picked?.detail || ''),
    h('button', { type: 'button', className: 'leave', onClick: () => { playUiClick(); finish(); } },
      matched ? '走过去' : '略过'));
}

// ---------- 对质：拿证物接住对方的话 ----------
// replies 是答错时针对某件证物的回话，没写到的用 wrong。focus 是原话里划细线的几个字，只提醒哪儿可疑。
export const TRIALS = {
  linsu: {
    title: '寒泉药庐',
    time: '第三日 · 巳时',
    opponent: '林素',
    portrait: 'linsu_dumplings',
    marks: () => 2,
    rounds: [
      {
        step: '第一问',
        shortLabel: '药源',
        quote: '「我三天没出过这道门。许照的事，我不知道。」',
        focus: '许照的事，我不知道',
        accept: ['frost_seal', 'slope_bottle', 'pine_bottle'],
        wrong: '「这跟我有什么相干？」',
        replies: {
          herb_smell: '「来我这儿讨药的人多了。满山都是这个味道。」',
          three_slots: '「我柜子里少了东西，该我去报官。」',
          pulse_record: '「三年前的旧脉案，跟这三天有什么相干？」',
          no_breath: '「那你该去问她。」',
          no_pulse: '「那你该去问她。」',
          torn_page: '「灯簿归你管，怎么来问我？」',
          borrow_face: '她抬起眼睛看了看我。「这种话，你也信？」',
          meng_saw: '「孟铎说的？叫他自己来跟我说。」',
          array_map: '「那是后山的图。我这儿是药庐。」',
          burn_no_pain: '「冻久了的手，都这样。拿雪搓一搓就好。」',
          full_bowl: '她往桌上看了一眼。「不想吃就不吃。我管得着？」',
        },
        right: '她手里的擀面杖停了。',
      },
      {
        step: '第二问',
        shortLabel: '旧页',
        quote: '「行。药是我给的，是毒。你去敲钟，叫师兄来拿我。」',
        focus: '是毒',
        accept: ['torn_page', 'first_note'],
        wrong: '「我都认了，你还要什么？」',
        replies: {
          frost_seal: '「上头写着呢。无痛，无息。不是毒是什么？」',
          slope_bottle: '「瓶子都在你手里了，还问？」',
          pine_bottle: '「你都看见了，还问？」',
          three_slots: '「空了三只，我都认了，你还问什么？」',
          pulse_record: '「脉案是我涂的。记着不该看的东西，涂了省事。你还问什么？」',
          cut_pages: '「三十年前、六十年前？那是前山的账，不是我药庐的。」',
          her_list: '她看了很久，把脸转过去。「……她记性原来很好的。」',
          zhou_name: '她手里的面皮掉了。「原来是周莹？」过了一会儿，又把话咽了回去。',
          array_map: '「知道了图，就更该去敲钟。」',
          master_page: '「他问你，你就去答他。跑来问我做什么？」',
          bamboo_slip: '她拿起来看了看，又搁下。「三十年前的东西，别拿到我桌上来。」',
        },
        right: '她看着那条毛边，看了很久。手上全是面粉。',
      },
    ],
  },
  hall: {
    title: '大殿',
    time: '第三日 · 未时',
    opponent: '师尊',
    portrait: 'master_confront',
    // 拿油灯顶过魂灯的人，少一次说错的机会。
    marks: v => (v.deng === 1 ? 3 : 2),
    rounds: [
      {
        step: '第一问',
        shortLabel: '旧账',
        quote: '「红泥坡三十年没出过事。大过年的，你想问什么？」',
        focus: '三十年没出过事',
        accept: ['cut_pages'],
        wrong: '「这是你的事，还是红泥坡的事？」',
        replies: {
          torn_page: '「三年前那页？我也想知道是谁撕的。」',
          first_note: '「你三年前添过两滴油，跟红泥坡有什么相干？」',
          pulse_record: '「药庐里的旧脉案，说的是许照的病，不是红泥坡。」',
          shen_he: '他停了一下。「谁告诉你的？人名谁都会说。凭据呢？」',
          bamboo_slip: '「一根竹签。写的是天时，又没写人。」',
          red_mud_match: '「后山的泥，谁都能踩。」',
          no_shadow: '「她的事，我们等会儿说。你先说红泥坡。」',
          array_map: '「这是今年的图。你说三十年前，拿今年的图做什么？」',
        },
        right: '底下有人小声问：三十年前那页，是谁？',
      },
      {
        step: '第二问',
        shortLabel: '刮名',
        quote: '「许照是自己要去的。到她为止，往后就太平了。」',
        focus: '自己要去的',
        accept: ['zhou_name'],
        wrong: '「她自己写的名字。你不信，可以问她。」',
        replies: {
          array_map: '「不错，图上是她。她自己写的。」',
          pulse_record: '「寒脉入骨，正是她身子撑不住，才自己挑了这条路。」',
          no_shadow: '「她病重至此，本就时日无多。」',
          zhou_pulse: '「我问一句小弟子的生辰，也不行？」',
          her_list: '「她病着，难免糊涂。」',
          cut_pages: '「从前是从前。我说的是往后。」',
          split_scroll: '「人心不齐，问不得。林素没跟你说吗？」',
          seal_order: '「封山是我封的。封的是山门，没有封她的脚。」',
          master_out: '「我哪天出关，跟她去不去，是两回事。」',
          meng_saw: '「孟铎背她回来的。去的时候，是她自己走着去的。」',
        },
        right: '我把图举到门口的雪光底下。三百多个人，都在看刮掉的那个名字。',
      },
      {
        step: '第三问',
        shortLabel: '裁页人',
        quote: '「旧簿子上的事，年头久了。当年裁页的人，早就不在了。」',
        focus: '早就不在了',
        accept: ['bamboo_slip', 'seal_order', 'master_scissors', 'master_page', 'master_touch'],
        wrong: '「你想说是谁，就说出来。」',
        replies: {
          cut_pages: '「页是裁了。我问你，谁裁的？」',
          shen_he: '「那是下去的人。裁页的人呢？」',
          torn_page: '「那是撕的，不是裁的。你自己分得清。」',
          pulse_record: '「脉案是林素涂的，旧簿是拿刀裁的。这两样，扯不到一处。」',
          array_map: '「图是许照自己画的。我说的是三十年前裁页的人。」',
          swept_snow: '他的手在袖子里动了一下。「我问的是裁页的人。」',
          master_out: '「我闭关，跟这个有什么相干？」',
          zhou_name: '「图上的名字，方才说过了。我问的是裁页的人。」',
          split_scroll: '「这是林素的卷子。裁页的人，卷子上可没有写。」',
          first_note: '「你十六岁写的。三十年前，还没有你。」',
        },
        right: '他低头看了很久，像在认一个从前的熟人。',
      },
    ],
  },
};

export const CHOICES = ['deng', 'da', 'meng', 'tan', 'zhou', 'xian', 'xin'];

const TRIAL_FILTERS = [
  { id: 'all', label: '全部', tags: null },
  { id: 'item', label: '物证旧簿', tags: new Set(['证物', '旧簿', '现场', '魂灯']) },
  { id: 'people', label: '人物往事', tags: new Set(['师尊', '林素', '孟铎', '周莹', '旧事']) },
  { id: 'sign', label: '异状传闻', tags: new Set(['异状', '传闻', '旧约']) },
];

function quoteWithFocus({ quote, focus }) {
  const at = focus ? quote.indexOf(focus) : -1;
  if (at < 0) return [quote];
  return [quote.slice(0, at), h('span', { key: 'focus', className: 'quoteFocus' }, focus), quote.slice(at + focus.length)];
}

export function PresentLedger({ trialKey, options, select }) {
  const cfg = TRIALS[trialKey];
  const [passOpt, failOpt] = options;
  const digits = passOpt.text.split('·')[1] || '';
  const choices = Object.fromEntries(CHOICES.map((name, i) => [name, Number(digits[i])]));
  // 大殿在药庐之后，沈禾和分引只有问开了林素才知道。
  choices.lin = Number(digits[CHOICES.length]) || 2;
  const marks = cfg.marks(choices);
  const [roundIdx, setRoundIdx] = useState(0);
  const [chances, setChances] = useState(marks);
  const [rightTab, setRightTab] = useState('clues'); // 'clues' | 'people'
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [triedWrong, setTriedWrong] = useState([]);
  const [usedRight, setUsedRight] = useState([]);
  const [feedback, setFeedback] = useState(null); // { ok, text, clueTitle, seq }
  const [phase, setPhase] = useState('asking'); // 'asking' | 'struck' | 'pass' | 'fail'
  const [confirmSkip, setConfirmSkip] = useState(false);

  // 手上的证物由这一趟的决定推出来，换设备读档也不会少。
  const available = evidenceAt(cfg.time, choices).reverse();
  const availableSet = new Set(available.map(c => c.id));
  useEffect(() => {
    playPageFlip();
    enterTrialAudio();
    ensureCluesUnlocked(available.map(c => c.id));
    return () => { exitTrialAudio(); };
  }, [trialKey]);

  useEffect(() => {
    if (!confirmSkip) return;
    const t = setTimeout(() => setConfirmSkip(false), 4000);
    return () => clearTimeout(t);
  }, [confirmSkip]);

  const activeFilter = TRIAL_FILTERS.find(f => f.id === filter) || TRIAL_FILTERS[0];
  const visible = activeFilter.tags
    ? available.filter(c => activeFilter.tags.has(c.tag))
    : available;

  const round = cfg.rounds[roundIdx];
  const currentClue = available.find(c => c.id === selectedId) || null;
  const totalLabel = ['一', '二', '三'][cfg.rounds.length - 1] || String(cfg.rounds.length);

  const onPresent = () => {
    if (!currentClue || phase !== 'asking') return;
    const seq = (feedback?.seq || 0) + 1;
    setConfirmSkip(false);
    if (round.accept.includes(currentClue.id)) {
      playTrialBreak();
      setUsedRight(prev => (prev.includes(currentClue.id) ? prev : [...prev, currentClue.id]));
      setTriedWrong([]);
      setFeedback({ ok: true, clueTitle: currentClue.title, text: round.right, seq });
      setSelectedId(null);
      if (roundIdx + 1 >= cfg.rounds.length) setPhase('pass');
      else setPhase('struck');
    } else {
      playTrialMiss();
      recordTrialMiss(trialKey);
      const left = chances - 1;
      setChances(left);
      setTriedWrong(prev => (prev.includes(currentClue.id) ? prev : [...prev, currentClue.id]));
      setSelectedId(null);
      setFeedback({ ok: false, clueTitle: currentClue.title, text: round.replies[currentClue.id] || round.wrong, seq });
      if (left <= 0) setPhase('fail');
    }
  };

  const onNextRound = () => {
    if (phase !== 'struck') return;
    playUiClick();
    setRoundIdx(prev => prev + 1);
    setPhase('asking');
    setFeedback(null);
    setSelectedId(null);
    setConfirmSkip(false);
  };

  const keyHandlerRef = useRef(null);
  keyHandlerRef.current = e => {
    if (e.key !== 'Enter') return;
    const t = e.target;
    if (t && t.closest && t.closest('.presentSkip, .presentSkipConfirm, .presentSkipCancel, .presentFilter, .presentRightTab')) return;
    if (phase === 'asking' && currentClue) {
      e.preventDefault();
      e.stopPropagation();
      onPresent();
    } else if (phase === 'struck') {
      e.preventDefault();
      e.stopPropagation();
      onNextRound();
    } else if (phase === 'pass' || phase === 'fail') {
      e.preventDefault();
      e.stopPropagation();
      select(phase === 'pass' ? passOpt : failOpt);
    }
  };

  useEffect(() => {
    const onKey = e => keyHandlerRef.current?.(e);
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return h('section', {
    className: 'presentStage',
    'aria-label': cfg.title,
    style: { backgroundImage: `linear-gradient(120deg, #070b14eb, #0c1320e6), url("${artUrl(cfg.portrait)}")` },
  },
    h('div', { className: 'presentPanel' + (phase === 'struck' || phase === 'pass' ? ' isStruck' : ''), key: phase === 'struck' ? `struck-${roundIdx}` : 'panel' },
      h('aside', { className: 'presentLeft' },
        h('div', { className: 'presentBadge' }, cfg.title),
        h('div', { className: 'presentStep' }, `${round.step}　·　共${totalLabel}问`),
        h('div', { className: 'presentProgress', 'aria-label': '已破脉络' },
          ...cfg.rounds.map((r, i) => {
            const cleared = i < roundIdx || (i === roundIdx && (phase === 'struck' || phase === 'pass'));
            const active = i === roundIdx && !cleared;
            return h('span', {
              key: r.shortLabel || i,
              className: 'presentProgTag' + (cleared ? ' done' : active ? ' current' : ''),
              'data-prog-state': cleared ? 'done' : active ? 'current' : 'todo',
            }, (cleared ? '✓ ' : active ? '◆ ' : '○ ') + (r.shortLabel || r.step));
          })),
        h('div', { className: 'presentChances', 'aria-label': '还能说错几回' },
          h('span', null, '还能说错'),
          ...Array.from({ length: marks }, (_, i) => i).map(i => h('i', { key: i, className: i < chances ? 'lit' : 'out' }, i < chances ? '◆' : '◇'))),
        h('blockquote', { className: 'presentQuote' },
          h('strong', null, cfg.opponent),
          h('p', null, ...quoteWithFocus(round))),
        feedback && h('div', {
          key: feedback.seq,
          className: 'presentFeedback ' + (feedback.ok ? 'ok' : 'bad'),
          'aria-live': 'polite',
        },
          h('small', { className: 'presentFeedbackMeta' },
            feedback.ok
              ? [h('i', { key: 'seal', className: 'presentBreakSeal' }, '破绽已中'), `出示「${feedback.clueTitle}」`]
              : `出示「${feedback.clueTitle}」　·　未中`),
          h('span', null, feedback.text)),
        phase === 'struck'
          ? h('button', {
              type: 'button',
              'data-action': 'trial-next',
              className: 'presentSubmit pass',
              onClick: onNextRound,
            }, '继续追问 ›')
          : (phase === 'pass' || phase === 'fail')
            ? h('button', {
                type: 'button',
                className: 'presentSubmit ' + phase,
                onClick: () => select(phase === 'pass' ? passOpt : failOpt),
              }, phase === 'pass' ? '往下听 ›' : '没有话了 ›')
            : h('div', { className: 'presentActions' },
                h('button', {
                  type: 'button',
                  className: 'presentSubmit',
                  disabled: !currentClue,
                  onClick: onPresent,
                }, currentClue ? `出示「${currentClue.title}」` : '从右边挑一件'),
                confirmSkip
                  ? h('div', { className: 'presentSkipRow', role: 'group', 'aria-label': '确认放弃对质' },
                      h('button', {
                        type: 'button',
                        className: 'presentSkipConfirm',
                        onClick: () => select(failOpt),
                      }, '确认放弃本次对质？'),
                      h('button', {
                        type: 'button',
                        className: 'presentSkipCancel',
                        onClick: () => { playUiClick(); setConfirmSkip(false); },
                      }, '取消'))
                  : h('button', {
                      type: 'button',
                      className: 'presentSkip',
                      onClick: () => { playUiClick(); setConfirmSkip(true); },
                    }, '不问了'))),
      h('div', { className: 'presentRight' },
        h('header', { className: 'presentRightHead' },
          h('div', { className: 'presentRightTabs', role: 'tablist', 'aria-label': '对质参考' },
            h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': rightTab === 'clues',
              className: 'presentRightTab' + (rightTab === 'clues' ? ' active' : ''),
              onClick: () => { playUiClick(); setRightTab('clues'); },
            }, '灯簿证物'),
            h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': rightTab === 'people',
              className: 'presentRightTab' + (rightTab === 'people' ? ' active' : ''),
              onClick: () => { playUiClick(); setRightTab('people'); },
            }, '人物志')),
          h('span', null, rightTab === 'clues'
            ? (filter === 'all' ? `${available.length} 条` : `${visible.length} / ${available.length} 条`)
            : '只读参考')),
        rightTab === 'clues' && h('nav', { className: 'presentFilters', 'aria-label': '证物分类' },
          ...TRIAL_FILTERS.map(f => {
            const count = f.tags ? available.filter(c => f.tags.has(c.tag)).length : available.length;
            if (f.tags && count === 0) return null;
            return h('button', {
              key: f.id,
              type: 'button',
              className: 'presentFilter' + (filter === f.id ? ' active' : ''),
              'aria-pressed': filter === f.id,
              onClick: () => { playUiClick(); setFilter(f.id); },
            }, `${f.label} (${count})`);
          })),
        rightTab === 'clues'
          ? h('div', { className: 'presentGrid' },
              ...visible.map(item => {
                const active = currentClue?.id === item.id;
                const tried = triedWrong.includes(item.id);
                const used = usedRight.includes(item.id);
                return h('button', {
                  key: item.id,
                  type: 'button',
                  className: 'presentCard' + (active ? ' active' : '') + (tried ? ' tried' : '') + (used ? ' used' : ''),
                  disabled: phase !== 'asking',
                  onClick: () => { playUiClick(); setSelectedId(item.id); },
                },
                  h('div', { className: 'presentCardHead' },
                    h('em', null, item.tag),
                    h('strong', null, item.title),
                    used && h('span', { className: 'presentCardMark markRight' }, '已用'),
                    !used && tried && h('span', { className: 'presentCardMark markTried' }, '已试'),
                    h('time', null, item.shown || item.time)),
                  h('p', null, item.summary));
              }))
          : h('div', { className: 'presentGrid presentPeopleGrid' },
              ...PEOPLE_CATALOG.map(p => {
                const notes = p.updates.filter(u => availableSet.has(u.need));
                return h('article', { key: p.id, className: 'personCard presentPersonCard' },
                  h('header', null,
                    h('h3', null, p.name),
                    h('span', null, p.role)),
                  h('p', { className: 'personBase' }, p.base),
                  ...notes.map((n, i) => h('p', { key: i, className: 'personNote' }, n.text)));
              })))));
}

// ---------- 红泥坡：两滴油 ----------
// 灯在这里还没有着。三滴落满，只是灯芯底下那一点心火暖过来。
function OldLamp({ level }) {
  return h('svg', { className: 'resonateLamp', viewBox: '0 0 640 420', 'aria-hidden': true },
    h('defs', null,
      h('linearGradient', { id: 'lampBronze', x1: 0, y1: 0, x2: 0, y2: 1 },
        h('stop', { offset: 0, stopColor: '#8d7a55' }),
        h('stop', { offset: .4, stopColor: '#4f4a38' }),
        h('stop', { offset: 1, stopColor: '#1d1f1c' })),
      h('radialGradient', { id: 'lampOil', cx: .5, cy: .3, r: .7 },
        h('stop', { offset: 0, stopColor: '#f7c56c' }),
        h('stop', { offset: 1, stopColor: '#7a4313' })),
      h('radialGradient', { id: 'lampHeart' },
        h('stop', { offset: 0, stopColor: '#fff0c4' }),
        h('stop', { offset: .3, stopColor: '#ffb04a' }),
        h('stop', { offset: 1, stopColor: '#e0601c', stopOpacity: 0 }))),
    // 盏身、足、名牌的系绳孔
    h('path', { d: 'M70 150 C90 262 208 306 320 306 C432 306 550 262 570 150 Z', fill: 'url(#lampBronze)', stroke: '#b89a63', strokeWidth: 3 }),
    h('path', { d: 'M150 236 C210 272 262 282 320 282 C378 282 430 272 490 236', fill: 'none', stroke: '#c3a56c', strokeOpacity: .35, strokeWidth: 3 }),
    h('path', { d: 'M284 304 L356 304 L372 356 L268 356 Z', fill: '#38362b', stroke: '#8f7a50', strokeWidth: 2 }),
    h('ellipse', { cx: 320, cy: 364, rx: 128, ry: 20, fill: 'url(#lampBronze)', stroke: '#a88c5a', strokeWidth: 2 }),
    h('ellipse', { cx: 320, cy: 150, rx: 250, ry: 50, fill: '#14140f', stroke: '#c9aa6d', strokeWidth: 4 }),
    h('ellipse', { className: 'lampOil', cx: 320, cy: 158, rx: 92 + level * 42, ry: 15 + level * 8, fill: 'url(#lampOil)' }),
    // 灯芯
    h('path', { d: 'M320 158 C316 138 326 122 318 100', fill: 'none', stroke: '#1a1512', strokeWidth: 13, strokeLinecap: 'round' }),
    h('circle', { className: 'lampHeart', cx: 318, cy: 100, r: 26 + level * 22, fill: 'url(#lampHeart)' }),
    h('circle', { className: 'lampEmber', cx: 318, cy: 100, r: 5 + level * 2 }));
}

export function ResonateDrops({ finish }) {
  const memories = [
    { id: 'first', title: '十六岁', line: '头一回守灯。手抖，滴多了两滴。' },
    { id: 'every', title: '后来', line: '每夜添到这一盏，都多给两滴。没跟人说过。' },
    { id: 'last', title: '二十八那夜', line: '灯灭以前，我刚给它添过油。也是多两滴。' },
  ];
  const [lit, setLit] = useState([]);
  const allLit = lit.length >= memories.length;

  const drop = id => {
    if (lit.includes(id)) return;
    playOilDrop(lit.length);
    setLit([...lit, id]);
  };

  return h('section', {
    className: 'resonateStage',
    'data-level': lit.length,
    'aria-label': '盏底的油',
    style: { backgroundImage: `linear-gradient(180deg, #060a13d9, #0b1019f2), url("${artUrl('two_drops')}")` },
  },
    h('div', { className: 'resonateWarmth', 'aria-hidden': true }),
    h('small', { className: 'compareTag' }, '两 滴 油'),
    h('h2', null, '这点油，是哪儿来的？'),
    h('div', { className: 'resonateCards' },
      ...memories.map((m, i) => {
        const on = lit.includes(m.id);
        return h('button', {
          key: m.id,
          type: 'button',
          className: 'resonateCard' + (on ? ' lit' : ''),
          'aria-pressed': on,
          onClick: () => drop(m.id),
        },
          h('i', { className: 'resonateDot', 'aria-hidden': true }),
          h('strong', null, m.title),
          h('p', null, on ? m.line : '想一想'),
          on && h('span', { className: 'oilFall', 'aria-hidden': true, style: { '--away': `${(1 - i) * 720}px` } }));
      })),
    h(OldLamp, { level: lit.length }),
    h('button', {
      type: 'button',
      className: 'leave' + (allLit ? ' resonateGo' : ''),
      onClick: () => {
        playUiClick();
        recordClueById('two_drops', { silent: true });
        finish();
      },
    }, allLit ? '抬起头 ›' : '略过'));
}
