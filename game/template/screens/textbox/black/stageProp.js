// 五件纸墨器物的特写：字条、竹签、药封可以拿近细看，图可以举向日头，旧纸可以翻面。
import { playPageFlip } from '../../../cues.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect, useRef } = sdk.react;

const fold = [h('i', { className: 'noteFold noteFoldH', key: 'h' }), h('i', { className: 'noteFold noteFoldV', key: 'v' })];

const BODY = {
  note: prop => [
    ...fold,
    h('div', { className: 'noteHead', key: 'head' }, '灯肚里的纸卷'),
    prop.lines.length === 0
      ? h('p', { className: 'noteBlank', key: 'blank' }, '（折痕深深，墨迹一行比一行歪）')
      : h('div', { className: 'noteLines', key: 'lines' }, prop.lines.map((line, i) => h('p', {
        className: prop.emphasizeLast && i === prop.lines.length - 1 ? 'noteLine noteLineFinal' : 'noteLine',
        key: `${i}-${line}`,
      }, line))),
  ],
  map: () => [
    h('div', { className: 'mapSunGlow', key: 'glow' }),
    h('span', { className: 'mapCaption', key: 'caption' }, '逆光透纸 · 红泥坡图'),
    h('div', { className: 'mapWordStage', key: 'words' },
      h('span', { className: 'mapWordTop' }, '许照'), h('span', { className: 'mapWordUnder' }, '周莹')),
  ],
  slip: prop => [
    h('i', { className: 'slipNotch', key: 'notch' }),
    h('span', { className: 'slipCaption', key: 'caption' }, '三十年前旧灯簿 · 竹签'),
    h('p', { className: 'slipText', key: 'text' }, prop.stage === 'found' ? '（一根泛黄旧竹签，墨迹微瘦）' : '朔月子时，寒潮将起。'),
    prop.stage === 'hook' && h('small', { className: 'slipStrokeNote', key: 'hook' }, '收笔带小钩'),
  ],
  seal: prop => [
    prop.mode === 'burnt' && h('i', { className: 'sealBurnEdge', key: 'burn' }),
    h('div', { className: 'sealHead', key: 'head' }, prop.mode === 'burnt' ? '火盆残纸 · 药封' : '药柜小签'),
    prop.lines.length === 0
      ? h('p', { className: 'sealBlank', key: 'blank' }, '（纸边已焦黑卷起，余字尚可辨）')
      : h('div', { className: 'sealLines', key: 'lines' }, prop.lines.map((line, i) => h('p', {
        className: i === 1 ? 'sealLine sealLineDate' : 'sealLine', key: `${i}-${line}`,
      }, line))),
  ],
  paper: () => h('div', { className: 'paperCard' },
    h('div', { className: 'paperFace paperFront' }, ...fold,
      h('span', { className: 'paperSideLabel' }, '四折旧纸 · 正面'),
      h('p', { className: 'paperHandwritingFront' }, '第七盏，暗半寸，添油二滴，复明。')),
    h('div', { className: 'paperFace paperBack' }, ...fold,
      h('span', { className: 'paperSideLabel' }, '四折旧纸 · 背面'),
      h('p', { className: 'paperHandwritingBack' }, '小安写的。留着。'))),
};

const NAME = { note: '灯肚里的纸卷', map: '红泥坡图', slip: '旧竹签', seal: '药封', paper: '四折旧纸' };

export function StageProp({ prop, dialogKey, canFlip }) {
  const { type } = prop;
  const [on, setOn] = useState(false);
  const root = useRef(null);
  const zooms = type === 'note' || type === 'slip' || type === 'seal';
  const still = type === 'paper' && !canFlip; // 坡上那次她只递过来正面，背面留到桥上再看

  // 拿近看的，翻到下一句就放回去；翻过的纸，等正文自己翻面时对齐。
  useEffect(() => { if (zooms) setOn(false); }, [dialogKey]);
  useEffect(() => { if (type === 'paper') setOn(false); }, [prop.side]);

  // 拿近以后点外侧，先放回去，这一下不往下读。
  useEffect(() => {
    if (!zooms || !on) return;
    const onClick = event => {
      if (root.current?.contains(event.target)) return;
      setOn(false);
      if (event.target.closest?.('button')) return;
      event.stopPropagation();
      event.preventDefault();
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, [on]);

  const side = type === 'paper' && on ? (prop.side === 'front' ? 'back' : 'front') : prop.side;
  const reveal = type === 'map' && on ? 'zhou' : prop.reveal;
  const shape = {
    note: 'stagePropNote',
    map: `stagePropMap stagePropMap_${reveal}`,
    slip: `stagePropSlip stagePropSlip_${prop.stage}`,
    seal: `stagePropSeal stagePropSeal_${prop.mode}`,
    paper: `stagePropPaper stagePropPaper_${side}`,
  }[type];
  const hint = still ? '' : type === 'map' ? (on ? '放下来' : '举向日头') : type === 'paper' ? '翻面' : (on ? '放回去' : '拿近细看');
  const toggle = event => {
    event.stopPropagation();
    event.nativeEvent?.stopPropagation?.();
    if (still) return;
    playPageFlip();
    setOn(v => !v);
  };

  return h('div', {
    ref: root,
    className: `stageProp${zooms && on ? ' stagePropZoomed' : ''}${still ? ' stagePropStill' : ''}`,
    'data-prop': type,
    'data-on': on,
    'data-reveal': reveal,
    'data-side': side,
    role: still ? undefined : 'button',
    'aria-label': still ? undefined : `${NAME[type]}：${hint}`,
    // 不让它抢走键盘焦点，空格和回车仍然是往下读
    onMouseDown: event => event.preventDefault(),
    onClick: still ? undefined : toggle,
  }, h('aside', { className: `propSheet ${shape}` }, BODY[type](prop)),
  hint && h('span', { className: 'propHint' }, hint));
}
