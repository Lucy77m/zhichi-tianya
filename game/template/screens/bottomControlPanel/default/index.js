import { playUiClick } from '../../../cues.js';
import { LedgerModal, getLedgerState, subscribeLedger } from '../../../ledger.js';

const __WEBGAL_SDK__ = globalThis.__WEBGAL_UI_SDK__;
if (!__WEBGAL_SDK__) {
  throw new Error('WebGAL UI SDK is not initialized.');
}
const { jsx: _jsx, Fragment: _Fragment, jsxs: _jsxs } = __WEBGAL_SDK__.jsxRuntime;
const { useState, useEffect } = __WEBGAL_SDK__.react;
const {
  AlignTextLeftOne, DoubleDown, DoubleRight, DoubleUp, FolderOpen, FullScreen,
  Home, Lock, OffScreen, PlayOne, PreviewCloseOne, PreviewOpen, ReplayMusic,
  Save, SettingTwo, TreeDiagram, Unlock,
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

export function BottomControlPanelScreen(props) {
  const sdk = getUiSdk();
  const { rootProps } = sdk.useScreenParts('bottomControlPanel', BOTTOM_CONTROL_PANEL_PARTS, BOTTOM_CONTROL_PANEL_DEFAULT_CSS);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerSnap, setLedgerSnap] = useState(getLedgerState);

  useEffect(() => subscribeLedger(setLedgerSnap), []);

  if (!props.visible) return null;

  const iconSize = props.language === 'fr' ? 32 : 34;
  const strokeWidth = 2.4;
  const tap = () => { playUiClick(); props.playSe.click(); };

  const renderBtn = (key, icon, label, onClick, active = false, badge = 0) => (
    _jsxs('button', {
      type: 'button',
      'data-action': key,
      'aria-label': label || (props.isControlsLocked ? '解锁工具栏' : '锁定工具栏'),
      className: `BottomControlPanel_button${active ? ' active' : ''}`,
      onMouseDown: (event) => event.preventDefault(),
      onClick: onClick,
      onMouseEnter: props.playSe.enter,
      children: [
        icon && _jsx('span', { className: 'BottomControlPanel_button_icon', children: icon }),
        label !== '' && _jsx('span', { className: 'BottomControlPanel_button_text', children: label }),
        badge > 0 && _jsx('i', { className: 'ledgerBadge', 'aria-hidden': true }),
      ],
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
              setLedgerOpen(true);
            }, ledgerOpen, ledgerSnap.unread),
            renderBtn('toggle-textbox', props.isTextBoxVisible
              ? _jsx(PreviewCloseOne, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth })
              : _jsx(PreviewOpen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }),
              props.t(props.isTextBoxVisible ? 'gaming.buttons.hide' : 'gaming.buttons.show'), () => {
                tap();
                props.onToggleTextBox();
              }),
            renderBtn('backlog', _jsx(AlignTextLeftOne, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.backlog'), () => {
              tap();
              props.onOpenBacklog();
            }),
            props.enableFlowchart && renderBtn('flowchart', _jsx(TreeDiagram, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.flowchart'), () => {
              tap();
              props.onOpenFlowchart();
            }),
            renderBtn('replay', _jsx(ReplayMusic, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.replay'), () => {
              tap();
              props.onReplayVocal();
            }),
            renderBtn('auto', _jsx(PlayOne, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.auto'), () => {
              tap();
              props.onToggleAuto();
            }, props.isAuto),
            renderBtn('fast', _jsx(DoubleRight, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.forward'), () => {
              tap();
              props.onToggleFast();
            }, props.isFast),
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
                  props.onQuickLoad();
                }),
                _jsx('div', { className: 'BottomControlPanel_fastSlPreview', children: previewNode }),
              ],
            }),
            renderBtn('save', _jsx(Save, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.save'), () => {
              tap();
              props.onOpenSave();
            }),
            renderBtn('load', _jsx(FolderOpen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.load'), () => {
              tap();
              props.onOpenLoad();
            }),
            renderBtn('options', _jsx(SettingTwo, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.options'), () => {
              tap();
              props.onOpenOptions();
            }),
            renderBtn('title', _jsx(Home, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), props.t('gaming.buttons.title'), () => {
              playUiClick();
              props.playSe.dialogOpen();
              props.onBackToTitle();
            }),
            props.isFullscreenSupported && renderBtn('fullscreen', props.isFullscreen
              ? _jsx(OffScreen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth })
              : _jsx(FullScreen, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }),
              props.t('gaming.buttons.fullscreen'), () => {
                playUiClick();
                props.onToggleFullscreen();
              }),
            renderBtn('lock', props.isControlsLocked
              ? _jsx(Lock, { theme: 'outline', size: iconSize, fill: '#f3cb8b', strokeWidth })
              : _jsx(Unlock, { theme: 'outline', size: iconSize, fill: '#e8decb', strokeWidth }), '', () => {
                tap();
                props.onToggleControlsLock();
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
