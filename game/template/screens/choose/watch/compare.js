import { artUrl } from '../../../paintings.mjs';
import { playClueChime, playUiClick } from '../../../cues.js';
import { recordClueById } from '../../../ledger.js';

const { createElement: h, useState } = globalThis.__WEBGAL_UI_SDK__.react;

const memories = [
  { label: '指尖', scene: 'hands', detail: '不对——手指是今早端姜汤烫的，不是泥。' },
  { label: '裙摆', scene: 'look_back', detail: '对上了——她裙摆沾的那圈红泥，和靴帮一模一样。' },
  { label: '鬓边', scene: 'ginger', detail: '雪满山都是，唯独这锈红泥色不对劲。' },
];

function detail(scene, alt) {
  return h('div', { className: 'detail' },
    h('img', { alt, className: scene, src: artUrl(scene) }));
}

export default function Compare({ finish }) {
  const [picked, select] = useState(null);
  const match = picked?.scene === 'look_back';
  return h('section', { className: 'compare', 'aria-label': '对照红泥' },
    h('small', { className: 'compareTag' }, '证 物 对 照'),
    h('h2', null, '靴子上的红泥，今早在哪里见过？'),
    h('div', { className: 'pair' },
      h('figure', null,
        detail('boots', '鞋面和靴帮上有锈红色的泥点'),
        h('figcaption', null, '孟铎的靴子')),
      h('figure', null,
        picked ? detail(picked.scene, picked.detail) :
          h('div', { className: 'detail blurred' }, '选一处细看'),
        h('figcaption', null,
          ...memories.map(item => h('button', {
            key: item.scene, type: 'button', 'aria-pressed': item === picked,
            onClick: () => {
              select(item);
              if (item.scene === 'look_back') {
                playClueChime();
                recordClueById('red_mud_match');
              } else {
                playUiClick();
              }
            },
          }, item.label))))),
    h('div', { className: 'line' + (match ? ' matched' : ''), 'aria-live': 'polite' }, picked?.detail),
    h('button', { type: 'button', className: 'leave', onClick: finish },
      match ? '对上了，听他怎么说' : '略过对照'));
}
