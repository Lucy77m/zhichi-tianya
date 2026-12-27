import {
  isSoundEnabled, setSoundEnabled,
  getBgmVolume, setBgmVolume,
  getAmbVolume, setAmbVolume,
  getSfxVolume, setSfxVolume,
  playUiClick,
} from '../../../cues.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useRef, useEffect } = sdk.react;
export const parts = [];

const FX_KEY = 'zcty2026:fx:v1';
export function isFxEnabled() {
  try { return localStorage.getItem(FX_KEY) !== '0'; }
  catch { return true; }
}
function setFxEnabled(on) {
  try { localStorage.setItem(FX_KEY, on ? '1' : '0'); } catch {}
  document.documentElement.dataset.zctyFx = on ? 'on' : 'off';
}

function option(label, control, key = label) {
  return h('div', { className: 'setting', key }, h('span', null, label), control);
}

export default function Preferences(props) {
  const tabs = props.portable ? ['阅读', '视听'] : ['阅读', '视听', '存档管理'];
  const { rootProps } = sdk.useScreenParts('options', parts, '');
  const { visible, optionData: values, fontOptions, onChangeOption: change, playSe } = props;
  const [tab, show] = useState(0);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [bgmV, setBgmV] = useState(getBgmVolume);
  const [ambV, setAmbV] = useState(getAmbVolume);
  const [sfxV, setSfxV] = useState(getSfxVolume);
  const [fxOn, setFxOn] = useState(isFxEnabled);
  const file = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.zctyFx = isFxEnabled() ? 'on' : 'off';
  }, []);

  useEffect(() => {
    setReady(false);
    if (!visible) return;
    const timer = setTimeout(() => setReady(true), 240);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  const clickFx = () => { playUiClick(); playSe.click(); };
  const button = (text, run, extra = {}) => h('button', {
    key: text, type: 'button', disabled: !ready, onClick: () => { clickFx(); run(); }, ...extra,
  }, text);

  const pick = (name, choices, selected = values[name]) => h('div', { className: 'choices' },
    ...choices.map(([key, label]) => button(label, () => change(name, key), { 'aria-pressed': selected === key })));

  const slider = (key, label) => option(label, h('label', null,
    h('input', {
      type: 'range', min: 0, max: 100, step: 1, disabled: !ready, 'aria-label': label, value: values[key],
      style: { '--filled': values[key] + '%' },
      [props.portable ? 'onInput' : 'onChange']: e => change(key, Number(e.target.value)),
    }), h('output', null, values[key])));

  const audioSlider = (label, val, onSet) => option(label, h('label', null,
    h('input', {
      type: 'range', min: 0, max: 100, step: 1, disabled: !ready || !soundOn, 'aria-label': label, value: val,
      style: { '--filled': val + '%' },
      onInput: e => onSet(Number(e.target.value)),
      onChange: e => onSet(Number(e.target.value)),
    }), h('output', null, soundOn ? val : '静')));

  const fonts = fontOptions.flatMap((font, i) => {
    if (font.family.includes('思源宋体')) return [];
    return [[i, font.label || (font.family.includes('资源圆体') ? '圆体' : '系统字体')]];
  });
  const font = fontOptions[values.textboxFont] || fontOptions[0];
  const fontIndex = fonts.find(([i]) => i === values.textboxFont)?.[0] ?? 0;
  const grouped = (...items) => h('div', { className: 'settingsGrid' }, ...items);
  const actions = (...items) => h('div', { className: 'choices' }, ...items);

  let content;
  if (tab === 0) {
    content = grouped(
      option('字号', pick('textSize', [[0, '小'], [1, '标准'], [2, '大']])),
      slider('textSpeed', '文字速度'),
      option('字体', pick('textboxFont', fonts, fontIndex)),
      slider('textboxOpacity', '卷轴浓度'),
      h('div', { className: 'readingTest', key: 'sample' },
        h('div', { style: { opacity: values.textboxOpacity / 100 } }),
        h('p', { style: { fontFamily: font?.family, '--reading-size': [39.68, 52.48, 58.88][values.textSize] + 'px' } },
          '我正往灯里添油，背后暗了一块。')));
  } else if (tab === 1) {
    content = grouped(
      option('声音总开关', actions(
        button('开启', () => { setSoundOn(true); setSoundEnabled(true); }, { 'aria-pressed': soundOn }),
        button('静音', () => { setSoundOn(false); setSoundEnabled(false); }, { 'aria-pressed': !soundOn }),
      )),
      option('动态氛围（落雪与灯光）', actions(
        button('开启', () => { setFxOn(true); setFxEnabled(true); }, { 'aria-pressed': fxOn }),
        button('关闭', () => { setFxOn(false); setFxEnabled(false); }, { 'aria-pressed': !fxOn }),
      )),
      audioSlider('古琴配乐音量', bgmV, v => { setBgmV(v); setBgmVolume(v); }),
      audioSlider('风雪环境音量', ambV, v => { setAmbV(v); setAmbVolume(v); }),
      audioSlider('拟音与按键音量', sfxV, v => { setSfxV(v); setSfxVolume(v); }),
      slider('autoSpeed', '自动播放速度'),
      option('快进范围', pick('skipAll', [[false, '已读'], [true, '全部']])),
      props.isFullscreenSupported && option('全屏',
        actions(button(props.isFullscreen ? '退出全屏' : '进入全屏', () => props.onToggleFullscreen(!props.isFullscreen)))),
      option('默认设置', actions(button('还原默认设置', () => {
        setSoundOn(true); setSoundEnabled(true);
        setBgmV(72); setBgmVolume(72);
        setAmbV(75); setAmbVolume(75);
        setSfxV(85); setSfxVolume(85);
        setFxOn(true); setFxEnabled(true);
        props.onResetOptions();
      }))));
  } else {
    content = grouped(
      option('备份存档与设置', actions(button('导出', props.onExportSaves), button('导入', () => file.current?.click()))),
      option('清除', actions(button('清除所有存档', props.onResetSaves), button('重置游戏数据', props.onResetAll))),
      h('input', {
        type: 'file', hidden: true, key: 'file', ref: file, accept: '.json',
        onChange: event => {
          const data = event.target.files?.[0];
          if (data) props.onImportSaves(data);
          event.target.value = '';
        },
      }),
      h('div', { className: 'savedData', key: 'notes' },
        h('p', null, '进度保存在当前浏览器。更换设备前请先导出存档。'),
        h('p', null, '回望、画卷与随身灯簿保留在本机浏览器中。'),
        h('small', null, '咫尺天涯　·　水墨书卷版　　 WebGAL ', props.version)));
  }
  return h('div', rootProps, h('section', { className: 'preferences watchPane' },
    h('header', null, h('h2', null, '设置'),
      h('nav', { 'aria-label': '设置分类' }, ...tabs.map((label, i) => button(label, () => show(i), {
        'aria-current': tab === i ? 'page' : undefined,
      })))), content));
}
