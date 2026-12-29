import { isSoundEnabled, playUiClick, subscribeSound, suppressEscapePanic, syncAudioAndStageForTarget, toggleSound } from '../../../cues.js';
import { LedgerModal, getLedgerState, subscribeLedger, syncLedgerForSave } from '../../../ledger.js';

const __WEBGAL_SDK__ = globalThis.__WEBGAL_UI_SDK__;
if (!__WEBGAL_SDK__) {
  throw new Error('WebGAL UI SDK is not initialized.');
}
const { jsx: _jsx, Fragment: _Fragment, jsxs: _jsxs } = __WEBGAL_SDK__.jsxRuntime;
const { useState, useEffect, useRef } = __WEBGAL_SDK__.react;
const {
  AlignTextLeftOne, DoubleDown, DoubleRight, DoubleUp, FolderOpen, FullScreen,
  Home, Lock, OffScreen, PlayOne, PreviewCloseOne, PreviewOpen, ReplayMusic,
  Save, SettingTwo, TreeDiagram, Unlock, VolumeMute, VolumeNotice,
} = __WEBGAL_SDK__.icons;

const installGlobalUiSdk = () => __WEBGAL_SDK__;
function getUiSdk() {
  return (typeof window !== 'undefined' ? window.__WEBGAL_UI_SDK__ : undefined) ?? installGlobalUiSdk();
}

const BOTTOM_CONTROL_PANEL_PARTS = [
  { id: 'main', name: '底部快捷栏容器', selector: '.BottomControlPanel_main', kind: 'container', allowLayoutEdit: true },
  { id: 'button', name: '快捷栏按钮', selector: '.BottomControlPanel_button', kind: 'container', allowLayoutEdit: false },
  { id: 'buttonText', name: '快捷栏按钮文字', selector: '.BottomControlPanel_button_text', kind: 'text', stateHostSelector: '.BottomControlPanel_button', allowLayoutEdit: false },
  { id: 'fastSlPreview', name: '快速存读档预览浮窗', selector: '.BottomControlPanel_fastSlPreview', kind: 'container', allowLayoutEdit: true },
];

const BOTTOM_CONTROL_PANEL_DEFAULT_CSS = '';
const BLOCKED_LEDGER_KEY_SELECTOR = '.decision, .inspect, .compare, .journal, .presentStage, .resonateStage, .Backlog_main, .watchPane, .book, .musicRoom';

export function BottomControlPanelScreen(props) {
  const sdk = getUiSdk();
  const { rootProps } = sdk.useScreenParts('bottomControlPanel', BOTTOM_CONTROL_PANEL_PARTS, BOTTOM_CONTROL_PANEL_DEFAULT_CSS);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [ledgerSnap, setLedgerSnap] = useState(getLedgerState);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const drawerRef = useRef(null);
  const moreBtnRef = useRef(null);

  useEffect(() => subscribeLedger(setLedgerSnap), []);
  useEffect(() => subscribeSound(setSoundOn), []);

  useEffect(() => {
    if (!props.visible && moreOpen) setMoreOpen(false);
  }, [props.visible, moreOpen]);

  const keyHandlerRef = useRef(null);
  keyHandlerRef.current = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;

    if (event.key === 'Escape' && moreOpen) {
      event.preventDefault();
      event.stopPropagation();
      suppressEscapePanic();
      setMoreOpen(false);
      return;
    }

    const key = event.key.toLowerCase();
    if (key === 'm') {
      // 只在读正文时管用；灯簿翻开着、对质或选灯签时不抢键。
      if (event.repeat || !props.visible || ledgerOpen || document.querySelector(BLOCKED_LEDGER_KEY_SELECTOR)) return;
      event.preventDefault();
      event.stopPropagation();
      toggleSound();
      return;
    }
    if (key !== 'l' && key !== 'b') return;
    if (ledgerOpen) {
      event.preventDefault();
      event.stopPropagation();
      setLedgerOpen(false);
      return;
    }
    if (!props.visible) return;
    if (document.querySelector(BLOCKED_LEDGER_KEY_SELECTOR)) return;
    event.preventDefault();
    event.stopPropagation();
    setMoreOpen(false);
    setLedgerOpen(true);
  };

  // 阅读态桌面快捷键：L / B 开关随身灯簿；M 静音与开声；Esc 收起「更多」抽屉
  useEffect(() => {
    const onKey = (event) => keyHandlerRef.current?.(event);
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // 点击抽屉和「更多」按钮外部时自动收起
  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event) => {
      if (drawerRef.current?.contains(event.target)) return;
      if (moreBtnRef.current?.contains(event.target)) return;
      setMoreOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [moreOpen]);

  if (!props.visible) return null;

  const iconSize = props.language === 'fr' ? 32 : 34;
  const strokeWidth = 2.4;
  const tap = () => { playUiClick(); props.playSe.click(); };

  const renderBtn = (key, icon, label, onClick, active = false, badge = 0, extraClass = '') => (
    _jsxs('button', {
      type: 'button',
      'data-action': key,
      'aria-label': label || (props.isControlsLocked ? '解锁工具栏' : '锁定工具栏'),
      className: `BottomControlPanel_button${active ? ' active' : ''}${extraClass ? ' ' + extraClass : ''}`,
      onMouseDown: (event) => event.preventDefault(),
      onClick,
      onMouseEnter: props.playSe.enter,
      children: [
        icon && _jsx('span', { className: 'BottomControlPanel_button_icon', children: icon }),
        label !== '' && _jsx('span', { className: 'BottomControlPanel_button_text', children: label }),
        badge > 0 && _jsx('i', { className: 'ledgerBadge', 'aria-hidden': true }),
      ],
    }, key)
  );

  const renderDrawerItem = (key, label, onClick, active = false) => (
    _jsx('button', {
      type: 'button',
      role: 'menuitem',
      'data-drawer-action': key,
      className: `BottomControlPanel_drawerItem${active ? ' active' : ''}`,
      onMouseDown: (event) => event.preventDefault(),
      onClick: () => {
        setMoreOpen(false);
        onClick();
      },
      children: label,
    }, key)
  );

  const previewNode = props.quickSavePreview ? (
    _jsxs('div', {
      className: 'BottomControlPanel_fastSlCard',
      children: [
        props.quickSavePreview.previewImage !== '' && _jsx('img', {
          className: 'BottomControlPanel_fastSlThumb',
          src: props.quickSavePreview.previewImage,
          alt: 'quick-save-preview',
        }),
        _jsxs('div', {
          className: 'BottomControlPanel_fastSlMeta',
          children: [
            _jsx('div', { className: 'BottomControlPanel_fastSlSpeaker', children: sdk.renderRichText(props.quickSavePreview.nowStageState.showName, { replaceSpaceWithNbsp: false }) }),
            _jsx('div', { className: 'BottomControlPanel_fastSlLine', children: sdk.renderRichText(props.quickSavePreview.nowStageState.showText, { replaceSpaceWithNbsp: false }) }),
          ],
        }),
      ],
    })
  ) : (
    _jsx('div', { className: 'BottomControlPanel_fastSlEmpty', children: props.t('gaming.noSaving') })
  );

  return _jsxs(_Fragment, {
    children: [
      _jsx('div', {
        ...rootProps,
        children: _jsxs('div', {
          className: 'BottomControlPanel_main',
          lang: props.language,
          style: { visibility: props.controlsVisible ? 'visible' : 'hidden' },
          children: [
            renderBtn('ledger', _jsx(AlignTextLeftOne, { theme: 'outline', size: iconSize, fill: '#f3cb8b', strokeWidth }), '灯簿', () => {
              setMoreOpen(false);
              setLedgerOpen(true);
            }, ledgerOpen, ledgerSnap.unread),
            renderBtn('toggle-textbox', props.isTextBoxVisible
              ? _jsx(PreviewCloseOne, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth })
              : _jsx(PreviewOpen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }),
              props.t(props.isTextBoxVisible ? 'gaming.buttons.hide' : 'gaming.buttons.show'), () => {
                tap();
                props.onToggleTextBox();
              }, false, 0, 'BottomControlPanel_secondary'),
            renderBtn('backlog', _jsx(AlignTextLeftOne, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.backlog'), () => {
              setMoreOpen(false);
              tap();
              props.onOpenBacklog();
            }),
            props.enableFlowchart && renderBtn('flowchart', _jsx(TreeDiagram, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.flowchart'), () => {
              tap();
              props.onOpenFlowchart();
            }, false, 0, 'BottomControlPanel_secondary'),
            renderBtn('replay', _jsx(ReplayMusic, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.replay'), () => {
              tap();
              props.onReplayVocal();
            }, false, 0, 'BottomControlPanel_secondary'),
            renderBtn('auto', _jsx(PlayOne, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.auto'), () => {
              tap();
              props.onToggleAuto();
            }, props.isAuto, 0, 'BottomControlPanel_secondary'),
            renderBtn('fast', _jsx(DoubleRight, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.forward'), () => {
              tap();
              props.onToggleFast();
            }, props.isFast, 0, 'BottomControlPanel_secondary'),
            _jsxs('div', {
              className: 'BottomControlPanel_fastSlWrapper',
              children: [
                renderBtn('quick-save', _jsx(DoubleDown, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.quicklySave'), () => {
                  tap();
                  props.onQuickSave();
                }),
                _jsx('div', { className: 'BottomControlPanel_fastSlPreview', children: previewNode }),
              ],
            }),
            _jsxs('div', {
              className: 'BottomControlPanel_fastSlWrapper',
              children: [
                renderBtn('quick-load', _jsx(DoubleUp, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.quicklyLoad'), () => {
                  tap();
                  if (props.quickSavePreview) {
                    syncLedgerForSave(props.quickSavePreview);
                    syncAudioAndStageForTarget({
                      sceneName: props.quickSavePreview.sceneData?.sceneName || props.quickSavePreview.sceneData?.sceneUrl || '',
                      text: props.quickSavePreview.nowStageState?.showText || '',
                    });
                  }
                  props.onQuickLoad();
                }),
                _jsx('div', { className: 'BottomControlPanel_fastSlPreview', children: previewNode }),
              ],
            }),
            renderBtn('save', _jsx(Save, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.save'), () => {
              setMoreOpen(false);
              tap();
              props.onOpenSave();
            }),
            renderBtn('load', _jsx(FolderOpen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.load'), () => {
              setMoreOpen(false);
              tap();
              props.onOpenLoad();
            }),
            renderBtn('mute', _jsx(soundOn ? VolumeNotice : VolumeMute, { theme: 'outline', size: iconSize, fill: soundOn ? '#e8decb' : '#f3cb8b', strokeWidth }),
              soundOn ? '静音' : '开声', () => {
                toggleSound();
                tap();
              }, !soundOn, 0, 'BottomControlPanel_secondary'),
            renderBtn('options', _jsx(SettingTwo, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.options'), () => {
              tap();
              props.onOpenOptions();
            }, false, 0, 'BottomControlPanel_secondary'),
            renderBtn('title', _jsx(Home, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.title'), () => {
              playUiClick();
              props.playSe.dialogOpen();
              props.onBackToTitle();
            }, false, 0, 'BottomControlPanel_secondary'),
            props.isFullscreenSupported && renderBtn('fullscreen', props.isFullscreen
              ? _jsx(OffScreen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth })
              : _jsx(FullScreen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }),
              props.t('gaming.buttons.fullscreen'), () => {
                playUiClick();
                props.onToggleFullscreen();
              }, false, 0, 'BottomControlPanel_secondary'),
            renderBtn('lock', props.isControlsLocked
              ? _jsx(Lock, { theme: 'outline', size: iconSize, fill: '#f3cb8b', strokeWidth })
              : _jsx(Unlock, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), '', () => {
                tap();
                props.onToggleControlsLock();
              }, false, 0, 'BottomControlPanel_secondary'),
            _jsx('button', {
              ref: moreBtnRef,
              type: 'button',
              'data-action': 'more-toggle',
              'aria-expanded': moreOpen,
              'aria-label': '更多功能',
              className: `BottomControlPanel_button BottomControlPanel_moreBtn${moreOpen ? ' active' : ''}`,
              onMouseDown: (event) => event.preventDefault(),
              onClick: () => {
                tap();
                setMoreOpen((prev) => !prev);
              },
              children: _jsx('span', { className: 'BottomControlPanel_button_text', children: moreOpen ? '收起' : '更多' }),
            }, 'more-toggle'),
            moreOpen && _jsxs('div', {
              ref: drawerRef,
              className: 'BottomControlPanel_drawer',
              role: 'menu',
              'aria-label': '更多功能',
              children: [
                renderDrawerItem('mute', soundOn ? '静音' : '开声', () => {
                  toggleSound();
                  tap();
                }, !soundOn),
                renderDrawerItem('toggle-textbox', props.t(props.isTextBoxVisible ? 'gaming.buttons.hide' : 'gaming.buttons.show'), () => {
                  tap();
                  props.onToggleTextBox();
                }),
                renderDrawerItem('auto', props.t('gaming.buttons.auto'), () => {
                  tap();
                  props.onToggleAuto();
                }, props.isAuto),
                renderDrawerItem('fast', props.t('gaming.buttons.forward'), () => {
                  tap();
                  props.onToggleFast();
                }, props.isFast),
                renderDrawerItem('options', props.t('gaming.buttons.options'), () => {
                  tap();
                  props.onOpenOptions();
                }),
                props.isFullscreenSupported && renderDrawerItem('fullscreen', props.t('gaming.buttons.fullscreen'), () => {
                  playUiClick();
                  props.onToggleFullscreen();
                }, props.isFullscreen),
                renderDrawerItem('title', props.t('gaming.buttons.title'), () => {
                  playUiClick();
                  props.playSe.dialogOpen();
                  props.onBackToTitle();
                }),
                renderDrawerItem('lock', props.isControlsLocked ? '解锁栏' : '锁栏', () => {
                  tap();
                  props.onToggleControlsLock();
                }, props.isControlsLocked),
              ],
            }),
          ],
        }),
      }),
      _jsx(LedgerModal, { open: ledgerOpen, onClose: () => setLedgerOpen(false) }),
    ],
  });
}

export const BOTTOM_CONTROL_PANEL_DEFAULT_VARIANT = {
  screen: 'bottomControlPanel',
  variantId: 'default',
  name: '灯阁案几快捷栏',
  component: BottomControlPanelScreen,
  parts: BOTTOM_CONTROL_PANEL_PARTS,
  defaultCssText: BOTTOM_CONTROL_PANEL_DEFAULT_CSS,
};

export { BOTTOM_CONTROL_PANEL_PARTS as parts, BOTTOM_CONTROL_PANEL_DEFAULT_CSS as defaultCssText, BottomControlPanelScreen as Screen };
export default BottomControlPanelScreen;
