import { playPageFlip, resetCueLineCache, suppressEscapePanic, syncAudioAndStageForTarget } from '../../../cues.js';
import { rewindLedgerToLine } from '../../../ledger.js';
import { speakerTone } from '../../../speakers.js';

const __WEBGAL_SDK__ = globalThis.__WEBGAL_UI_SDK__;
if (!__WEBGAL_SDK__) {
  throw new Error('WebGAL UI SDK is not initialized.');
}
const { jsx: _jsx, jsxs: _jsxs } = __WEBGAL_SDK__.jsxRuntime;
const { memo, useEffect, useRef, useState } = __WEBGAL_SDK__.react;

const installGlobalUiSdk = () => __WEBGAL_SDK__;
function getUiSdk() {
  return (typeof window !== 'undefined' ? window.__WEBGAL_UI_SDK__ : undefined) ?? installGlobalUiSdk();
}

const BACKLOG_PARTS = [
  { id: 'main', name: '回想主容器', selector: '.Backlog_main', kind: 'container', allowLayoutEdit: true },
  { id: 'top', name: '顶部栏', selector: '.Backlog_top', kind: 'container', allowLayoutEdit: true },
  { id: 'title', name: '顶部标题文字', selector: '.Backlog_title', kind: 'text', allowLayoutEdit: false },
  { id: 'content', name: '记录滚动容器', selector: '.Backlog_content', kind: 'container', allowLayoutEdit: true },
  { id: 'item', name: '单条记录项', selector: '.Backlog_item', kind: 'container', allowLayoutEdit: false },
  { id: 'actionButton', name: '回此句按钮', selector: '.Backlog_item_action', kind: 'container', allowLayoutEdit: false },
  { id: 'itemName', name: '角色名文字', selector: '.Backlog_item_name', kind: 'text', allowLayoutEdit: false },
  { id: 'itemText', name: '记录正文文字', selector: '.Backlog_item_text', kind: 'text', allowLayoutEdit: false },
];

const BACKLOG_DEFAULT_CSS = '';
const PAGE_SIZE = 24;

const BacklogText = memo(function BacklogText({ className, text }) {
  return _jsx('div', {
    className,
    children: text && getUiSdk().renderRichText(text, { replaceSpaceWithNbsp: false }),
  });
});

export function BacklogWatch(props) {
  const sdk = getUiSdk();
  const { rootProps } = sdk.useScreenParts('backlog', BACKLOG_PARTS, BACKLOG_DEFAULT_CSS);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const nextPage = useRef(null);

  useEffect(() => {
    if (!props.visible) {
      setLimit(PAGE_SIZE);
      return;
    }
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        suppressEscapePanic();
        playPageFlip();
        props.onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [props.visible, props.onClose]);

  useEffect(() => {
    if (!props.visible) return;
    const target = nextPage.current;
    if (!target || limit >= props.items.length) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLimit((prev) => prev + PAGE_SIZE);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [props.visible, props.items, limit]);

  if (!props.visible) return null;

  const scrollAttr = { [props.scrollContainerAttr]: 'true' };

  return _jsx('div', {
    ...rootProps,
    children: _jsxs('section', {
      className: 'Backlog_main Backlog_watch',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '回想',
      children: [
        _jsxs('header', {
          className: 'Backlog_top',
          children: [
            _jsxs('div', {
              className: 'Backlog_heading',
              children: [
                _jsx('span', { className: 'Backlog_seal', 'aria-hidden': true, children: '回想' }),
                _jsx('h2', { className: 'Backlog_title', children: '前尘旧语' }),
                _jsx('small', {
                  className: 'Backlog_count',
                  children: `已录 ${props.items.length} 句`,
                }),
              ],
            }),
            _jsx('button', {
              type: 'button',
              className: 'Backlog_close',
              onClick: () => {
                playPageFlip();
                props.playSe.click();
                props.onClose();
              },
              onMouseEnter: props.playSe.enter,
              children: '合上卷轴',
            }),
          ],
        }),
        _jsx('div', {
          className: 'Backlog_content',
          ...scrollAttr,
          children: props.items.length === 0
            ? _jsx('div', { className: 'Backlog_empty', children: '尚未落笔，暂无回想。' })
            : props.items.slice(0, limit).map((item, idx) => {
                const hasSpeaker = Boolean(item.speaker && String(item.speaker).trim());
                const tone = speakerTone(item.speaker);
                return _jsxs('article', {
                  ref: idx === limit - 5 ? nextPage : undefined,
                  className: `Backlog_item tone_${tone}`,
                  children: [
                    _jsxs('div', {
                      className: 'Backlog_item_meta',
                      children: [
                        hasSpeaker
                          ? _jsxs('div', {
                              className: `Backlog_item_name speaker_${tone}`,
                              children: [
                                _jsx('i', { className: 'backlogSeal', 'aria-hidden': true }),
                                _jsx(BacklogText, { className: 'Backlog_item_nameInner', text: item.speaker }),
                              ],
                            })
                          : _jsx('div', {
                              className: 'Backlog_item_name speaker_narrator',
                              'aria-hidden': true,
                              children: _jsx('i', { className: 'backlogDash' }),
                            }),
                      ],
                    }),
                    _jsx(BacklogText, { className: 'Backlog_item_text', text: item.text }),
                    _jsx('div', {
                      className: 'Backlog_item_actions',
                      children: _jsx('button', {
                        type: 'button',
                        className: 'Backlog_item_action',
                        onClick: () => {
                          playPageFlip();
                          props.playSe.click();
                          rewindLedgerToLine(item.text);
                          const ctx = [
                            props.items[idx - 1]?.text,
                            props.items[idx + 1]?.text,
                            props.items[idx - 2]?.text,
                            props.items[idx + 2]?.text,
                          ].filter(Boolean);
                          const synced = syncAudioAndStageForTarget({ text: item.text, contextLines: ctx });
                          if (!synced) resetCueLineCache();
                          props.onJump(item.index);
                        },
                        onMouseEnter: props.playSe.enter,
                        children: '回此句',
                      }),
                    }),
                  ],
                }, `${item.sentenceId}-${item.index}`);
              }),
        }),
      ],
    }),
  });
}

export const BACKLOG_WATCH_VARIANT = {
  screen: 'backlog',
  variantId: 'watch',
  name: '灯阁书卷回想',
  component: BacklogWatch,
  parts: BACKLOG_PARTS,
  defaultCssText: BACKLOG_DEFAULT_CSS,
};

export { BACKLOG_PARTS as parts, BACKLOG_DEFAULT_CSS as defaultCssText, BacklogWatch as Screen };
export default BacklogWatch;
