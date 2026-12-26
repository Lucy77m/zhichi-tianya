import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import Preferences from '../../game/template/screens/options/watch/index.js';
import Load from '../../game/template/screens/load/watch/index.js';
import Save from '../../game/template/screens/save/watch/index.js';
import { artUrl } from '../../game/template/paintings.mjs';
import { pages, defaults } from './storage.js';

export const noop = () => {};
export const playSe = { enter: noop, click: noop, pageChange: noop };
export const fonts = [
  { family: '灯阁宋体', label: '灯阁宋体' },
  { family: '资源圆体', label: '圆体' },
  { family: 'system-ui, 灯阁宋体', label: '系统字体' },
];

export function fullScreen(on) {
  if (on) document.documentElement.requestFullscreen?.().catch(noop);
  else document.exitFullscreen?.().catch(noop);
}

function preview({ route, index, time }) {
  const frame = pages[route][index];
  return {
    previewImage: artUrl(frame.image), saveTime: time,
    nowStageState: { showName: frame.name || '', showText: frame.body || '选择' },
  };
}

function Confirm({ save, cancel }) {
  const negative = useRef(null);
  useEffect(() => negative.current.focus(), []);
  const button = (text, run, ref) => h('button', { className: 'GlobalDialog_button', onClick: run, ref },
    h('span', { className: 'GlobalDialog_button_text' }, text));
  return h('div', { className: 'GlobalDialog_main', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': '覆盖存档' },
    h('div', { className: 'GlobalDialog_container' },
      h('div', { className: 'GlobalDialog_title' }, '覆盖这一格的存档？'),
      h('div', { className: 'GlobalDialog_buttonList' }, button('覆盖', save), button('取消', cancel, negative))));
}

function History({ point, close, go }) {
  const scroll = useRef(null);
  useEffect(() => { scroll.current.scrollTop = scroll.current.scrollHeight; }, []);
  return h('section', { className: 'rewind' },
    h('header', null, '回想　·　点一句回到当时', h('button', { onClick: close }, '返回')),
    h('div', { ref: scroll }, pages[point.route].slice(0, point.index + 1).map((f, index) =>
      f.type === 'line' && h('button', { key: index, onClick: () => go({ route: point.route, index }) },
        f.name && h('strong', null, f.name), f.body))));
}

export function Panels({ menu, open, go, point, data, update }) {
  const [confirm, setConfirm] = useState(null);
  const [full, setFull] = useState(!!document.fullscreenElement);
  const close = () => open(null);
  useEffect(() => {
    const resize = () => setFull(!!document.fullscreenElement);
    const back = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (confirm) setConfirm(null);
        else close();
      }
    };
    document.addEventListener('fullscreenchange', resize);
    window.addEventListener('keydown', back);
    return () => {
      document.removeEventListener('fullscreenchange', resize);
      window.removeEventListener('keydown', back);
    };
  }, [confirm]);
  if (menu === 'history') return h(History, { point, close, go });

  const save = id => {
    const slot = { ...point, time: new Date().toLocaleString('zh-CN', { hour12: false }) };
    update({ slSlot: id, slots: { ...data.slots, [id]: slot } });
    setConfirm(null);
  };
  const handleSlot = id => {
    const slot = data.slots[id];
    if (menu === 'load') {
      if (slot) go({ route: slot.route, index: slot.index });
    } else if (slot) setConfirm(id);
    else save(id);
  };
  const page = menu === 'options' ? h(Preferences, {
    visible: true, portable: true, playSe, optionData: data.options, fontOptions: fonts,
    isFullscreenSupported: !!document.fullscreenEnabled, isFullscreen: full, onToggleFullscreen: fullScreen,
    onChangeOption: (key, value) => update({ options: { ...data.options, [key]: value } }),
    onResetOptions: () => update({ options: defaults }),
  }) : h(menu === 'load' ? Load : Save, {
    visible: true, playSe, slPage: 1, slSlot: data.slSlot,
    savesByIndex: Object.fromEntries(Object.entries(data.slots).map(([id, slot]) => [id, preview(slot)])),
    onLoadRange: noop, onSelectPage: (_, first) => update({ slSlot: first }), onSlotAction: handleSlot,
  });
  return h(Fragment, null,
    h('div', { inert: !!confirm }, page,
      h('nav', { className: 'MenuPanel_main' },
        ...[['save', '存档'], ['load', '读档'], ['options', '设置'], [null, '返回']].map(([type, text]) =>
          h('button', { key: text, disabled: type === 'save' && !point,
            className: 'MenuPanel_button' + (menu === type ? ' active' : ''),
            onClick: () => open(type) }, h('span', { className: 'MenuPanel_button_text' }, text))))),
    confirm && h(Confirm, { save: () => save(confirm), cancel: () => setConfirm(null) }));
}
