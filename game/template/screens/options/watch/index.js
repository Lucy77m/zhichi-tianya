import {
  isSoundEnabled, setSoundEnabled,
  getBgmVolume, setBgmVolume,
  getAmbVolume, setAmbVolume,
  getSfxVolume, setSfxVolume,
  playUiClick,
  previewAudioTrack,
  stopAudioPreview,
  subscribeSound,
} from '../../../cues.js';
import { downloadFullBackup, parseBackup, restoreBackup } from '../../../fullBackup.js';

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
  const fullFile = useRef(null);
  const [pending, setPending] = useState(null); // 已验过、等玩家点头的完整备份
  const [note, setNote] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.zctyFx = isFxEnabled() ? 'on' : 'off';
  }, []);

  useEffect(() => subscribeSound(setSoundOn), []);

  useEffect(() => {
    setReady(false);
    setPending(null);
    setNote('');
    if (!visible) {
      stopAudioPreview();
      return;
    }
    const timer = setTimeout(() => setReady(true), 240);
    return () => {
      clearTimeout(timer);
      stopAudioPreview();
    };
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

  const audioSlider = (label, kind, val, onSet) => option(label, h('label', { className: 'audioSliderRow' },
    h('input', {
      type: 'range', min: 0, max: 100, step: 1, disabled: !ready || !soundOn, 'aria-label': label, value: val,
      style: { '--filled': val + '%' },
      onInput: e => onSet(Number(e.target.value)),
      onChange: e => onSet(Number(e.target.value)),
      onPointerUp: () => { if (ready && soundOn) previewAudioTrack(kind); },
      onKeyUp: e => {
        if (ready && soundOn && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
          previewAudioTrack(kind);
        }
      },
    }),
    h('output', null, soundOn ? val : '静'),
    h('button', {
      type: 'button',
      className: 'audioPreviewBtn',
      disabled: !ready || !soundOn || val <= 0,
      'data-preview-track': kind,
      'aria-label': '试听' + label,
      onClick: () => previewAudioTrack(kind),
    }, '试听')));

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
        button('开启', () => setSoundEnabled(true), { 'aria-pressed': soundOn }),
        button('静音', () => setSoundEnabled(false), { 'aria-pressed': !soundOn }),
      )),
      option('动态氛围（落雪与灯光）', actions(
        button('开启', () => { setFxOn(true); setFxEnabled(true); }, { 'aria-pressed': fxOn }),
        button('关闭', () => { setFxOn(false); setFxEnabled(false); }, { 'aria-pressed': !fxOn }),
      )),
      audioSlider('古琴配乐音量', 'bgm', bgmV, v => { setBgmV(v); setBgmVolume(v); }),
      audioSlider('风雪环境音量', 'amb', ambV, v => { setAmbV(v); setAmbVolume(v); }),
      audioSlider('拟音与按键音量', 'sfx', sfxV, v => { setSfxV(v); setSfxVolume(v); }),
      slider('autoSpeed', '自动播放速度'),
      option('快进范围', pick('skipAll', [[false, '已读'], [true, '全部']])),
      props.isFullscreenSupported && option('全屏',
        actions(button(props.isFullscreen ? '退出全屏' : '进入全屏', () => props.onToggleFullscreen(!props.isFullscreen)))),
      option('默认设置', actions(button('还原默认设置', () => {
        setSoundEnabled(true);
        setBgmV(72); setBgmVolume(72);
        setAmbV(75); setAmbVolume(75);
        setSfxV(85); setSfxVolume(85);
        setFxOn(true); setFxEnabled(true);
        props.onResetOptions();
      }))));
  } else {
    content = grouped(
      option('完整备份（含五灯与灯簿）', actions(
        button('导出完整备份', () => {
          setPending(null);
          downloadFullBackup().then(() => setNote('备份文件已经交给浏览器，请留意下载。'), () => setNote('没有导出来。可以先用「导出」存一份存档。'));
        }),
        button('导入完整备份', () => { setNote(''); fullFile.current?.click(); }))),
      option('只备份存档与设置', actions(button('导出', props.onExportSaves), button('导入', () => file.current?.click()))),
      option('清除', actions(button('清除所有存档', props.onResetSaves), button('重置游戏数据', props.onResetAll))),
      h('input', {
        type: 'file', hidden: true, key: 'file', ref: file, accept: '.json',
        onChange: event => {
          const data = event.target.files?.[0];
          if (data) props.onImportSaves(data);
          event.target.value = '';
        },
      }),
      h('input', {
        type: 'file', hidden: true, key: 'fullFile', ref: fullFile, accept: '.json',
        onChange: event => {
          const picked = event.target.files?.[0];
          event.target.value = '';
          if (!picked) return;
          picked.text().then(text => { setPending(parseBackup(text)); setNote(''); },
          ).catch(() => { setPending(null); setNote('这个文件认不出来，本机的进度没有动。'); });
        },
      }),
      h('div', { className: 'savedData', key: 'notes' },
        pending
          ? h('div', { className: 'backupConfirm', role: 'alertdialog', 'aria-label': '确认导入完整备份' },
              h('p', null, `备份里有 ${pending.count} 份存档${pending.full ? '，还有灯簿和点亮过的灯' : '。这是旧版文件，没有灯簿和灯'}。导入后，本机现有的存档会被换掉，点亮过的灯会留着。`),
              actions(
                button('确认导入', () => {
                  restoreBackup(pending).catch(() => { setPending(null); setNote('没有导进去，本机的存档没有动。'); });
                }),
                button('先不导', () => setPending(null))))
          : h('p', { 'aria-live': 'polite' }, note || '进度保存在当前浏览器。更换设备前，请先导出完整备份。'),
        h('p', null, '「只备份存档与设置」不带灯簿、回望和五盏灯。'),
        h('small', null, '咫尺天涯　·　水墨书卷版　　 WebGAL ', props.version)));
  }
  return h('div', rootProps, h('section', { className: 'preferences watchPane' },
    h('header', null, h('h2', null, '设置'),
      h('nav', { 'aria-label': '设置分类' }, ...tabs.map((label, i) => button(label, () => show(i), {
        'aria-current': tab === i ? 'page' : undefined,
      })))),
    content,
    h('p', { className: 'optionsKeyHint' }, '桌面键位：L / B 灯簿　·　M 静音　·　1～4 选灯签　·　Enter 亮证推进　·　Esc 合卷')));
}
