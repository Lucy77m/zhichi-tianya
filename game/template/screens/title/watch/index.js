import { Journal, readRoutes } from '../../../journal.js';
import { stopAmbience } from '../../../cues.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect } = sdk.react;
export const parts = [];

function Cover({ onStart, onContinue, canContinue, enableContinue, onOpenLoad, onOpenOptions, playSe, backgroundUrl }) {
  const [reading, setReading] = useState(false);
  const [routes] = useState(readRoutes);
  const resume = enableContinue && canContinue;
  useEffect(() => {
    stopAmbience();
    // 直接显示菜单。第一次真实操作再通知引擎进入。
    const intro = document.querySelector('.html-body__title-enter');
    if (intro) intro.hidden = true;
    document.getElementById('lantern-load')?.remove();
    const enter = () => intro?.click();
    window.addEventListener('click', enter, { once: true, capture: true });
    return () => window.removeEventListener('click', enter, true);
  }, []);

  const action = (text, run, main = false) => h('button', {
    type: 'button', className: main ? 'begin' : '',
    onMouseEnter: playSe.enter,
    onClick: () => { playSe.click(); run(); },
  }, text);

  return h('div', { className: 'cover', style: { backgroundImage: `url("${backgroundUrl}")` } },
    h('div', { className: 'snow', 'aria-hidden': true }, Array.from({ length: 52 }, (_, i) =>
      h('i', { key: i, style: {
        left: `${i * 71 % 111}%`, width: 3 + (i * 7 % 8),
        animationDuration: `${9 + i * 11 % 13}s`, animationDelay: `-${i * 5.14}s`,
      } }))),
    reading ? h(Journal, { routes, onClose: () => setReading(false) }) :
      h('main', { className: 'front' },
        h('h1', { 'aria-label': '咫尺天涯' },
          h('span', null, '咫尺'), h('span', null, '天涯'), h('small', null, '灯')),
        h('nav', { 'aria-label': '主菜单' },
          resume ? action('继续守灯', onContinue, true) : action('开始守灯', onStart, true),
          h('div', { className: 'other' },
            resume && action('重来', onStart),
            action('读档', onOpenLoad),
            routes.length > 0 && action('回望', () => setReading(true)),
            action('设置', onOpenOptions)))));
}

export default function Title(props) {
  const { rootProps } = sdk.useScreenParts('title', parts, '');
  return props.visible ? h('div', rootProps, h(Cover, props)) : null;
}
