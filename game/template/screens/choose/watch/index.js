import Compare from './compare.js';
import {
  CompareZhou,
  InspectApothecary,
  InspectOldLedger,
  PresentLedger,
  ResonateDrops,
} from './activities.js';
import { Journal, remember, validRoute } from '../../../journal.js';
import { playUiClick, playClueChime } from '../../../cues.js';
import { recordClueById } from '../../../ledger.js';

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
  anhao: ['第一日 · 宗门大殿', '「昨夜，诸灯可安好？」'],
  gaosu: ['第一日 · 后廊风雪', '「你先答我。她的灯，还亮着吗？」'],
  tan_ask: ['第一日 · 午后灯阁', '只要她迈出这扇门，便只剩你独自对着满墙魂灯。'],
  zhou_warn: ['第二日 · 魂灯阁核灯', '她才十六岁，而师尊刚才在大殿上像在掂量一块玉料。'],
  meng_retry: ['第二日 · 回廊雪亭', '「我再给你最后一次机会。许照的灯，到底灭没灭？」'],
  xin_trust: ['第二夜 · 红泥山道口', '半残阵图角落，赫然用朱砂圈着「周莹 · 净灵之脉」。'],
  hall_final: ['第三日 · 大殿定局', '距朔月子时只剩四个时辰，一切压在你这最后一步上。'],
  jie_relight: ['第三夜 · 红泥坡终局', '盏底那洼余油，还留着你攒了三年的半缕活火。'],
};

function Decision({ label, options, select }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 280);
    return () => clearTimeout(timer);
  }, []);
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

function Afterword({ route, options, select }) {
  useEffect(() => remember(route), [route]);
  return h(Journal, {
    routes: [route], onClose: () => select(options[0]),
    onReplay: index => select(options[index + 1]),
  });
}

export default function Choose({ visible, options, onSelect, playSe }) {
  const { rootProps } = sdk.useScreenParts('choose', parts, '');
  if (!visible || !options.length) return null;
  const first = options[0];
  const label = first.id.split(':')[0];
  const route = first.text.split('·')[1];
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
  } else if (label === 'present_linsu_ok') {
    content = h(PresentLedger, { trialKey: 'linsu', options, select });
  } else if (label === 'present_hall_ok') {
    content = h(PresentLedger, { trialKey: 'hall', options, select });
  } else if (label === 'resonate_drops') {
    content = h(ResonateDrops, { finish: () => select(first) });
  } else if (label === 'finish' && validRoute(route)) {
    content = h(Afterword, { route, options, select });
  } else {
    content = h(Decision, { key: label, label, options, select });
  }
  return h('div', rootProps, content);
}
