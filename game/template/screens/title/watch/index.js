import { About } from '../../../about.js';
import { Journal, readRouteMeta, readRoutes, startRunMetrics } from '../../../journal.js';
import {
  playTitleAtmosphere,
  playUiClick,
  prepareContinueSync,
  resetStageSession,
  syncStageForJump,
} from '../../../cues.js';
import { REPLAY_TARGETS, resetLedger, seedLedgerForJump } from '../../../ledger.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect } = sdk.react;
export const parts = [];

function Cover({ onStart, onContinue, canContinue, enableContinue, onOpenLoad, onOpenOptions, playSe, backgroundUrl }) {
  const [reading, setReading] = useState(false);
  const [about, setAbout] = useState(false);
  const [routes, setRoutes] = useState(readRoutes);
  const resume = enableContinue && canContinue;

  useEffect(() => {
    playTitleAtmosphere();
    setRoutes(readRoutes());
    const intro = document.querySelector('.html-body__title-enter');
    if (intro) intro.hidden = true;
    document.getElementById('lantern-load')?.remove();
    const enter = () => intro?.click();
    window.addEventListener('click', enter, { once: true, capture: true });
    return () => window.removeEventListener('click', enter, true);
  }, []);

  const startFresh = () => {
    if (typeof window !== 'undefined') window.__ZCTY_JUMP__ = null;
    startRunMetrics();
    resetLedger();
    resetStageSession();
    onStart();
  };

  const continueFromTitle = () => {
    prepareContinueSync();
    onContinue();
  };

  const replayFromTitle = (nodeIndex, routeCode) => {
    const target = REPLAY_TARGETS[nodeIndex] || 'start.txt';
    startRunMetrics();
    resetStageSession();
    if (target === 'start.txt') {
      if (typeof window !== 'undefined') window.__ZCTY_JUMP__ = null;
      resetLedger();
      syncStageForJump('start.txt');
    } else {
      seedLedgerForJump(routeCode, target);
      syncStageForJump(target);
      if (typeof window !== 'undefined') window.__ZCTY_JUMP__ = { route: routeCode, target, ...readRouteMeta(routeCode) };
    }
    setReading(false);
    onStart();
  };

  const action = (text, run, main = false) => h('button', {
    type: 'button', className: main ? 'begin' : '',
    onMouseEnter: playSe.enter,
    onClick: () => { playUiClick(); playSe.click(); run(); },
  }, text);

  return h('div', { className: 'cover', style: { backgroundImage: `url("${backgroundUrl}")` } },
    h('div', { className: 'coverGlow', 'aria-hidden': true }),
    h('div', { className: 'snow', 'aria-hidden': true }, Array.from({ length: 58 }, (_, i) =>
      h('i', { key: i, style: {
        left: `${i * 71 % 111}%`, width: 3 + (i * 7 % 8),
        animationDuration: `${9 + i * 11 % 13}s`, animationDelay: `-${i * 5.14}s`,
      } }))),
    reading ? h(Journal, { routes, fromTitle: true, onClose: () => setReading(false), onReplay: replayFromTitle }) :
      h('main', { className: 'front' },
        h('div', { className: 'epigraph' }, '灯灭人未归 · 三百魂灯记'),
        h('h1', { 'aria-label': '咫尺天涯' },
          h('span', null, '咫尺'), h('span', null, '天涯'), h('small', null, '灯')),
        h('nav', { 'aria-label': '主菜单' },
          resume ? action('继续守灯', continueFromTitle, true) : action('开始守灯', startFresh, true),
          h('div', { className: 'other' },
            resume && action('重来', startFresh),
            action('读档', onOpenLoad),
            routes.length > 0 && action('回望', () => { setRoutes(readRoutes()); setReading(true); }),
            action('设置', onOpenOptions),
            action('关于', () => setAbout(true)))),
        h('p', { className: 'audioHint' }, '建议开启声音，伴雪夜古琴细读')),
    about && h(About, { onClose: () => setAbout(false) }));
}

export default function Title(props) {
  const { rootProps } = sdk.useScreenParts('title', parts, '');
  return props.visible ? h('div', rootProps, h(Cover, props)) : null;
}
