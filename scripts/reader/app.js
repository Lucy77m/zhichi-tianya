// 用 WebGAL 脚本校对时导出的路径提供纯 DOM 试读。没有网络、WebGL 或引擎依赖。
import { h, Fragment, render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import Title from '../../game/template/screens/title/watch/index.js';
import Choose from '../../game/template/screens/choose/watch/index.js';
import { artUrl } from '../../game/template/paintings.mjs';
import { lineMood, triggerCue, stopAmbience } from '../../game/template/cues.js';
import { pages, initial, frameId, getData, store } from './storage.js';
import { Panels, playSe, fonts, fullScreen } from './panels.js';

function embedArt() {
  const source = document.getElementById('reader-art');
  const art = {};
  for (const [id, base64] of Object.entries(JSON.parse(source.textContent))) {
    const raw = atob(base64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    art[id] = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    document.documentElement.style.setProperty('--url-' + id, 'url("' + art[id] + '")');
  }
  source.remove();
  globalThis.__ZCTY_ART__ = art;
}

function resize() {
  const width = window.innerWidth, height = window.innerHeight;
  const style = document.documentElement.style;
  style.setProperty('--turn', width < height ? '90deg' : '0deg');
  style.setProperty('--zoom', Math.min(Math.max(width, height) / 2560, Math.min(width, height) / 1440));
}

function Picture({ image }) {
  // 换镜时底下短暂保留上幅画，避免每句切景都闪黑。
  const [previous, setPrevious] = useState(image);
  useEffect(() => {
    if (image === previous) return;
    const timer = setTimeout(() => setPrevious(image), 520);
    return () => clearTimeout(timer);
  }, [image, previous]);
  const layer = (id, active) => h('div', { key: id, className: active ? 'sheet sheetPic' : 'sheet',
    style: { backgroundImage: 'url("' + artUrl(id) + '")' } });
  return h(Fragment, null, previous !== image && layer(previous, false), layer(image, true));
}

function Caption({ frame, options, delay }) {
  const { detail, shake } = lineMood(frame.body);
  useEffect(() => { triggerCue(frame.body); }, [frame.body]);
  return h('div', { className: 'TextBox_Container', 'data-detail': String(detail), 'data-shake': String(shake),
    style: { fontFamily: fonts[options.textboxFont].family, '--reading-size': [39.68, 52.48, 58.88][options.textSize] + 'px' } },
  h('div', { className: 'TextBox_Background', style: { opacity: options.textboxOpacity / 100 } }),
  h('div', { className: 'TextBox_main', 'aria-live': 'polite', 'aria-atomic': 'true' },
    frame.name && h('div', { className: 'TextBox_showName' }, frame.name),
    h('div', { className: 'TextBox_text' }, delay ? [...frame.body].map((c, i) =>
      h('span', { className: 'TextBox_textElement_start', key: i,
        style: { animationDelay: i * delay + 'ms', animationDuration: '160ms' } }, c)) : frame.body)));
}

const entries = ['start.txt', 's3_zaoke.txt', 's4_huilang.txt', 's6_duizhi.txt', 's7_fengxue.txt'];
function Interaction({ frame, point, go }) {
  const { route, index } = point;
  // 和 WebGAL 一样，给共享界面传「目标:序号」和按钮文案。
  let options = [[frame.type, frame.type]];
  if (frame.type === 'decision') options = frame.options;
  if (frame.type === 'finish') options = [['返回标题·' + route, 'finish'], ...entries.map(id => [id, id])];
  const select = id => {
    const pick = Number(id.split(':').at(-1));
    if (frame.type === 'finish') {
      stopAmbience();
      if (pick === 0) return go(null);
      return go({ route, index: pages[route].findIndex(f => f.scene === entries[pick - 1]) });
    }
    // 未选的位只是寻址占位，所有可选路径在本步之前的内容均由构建脚本核对过。
    let nextRoute = route;
    if (frame.type === 'decision') {
      const prefix = route.slice(0, frame.index) + String(pick + 1);
      nextRoute = Object.keys(pages).find(r => r.startsWith(prefix)) || route;
    }
    go({ route: nextRoute, index: index + 1 });
  };
  return h('div', { id: 'chooseContainer' }, h(Choose, {
    visible: true, playSe, onSelect: select,
    options: options.map(([text, label], i) => ({ text, id: label + ':' + i })),
  }));
}

function Story({ point, go, options, read, open, paused }) {
  const frame = pages[point.route][point.index];
  const line = frame.type === 'line', title = frame.type === 'title';
  const [mode, setMode] = useState('');
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const change = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  const [hidden, hide] = useState(false);
  const [settled, finish] = useState(null);
  const speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : (100 - options.textSpeed) * .62;
  const slow = line && lineMood(frame.body).slow;
  const delay = !line || settled === point || mode === 'fast' ? 0 : (slow ? Math.round(speed * 1.8) : speed);
  const canSkip = options.skipAll || read.includes(frameId(point));
  const next = () => go({ ...point, index: point.index + 1 });
  const advance = () => {
    setMode('');
    if (hidden) hide(false);
    else if (delay) finish(point);
    else next();
  };
  const panel = name => { setMode(''); open(name); };
  useEffect(() => {
    if (!delay) return;
    const timer = setTimeout(() => finish(point), (frame.body.length - 1) * delay + 160);
    return () => clearTimeout(timer);
  }, [point, delay]);
  useLayoutEffect(() => {
    if (paused || !line || (mode === 'fast' && !canSkip)) setMode('');
    if (paused || !line) hide(false);
  }, [paused, point, canSkip]);
  useEffect(() => {
    if (paused || hidden || delay || (!line && !title)) return;
    if (!title && (!mode || (mode === 'fast' && !canSkip))) return;
    const duration = title ? 2600 : mode === 'fast' ? 145 :
      700 + (100 - options.autoSpeed) * (15 + frame.body.length * 2.5);
    const timer = setTimeout(next, duration);
    return () => clearTimeout(timer);
  }, [point, mode, paused, hidden, delay, canSkip, options.autoSpeed]);
  useEffect(() => {
    if (paused || (!line && !title)) return;
    const keys = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key === 'Escape') {
        if (hidden || mode) { hide(false); setMode(''); }
        else if (line) panel('options');
      } else if (event.key === 'ArrowLeft' && line) panel('history');
      else if (event.key === 'ArrowRight' || (['Enter', ' '].includes(event.key) && !event.target.closest('button'))) advance();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });
  const button = (action, text, run, toggle) => h('button', {
    className: 'BottomControlPanel_button', 'data-action': action, onClick: run,
    'aria-pressed': toggle ? mode === action : undefined, disabled: action === 'fast' && !canSkip,
  }, text);
  const toggle = (key, text) => button(key, text, () => setMode(mode === key ? '' : key), true);
  return h(Fragment, null,
    h(Picture, { image: frame.image }),
    line && h('button', { className: 'advance', 'aria-label': hidden ? '显示对白' : '继续', onClick: advance }),
    title && h('button', { className: 'divider', onClick: next }, frame.body),
    line && !hidden && h(Caption, { key: point.index, frame, delay, options }),
    !line && !title && h(Interaction, { key: point.index, frame, point, go }),
    !hidden && (line || frame.type === 'decision') && h('nav', { className: 'BottomControlPanel_main' },
      line && button('toggle-textbox', '隐藏', () => { setMode(''); hide(true); }),
      button('backlog', '回想', () => panel('history')),
      line && toggle('auto', '自动'), line && toggle('fast', '快进'),
      button('save', '存档', () => panel('save')), button('load', '读档', () => panel('load')),
      button('options', '设置', () => panel('options')), button('title', '标题', () => go(null)),
      !!document.fullscreenEnabled && button('fullscreen', full ? '退出全屏' : '全屏',
        () => fullScreen(!document.fullscreenElement))));
}

function App() {
  const [data, setData] = useState(getData);
  const [point, setPoint] = useState(null);
  const [menu, open] = useState(null);
  const update = patch => setData(old => ({ ...old, ...patch }));
  useLayoutEffect(() => { store(data); }, [data]);
  const go = target => {
    const read = data.read;
    const now = point && frameId(point);
    const mark = point && !read.includes(now);
    const completed = point && pages[point.route][point.index].type === 'finish';
    const last = target || (completed ? null : data.last);
    update({ last, read: mark ? [...read, now] : read });
    setPoint(target);
    open(null);
  };
  return h(Fragment, null,
    h('div', { inert: !!menu }, point ?
      h(Story, { point, go, open, paused: !!menu, options: data.options, read: data.read }) :
      h(Title, { visible: true, playSe, enableContinue: true, canContinue: !!data.last,
        backgroundUrl: artUrl('snow_steps'), onStart: () => go(initial), onContinue: () => go(data.last),
        onOpenLoad: () => open('load'), onOpenOptions: () => open('options') })),
    menu && h(Panels, { menu, open, go, point, data, update }));
}

resize();
window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);
embedArt();
render(h(App), document.getElementById('root'));
