import { playPageFlip, suppressEscapePanic } from './cues.js';

const { createElement: h, useEffect, useRef } = globalThis.__WEBGAL_UI_SDK__.react;

// 换成问卷或群号时只改这两行。
const VERSION = '1.0.1';
const FEEDBACK = { label: 'GitHub 留言', url: 'https://github.com/Lucy77m/zhichi-tianya/issues' };

const link = (text, href) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

export function About({ onClose }) {
  const closeButton = useRef(null);
  const close = () => { playPageFlip(); onClose(); };

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
    const onKey = e => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      suppressEscapePanic();
      close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return h('div', {
    className: 'aboutModal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': '关于',
    onClick: e => { if (e.target === e.currentTarget) close(); },
  },
    h('div', { className: 'aboutBox' },
      h('h2', null, '关于', h('small', null, '第 ' + VERSION + ' 版')),
      h('dl', null,
        h('dt', null, '插图'),
        h('dd', null, '全部由 AI 生成，有几张重画过。'),
        h('dt', null, '古琴'),
        h('dd', null, 'Charlie Huang 演奏，取自 Wikimedia Commons，剪短后首尾相接。',
          link('CC BY 2.5', 'https://creativecommons.org/licenses/by/2.5/'), '、',
          link('CC BY-SA 2.5', 'https://creativecommons.org/licenses/by-sa/2.5/'), '、',
          link('CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'), '。'),
        h('dt', null, '声音'),
        h('dd', null, '踏雪 Lukas Beck（', link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'),
          '），钟声 Matutinho（', link('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'),
          '），均有剪辑。其余是 CC0 或无版权的录音。', link('逐条出处', './licenses/AUDIO-LICENSES.txt')),
        h('dt', null, '引擎字体'),
        h('dd', null, link('WebGAL 4.7.1', 'https://github.com/OpenWebGAL/WebGAL'), '（MPL-2.0）。思源宋体、资源圆体、马善政楷书（SIL OFL 1.1）。'),
        h('dt', null, '进度'),
        h('dd', null, '只存在你这台设备的浏览器里，不上传。换设备或换网址前，请在设置里导出完整备份。'),
        h('dt', null, '说给作者'),
        h('dd', null, '读完一趟，在回望页点「复制简报」，贴到 ', link(FEEDBACK.label, FEEDBACK.url), '。一句话也好。')),
      h('button', { type: 'button', ref: closeButton, className: 'aboutClose', onClick: close }, '合上')));
}
