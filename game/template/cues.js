// 声音：配乐、环境底噪、拟音，以及几处忽然静下来的地方。
// 也管正文的轻微震动、慢吐字、画面氛围和时辰卡。都按台词触发，改字要同步改这里。

const SOUND_KEY = 'zcty2026:sound:v1';
const VOL_BGM_KEY = 'zcty2026:vol:bgm';
const VOL_AMB_KEY = 'zcty2026:vol:amb';
const VOL_SFX_KEY = 'zcty2026:vol:sfx';

const BGM_URLS = {
  tower: './game/bgm/tower.mp3',
  warmth: './game/bgm/warmth.mp3',
  hall: './game/bgm/hall.mp3',
  clash: './game/bgm/clash.mp3',
  farewell: './game/bgm/farewell.mp3',
  reunion: './game/bgm/reunion.mp3',
};

const AMB_URLS = {
  snow: './game/audio/amb_snow.mp3',
  tower: './game/audio/amb_tower.mp3',
};

const SFX_URLS = {
  page: './game/audio/se_page.mp3',
  snow: './game/audio/se_snow.mp3',
  pour: './game/audio/se_pour.mp3',
  door: './game/audio/se_door.mp3',
  thud: './game/audio/se_thud.mp3',
  bell: './game/audio/se_bell.mp3',
  note: './game/audio/se_note.mp3',
  click: './game/audio/se_click.mp3',
};

const isPortable = () => typeof window !== 'undefined' && Boolean(globalThis.__ZCTY_ART__);

function readNum(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === '') return fallback;
    const v = Number(raw);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback;
  } catch { return fallback; }
}

let enabled = (() => {
  try { return localStorage.getItem(SOUND_KEY) !== '0'; }
  catch { return true; }
})();
let bgmVol = readNum(VOL_BGM_KEY, 72);
let ambVol = readNum(VOL_AMB_KEY, 75);
let sfxVol = readNum(VOL_SFX_KEY, 85);

let unlocked = false;
let currentBgmName = '';
let currentBgmEl = null;
let bgmDesiredGain = 0.62;
let currentAmbName = '';
let currentAmbEl = null;
let ambDesiredGain = 0.48;
let lastLine = '';
const sfxPool = new Map();
const bgmPool = new Map();
const ambPool = new Map();
const fadeTimers = new WeakMap();

let ac = null;
let acMaster = null;

const listeners = new Set();
let stageState = {
  fx: 'embers',       // 'embers' | 'snow' | 'blizzard' | 'rift' | 'warm' | 'calm'
  vignette: 'soft',   // 'soft' | 'tense' | 'cold' | 'warm'
  chapter: null,      // { id, time, place, seq }
  chapterSeq: 0,
};
let lastChapterId = '';

function emitStage() {
  for (const fn of listeners) {
    try { fn(stageState); } catch {}
  }
}

export function getStageState() { return stageState; }

export function subscribeStageState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function updateStage(patch) {
  const next = { ...stageState, ...patch };
  if (
    next.fx === stageState.fx &&
    next.vignette === stageState.vignette &&
    next.chapter === stageState.chapter
  ) return;
  stageState = next;
  emitStage();
}

export function resetStageSession() {
  lastLine = '';
  lastChapterId = '';
  updateStage({ fx: 'embers', vignette: 'soft', chapter: null });
}

function ensureAc() {
  if (!enabled || typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    ac = new AC();
    acMaster = ac.createGain();
    acMaster.gain.value = (sfxVol / 100) * 0.34;
    acMaster.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

function fadeAudio(el, targetVol, ms, onDone) {
  if (!el) return;
  const prev = fadeTimers.get(el);
  if (prev) clearInterval(prev);
  const start = el.volume;
  const end = Math.max(0, Math.min(1, targetVol));
  if (ms <= 25 || Math.abs(end - start) < 0.004) {
    el.volume = end;
    if (onDone) onDone();
    return;
  }
  const steps = Math.max(2, Math.round(ms / 30));
  let step = 0;
  const timer = setInterval(() => {
    step++;
    const t = step / steps;
    el.volume = Math.max(0, Math.min(1, start + (end - start) * t));
    if (step >= steps) {
      clearInterval(timer);
      fadeTimers.delete(el);
      el.volume = end;
      if (onDone) onDone();
    }
  }, 30);
  fadeTimers.set(el, timer);
}

function bgmTarget() { return enabled ? Math.min(1, (bgmVol / 100) * bgmDesiredGain) : 0; }
function ambTarget() { return enabled ? Math.min(1, (ambVol / 100) * ambDesiredGain) : 0; }

export function setBgm(name, gain = 0.62, fadeMs = 1350) {
  bgmDesiredGain = gain;
  if (!name || name === 'silence') {
    currentBgmName = 'silence';
    if (currentBgmEl) {
      const old = currentBgmEl;
      currentBgmEl = null;
      fadeAudio(old, 0, fadeMs, () => { try { old.pause(); } catch {} });
    }
    return;
  }
  if (name === currentBgmName && currentBgmEl && !currentBgmEl.paused) {
    fadeAudio(currentBgmEl, bgmTarget(), Math.min(fadeMs, 800));
    return;
  }
  currentBgmName = name;
  if (!enabled || !unlocked || isPortable()) return;
  const url = BGM_URLS[name];
  if (!url) return;
  const old = currentBgmEl;
  let next = bgmPool.get(name);
  if (!next) {
    next = new Audio(url);
    next.loop = true;
    next.preload = 'auto';
    bgmPool.set(name, next);
  }
  if (old === next) {
    fadeAudio(next, bgmTarget(), fadeMs);
    return;
  }
  next.volume = 0;
  currentBgmEl = next;
  next.play().then(() => {
    if (currentBgmEl === next) fadeAudio(next, bgmTarget(), fadeMs);
  }).catch(() => {});
  if (old) {
    fadeAudio(old, 0, Math.min(fadeMs, 950), () => { try { old.pause(); } catch {} });
  }
}

export function setAmbience(name, gain = 0.46, fadeMs = 900) {
  ambDesiredGain = gain;
  if (!name || name === 'silence') {
    currentAmbName = 'silence';
    if (currentAmbEl) {
      const old = currentAmbEl;
      currentAmbEl = null;
      fadeAudio(old, 0, fadeMs, () => { try { old.pause(); } catch {} });
    }
    return;
  }
  if (name === currentAmbName && currentAmbEl && !currentAmbEl.paused) {
    fadeAudio(currentAmbEl, ambTarget(), Math.min(fadeMs, 600));
    return;
  }
  currentAmbName = name;
  if (!enabled || !unlocked || isPortable()) return;
  const url = AMB_URLS[name];
  if (!url) return;
  const old = currentAmbEl;
  let next = ambPool.get(name);
  if (!next) {
    next = new Audio(url);
    next.loop = true;
    next.preload = 'auto';
    ambPool.set(name, next);
  }
  if (old === next) {
    fadeAudio(next, ambTarget(), fadeMs);
    return;
  }
  next.volume = 0;
  currentAmbEl = next;
  next.play().then(() => {
    if (currentAmbEl === next) fadeAudio(next, ambTarget(), fadeMs);
  }).catch(() => {});
  if (old) {
    fadeAudio(old, 0, Math.min(fadeMs, 700), () => { try { old.pause(); } catch {} });
  }
}

function playSfxFile(key, scale = 0.72) {
  if (!enabled || sfxVol <= 0 || typeof Audio === 'undefined' || isPortable()) return false;
  const url = SFX_URLS[key];
  if (!url) return false;
  let el = sfxPool.get(key);
  if (!el) {
    el = new Audio(url);
    el.preload = 'auto';
    sfxPool.set(key, el);
  }
  try {
    el.currentTime = 0;
    el.volume = Math.max(0, Math.min(1, (sfxVol / 100) * scale));
    el.play().catch(() => {});
    return true;
  } catch { return false; }
}

function resumePendingTracks() {
  if (!enabled || !unlocked || isPortable()) return;
  if (currentBgmName && currentBgmName !== 'silence' && (!currentBgmEl || currentBgmEl.paused)) {
    const target = currentBgmName;
    currentBgmName = '';
    setBgm(target, bgmDesiredGain, 950);
  }
  if (currentAmbName && currentAmbName !== 'silence' && (!currentAmbEl || currentAmbEl.paused)) {
    const target = currentAmbName;
    currentAmbName = '';
    setAmbience(target, ambDesiredGain, 800);
  }
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    unlocked = true;
    ensureAc();
    resumePendingTracks();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function isSoundEnabled() { return enabled; }
export function getBgmVolume() { return bgmVol; }
export function getAmbVolume() { return ambVol; }
export function getSfxVolume() { return sfxVol; }

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  try { localStorage.setItem(SOUND_KEY, enabled ? '1' : '0'); } catch {}
  if (acMaster && ac) acMaster.gain.setTargetAtTime(enabled ? (sfxVol / 100) * 0.34 : 0, ac.currentTime, 0.08);
  if (!enabled) {
    if (currentBgmEl) fadeAudio(currentBgmEl, 0, 180, () => { try { currentBgmEl?.pause(); } catch {} });
    if (currentAmbEl) fadeAudio(currentAmbEl, 0, 180, () => { try { currentAmbEl?.pause(); } catch {} });
  } else {
    unlocked = true;
    resumePendingTracks();
  }
}

export function setBgmVolume(v) {
  bgmVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { localStorage.setItem(VOL_BGM_KEY, String(bgmVol)); } catch {}
  if (currentBgmEl && enabled) fadeAudio(currentBgmEl, bgmTarget(), 120);
}

export function setAmbVolume(v) {
  ambVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { localStorage.setItem(VOL_AMB_KEY, String(ambVol)); } catch {}
  if (currentAmbEl && enabled) fadeAudio(currentAmbEl, ambTarget(), 120);
}

export function setSfxVolume(v) {
  sfxVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { localStorage.setItem(VOL_SFX_KEY, String(sfxVol)); } catch {}
  if (acMaster && ac) acMaster.gain.setTargetAtTime(enabled ? (sfxVol / 100) * 0.34 : 0, ac.currentTime, 0.06);
}

export function stopAmbience() { setAmbience('silence', 0, 320); }

export function playTitleAtmosphere() {
  lastLine = '';
  lastChapterId = '';
  setBgm('tower', 0.52, 1400);
  setAmbience('snow', 0.34, 1200);
}

export function playUiClick() { playSfxFile('click', 0.42); }
export function playPageFlip() { playSfxFile('page', 0.68); }
export function playClueChime() { playSfxFile('note', 0.56); }

function playSpark(vol = 0.24) {
  const ctx = ensureAc();
  if (!ctx || !acMaster) return;
  const now = ctx.currentTime;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.11), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.24));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  src.connect(bp); bp.connect(g); g.connect(acMaster);
  src.start(now);
}

function playQuake() {
  const ctx = ensureAc();
  if (!ctx || !acMaster) return;
  const now = ctx.currentTime;
  const dur = 1.65;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length;
    const env = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * Math.pow(1 - t, 1.3);
    d[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(95, now);
  lp.frequency.exponentialRampToValueAtTime(42, now + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.65, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(lp); lp.connect(g); g.connect(acMaster);
  src.start(now);
}

function playSword() {
  const ctx = ensureAc();
  if (!ctx || !acMaster) return;
  const now = ctx.currentTime;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.28), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI) * 0.45;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass'; hp.frequency.setValueAtTime(3200, now); hp.frequency.exponentialRampToValueAtTime(5600, now + 0.24); hp.Q.value = 3.2;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.32, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  noise.connect(hp); hp.connect(ng); ng.connect(acMaster);
  noise.start(now);
  for (const [freq, amp, dur] of [[1174.7, 0.2, 1.35], [1760, 0.13, 0.95], [2637, 0.08, 0.65], [3520, 0.04, 0.42]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g); g.connect(acMaster);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

function playWarmFlame() {
  const ctx = ensureAc();
  if (!ctx || !acMaster) return;
  const now = ctx.currentTime;
  playSpark(0.3);
  for (const [freq, amp, dur] of [[293.66, 0.18, 2.2], [369.99, 0.14, 2.1], [440, 0.12, 2.4], [587.33, 0.07, 1.9]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.28);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g); g.connect(acMaster);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

export function lineMood(text) {
  const shake = /烫！|啪的一声。一本经书掉在地上|早课念到一半，地动了|楼板颤了一下|脚底下的砖颤了一下|夜里亥时，地又动了一回|斧子劈在木墩上|^子时，口子开了|底下轰隆隆地响|底下的地开始响了/.test(text);
  const slow = /那是灶间的油灯。方才她的袖子一动，它还怕风|这一页，还有谁看过|离她嘴唇两寸远的火苗，一下也没动|^她脚边什么也没有|「你叫许照。」|糟了，姜汤还没熬|小安，我不记得了|^「我没开。」|裁得齐不齐|沈禾，我开门了|^「……哎。」|你嗓子哑了。」$|你是守灯的，对吧|^她在这儿站了一夜|^「诸灯安好。」$/.test(text);
  const detail = /裙摆|踩的泥|他的靴子|靴帮/.test(text);
  const freeze = /离她嘴唇两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|屏住了气|^她脚边什么也没有|「你叫许照。」|然后她自己站起来了|小安，我不记得了|她用他自己的剑，挑断了|^「我没开。」|你是守灯的，对吧/.test(text);
  return { shake, slow, detail, freeze };
}

const CHAPTER_MARKERS = [
  { id: 'c1', test: /我正往灯里添油/, time: '第一日 · 寅时', place: '魂灯阁' },
  { id: 'c2', test: /雪下了一夜，山道全白了/, time: '第一日 · 卯时', place: '山道' },
  { id: 'c3', test: /大殿里不生火/, time: '第一日 · 辰时', place: '大殿' },
  { id: 'c4', test: /散了课，孟铎/, time: '第一日 · 巳时', place: '回廊' },
  { id: 'c5', test: /我回到灯阁，合上门/, time: '第一日 · 午时', place: '魂灯阁' },
  { id: 'c6', test: /^下雪天，膳房挤不下/, time: '第一日 · 酉时', place: '晚饭' },
  { id: 'c7', test: /天黑得比往常早/, time: '第一日 · 戌时', place: '封山夜' },
  { id: 'c8', test: /^第二日，雪没停/, time: '第二日 · 卯时', place: '山道' },
  { id: 'c9', test: /早课念到一半，地动了/, time: '第二日 · 辰时', place: '大殿' },
  { id: 'c10', test: /我跑回灯阁，只比周莹/, time: '第二日 · 巳时', place: '魂灯阁' },
  { id: 'c11a', test: /^午时，我绕开山道/, time: '第二日 · 午时', place: '寒泉药庐' },
  { id: 'c12a', test: /^午时，我到了雪亭/, time: '第二日 · 午时', place: '雪亭' },
  { id: 'c11b', test: /^未时，我赶到了药庐/, time: '第二日 · 未时', place: '寒泉药庐' },
  { id: 'c12b', test: /^未时，我赶到了雪亭/, time: '第二日 · 未时', place: '雪亭' },
  { id: 'c13', test: /^申时，雪小了/, time: '第二日 · 申时', place: '演武场' },
  { id: 'c14', test: /三年前的腊月，我十六岁/, time: '三年前 · 腊月', place: '魂灯阁' },
  { id: 'c15', test: /^夜里亥时，地又动了一回/, time: '第二日 · 亥时', place: '魂灯阁' },
  { id: 'c15b', test: /^天还没亮透，楼下有扫雪/, time: '第三日 · 卯时', place: '灯阁楼下' },
  { id: 'c16', test: /^第三日，天晴了/, time: '第三日 · 辰时', place: '雪坪' },
  { id: 'c17', test: /^巳时，我推开了药庐的门/, time: '第三日 · 巳时', place: '寒泉药庐' },
  { id: 'c18', test: /三年前春天那一夜/, time: '三年前 · 春雨夜', place: '演武场' },
  { id: 'c19', test: /^午时，孟铎在冷院门口/, time: '第三日 · 午时', place: '冷院' },
  { id: 'c20', test: /^未时，天又阴了/, time: '第三日 · 未时', place: '大殿' },
  { id: 'c21', test: /^酉时，天黑透了|^酉时，灯阁的楼梯/, time: '第三日 · 酉时', place: '魂灯阁' },
  { id: 'c22', test: /^戌时，雪下得/, time: '第三日 · 戌时', place: '山口' },
  { id: 'c23', test: /^亥时，我们上了红泥坡|^亥时三刻，红泥坡上/, time: '除夕 · 亥时', place: '红泥坡' },
  { id: 'ce1', test: /^正月十五/, time: '正月十五', place: '上元' },
  { id: 'ce2', test: /^九年了，又是上元/, time: '九年后', place: '上元' },
  { id: 'ce3', test: /^三十年，说快也快/, time: '三十年后', place: '腊月' },
];

export function triggerCue(raw) {
  const text = String(raw || '').trim();
  if (!text || text === lastLine) return;
  lastLine = text;

  for (const ch of CHAPTER_MARKERS) {
    if (ch.test.test(text) && lastChapterId !== ch.id) {
      lastChapterId = ch.id;
      const nextSeq = stageState.chapterSeq + 1;
      updateStage({
        chapter: { id: ch.id, time: ch.time, place: ch.place, seq: nextSeq },
        chapterSeq: nextSeq,
      });
      break;
    }
  }

  // 1. 骤然抽声
  if (/贴着我说话，我耳朵要热半天|鼓起腮帮子|两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|屏住了气|^她脚边什么也没有|「你叫许照。」|然后她自己站起来了|小安，我不记得了|^「我没开。」|你是守灯的，对吧|她用他自己的剑，挑断了|雪从她身上穿过去。一片/.test(text)) {
    setBgm('silence', 0, 75);
    setAmbience('silence', 0, 60);
    updateStage({ vignette: 'cold' });
  }
  // 2. 每场的配乐、底噪和画面氛围
  else if (/我正往灯里添油|三百多盏魂灯|天黑得比往常早|我跑回灯阁，只比周莹|去大殿以前，我回了一趟灯阁|^酉时，天黑透了|^天亮以后，师尊来了灯阁|匣子里是旧灯簿|^夜里亥时，地又动了/.test(text)) {
    setBgm('tower', 0.58, 1200);
    setAmbience('tower', 0.42, 900);
    updateStage({ fx: 'embers', vignette: 'soft' });
  } else if (/雪下了一夜|^天还没亮透，楼下有扫雪|^第二日，雪没停|^第三日，天晴了/.test(text)) {
    setBgm('tower', 0.54, 1200);
    setAmbience('snow', 0.44, 900);
    updateStage({ fx: /天晴/.test(text) ? 'calm' : 'snow', vignette: 'soft' });
  } else if (/捧给我一碗姜汤|三年前的腊月，我十六岁|^申时，雪小了|那你跟我说说话|除夕不能空着肚子|那我陪你守到天亮/.test(text)) {
    setBgm('warmth', 0.62, 1400);
    setAmbience('snow', 0.24, 1000);
    updateStage({ fx: 'warm', vignette: 'warm' });
  } else if (/大殿里不生火|^下雪天，膳房挤不下|早课念到一半，地动了|^午时，我绕开山道|^未时，我赶到了药庐|^巳时，我推开了药庐的门|^未时，天又阴了|^三十年，说快也快|戌时三刻，我一个人去了大殿/.test(text)) {
    setBgm('hall', 0.6, 1200);
    setAmbience('snow', 0.26, 900);
    updateStage({ fx: 'calm', vignette: 'tense' });
  } else if (/散了课，孟铎|^午时，我到了雪亭|^未时，我赶到了雪亭|^午时，孟铎在冷院门口/.test(text)) {
    setBgm('hall', 0.62, 1100);
    setAmbience('snow', 0.46, 850);
    updateStage({ fx: 'snow', vignette: 'tense' });
  } else if (/就听见有人敲门|她站在门槛外头，一身的雪|天快亮的时候，我开了门|三年前春天那一夜|第七盏，暗半寸，添油二滴，复明。」$/.test(text)) {
    setBgm('farewell', 0.6, 1300);
    setAmbience('snow', 0.4, 900);
    updateStage({ fx: 'snow', vignette: 'cold' });
  } else if (/^戌时，雪下得|各位师兄弟，过年好|^子时，口子开了|底下的地开始响了/.test(text)) {
    setBgm('clash', 0.64, 1050);
    setAmbience('snow', 0.6, 800);
    updateStage({ fx: 'blizzard', vignette: 'tense' });
  } else if (/^亥时，我们上了红泥坡|^亥时三刻，红泥坡上/.test(text)) {
    setBgm('farewell', 0.66, 1300);
    setAmbience('snow', 0.5, 850);
    updateStage({ fx: 'rift', vignette: 'cold' });
  } else if (/^正月十五，周莹端了|^正月十五，我下了山|^九年了，又是上元|天快亮的时候，许照说想走走/.test(text)) {
    setBgm('farewell', 0.6, 1500);
    setAmbience('tower', 0.28, 1000);
    updateStage({ fx: 'embers', vignette: 'soft' });
  } else if (/^正月十五，上元|^正月十五，山门没有关|^然后，它着了/.test(text)) {
    setBgm('reunion', 0.66, 1600);
    setAmbience('silence', 0, 1000);
    updateStage({ fx: 'warm', vignette: 'warm' });
  }

  // 3. 拟音
  if (/早课念到一半，地动了|楼板颤了一下|脚底下的砖颤了一下|后山闷闷地响了一声|夜里亥时，地又动了一回|地动的时候，三百多盏灯|底下的地开始响了|^子时，口子开了|底下轰隆隆地响/.test(text)) {
    playQuake();
  } else if (/烫！|啪的一声|斧子劈在木墩上|扑通一声跪倒/.test(text)) {
    playSfxFile('thud', 0.84);
  } else if (/灯簿翻到新的一页|八个字，我写了很久|把灯簿推回我面前|我把灯簿合上了|把灯簿翻开，一笔一笔写|我裁了三回。头两回，手抖。$/.test(text)) {
    playSfxFile('page', 0.72);
  } else if (/石阶上有个人|我一路跑回灯阁|楼梯响了|雪下得看不见路/.test(text)) {
    playSfxFile('snow', 0.62);
  } else if (/捧给我一碗姜汤|雪水顺着袖子往下淌|往我那盏灯里倒/.test(text)) {
    playSfxFile('pour', 0.6);
  } else if (/推开一线窗|去推窗，看后山|我推开了药庐的门|^门开了|我开了门。$|把门拉开|推开了门。$/.test(text)) {
    playSfxFile('door', 0.66);
  } else if (/钟绳就垂在窗外|^钟响了/.test(text)) {
    playSfxFile('bell', 0.78);
  } else if (/火折子/.test(text)) {
    playSpark(0.28);
  } else if (/左手拔剑|她用他自己的剑，挑断了|剑还在响/.test(text)) {
    playSword();
  } else if (/灯芯红了一下|^然后，它着了|还没碰着，它就化了/.test(text)) {
    playWarmFlame();
  }
}
