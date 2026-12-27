// 2.5 小时完全版新增核心玩法 UI：
// 1) 夜翻旧灯簿柜三热点查验  2) 周莹核灯细节对照  3) 寒泉药庐三热点查验
// 4) 随身「灯簿 · 出示此证」连环亮证对质（药庐林素 / 大殿师尊）  5) 终局两滴油记忆共鸣

import { artUrl } from '../../../paintings.mjs';
import { playClueChime, playPageFlip, playUiClick } from '../../../cues.js';
import { CLUE_CATALOG, ensureCluesUnlocked, getLedgerState, recordClueById } from '../../../ledger.js';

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
      h('div', { className: 'inspectMsg' }, active ? active.text : '轻触画面发光处，逐一查验异样细节。')),
    h('button', {
      className: 'skip' + (doneAll ? ' skipReady' : ''),
      type: 'button',
      onClick: leave,
    }, doneAll ? '收起证物，继续往下' : '略过查验'));
}

export function InspectOldLedger({ finish }) {
  return h(HotspotInspect, {
    title: '旧 年 灯 簿 木 匣 · 查 验',
    bg: 'torn_ledger',
    spots: [
      {
        id: 'stub',
        label: '装订线撕痕',
        x: '49%',
        y: '27%',
        clueId: 'torn_page',
        text: '三年前腊月、三十年前与六十年前的大雪年旧簿，全都贴着装订线齐根撕去了一整页！',
      },
      {
        id: 'stain',
        label: '暗褐药渍',
        x: '59%',
        y: '49%',
        clueId: 'torn_page',
        text: '残缝里沾着两点干涸发黑的暗褐药渍，搓开一闻，与许照青袖上的苦寒药气分毫不差。',
      },
      {
        id: 'slip',
        label: '泛黄竹签',
        x: '50%',
        y: '62%',
        clueId: 'bamboo_slip',
        text: '师尊凌厉墨迹：「朔月子时，寒潮将起。」算算日子，就在两日两夜之后。',
      },
    ],
    onDone: () => {
      recordClueById('torn_page', { silent: true });
      recordClueById('bamboo_slip', { silent: true });
    },
    finish,
  });
}

export function InspectApothecary({ finish }) {
  return h(HotspotInspect, {
    title: '寒 泉 药 庐 · 暗 查',
    bg: 'linsu_apothecary',
    spots: [
      {
        id: 'seal',
        label: '火盆焦封',
        x: '51%',
        y: '68%',
        clueId: 'frost_seal',
        text: '未烧透的药封小楷：「霜引寒膏 · 忌火 · 仅压寒毒死气七十二时辰 · 腊月二十七亥时 · 素」。',
      },
      {
        id: 'shelf',
        label: '空青瓷格',
        x: '16%',
        y: '34%',
        text: '贴着「禁」字的药柜深格空了两只青瓷药瓶，瓶底还留着湿漉漉的融雪水痕。',
      },
      {
        id: 'pulse',
        label: '旧脉录残角',
        x: '71%',
        y: '58%',
        clueId: 'old_pulse_corner',
        text: '锯齿撕痕与灯阁旧簿严丝合缝：「三年前腊月十九，许照寒脉入骨……师兄压卷封口」。',
      },
    ],
    onDone: () => {
      recordClueById('frost_seal', { silent: true });
      recordClueById('old_pulse_corner', { silent: true });
    },
    finish,
  });
}

// ---------- 周莹核灯惊魂细节对照 ----------
export function CompareZhou({ mode, finish }) {
  const isOil = mode === 'oil';
  const items = isOil
    ? [
        { id: 'oil', label: '假灯焦烟', bg: 'lamp', detail: '对上了——第七盏燃的是灶间菜籽油，边缘积灰飘焦烟，绝不能让周莹细嗅！' },
        { id: 'window', label: '窗缝旧布', bg: 'cold', detail: '糟了——她手已搭上窗插销，窗缝一开，假油灯遇风当场就会熄灭！' },
        { id: 'shelf', label: '外门灯架', bg: 'lotus', detail: '其余三百余盏松脂魂灯皆澄黄无烟，唯独第三层左数第七格露了马脚。' },
      ]
    : [
        { id: 'ink', label: '洇墨「照」字', bg: 'ink', detail: '对上了——正簿末页「寅时三刻，许照，灯灭」赫然摊开，必须立刻合簿稳住周莹！' },
        { id: 'slot', label: '黑着的第七格', bg: 'embers', detail: '第七格名牌与灭灯就在灯墙上，绝不能让她把名录与灯墙对上号。' },
        { id: 'candle', label: '桌角冷蜡', bg: 'candle', detail: '昨日残留的蜡泪已冷，眼下最要紧的是先把灯簿从她指尖按下。' },
      ];
  const targetId = isOil ? 'window' : 'ink';
  const [picked, setPicked] = useState(null);
  const matched = picked?.id === targetId;

  return h('section', { className: 'compare compareAct2', 'aria-label': '核灯掩护对照' },
    h('small', { className: 'compareTag' }, '灯 阁 核 灯 · 紧 急 破 绽'),
    h('h2', null, isOil ? '周莹察觉第七盏有焦味，眼前最致命的破绽是什么？' : '周莹翻开了桌面正簿，最须立刻按住哪一处？'),
    h('div', { className: 'pair' },
      h('figure', null,
        h('div', { className: 'detail detailFull' },
          h('img', { alt: '周莹在灯阁核灯', src: artUrl('zhouying_door') })),
        h('figcaption', null, '周莹正在第三层核灯')),
      h('figure', null,
        picked
          ? h('div', { className: 'detail detailFull' }, h('img', { alt: picked.label, src: artUrl(picked.bg) }))
          : h('div', { className: 'detail blurred' }, '点选一处细看破绽'),
        h('figcaption', null,
          ...items.map(it => h('button', {
            key: it.id, type: 'button', 'aria-pressed': it === picked,
            onClick: () => {
              setPicked(it);
              if (it.id === targetId) playClueChime();
              else playUiClick();
            },
          }, it.label))))),
    h('div', { className: 'line' + (matched ? ' matched' : ''), 'aria-live': 'polite' }, picked?.detail || '趁她尚未彻底识破，辨明眼前危机。'),
    h('button', { type: 'button', className: 'leave', onClick: () => { playUiClick(); finish(); } },
      matched ? '立刻上前拦住周莹' : '略过对照，直接圆过去'));
}

// ---------- 随身「灯簿 · 出示此证」连环亮证对质 ----------
const TRIALS = {
  linsu: {
    title: '寒泉药庐 · 灯簿亮证',
    opponent: '林素师叔',
    portrait: 'linsu_apothecary',
    ensure: ['lamp_out', 'burn_no_pain', 'red_mud_match', 'no_breath', 'seal_herb', 'torn_page', 'bamboo_slip', 'frost_seal', 'old_pulse_corner', 'zhou_array', 'no_shadow'],
    rounds: [
      {
        step: '第一问 · 戳破冷面伪装',
        quote: '「药庐只医活人，不救残魂。许照命数已尽，老身早已不再插手她的事。你走吧，莫要自误。」',
        hint: '提示：哪件证物证明，灯灭那夜她曾亲手替许照向阎王借了三天三夜？',
        accept: ['frost_seal'],
        wrong: '林素冷冷扫了一眼，纹丝不动：「拿这些无根无据的揣测来压长辈？何安，你太嫩了。」',
        successNote: '林素手里的茶碗猛地一歪，冷茶泼湿了灰袖。她没有否认。',
      },
      {
        step: '第二问 · 戳破「仅此一回」谎言',
        quote: '「裂隙松动是天灾，这一回拿她本命魂灯封死了，往后全山就能太平！你要我怎么帮她？拿全山三百条命陪葬吗？！」',
        hint: '提示：哪件铁证证明历代一直在拿活人填阵，且下一个已经圈到了周莹？',
        accept: ['torn_page', 'zhou_array', 'old_pulse_corner'],
        wrong: '林素闭目不语：「光靠这些，撬不动师兄四十年的铁律。」',
        successNote: '林素死死盯着朱砂圈与历代撕页，整个人如抽干脊梁跌坐回木椅……',
      },
    ],
  },
  hall: {
    title: '宗门大殿 · 连环问心',
    opponent: '掌灯师尊',
    portrait: 'master_confront',
    ensure: ['lamp_out', 'master_out', 'torn_page', 'bamboo_slip', 'quake_pulse', 'frost_seal', 'zhou_array', 'no_shadow', 'spring_rain'],
    rounds: [
      {
        step: '第一问 · 撕开历代遮羞布',
        quote: '「人死灯灭，合阵保宗，这是迫不得已的权宜之计。老夫忍痛舍弃爱徒，难道不是为了全山安危？」',
        hint: '提示：灯阁旧木匣里藏着哪件铁证，揭穿每三十年都在悄悄抹去一条人命？',
        accept: ['torn_page', 'bamboo_slip', 'old_pulse_corner'],
        wrong: '师尊冷袖微拂：「无凭无据的臆测，也敢在大殿之上动摇军心？」',
        successNote: '大殿檐外炸起一片惊呼！师尊冷峻的眉峰骤然一沉：「若无同脉剑骨补阵，难道要拿门中稚童去赌？！」',
      },
      {
        step: '第二问 · 质问「门中稚童」',
        quote: '「老夫保的是全山三百弟子！岂会拿无辜稚童去填红泥坡？！」',
        hint: '提示：拍出那张画着刺眼朱砂圈的铁证，当众质问师尊备选名册上写着谁！',
        accept: ['zhou_array', 'split_scroll'],
        wrong: '师尊目光如刀压下：「满口胡言！再无铁证，即刻拿下取灯！」',
        successNote: '「周莹 · 净灵之脉」！满殿执事骇然变色，四十年未曾动摇的铁律终于裂开深缝！',
      },
    ],
  },
};

export function PresentLedger({ trialKey, options, select }) {
  const cfg = TRIALS[trialKey];
  const [roundIdx, setRoundIdx] = useState(0);
  const [chances, setChances] = useState(2);
  const [selectedId, setSelectedId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { ok: boolean, text: string }
  const [finished, setFinished] = useState(null); // 'pass' | 'fail' | null

  useEffect(() => {
    playPageFlip();
    ensureCluesUnlocked(cfg.ensure);
  }, [trialKey]);

  const unlockedSet = new Set(getLedgerState().clues);
  // 最新入簿的关键证物置顶显示，方便玩家一眼选取无需长滚
  const available = CLUE_CATALOG.filter(c => unlockedSet.has(c.id)).reverse();
  const round = cfg.rounds[roundIdx];
  const currentClue = available.find(c => c.id === selectedId) || null;

  const passOpt = options[0];
  const failOpt = options[1] || options[0];

  const onPresent = () => {
    if (!currentClue || finished) return;
    if (round.accept.includes(currentClue.id)) {
      playClueChime();
      if (roundIdx + 1 >= cfg.rounds.length) {
        setFeedback({ ok: true, text: round.successNote });
        setFinished('pass');
      } else {
        setFeedback({ ok: true, text: round.successNote });
        setRoundIdx(roundIdx + 1);
        setSelectedId(null);
      }
    } else {
      playUiClick();
      const left = chances - 1;
      setChances(left);
      if (left <= 0) {
        setFeedback({ ok: false, text: round.wrong + '（辩驳失利，对方不再给你开口的机会。）' });
        setFinished('fail');
      } else {
        setFeedback({ ok: false, text: round.wrong + `（还剩 ${left} 次出示机会）` });
      }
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
        h('div', { className: 'presentChances', 'aria-label': '剩余辩驳灯印' },
          h('span', null, '心火余印'),
          ...[0, 1].map(i => h('i', { key: i, className: i < chances ? 'lit' : 'out' }, i < chances ? '◆' : '◇'))),
        h('blockquote', { className: 'presentQuote' },
          h('strong', null, cfg.opponent),
          h('p', null, round.quote)),
        h('p', { className: 'presentHint' }, round.hint),
        feedback && h('div', { className: 'presentFeedback ' + (feedback.ok ? 'ok' : 'bad'), 'aria-live': 'polite' }, feedback.text),
        finished
          ? h('button', {
              type: 'button',
              className: 'presentSubmit ' + (finished === 'pass' ? 'pass' : 'fail'),
              onClick: () => select(finished === 'pass' ? passOpt : failOpt),
            }, finished === 'pass' ? '铁证已定，看对方反应 ›' : '辩驳落空，继续推进 ›')
          : h('div', { className: 'presentActions' },
              h('button', {
                type: 'button',
                className: 'presentSubmit',
                disabled: !currentClue,
                onClick: onPresent,
              }, currentClue ? `出示「${currentClue.title}」` : '请先在右侧挑选证物'),
              h('button', {
                type: 'button',
                className: 'presentSkip',
                onClick: () => select(failOpt),
              }, '收起灯簿，放弃反驳'))),
      h('div', { className: 'presentRight' },
        h('header', { className: 'presentRightHead' },
          h('h3', null, '随身灯簿 · 可出示证物'),
          h('span', null, `已录 ${available.length} 条`)),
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
                h('time', null, item.time)),
              h('p', null, item.summary));
          })))));
}

// ---------- 终局玩法 ⑧ · 红泥坡两滴油灯簿共鸣 ----------
export function ResonateDrops({ finish }) {
  const memories = [
    { id: 'oil', title: '每夜多添的两滴油', line: '三年一千多个风雪夜，第三层左数第七盏，总比别盏多添两滴松脂油。' },
    { id: 'rabbit', title: '旧兔灯与上元之约', line: '去年没去成灯市，她说山下的灯灭了还能再点。' },
    { id: 'ginger', title: '半勺红糖与睫边残雪', line: '怕你嫌辣，姜汤总多放半勺糖；这一次，换我替你把雪融化。' },
  ];
  const [lit, setLit] = useState([]);
  const allLit = lit.length >= memories.length;

  const toggle = m => {
    playClueChime();
    if (!lit.includes(m.id)) setLit([...lit, m.id]);
  };

  return h('section', {
    className: 'resonateStage',
    'aria-label': '灯簿终局共鸣',
    style: { backgroundImage: `linear-gradient(180deg, #060a13cc, #0b1019ef), url("${artUrl('two_drops')}")` },
  },
    h('small', { className: 'compareTag' }, '灯 簿 共 鸣 · 活 火 续 引'),
    h('h2', null, '轻触三缕旧日微温，唤醒盏底沉睡三年的守灯活火'),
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
          h('p', null, on ? m.line : '轻触唤起这段藏在灯簿里的记忆……'));
      })),
    h('button', {
      type: 'button',
      className: 'leave' + (allLit ? ' resonateGo' : ''),
      onClick: () => {
        playClueChime();
        recordClueById('two_drops', { silent: true });
        finish();
      },
    }, allLit ? '三火齐明，迎向最终抉择 ›' : '略过共鸣，直接抉择'));
}
