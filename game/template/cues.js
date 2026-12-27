// 三层合规声音引擎（国风古琴 BGM + 真实环境底噪 + 剧情/UI 拟音 + 地鸣/骤然抽声）
// 兼管正文情绪演出（微震/慢吐字/细节上移）、舞台动态氛围与三日三夜章回时辰过场。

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
  const shake = /烫！|啪的一声。一本经书掉在地上|脚下的青石板狠狠一震|脚下的木楼板轻轻颤了一下|后山深处猛地滚来一声沉闷的雪震|许照整个人猛地一晃|一道冷白剑光劈开了滂沱雨幕|轰！大殿朱漆木门|一道墨黑身影凌空掠上|轰——！|身后山风骤裂|轰然复燃/.test(text);
  const slow = /那是灶间的油灯。方才她的袖子一动，它还怕风|这一页，还有谁看过|离她嘴唇两寸远的火苗，一下也没动|可她脚下的雪地上，空空荡荡|何安，你替我挑一个啊|你不是救不了三百弟子|那片雪刚一碰到她的睫毛|诸灯安好。$/.test(text);
  const detail = /裙摆|踩的泥|他的靴子|靴帮/.test(text);
  const freeze = /离她嘴唇两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|大雪穿过她的肩头|屏住了气|没有呼吸|可她脚下的雪地上，空空荡荡|一剑挑断了他握剑的右手手筋|竟然一个字也反驳不出来/.test(text);
  return { shake, slow, detail, freeze };
}

const CHAPTER_MARKERS = [
  { id: 'c1', test: /我正往灯里添油/, time: '第一日 · 寅时', place: '魂灯阁' },
  { id: 'c2', test: /雪下了一夜，山道全白了/, time: '第一日 · 卯时', place: '山道雪阶' },
  { id: 'c3', test: /大殿里不生火/, time: '第一日 · 辰时', place: '宗门大殿' },
  { id: 'c4', test: /散了课，孟铎/, time: '第一日 · 巳时', place: '后廊风雪' },
  { id: 'c5', test: /我回到灯阁，合上门/, time: '第一日 · 午时', place: '魂灯阁' },
  { id: 'c7', test: /天黑得比往常早/, time: '第一日 · 戌时', place: '封山夜' },
  { id: 'c8', test: /大雪封山的第二日/, time: '第二日 · 卯时', place: '山道雪阶' },
  { id: 'c10', test: /我一路跑回灯阁，喘息还没定下来/, time: '第二日 · 巳时', place: '魂灯阁' },
  { id: 'c11', test: /午时，雪势稍歇/, time: '第二日 · 午时', place: '寒泉药庐' },
  { id: 'c12', test: /未时，我踩着雪赶到回廊尽头的雪亭/, time: '第二日 · 未时', place: '回廊雪亭' },
  { id: 'c13', test: /申时，雪终于小了些/, time: '第二日 · 申时', place: '演武场旧松' },
  { id: 'c14', test: /三年前的腊月，山道上还没那么多/, time: '三年前 · 腊月', place: '旧日山门' },
  { id: 'c15', test: /回忆收束。夜风卷起碎雪/, time: '第二日 · 亥时', place: '红泥山道口' },
  { id: 'c16', test: /连下两日的大雪，在第三日天亮前骤然停了/, time: '第三日 · 辰时', place: '山道雪坪' },
  { id: 'c17', test: /早课草草散场/, time: '第三日 · 巳时', place: '寒泉药庐' },
  { id: 'c18', test: /三年前的春夜，雷声滚过山巅/, time: '三年前 · 春雨夜', place: '演武场' },
  { id: 'c20', test: /未时刚过，刚刚放晴半日的天色/, time: '第三日 · 未时', place: '宗门大殿' },
  { id: 'c21', test: /酉时，天色彻底沉了下来/, time: '第三日 · 酉时', place: '魂灯阁' },
  { id: 'c22', test: /戌时，暴雪遮天蔽日/, time: '第三日 · 戌时', place: '山门雪道' },
  { id: 'c23', test: /亥时三刻，朔月阴潮如期而至|我拉着许照的手，一路跌跌撞撞冲上了后山红泥坡/, time: '第三夜 · 亥时', place: '后山红泥坡' },
  { id: 'ce1', test: /二十三天后的上元夜，山脚下的小城/, time: '二十三日后', place: '魂灯阁' },
  { id: 'ce2', test: /第二年上元，山下的灯市比往年更热闹/, time: '次年上元', place: '山下灯市' },
  { id: 'ce3', test: /又是一年上元夜/, time: '多年后 · 上元', place: '魂灯阁' },
  { id: 'ce4', test: /春初的小灯节夜里/, time: '数月后 · 春夜', place: '新址灯阁' },
  { id: 'ce5', test: /二十三天后的上元夜。/, time: '二十三日后', place: '老松树下' },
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

  // 1. 骤然抽声（名场面抽干配乐与环境音）
  if (/贴着我说话，我耳朵要热半天|鼓起腮帮子|两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|大雪穿过她的肩头|屏住了气|可她脚下的雪地上，空空荡荡|竟然一个字也反驳不出来|啪嗒。$/.test(text)) {
    setBgm('silence', 0, 75);
    setAmbience('silence', 0, 60);
    updateStage({ vignette: 'cold' });
  }
  // 2. 分幕 BGM + 环境底噪 + 动态氛围
  else if (/我正往灯里添油|三百多盏魂灯|天黑得比往常早|我一路跑回灯阁|酉时，天色彻底沉了下来/.test(text)) {
    setBgm('tower', 0.58, 1200);
    setAmbience('tower', 0.42, 900);
    updateStage({ fx: 'embers', vignette: 'soft' });
  } else if (/雪下了一夜|大雪封山的第二日|连下两日的大雪/.test(text)) {
    setBgm('tower', 0.54, 1200);
    setAmbience('snow', 0.44, 900);
    updateStage({ fx: 'snow', vignette: 'soft' });
  } else if (/姜汤|热气扑在我脸上|三年前的腊月，山道上还没那么多|申时，雪终于小了些/.test(text) && !/灯市|再也没有人|没放糖|最后一碗姜汤|手烫出泡/.test(text)) {
    setBgm('warmth', 0.62, 1400);
    setAmbience('snow', 0.24, 1000);
    updateStage({ fx: 'warm', vignette: 'warm' });
  } else if (/大殿里不生火|早课念到一半|午时，雪势稍歇|早课草草散场|未时刚过，刚刚放晴半日的天色/.test(text)) {
    setBgm('hall', 0.6, 1200);
    setAmbience('snow', 0.26, 900);
    updateStage({ fx: 'calm', vignette: 'tense' });
  } else if (/散了课，孟铎|未时，我踩着雪赶到回廊尽头的雪亭|我推开竹门走出来时，孟铎/.test(text)) {
    setBgm('hall', 0.62, 1100);
    setAmbience('snow', 0.46, 850);
    updateStage({ fx: 'snow', vignette: 'tense' });
  } else if (/她没有甩开我的手，反而自己把青袖往上挽了半寸|回忆收束。夜风卷起碎雪|三年前的春夜，雷声滚过山巅/.test(text)) {
    setBgm('farewell', 0.64, 1300);
    setAmbience('snow', 0.4, 900);
    updateStage({ fx: 'blizzard', vignette: 'cold' });
  } else if (/戌时，暴雪遮天蔽日|一道墨黑身影凌空掠上|亥时三刻，朔月阴潮如期而至|轰然复燃/.test(text)) {
    setBgm('clash', 0.64, 1050);
    setAmbience('snow', 0.6, 800);
    updateStage({ fx: 'blizzard', vignette: 'tense' });
  } else if (/我拉着许照的手，一路跌跌撞撞冲上了后山红泥坡|许照轻轻挣开了我的手/.test(text)) {
    setBgm('farewell', 0.66, 1300);
    setAmbience('snow', 0.62, 850);
    updateStage({ fx: 'rift', vignette: 'cold' });
  } else if (/那一夜子时，后山红泥坡的裂隙彻底合死了|那一夜之后，裂隙彻底安分了|第二年上元，山下的灯市/.test(text)) {
    setBgm('farewell', 0.6, 1500);
    setAmbience('tower', 0.28, 1000);
    updateStage({ fx: 'embers', vignette: 'soft' });
  } else if (/春初的小灯节夜里|二十三天后的上元夜。|大雪终于彻底停了/.test(text)) {
    setBgm('reunion', 0.66, 1600);
    setAmbience('silence', 0, 1000);
    updateStage({ fx: 'warm', vignette: 'warm' });
  }

  // 3. 精准剧情拟音
  if (/脚下的青石板狠狠一震|脚下的木楼板轻轻颤了一下|后山深处猛地滚来一声沉闷的雪震|脚下青砖隐隐一震|许照整个人猛地一晃|整个后山红泥坡剧烈震颤/.test(text)) {
    playQuake();
  } else if (/烫！|啪的一声|摔碎在地|身后山风骤裂|轰！大殿朱漆木门|轰——！|哐当一声脆响/.test(text)) {
    playSfxFile('thud', 0.84);
  } else if (/灯簿翻到新的一页|八个字，我写了很久|灯簿摊在桌上|按在封皮上|将随身那本青布灯簿|合上手中厚重的灯簿/.test(text)) {
    playSfxFile('page', 0.72);
  } else if (/石阶上有个人|一路跌跌撞撞冲上|跑下石阶|踏雪追至|踩着齐膝深的积雪/.test(text)) {
    playSfxFile('snow', 0.62);
  } else if (/递过来一碗姜汤|舀起一勺|倒掉|冷茶尽数泼在了/.test(text)) {
    playSfxFile('pour', 0.6);
  } else if (/推开灯阁的木窗|推开了寒泉药庐|转身拉开了门闩|木门合上|推开了冲满暴雪的灯阁木门/.test(text)) {
    playSfxFile('door', 0.66);
  } else if (/钟绳就垂在窗外|三声沉闷急促的执法聚众铁钟|青铜古钟长鸣/.test(text)) {
    playSfxFile('bell', 0.78);
  } else if (/火折子/.test(text)) {
    playSpark(0.28);
  } else if (/剑光劈开了|长剑清啸出鞘|一道墨黑身影凌空掠上|山下风雪里隐约传来孟铎长剑/.test(text)) {
    playSword();
  } else if (/轰然复燃|暖黄色的灯火冲天而起|那片雪刚一碰到她的睫毛/.test(text)) {
    playWarmFlame();
  }
}
