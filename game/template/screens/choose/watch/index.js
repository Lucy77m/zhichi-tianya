import Compare from './compare.js';
import { Journal, remember, validRoute } from '../../../journal.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect } = sdk.react;
export const parts = [];

// 窗、灯的位置跟随 16:9 舞台。每次只突出下一步，不要求玩家找像素。
function Inspect({ finish }) {
  const [checkedWindow, checkWindow] = useState(false);
  const step = checkedWindow ? '灯盏' : '窗闩';
  return h('section', { className: 'inspect', 'aria-label': '查灯' },
    h('button', {
      key: step, type: 'button', className: 'point ' + (checkedWindow ? 'oil' : 'window'),
      onClick: () => checkedWindow ? finish() : checkWindow(true),
      'aria-label': '查看' + step,
    }, h('span', null, step)),
    h('div', { className: 'instruction', 'aria-live': 'polite' },
      h('small', null, '魂 灯 阁'),
      checkedWindow ? '插销严丝合缝，雪沫都没透进来。再看灯盏。' : '先看窗，再看油。'),
    h('button', { className: 'skip', type: 'button', onClick: finish }, '略过查验'));
}

const moments = {
  ji: ['灯阁', '钟一响，满山的人都要出去找她。'],
  anhao: ['早课', '「昨夜，诸灯可安好？」'],
  gaosu: ['回廊', '「你先答我。她的灯，还亮着吗？」'],
  xin_yes: ['灯阁 · 摊牌', '「小安，把灯给我。今晚之前，我就走。」'],
  jiao_give: ['山门 · 风雪', '「三百盏灯，换一盏已经灭了的灯。」'],
  jie_relight: ['红泥坡 · 终局', '盏底那洼余油，还留着你的半缕活火。'],
};

function Decision({ label, options, select }) {
  // 上一句可以连续点，但最后一下不能直接替玩家做决定。
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 320);
    return () => clearTimeout(timer);
  }, []);
  const [place, quote] = moments[label] || [];
  return h('section', { className: 'decision', 'aria-label': place || '选择' },
    place && h('div', { className: 'location' }, place),
    quote && h('p', null, quote),
    ...options.map((option, i) => h('button', {
      type: 'button', key: option.id,
      disabled: !ready || option.disabled,
      className: 'decisionLine', onClick: () => select(option),
    }, h('small', { 'aria-hidden': true }, '甲乙丙'[i]), option.text)));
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
  const label = first.id.split(':')[0]; // WebGAL 4.7.1 用「目标:序号」作为选项 id
  const route = first.text.split('·')[1];
  const select = option => {
    if (option.disabled) return;
    playSe.click();
    onSelect(option.id);
  };
  let content;
  if (label === 'checked') {
    content = h(Inspect, { finish: () => select(first) });
  } else if (label === 'compared') {
    content = h(Compare, { finish: () => select(first) });
  } else if (label === 'finish' && validRoute(route)) {
    content = h(Afterword, { route, options, select });
  } else {
    content = h(Decision, { key: label, label, options, select });
  }
  return h('div', rootProps, content);
}
