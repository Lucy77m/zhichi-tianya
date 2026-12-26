import { isSoundEnabled, setSoundEnabled } from '../../../cues.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useRef, useEffect } = sdk.react;
export const parts = [];

function option(label, control, key = label) {
  return h('div', { className: 'setting', key }, h('span', null, label), control);
}

export default function Preferences(props) {
  const tabs = props.portable ? ['阅读', '播放'] : ['阅读', '播放', '存档管理'];
  const { rootProps } = sdk.useScreenParts('options', parts, '');
  const { visible, optionData: values, fontOptions, onChangeOption: change, playSe } = props;
  const [tab, show] = useState(0);
  const [ambient, setAmbient] = useState(isSoundEnabled);
  const toggleAmbient = on => { setAmbient(on); setSoundEnabled(on); };
  const file = useRef(null);
  // 4.7.1 打开设置后延迟 100 ms 从本地读回进度，避免第一次按键被旧数据覆盖。
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!visible) return;
    const timer = setTimeout(() => setReady(true), 240);
    return () => clearTimeout(timer);
  }, [visible]);
  if (!visible) return null;
  const button = (text, run, extra = {}) => h('button', {
    key: text, type: 'button', disabled: !ready, onClick: () => { playSe.click(); run(); }, ...extra,
  }, text);
  const pick = (name, choices, selected = values[name]) => h('div', { className: 'choices' },
    ...choices.map(([key, label]) => button(label, () => change(name, key), { 'aria-pressed': selected === key })));
  const slider = (key, label) => option(label, h('label', null,
    h('input', {
      type: 'range', min: 0, max: 100, step: 1, disabled: !ready, 'aria-label': label, value: values[key],
      style: { '--filled': values[key] + '%' },
      [props.portable ? 'onInput' : 'onChange']: e => change(key, Number(e.target.value)),
    }), h('output', null, values[key])));
  // 正文宋体和引擎内置的宋体在本版复用同一份字库。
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
      slider('textboxOpacity', '底色浓度'),
      h('div', { className: 'readingTest', key: 'sample' },
        h('div', { style: { opacity: values.textboxOpacity / 100 } }),
        h('p', { style: { fontFamily: font?.family, '--reading-size': [39.68, 52.48, 58.88][values.textSize] + 'px' } },
          '我正往灯里添油，背后暗了一块。')));
  } else if (tab === 1) {
    content = grouped(
      slider('autoSpeed', '自动播放速度'),
      option('快进范围', pick('skipAll', [[false, '已读'], [true, '全部']])),
      option('环境音效', actions(
        button('开启', () => toggleAmbient(true), { 'aria-pressed': ambient }),
        button('静音', () => toggleAmbient(false), { 'aria-pressed': !ambient }),
      )),
      !props.portable && slider('volumeMain', '总音量'),
      !props.portable && slider('uiSeVolume', '按键音量'),
      props.isFullscreenSupported && option('全屏',
        actions(button(props.isFullscreen ? '退出全屏' : '进入全屏', () => props.onToggleFullscreen(!props.isFullscreen)))),
      option('设置', actions(button('还原默认设置', props.onResetOptions))));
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
        h('p', null, '回望和画卷只保留在本机，不随存档导出。'),
        h('small', null, '咫尺天涯　·　完整版　　 WebGAL ', props.version)));
  }
  return h('div', rootProps, h('section', { className: 'preferences watchPane' },
    h('header', null, h('h2', null, '设置'),
      h('nav', { 'aria-label': '设置分类' }, ...tabs.map((label, i) => button(label, () => show(i), {
        'aria-current': tab === i ? 'page' : undefined,
      })))), content));
}
