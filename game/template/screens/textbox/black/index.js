import {
  lineMood, triggerCue,
  getStageState, subscribeStageState,
  isStageSynced, syncAudioAndStageForTarget,
} from '../../../cues.js';
import {
  observeLineForLedger, getLedgerState, subscribeLedger,
} from '../../../ledger.js';
import { speakerTone } from '../../../speakers.js';
import { StageProp } from './stageProp.js';
import { useBreathing, slowDelay } from './breathing.js';

const __WEBGAL_SDK__ = globalThis.__WEBGAL_UI_SDK__;
if (!__WEBGAL_SDK__) {
  throw new Error('WebGAL UI SDK is not initialized.');
}
const { jsx: _jsx, Fragment: _Fragment, jsxs: _jsxs } = __WEBGAL_SDK__.jsxRuntime;
const { useMemo, useEffect, useState } = __WEBGAL_SDK__.react;

const installGlobalUiSdk = () => __WEBGAL_SDK__;
function getUiSdk() {
  return (typeof window !== 'undefined' ? window.__WEBGAL_UI_SDK__ : undefined) ?? installGlobalUiSdk();
}

function joinRichTextSegments(sdk, segments, lineLimit) {
  let merged = [];
  let prefixNodeCount = 0;
  for (const seg of segments) {
    const lines = sdk.parseRichTextLines(seg, { replaceSpaceWithNbsp: true });
    prefixNodeCount = (lineLimit !== undefined ? merged.slice(0, lineLimit) : merged).flat().length;
    if (merged.length === 0) {
      merged = lines;
      continue;
    }
    const [firstLine = [], ...restLines] = lines;
    const joinedLast = [...merged[merged.length - 1], ...firstLine];
    merged = [...merged.slice(0, -1), joinedLast, ...restLines];
  }
  return {
    lines: lineLimit !== undefined ? merged.slice(0, lineLimit) : merged,
    prefixNodeCount,
  };
}

const TEXTBOX_BLACK_PARTS = [
  { id: 'background', name: '文本框底图', selector: '.TextBox_Background', kind: 'container', allowLayoutEdit: true },
  { id: 'main', name: '文本框容器', selector: '.TextBox_main', kind: 'container', allowLayoutEdit: true },
  { id: 'miniAvatar', name: '小头像容器', selector: '.TextBox_miniAvatarContainer', kind: 'container', allowLayoutEdit: true },
  { id: 'nameBackground', name: '角色名背景', selector: '.TextBox_ShowName_Background', kind: 'container', allowLayoutEdit: true },
  { id: 'showName', name: '角色名文本', selector: '.TextBox_showName', kind: 'text', allowLayoutEdit: true },
  { id: 'text', name: '对话正文', selector: '.TextBox_text', kind: 'text', allowLayoutEdit: false },
];

const TEXTBOX_BLACK_DEFAULT_CSS = '';

// 预生成固定粒子分布，避免每次重渲染抖动
const SNOW_FLAKES = Array.from({ length: 34 }, (_, i) => ({
  key: i,
  left: `${(i * 67 + 11) % 108}%`,
  size: 4 + (i * 5 % 7),
  dur: `${7.5 + (i * 13 % 11)}s`,
  delay: `-${(i * 2.37).toFixed(2)}s`,
  opacity: (0.28 + (i % 5) * 0.11).toFixed(2),
}));

const EMBER_MOTES = Array.from({ length: 18 }, (_, i) => ({
  key: i,
  left: `${8 + (i * 53) % 84}%`,
  size: 4 + (i * 3 % 5),
  dur: `${8 + (i * 7 % 9)}s`,
  delay: `-${(i * 3.1).toFixed(2)}s`,
}));

const RAIN_DROPS = Array.from({ length: 36 }, (_, i) => ({
  key: i,
  left: `${(i * 47 + 5) % 108}%`,
  len: 48 + (i * 19 % 52),
  dur: `${0.78 + (i * 13 % 9) * 0.06}s`,
  delay: `-${(i * 0.37).toFixed(2)}s`,
  opacity: (0.20 + (i % 4) * 0.09).toFixed(2),
}));

// 文字框高度固定。长句在大字号下会顶出框外，这时只把这一句缩到放得下。
function fitSize(wanted, length, limit) {
  let size = wanted;
  while (size > 44 && Math.ceil(length * size * 1.09 / 2192 + .1) * size * 1.58 > limit) size -= 1;
  return size;
}

export function TextBoxBlack(props) {
  const sdk = getUiSdk();
  const { rootProps } = sdk.useScreenParts('textbox', TEXTBOX_BLACK_PARTS, TEXTBOX_BLACK_DEFAULT_CSS);
  const { lines: textLines, prefixNodeCount } = useMemo(
    () => joinRichTextSegments(sdk, props.dialogSegments, props.lineLimit),
    [sdk, props.dialogSegments, props.lineLimit]
  );
  const nameLines = useMemo(
    () => (props.isHasName ? sdk.parseRichTextLines(props.showName, { lineLimit: props.lineLimit }) : []),
    [sdk, props.isHasName, props.showName, props.lineLimit]
  );

  const [stage, setStage] = useState(getStageState);
  const [ledger, setLedger] = useState(getLedgerState);
  const [stamp, setStamp] = useState(null);

  useEffect(() => {
    setStage(getStageState());
    return subscribeStageState(setStage);
  }, []);
  useEffect(() => {
    setLedger(getLedgerState());
    return subscribeLedger(setLedger);
  }, []);

  useEffect(() => {
    if (!stage.chapter) return;
    setStamp(stage.chapter);
    const t = setTimeout(() => setStamp(prev => (prev?.seq === stage.chapter?.seq ? null : prev)), 3200);
    return () => clearTimeout(t);
  }, [stage.chapter?.seq]);

  const hasContent = props.dialogSegments.some((s) => s !== '') || props.showName !== '';
  const rawText = props.dialogSegments.join('');

  useEffect(() => {
    if (props.visible && !props.isPreview && rawText) {
      if (!isStageSynced()) {
        const synced = syncAudioAndStageForTarget({ text: rawText });
        if (!synced) triggerCue(rawText);
      } else {
        triggerCue(rawText);
      }
      observeLineForLedger(rawText);
    }
  }, [props.visible, props.isPreview, props.currentDialogKey, rawText]);

  const { detail, shake, slow, freeze, spotlight } = lineMood(rawText, stage.chapterId);
  const { textRef, settled } = useBreathing(props, rawText, slow);

  if (!props.visible || (!hasContent && !props.isPreview)) return null;

  const room = (detail ? 240 : 318) - (props.isHasName ? 58 : 0);
  const fontPx = `${fitSize((props.fontSizePercent / 100) * 25.6, rawText.length, room)}px`;
  const miniAvatarOffClass = props.miniAvatarUrl === '' ? ' TextBox_main_miniavatarOff' : '';
  const nameNode = sdk.renderRichTextLines(nameLines, {
    isSettled: true,
    dialogKey: `${props.currentDialogKey}-name`,
  });
  const tone = speakerTone(props.showName);
  const showSnow = stage.fx === 'snow' || stage.fx === 'blizzard' || stage.fx === 'rift';
  const showEmbers = stage.fx === 'embers' || stage.fx === 'rift' || stage.fx === 'warm';
  const showRain = stage.fx === 'rain';
  const era = stage.era || 'present';
  const cam = stage.camera || 'drift';
  const prop = stage.prop;

  return _jsx('div', {
    ...rootProps,
    children: _jsxs('div', {
      className: 'TextBox_Container',
      'data-detail': detail,
      'data-shake': shake,
      'data-slow': slow,
      'data-freeze': freeze,
      'data-speaker': tone,
      'data-era': era,
      'data-fx': stage.fx,
      'data-cam': cam,
      'data-shot': stage.shot || 'wide',
      'data-spotlight': spotlight && !props.isPreview,
      style: { fontFamily: props.fontFamily },
      children: [
        // 轻量正文动态氛围层（雪花/春雨/暖尘/回忆旧纸暗角/分情绪镜头光影）
        !props.isPreview && _jsxs('div', {
          className: `stageFx stageFx_${stage.fx} stageVig_${stage.vignette} stageEra_${era} stageCam_${cam}`,
          'aria-hidden': true,
          children: [
            _jsx('div', { className: 'stageVignette' }),
            era !== 'present' && _jsx('div', { className: 'stageEraTint' }),
            cam === 'warmBloom' && _jsx('div', { className: 'stageWarmBloom' }),
            showEmbers && _jsx('div', { className: 'stageWarmGlow' }),
            stage.light && _jsx('div', { className: `stageLight stageLight_${stage.light}` }, stage.light),
            showSnow && _jsx('div', {
              className: `stageSnow${stage.fx === 'blizzard' ? ' blizzard' : ''}`,
              children: SNOW_FLAKES.map(f => _jsx('i', {
                style: {
                  left: f.left,
                  width: `${f.size}px`,
                  animationDuration: stage.fx === 'blizzard' ? `${(parseFloat(f.dur) * 0.55).toFixed(1)}s` : f.dur,
                  animationDelay: f.delay,
                  '--flake-op': f.opacity,
                },
              }, f.key)),
            }),
            showRain && _jsx('div', {
              className: 'stageRain',
              children: RAIN_DROPS.map(d => _jsx('i', {
                style: {
                  left: d.left,
                  height: `${d.len}px`,
                  animationDuration: d.dur,
                  animationDelay: d.delay,
                  '--drop-op': d.opacity,
                },
              }, d.key)),
            }),
            showEmbers && _jsx('div', {
              className: 'stageEmbers',
              children: EMBER_MOTES.map(m => _jsx('i', {
                style: {
                  left: m.left,
                  width: `${m.size}px`,
                  animationDuration: m.dur,
                  animationDelay: m.delay,
                },
              }, m.key)),
            }),
          ],
        }),

        // 纸墨器物特写：点它可以举起、翻面、拿近，点别处照常往下读
        !props.isPreview && prop && _jsx(StageProp, { prop, dialogKey: props.currentDialogKey, canFlip: stage.chapterId === 'ce1' }, prop.type),

        // 左上角「时辰 · 地点」章回浮印（不挡阅读，3.2秒淡出）
        !props.isPreview && stamp && _jsxs('aside', {
          className: 'chapterStamp',
          'aria-hidden': true,
          children: [
            _jsx('span', { className: 'stampSeal', children: stamp.time }),
            _jsx('i', { className: 'stampRule' }),
            _jsx('strong', { className: 'stampPlace', children: stamp.place }),
          ],
        }, stamp.seq),

        // 右上角「灯簿新录」朱笔轻提示
        !props.isPreview && ledger.toast && _jsxs('aside', {
          className: 'ledgerToast',
          role: 'status',
          'aria-live': 'polite',
          children: [
            _jsx('i', { className: 'toastDot', 'aria-hidden': true }),
            _jsx('span', { className: 'toastKind', children: '灯簿新录' }),
            _jsx('strong', { className: 'toastTitle', children: ledger.toast.title }),
          ],
        }, ledger.toast.id),

        // 暗墨宣纸卷轴对话框底板
        _jsxs('div', {
          className: `TextBox_Background${miniAvatarOffClass}`,
          style: { opacity: Math.max(0.28, props.textboxOpacity / 100) },
          children: [
            _jsx('i', { className: 'scrollCorner tl', 'aria-hidden': true }),
            _jsx('i', { className: 'scrollCorner tr', 'aria-hidden': true }),
            _jsx('i', { className: 'scrollCorner bl', 'aria-hidden': true }),
            _jsx('i', { className: 'scrollCorner br', 'aria-hidden': true }),
          ],
        }),

        // 卷轴文字区
        _jsxs('div', {
          className: `TextBox_main${miniAvatarOffClass}`,
          children: [
            _jsx('div', {
              className: 'TextBox_miniAvatarContainer',
              children: props.miniAvatarUrl !== '' && _jsx('img', {
                className: 'TextBox_miniAvatarImg',
                alt: 'miniAvatar',
                src: props.miniAvatarUrl,
              }),
            }),
            props.isHasName && _jsxs(_Fragment, {
              children: [
                _jsx('div', {
                  className: 'TextBox_ShowName_Background',
                  style: { opacity: props.textboxOpacity / 100 },
                  children: _jsx('span', { style: { opacity: 0 }, children: nameNode }),
                }),
                _jsxs('div', {
                  className: `TextBox_showName speaker_${tone}`,
                  children: [
                    _jsx('i', { className: 'nameSeal', 'aria-hidden': true }),
                    nameNode,
                  ],
                }),
              ],
            }),
            _jsx('div', {
              ref: textRef,
              className: `TextBox_text${props.isRead ? ' TextBox_text_read' : ''}`,
              style: { '--reading-size': fontPx },
              children: sdk.renderRichTextLines(textLines, {
                isSettled: settled,
                charDelayMs: slow ? slowDelay(props.textDelayMs) : props.textDelayMs,
                charDurationMs: props.textDurationMs,
                revealEndMs: props.textRevealEndMs,
                prefixNodeCount,
                dialogKey: props.currentDialogKey,
                settledClassName: 'TextBox_textElement_Settled',
                animateClassName: 'TextBox_textElement_start',
              }),
            }),
            // 续读微弱灯火提示光标
            _jsx('i', { className: 'lanternCursor', 'aria-hidden': true }),
          ],
        }),
      ],
    }),
  });
}

export const TEXTBOX_BLACK_VARIANT = {
  screen: 'textbox',
  variantId: 'black',
  name: '灯阁书卷 (Watch Scroll)',
  component: TextBoxBlack,
  parts: TEXTBOX_BLACK_PARTS,
  defaultCssText: TEXTBOX_BLACK_DEFAULT_CSS,
};

export { TEXTBOX_BLACK_PARTS as parts, TEXTBOX_BLACK_DEFAULT_CSS as defaultCssText, TextBoxBlack as Screen };
export default TextBoxBlack;
