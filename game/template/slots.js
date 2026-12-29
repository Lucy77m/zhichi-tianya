// 页宽换成六格，继续按 WebGAL 的绝对槽位取存档，原有格子不会重排或被覆盖。
import { syncAudioAndStageForTarget } from './cues.js';
import { resolveTimePlaceForSave, syncLedgerForSave } from './ledger.js';

const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useEffect } = sdk.react;
const pageSize = 6;

function slot({ save, slotId, loading, open, playSe }) {
  const state = save?.nowStageState;
  const name = state?.showName;
  const number = String(slotId).padStart(2, '0');
  const action = loading ? '读取' : '保存到';
  const when = save && resolveTimePlaceForSave(save);
  const whenText = when ? `${when.time} · ${when.place}` : '';
  const title = save ? (name ? name + '　' : '') + state.showText : '空位';
  return h('button', {
    key: slotId, type: 'button', className: 'slot', disabled: loading && !save,
    'data-slot': slotId, 'aria-label': action + '第' + slotId + '格，' + (whenText && whenText + '，') + title,
    onMouseEnter: playSe.enter, onClick: open,
  },
  save?.previewImage && h('img', { src: sdk.resolveScreenAssetUrl(save.previewImage), alt: '' }),
  h('div', { className: 'slotHeader' }, h('span', null, number),
    whenText && h('strong', { className: 'slotWhen' }, whenText),
    save && h('time', null, save.saveTime)),
  save ? h('div', { className: 'previewLine' },
    name && h('strong', null, sdk.renderRichText(name)), sdk.renderRichText(state.showText)) :
    h('span', { className: 'empty' }, loading ? '空位' : '在此存档'));
}

export function makeBook(type, parts) {
  const loading = type === 'load';
  return function Book(props) {
    const { visible, slPage, slSlot, savesByIndex, onLoadRange, onSelectPage, onSlotAction, playSe } = props;
    const { rootProps } = sdk.useScreenParts(type, parts, '');
    const page = Math.max(1, slSlot ? Math.ceil(slSlot / pageSize) : slPage);
    const first = (page - 1) * pageSize + 1;
    useEffect(() => {
      if (visible) onLoadRange(first, first + pageSize - 1);
    }, [visible, first, onLoadRange]);
    if (!visible) return null;
    // 原模板有 200 格，同时兼容导入的更高编号存档。
    const highest = Object.keys(savesByIndex).reduce((last, key) =>
      savesByIndex[key] && Number.isInteger(+key) ? Math.max(last, +key) : last, 200);
    const total = Math.max(page, Math.ceil(highest / pageSize));
    const start = Math.max(1, Math.min(total - 4, page - 2));
    const go = (n, label) => h('button', {
      type: 'button', key: label, disabled: n < 1 || n > total, 'aria-current': n === page ? 'page' : undefined,
      onClick: () => {
        playSe.pageChange();
        onSelectPage(n, (n - 1) * pageSize + 1);
      },
    }, label);
    return h('div', rootProps, h('section', { className: 'book watchPane' },
      h('header', null,
        h('h2', null, loading ? '读档' : '存档'),
        h('nav', { 'aria-label': '存档页' },
          go(page - 1, '上一页'),
          ...Array.from({ length: 5 }, (_, i) => go(start + i, String(start + i))),
          go(page + 1, '下一页'))),
      h('div', { className: 'slots' }, ...Array.from({ length: pageSize }, (_, order) => {
        const slotId = first + order;
        const save = savesByIndex[slotId];
        return slot({
          slotId, loading, save, playSe,
          open: () => {
            if (loading && save) {
              syncLedgerForSave(save);
              syncAudioAndStageForTarget({
                sceneName: save.sceneData?.sceneName || save.sceneData?.sceneUrl || '',
                text: save.nowStageState?.showText || '',
              });
            }
            onSlotAction(slotId, page);
          },
        });
      }))));
  };
}
