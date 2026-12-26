import { paintings, artUrl } from './paintings.mjs';

const { createElement: h, useState, useEffect, useRef } = globalThis.__WEBGAL_UI_SDK__.react;

export function Gallery({ route, onClose }) {
  const pictures = paintings(route);
  const [index, setIndex] = useState(null);
  const [bare, hide] = useState(false);
  const last = useRef(null);
  const turn = delta => setIndex(i => (i + pictures.length + delta) % pictures.length);
  const back = () => {
    if (index === null) return onClose();
    hide(false);
    setIndex(null);
  };
  useEffect(() => {
    if (index === null) {
      last.current?.focus();
    } else {
      for (const delta of [-1, 1]) {
        const next = new Image();
        next.src = artUrl(pictures[(index + pictures.length + delta) % pictures.length][0]);
      }
    }
    const key = event => {
      if (event.key === 'Escape') back();
      else if (index !== null && event.key === 'ArrowLeft') turn(-1);
      else if (index !== null && event.key === 'ArrowRight') turn(1);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [index]);
  const common = { className: 'journal gallery', 'aria-label': '此行画卷', 'data-route': route };
  const control = (text, onClick, className) => h('button', { type: 'button', onClick, className }, text);
  if (index === null) {
    return h('section', common,
      h('div', { className: 'galleryBar' },
        h('span', null, '此行画卷', h('small', null, pictures.length + ' 幅')),
        control('返回回望', back)),
      h('div', { className: 'plates' }, ...pictures.map(([id, name], i) =>
        h('button', {
          type: 'button', key: id, 'aria-label': name, 'data-art': id,
          ref: el => { if (last.current?.dataset.art === id && el) last.current = el; },
          onClick: e => { last.current = e.currentTarget; setIndex(i); },
        }, h('img', { src: artUrl(id), alt: '', decoding: 'async' }),
        h('span', { 'aria-hidden': true }, name)))));
  }
  const [id, name] = pictures[index];
  const arrow = (delta, label, sign) => h('button', {
    type: 'button', className: delta < 0 ? 'prev' : 'next', 'aria-label': label, onClick: () => turn(delta),
  }, sign);
  return h('section', common,
    h('button', {
      type: 'button', className: 'painting', 'aria-label': bare ? '显示画卷操作' : '隐藏画卷操作',
      onClick: () => hide(!bare),
    }, h('img', { src: artUrl(id), alt: name })),
    !bare && h('div', { className: 'galleryBar' },
      h('span', { 'aria-live': 'polite' }, name, h('small', null, (index + 1) + ' / ' + pictures.length)),
      control('返回画卷', back)),
    !bare && arrow(-1, '上一幅', '‹'), !bare && arrow(1, '下一幅', '›'));
}
