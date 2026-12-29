import {
  BGM_CATALOG,
  getAudioState,
  isSoundEnabled,
  playPageFlip,
  playUiClick,
  restoreAudio,
  setAmbience,
  setBgm,
  setSoundEnabled,
  snapshotAudio,
  suppressEscapePanic,
} from './cues.js';

const { createElement: h, useState, useEffect, useRef } = globalThis.__WEBGAL_UI_SDK__.react;

export function MusicRoom({ onClose }) {
  const snapRef = useRef(null);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [playingId, setPlayingId] = useState(() => {
    const cur = getAudioState().bgmName;
    return cur && cur !== 'silence' ? cur : '';
  });

  useEffect(() => {
    snapRef.current = snapshotAudio();
    setAmbience('silence', 0, 500);
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        suppressEscapePanic();
        playPageFlip();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (snapRef.current) restoreAudio(snapRef.current);
    };
  }, [onClose]);

  const toggleTrack = (track) => {
    playUiClick();
    if (!soundOn) {
      setSoundOn(true);
      setSoundEnabled(true);
    }
    if (playingId === track.id) {
      setPlayingId('');
      setBgm('silence', 0, 420);
    } else {
      setPlayingId(track.id);
      setBgm(track.id, 0.72, 650);
    }
  };

  const activeTrack = BGM_CATALOG.find((t) => t.id === playingId) || null;

  return h('section', {
    className: 'journal musicRoom',
    'aria-label': '古琴留声',
  },
    h('div', { className: 'musicTop' },
      h('div', { className: 'musicHeading' },
        h('span', { className: 'musicSeal', 'aria-hidden': true }, '留声'),
        h('h2', null, '古琴留声'),
        h('small', null, `共 ${BGM_CATALOG.length} 曲`)),
      h('button', {
        type: 'button',
        className: 'musicBack',
        onClick: () => { playPageFlip(); onClose(); },
      }, '返回回望')),
    !soundOn && h('div', { className: 'musicMuteBar', role: 'status' },
      h('span', null, '当前为静音状态，开启声音即可试听古琴原曲。'),
      h('button', {
        type: 'button',
        onClick: () => {
          playUiClick();
          setSoundOn(true);
          setSoundEnabled(true);
          if (playingId) setBgm(playingId, 0.72, 500);
        },
      }, '开启声音')),
    h('div', { className: 'musicGrid' },
      ...BGM_CATALOG.map((track, idx) => {
        const isPlaying = soundOn && playingId === track.id;
        return h('article', {
          key: track.id,
          className: 'musicCard' + (isPlaying ? ' playing' : ''),
        },
          h('div', { className: 'musicCardHead' },
            h('em', null, String(idx + 1).padStart(2, '0')),
            h('h3', null, track.piece),
            h('span', { className: 'musicScene' }, track.scenes)),
          h('p', { className: 'musicNote' }, track.note),
          h('div', { className: 'musicMeta' },
            h('small', null, `${track.score}　·　演奏：${track.performer}（${track.license}）`),
            h('button', {
              type: 'button',
              className: 'musicPlayBtn' + (isPlaying ? ' active' : ''),
              'aria-pressed': isPlaying,
              'data-track': track.id,
              onClick: () => toggleTrack(track),
            }, isPlaying ? '暂停' : '试听')));
      })),
    h('footer', { className: 'musicFoot' },
      h('span', { 'aria-live': 'polite' },
        activeTrack && soundOn ? `正在试听：《${activeTrack.piece}》` : '点选曲目即可试听，离开时自动恢复原有氛围')));
}
