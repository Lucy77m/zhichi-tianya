import Compare from './compare.js';
import {
  CompareZhou,
  InspectApothecary,
  InspectOldLedger,
  PresentLedger,
  ResonateDrops,
} from './activities.js';
import { Journal, readRouteMeta, remember, validRoute } from '../../../journal.js';
import { playUiClick, playClueChime, syncStageForJump } from '../../../cues.js';
import { REPLAY_TARGETS, recordClueById, seedLedgerForJump } from '../../../ledger.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect } = sdk.react;
export const parts = [];

function Inspect({ finish }) {
  const [checkedWindow, checkWindow] = useState(false);
  const step = checkedWindow ? '灯盏' : '窗闩';
  return h('section', { className: 'inspect', 'aria-label': '查灯' },
    h('button', {
      key: step, type: 'button', className: 'point ' + (checkedWindow ? 'oil' : 'window'),
      onClick: () => {
        playClueChime();
        if (checkedWindow) {
          recordClueById('window_oil');
          finish();
        } else {
          checkWindow(true);
        }
      },
      'aria-label': '查看' + step,
    }, h('span', null, step)),
    h('div', { className: 'instruction', 'aria-live': 'polite' },
      h('small', null, '魂 灯 阁 · 查 验'),
      checkedWindow ? '插销严丝合缝，雪沫都没透进来。再看灯盏。' : '先看窗，再看油。'),
    h('button', { className: 'skip', type: 'button', onClick: () => { playUiClick(); finish(); } }, '略过查验'));
}

const moments = {
  ji: ['第一日 · 魂灯阁', '钟一响，满山的人都要出去找她。'],
  anhao: ['第一日 · 大殿', '「昨夜，诸灯可安好？」'],
  gaosu: ['第一日 · 回廊', '「你先答我。她的灯，还亮着吗？」'],
  tan_ask: ['第一日 · 魂灯阁', '她停在门口，等我说话。'],
  tang_say: ['第二日 · 山道', '她看着我，等我说好喝。'],
  zhou_warn: ['第二日 · 魂灯阁', '她睁大眼睛，等着我说话。'],
  xian_lin: ['第二日 · 午时', '只来得及先去一处。'],
  meng_retry: ['第二日 · 雪亭', '「我再问一遍。就这一遍。」'],
  xin_trust: ['第二夜 · 魂灯阁', '「外头冷。你开开门。」'],
  zhao_tell: ['第三日 · 魂灯阁', '「大师姐那盏呢？」'],
  hall_final: ['第三日 · 大殿', '「小安，听师尊的。」'],
  jie_relight: ['除夕 · 红泥坡', '「小安，灯给我吧。」'],
};

function Decision({ label, options, select }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 280);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const idx = ['1', '2', '3', '4'].indexOf(event.key);
      if (idx < 0 || idx >= options.length) return;
      const target = options[idx];
      if (!target || target.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      select(target);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [ready, options, select]);
  const [place, quote] = moments[label] || [];
  const compact = options.length >= 4;
  return h('section', { className: 'decision' + (compact ? ' decisionCompact' : ''), 'aria-label': place || '选择' },
    place && h('div', { className: 'location' }, place),
    quote && h('p', null, quote),
    h('div', { className: 'decisionList' },
      ...options.map((option, i) => h('button', {
        type: 'button', key: option.id,
        disabled: !ready || option.disabled,
        className: 'decisionLine', onClick: () => select(option),
      },
        h('small', { 'aria-hidden': true }, '甲乙丙丁'[i] || String(i + 1)),
        h('span', { className: 'decisionText' }, option.text),
        h('i', { className: 'decisionLamp', 'aria-hidden': true })))));
}

function Afterword({ route, meta, options, select }) {
  useEffect(() => remember(route, meta), [route]);
  return h(Journal, {
    routes: [route], onClose: () => select(options[0]),
    onReplay: (index, code) => {
      const target = REPLAY_TARGETS[index] || 'start.txt';
      syncStageForJump(target);
      if (code && code !== route && target !== 'start.txt') {
        // 命途图里点的是另一趟：借开头的入口，换上那一趟的决定再跳过去。
        seedLedgerForJump(code, target);
        window.__ZCTY_JUMP__ = { route: code, target, ...readRouteMeta(code) };
        select(options[1]);
        return;
      }
      select(options[index + 1]);
    },
  });
}

export default function Choose({ visible, options, onSelect, playSe }) {
  const { rootProps } = sdk.useScreenParts('choose', parts, '');
  if (!visible || !options.length) return null;
  const first = options[0];
  const label = first.id.split(':')[0];
  const [, route, extra = ''] = first.text.split('·');
  const meta = /^[12]{2}$/.test(extra) ? { tang: Number(extra[0]), zhao: Number(extra[1]) } : undefined;
  const select = option => {
    if (option.disabled) return;
    playUiClick();
    playSe.click();
    onSelect(option.id);
  };
  let content;
  if (label === 'checked') {
    content = h(Inspect, { finish: () => select(first) });
  } else if (label === 'compared') {
    content = h(Compare, { finish: () => select(first) });
  } else if (label === 'old_ledger') {
    content = h(InspectOldLedger, { finish: () => select(first) });
  } else if (label === 'zhou_oil') {
    content = h(CompareZhou, { mode: 'oil', finish: () => select(first) });
  } else if (label === 'zhou_book') {
    content = h(CompareZhou, { mode: 'book', finish: () => select(first) });
  } else if (label === 'apothecary') {
    content = h(InspectApothecary, { finish: () => select(first) });
  } else if (label === 'apothecary_late') {
    content = h(InspectApothecary, { late: true, finish: () => select(first) });
  } else if (label === 'present_linsu_ok') {
    content = h(PresentLedger, { trialKey: 'linsu', options, select });
  } else if (label === 'present_hall_ok') {
    content = h(PresentLedger, { trialKey: 'hall', options, select });
  } else if (label === 'resonate_drops') {
    content = h(ResonateDrops, { finish: () => select(first) });
  } else if (label === 'finish' && validRoute(route)) {
    content = h(Afterword, { route, meta, options, select });
  } else {
    content = h(Decision, { key: label, label, options, select });
  }
  return h('div', rootProps, content);
}
