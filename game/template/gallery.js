import { ALL_PAINTINGS, paintings, artUrl } from './paintings.mjs';
import { playPageFlip, playUiClick, suppressEscapePanic } from './cues.js';

const { createElement: h, useState, useEffect, useRef, useMemo } = globalThis.__WEBGAL_UI_SDK__.react;

export function Gallery({ route, allRoutes = [], onClose }) {
  const runPictures = useMemo(() => paintings(route), [route]);
  const unlockedSet = useMemo(() => {
    const set = new Set();
    const list = [...new Set([route, ...(Array.isArray(allRoutes) ? allRoutes : [])].filter(Boolean))];
    for (const code of list) {
      try {
        for (const [id] of paintings(code)) set.add(id);
      } catch {}
    }
    return set;
  }, [route, allRoutes]);
  const unlockedAll = useMemo(
    () => ALL_PAINTINGS.filter(([id]) => unlockedSet.has(id)),
    [unlockedSet],
  );

  const [scope, setScope] = useState('run'); // 'run' | 'all'
  const [index, setIndex] = useState(null);
  const [bare, hide] = useState(false);
  const last = useRef(null);
  const touchStartRef = useRef(null);
  const swipedRef = useRef(false);

  const viewerList = scope === 'all' ? unlockedAll : runPictures;
  const turn = delta => setIndex(i => (i + viewerList.length + delta) % viewerList.length);
  const back = () => {
    if (index === null) {
      playPageFlip();
      return onClose();
    }
    hide(false);
    setIndex(null);
  };

  useEffect(() => {
    if (index === null) {
      last.current?.focus();
    } else if (viewerList.length > 0) {
      for (const delta of [-1, 1]) {
        const next = new Image();
        next.src = artUrl(viewerList[(index + viewerList.length + delta) % viewerList.length][0]);
      }
    }
    const key = event => {
      if (event.key === 'Escape') { suppressEscapePanic(); back(); }
      else if (index !== null && event.key === 'ArrowLeft') turn(-1);
      else if (index !== null && event.key === 'ArrowRight') turn(1);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [index, scope, viewerList.length]);

  const common = {
    className: 'journal gallery' + (scope === 'all' ? ' galleryAll' : ''),
    'aria-label': scope === 'all' ? '全画卷总览' : '此行画卷',
    'data-route': route,
  };
  const control = (text, onClick, className) => h('button', { type: 'button', onClick, className }, text);

  if (index === null) {
    return h('section', common,
      h('div', { className: 'galleryBar' },
        h('div', { className: 'galleryTitleGroup' },
          h('div', { className: 'gallerySwitch', role: 'tablist', 'aria-label': '画卷范围' },
            h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': scope === 'run',
              className: scope === 'run' ? 'active' : '',
              onClick: () => { playUiClick(); setScope('run'); },
            }, '此行画卷'),
            h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': scope === 'all',
              className: scope === 'all' ? 'active' : '',
              onClick: () => { playUiClick(); setScope('all'); },
            }, '全画卷总览')),
          h('small', null, scope === 'all'
            ? `已赏 ${unlockedAll.length} / ${ALL_PAINTINGS.length}`
            : `${runPictures.length} 幅`)),
        control('返回回望', back)),
      scope === 'run'
        ? h('div', { className: 'plates' }, ...runPictures.map(([id, name], i) =>
            h('button', {
              type: 'button', key: id, 'aria-label': name, 'data-art': id,
              ref: el => { if (last.current?.dataset.art === id && el) last.current = el; },
              onClick: e => { playUiClick(); last.current = e.currentTarget; setIndex(i); },
            }, h('img', { src: artUrl(id), alt: '', decoding: 'async' }),
            h('span', { 'aria-hidden': true }, name))))
        : h('div', { className: 'plates platesAll' }, ...ALL_PAINTINGS.map(([id, name]) => {
            const seen = unlockedSet.has(id);
            if (!seen) {
              return h('div', {
                key: id,
                className: 'plateLocked',
                'aria-label': '未见画卷',
                'data-locked': 'true',
              },
                h('i', { className: 'plateSeal', 'aria-hidden': true }, '未见'));
            }
            const viewIdx = unlockedAll.findIndex(([x]) => x === id);
            return h('button', {
              type: 'button', key: id, 'aria-label': name, 'data-art': id,
              ref: el => { if (last.current?.dataset.art === id && el) last.current = el; },
              onClick: e => { playUiClick(); last.current = e.currentTarget; setIndex(viewIdx); },
            }, h('img', { src: artUrl(id), alt: '', decoding: 'async' }),
            h('span', { 'aria-hidden': true }, name));
          })));
  }

  const [id, name] = viewerList[index];
  const arrow = (delta, label, sign) => h('button', {
    type: 'button', className: delta < 0 ? 'prev' : 'next', 'aria-label': label,
    onClick: () => { playUiClick(); turn(delta); },
  }, sign);

  const onTouchStart = e => {
    if (e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    swipedRef.current = false;
  };

  const onTouchEnd = e => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !e.changedTouches.length) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35 && viewerList.length > 1) {
      swipedRef.current = true;
      playUiClick();
      turn(dx < 0 ? 1 : -1);
      setTimeout(() => { swipedRef.current = false; }, 320);
    }
  };

  return h('section', { ...common, onTouchStart, onTouchEnd },
    h('button', {
      type: 'button', className: 'painting', 'aria-label': bare ? '显示画卷操作' : '隐藏画卷操作',
      onClick: () => {
        if (swipedRef.current) {
          swipedRef.current = false;
          return;
        }
        hide(!bare);
      },
    }, h('img', { src: artUrl(id), alt: name })),
    !bare && h('div', { className: 'galleryBar' },
      h('span', { 'aria-live': 'polite' }, name, h('small', null, (index + 1) + ' / ' + viewerList.length)),
      control('返回画卷', back)),
    !bare && arrow(-1, '上一幅', '‹'), !bare && arrow(1, '下一幅', '›'));
}
