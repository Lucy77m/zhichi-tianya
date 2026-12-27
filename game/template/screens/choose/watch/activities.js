// 剧中的几处互动：查旧灯簿、周莹核灯、查药庐、两场对质、盏底的油。

import { artUrl } from '../../../paintings.mjs';
import { playClueChime, playPageFlip, playUiClick } from '../../../cues.js';
import { ensureCluesUnlocked, evidenceAt, recordClueById } from '../../../ledger.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect } = sdk.react;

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
        className: 'point' + (seen ? ' pointSeen' : ''),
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
      { id: 'stub', label: '毛边', x: '49%', y: '27%', clueId: 'torn_page',
        text: '三年前，腊月十九，我自己记的那页。撕得很急，毛边上有两点褐色，是苦的。' },
      { id: 'cut', label: '裁口', x: '59%', y: '49%', clueId: 'cut_pages',
        text: '三十年前，六十年前，各少一页。这两页是拿刀裁的，很齐。' },
      { id: 'slip', label: '竹签', x: '50%', y: '62%', clueId: 'bamboo_slip',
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
        ? { id: 'seal', label: '火盆', x: '51%', y: '68%', text: '只剩一把冷灰。她烧得很干净。' }
        : { id: 'seal', label: '火盆', x: '51%', y: '68%', clueId: 'frost_seal',
            text: '抢出来半张纸。「霜引。敷心口。无痛，无息。」腊月二十七，亥时，取两瓶。' },
      { id: 'shelf', label: '药柜', x: '16%', y: '34%', clueId: 'three_slots',
        text: late ? '三只空格子。右边那只，跟坡上捡的药瓶正好合上。' : '三只空格子。两只是新空的，还有一只，灰都积平了。' },
      { id: 'pulse', label: '脉案', x: '71%', y: '58%',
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
// replies 是答错时针对某件证物的回话，没写到的用 wrong。
export const TRIALS = {
  linsu: {
    title: '寒泉药庐',
    time: '第三日 · 巳时',
    opponent: '林素',
    portrait: 'linsu_apothecary',
    marks: () => 2,
    rounds: [
      {
        step: '第一问',
        quote: '「我三天没出过这道门。许照的事，我不知道。」',
        accept: ['frost_seal', 'slope_bottle', 'pine_bottle'],
        wrong: '「这跟我有什么相干？」',
        replies: {
          herb_smell: '「来我这儿讨药的人多了。满山都是这个味道。」',
          three_slots: '「我柜子里少了东西，该我去报官。」',
          no_breath: '「那你该去问她。」',
          no_pulse: '「那你该去问她。」',
          torn_page: '「灯簿归你管，怎么来问我？」',
          borrow_face: '她抬起眼睛看了看我。「这种话，你也信？」',
          meng_saw: '「孟铎说的？叫他自己来跟我说。」',
        },
        right: '她手里的擀面杖停了。',
      },
      {
        step: '第二问',
        quote: '「行。药是我给的，是毒。你去敲钟，叫师兄来拿我。」',
        accept: ['torn_page', 'first_note'],
        wrong: '「我都认了，你还要什么？」',
        replies: {
          frost_seal: '「上头写着呢。无痛，无息。不是毒是什么？」',
          slope_bottle: '「瓶子都在你手里了，还问？」',
          pine_bottle: '「你都看见了，还问？」',
          her_list: '她看了很久，把脸转过去。「……她记性原来很好的。」',
          zhou_name: '她手里的面皮掉了。「原来是周莹？」过了一会儿，又把话咽了回去。',
          array_map: '「知道了图，就更该去敲钟。」',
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
        quote: '「红泥坡三十年没出过事。大过年的，你想问什么？」',
        accept: ['cut_pages'],
        wrong: '「这是你的事，还是红泥坡的事？」',
        replies: {
          torn_page: '「三年前那页？我也想知道是谁撕的。」',
          shen_he: '他停了一下。「谁告诉你的？人名谁都会说。凭据呢？」',
          bamboo_slip: '「一根竹签。写的是天时，又没写人。」',
          red_mud_match: '「后山的泥，谁都能踩。」',
          no_shadow: '「她的事，我们等会儿说。你先说红泥坡。」',
        },
        right: '底下有人小声问：三十年前那页，是谁？',
      },
      {
        step: '第二问',
        quote: '「许照是自己要去的。到她为止，往后就太平了。」',
        accept: ['zhou_name'],
        wrong: '「她自己写的名字。你不信，可以问她。」',
        replies: {
          array_map: '「不错，图上是她。她自己写的。」',
          zhou_pulse: '「我问一句小弟子的生辰，也不行？」',
          her_list: '「她病着，难免糊涂。」',
          cut_pages: '「从前是从前。我说的是往后。」',
          split_scroll: '「人心不齐，问不得。林素没跟你说吗？」',
        },
        right: '我把图举到门口的雪光底下。三百多个人，都在看刮掉的那个名字。',
      },
      {
        step: '第三问',
        quote: '「旧簿子上的事，年头久了。当年裁页的人，早就不在了。」',
        accept: ['bamboo_slip', 'seal_order', 'master_scissors', 'master_page', 'master_touch'],
        wrong: '「你想说是谁，就说出来。」',
        replies: {
          cut_pages: '「页是裁了。我问你，谁裁的？」',
          shen_he: '「那是下去的人。裁页的人呢？」',
          torn_page: '「那是撕的，不是裁的。你自己分得清。」',
          swept_snow: '他的手在袖子里动了一下。「我问的是裁页的人。」',
          master_out: '「我闭关，跟这个有什么相干？」',
        },
        right: '他低头看了很久，像在认一个从前的熟人。',
      },
    ],
  },
};

export const CHOICES = ['deng', 'da', 'meng', 'tan', 'zhou', 'xian', 'xin'];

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
  const [selectedId, setSelectedId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [finished, setFinished] = useState(null); // 'pass' | 'fail' | null

  // 手上的证物由这一趟的决定推出来，换设备读档也不会少。
  const available = evidenceAt(cfg.time, choices).reverse();
  useEffect(() => {
    playPageFlip();
    ensureCluesUnlocked(available.map(c => c.id));
  }, [trialKey]);

  const round = cfg.rounds[roundIdx];
  const currentClue = available.find(c => c.id === selectedId) || null;

  const onPresent = () => {
    if (!currentClue || finished) return;
    if (round.accept.includes(currentClue.id)) {
      playClueChime();
      setFeedback({ ok: true, text: round.right });
      setSelectedId(null);
      if (roundIdx + 1 >= cfg.rounds.length) setFinished('pass');
      else setRoundIdx(roundIdx + 1);
    } else {
      playUiClick();
      const left = chances - 1;
      setChances(left);
      setSelectedId(null);
      setFeedback({ ok: false, text: round.replies[currentClue.id] || round.wrong });
      if (left <= 0) setFinished('fail');
    }
  };

  return h('section', {
    className: 'presentStage',
    'aria-label': cfg.title,
    style: { backgroundImage: `linear-gradient(120deg, #070b14eb, #0c1320e6), url("${artUrl(cfg.portrait)}")` },
  },
    h('div', { className: 'presentPanel' },
      h('aside', { className: 'presentLeft' },
        h('div', { className: 'presentBadge' }, cfg.title),
        h('div', { className: 'presentStep' }, round.step),
        h('div', { className: 'presentChances', 'aria-label': '还能说错几回' },
          h('span', null, '还能说错'),
          ...Array.from({ length: marks }, (_, i) => i).map(i => h('i', { key: i, className: i < chances ? 'lit' : 'out' }, i < chances ? '◆' : '◇'))),
        h('blockquote', { className: 'presentQuote' },
          h('strong', null, cfg.opponent),
          h('p', null, round.quote)),
        feedback && h('div', { className: 'presentFeedback ' + (feedback.ok ? 'ok' : 'bad'), 'aria-live': 'polite' }, feedback.text),
        finished
          ? h('button', {
              type: 'button',
              className: 'presentSubmit ' + (finished === 'pass' ? 'pass' : 'fail'),
              onClick: () => select(finished === 'pass' ? passOpt : failOpt),
            }, finished === 'pass' ? '往下听 ›' : '没有话了 ›')
          : h('div', { className: 'presentActions' },
              h('button', {
                type: 'button',
                className: 'presentSubmit',
                disabled: !currentClue,
                onClick: onPresent,
              }, currentClue ? `出示「${currentClue.title}」` : '从右边挑一件'),
              h('button', {
                type: 'button',
                className: 'presentSkip',
                onClick: () => select(failOpt),
              }, '不问了'))),
      h('div', { className: 'presentRight' },
        h('header', { className: 'presentRightHead' },
          h('h3', null, '灯簿'),
          h('span', null, `${available.length} 条`)),
        h('div', { className: 'presentGrid' },
          ...available.map(item => {
            const active = currentClue?.id === item.id;
            return h('button', {
              key: item.id,
              type: 'button',
              className: 'presentCard' + (active ? ' active' : ''),
              disabled: Boolean(finished),
              onClick: () => { playUiClick(); setSelectedId(item.id); },
            },
              h('div', { className: 'presentCardHead' },
                h('em', null, item.tag),
                h('strong', null, item.title),
                h('time', null, item.shown || item.time)),
              h('p', null, item.summary));
          })))));
}

// ---------- 终局玩法 ⑧ · 红泥坡两滴油灯簿共鸣 ----------
export function ResonateDrops({ finish }) {
  const memories = [
    { id: 'first', title: '十六岁', line: '头一回守灯。手抖，滴多了两滴。' },
    { id: 'every', title: '后来', line: '每夜添到这一盏，都多给两滴。没跟人说过。' },
    { id: 'last', title: '二十八那夜', line: '灯灭以前，我刚给它添过油。也是多两滴。' },
  ];
  const [lit, setLit] = useState([]);
  const allLit = lit.length >= memories.length;

  const toggle = m => {
    playClueChime();
    if (!lit.includes(m.id)) setLit([...lit, m.id]);
  };

  return h('section', {
    className: 'resonateStage',
    'aria-label': '盏底的油',
    style: { backgroundImage: `linear-gradient(180deg, #060a13cc, #0b1019ef), url("${artUrl('two_drops')}")` },
  },
    h('small', { className: 'compareTag' }, '两 滴 油'),
    h('h2', null, '这点油，是哪儿来的？'),
    h('div', { className: 'resonateCards' },
      ...memories.map(m => {
        const on = lit.includes(m.id);
        return h('button', {
          key: m.id,
          type: 'button',
          className: 'resonateCard' + (on ? ' lit' : ''),
          onClick: () => toggle(m),
        },
          h('i', { className: 'resonateDot' }, on ? '✦' : '◇'),
          h('strong', null, m.title),
          h('p', null, on ? m.line : '想一想'));
      })),
    h('button', {
      type: 'button',
      className: 'leave' + (allLit ? ' resonateGo' : ''),
      onClick: () => {
        playClueChime();
        recordClueById('two_drops', { silent: true });
        finish();
      },
    }, allLit ? '抬起头 ›' : '略过'));
}
