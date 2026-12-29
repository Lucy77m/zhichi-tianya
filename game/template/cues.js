// 声音：Web Audio API 统一混音（配乐、环境底噪、拟音、骤然抽声，兼容 iOS Safari 音量与淡入淡出）。
// 也管正文的轻微震动、慢吐字、画面氛围、分情绪镜头、时辰卡、道具特写、读档同步与场景图静默预加载。按台词触发，改字要同步改这里。
import { artUrl } from './paintings.mjs';

const SOUND_KEY = 'zcty2026:sound:v1';
const VOL_BGM_KEY = 'zcty2026:vol:bgm';
const VOL_AMB_KEY = 'zcty2026:vol:amb';
const VOL_SFX_KEY = 'zcty2026:vol:sfx';

const BGM_URLS = {
  tower: './game/bgm/tower.mp3',
  warmth: './game/bgm/warmth.mp3',
  hall: './game/bgm/hall.mp3',
  apothecary: './game/bgm/apothecary.mp3',
  trial: './game/bgm/trial.mp3',
  clash: './game/bgm/clash.mp3',
  farewell: './game/bgm/farewell.mp3',
  reunion: './game/bgm/reunion.mp3',
};

export const BGM_CATALOG = [
  {
    id: 'tower',
    title: '灯阁守夜',
    piece: '平沙落雁',
    score: '明清古谱',
    performer: 'Charlie Huang',
    license: 'CC BY 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.5/',
    scenes: '标题 · 魂灯阁 · 雪阶',
    note: '静夜添油，雪落檐下。三百盏灯各自微微摇晃，独有一盏暗了下去。',
  },
  {
    id: 'warmth',
    title: '姜汤与约',
    piece: '秋风词',
    score: '《梅庵琴谱》',
    performer: 'Charlie Huang',
    license: 'CC BY 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.5/',
    scenes: '楼下姜汤 · 兔子灯 · 守岁',
    note: '碗上的豁口总是转向自己。红糖半勺，上元灯市，还剩十七天。',
  },
  {
    id: 'hall',
    title: '大殿暗涌',
    piece: '佩兰',
    score: '《天闻阁琴谱》',
    performer: 'Charlie Huang',
    license: 'CC BY 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.5/',
    scenes: '早课 · 大殿 · 晚饭',
    note: '大殿里不生火。一句「诸灯安好」，问的是灯，看的却是对面的眼睛。',
  },
  {
    id: 'apothecary',
    title: '寒泉孤影',
    piece: '孔子读易',
    score: '《天闻阁琴谱》(1876)',
    performer: 'Charlie Huang',
    license: 'CC BY 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.5/',
    scenes: '寒泉药庐 · 雪亭 · 冷院',
    note: '苦药味里压着三只空格子，三十年没到前山来过的人，独自在院中守着旧账。',
  },
  {
    id: 'trial',
    title: '当面问卷',
    piece: '神人畅',
    score: '《西麓堂琴统》(1549)',
    performer: 'Charlie Huang',
    license: 'CC BY-SA 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.5/',
    scenes: '药庐对质 · 大殿对质',
    note: '把灯簿里的毛边与刮薄的名字摆上台面。每一问，都不留退路。',
  },
  {
    id: 'clash',
    title: '风雪拔剑',
    piece: '流水',
    score: '《天闻阁琴谱》',
    performer: 'Charlie Huang',
    license: 'CC BY 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.5/',
    scenes: '山门风雪 · 除夕山口',
    note: '左手持剑，独守山口。风雪最紧的那一夜，退无可退。',
  },
  {
    id: 'farewell',
    title: '旧夜离声',
    piece: '阳关三叠',
    score: '《琴学入门》',
    performer: 'Charlie Huang',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    scenes: '摊牌 · 春雨夜 · 红泥坡 · 结局一/二',
    note: '春雨里的那一剑，门槛外站了一夜的脚印，红泥坡上差着的一个时辰。',
  },
  {
    id: 'reunion',
    title: '上元重逢',
    piece: '醉渔唱晚',
    score: '《西麓堂琴统》',
    performer: 'Charlie Huang',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    scenes: '真结局《再点》· 上元灯市',
    note: '山下的灯，灭了还能再点。老松树下那一句——昨晚睡得好不好？',
  },
];

const AMB_URLS = {
  snow: './game/audio/amb_snow.mp3',
  tower: './game/audio/amb_tower.mp3',
  rain: './game/audio/amb_rain.mp3',
};

const SFX_URLS = {
  page: './game/audio/se_page.mp3',
  snow: './game/audio/se_snow.mp3',
  pour: './game/audio/se_pour.mp3',
  door: './game/audio/se_door.mp3',
  knock: './game/audio/se_knock.mp3',
  thud: './game/audio/se_thud.mp3',
  bell: './game/audio/se_bell.mp3',
  firecracker: './game/audio/se_firecracker.mp3',
  note: './game/audio/se_note.mp3',
  click: './game/audio/se_click.mp3',
};

const BGM_CACHE_LIMIT = 4;
const SYNTH_GAIN_SCALE = 0.34;
const isBrowser = () => typeof window !== 'undefined';
const isPortable = () => isBrowser() && Boolean(globalThis.__ZCTY_ART__);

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
let hiddenByPage = false;
let suppressEscapeUpUntil = 0;

export function suppressEscapePanic() {
  suppressEscapeUpUntil = Date.now() + 1000;
}
let currentBgmName = '';
let bgmDesiredGain = 0.62;
let currentAmbName = '';
let ambDesiredGain = 0.48;
let lastLine = '';
let stageSyncedInSession = false;

// ---------- Web Audio API 混音总线 ----------
let ac = null;
let masterBus = null;
let bgmBus = null;
let ambBus = null;
let sfxBus = null;
let synthBus = null;
let acousticFilter = null;  // 配乐与底噪共用的声场滤波（clear / muffled / memory）
let acoustics = 'clear';
let webAudioBroken = false;
let iosSilentPrimed = false;

let currentBgmNode = null; // { name, src, gain, stopTimer }
let currentAmbNode = null; // { name, src, gain, stopTimer }
let bgmSeq = 0;
let ambSeq = 0;
let bgmLoadingSeq = 0;
let bgmLoadingName = '';
let ambLoadingSeq = 0;
let ambLoadingName = '';

// 设置页试听临时状态
let bgmPreviewTimer = null;
let bgmPreviewSnap = null;
let ambPreviewTimer = null;
let ambPreviewSnap = null;

// 原始字节缓存（未解锁前可预取）与解码后 AudioBuffer 缓存
const rawCache = new Map();       // url -> ArrayBuffer
const rawPending = new Map();     // url -> Promise<ArrayBuffer>
const decodedCache = new Map();   // url -> AudioBuffer
const decodePending = new Map();  // url -> Promise<AudioBuffer>
const bgmLru = [];                // 最近使用的 BGM url

// 降级路径（仅在无 Web Audio API 或解码彻底失败时使用）
const fallbackBgmPool = new Map();
const fallbackAmbPool = new Map();
const fallbackSfxPool = new Map();
const fallbackTimers = new WeakMap();
let fallbackBgmEl = null;
let fallbackAmbEl = null;

function setAudioSessionPlayback() {
  try {
    if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback';
    }
  } catch {}
}

function rampGain(param, target, ms, ctx) {
  if (!param || !ctx) return;
  const now = ctx.currentTime;
  const end = Math.max(0, Math.min(1.5, target));
  const dur = Math.max(0, ms / 1000);
  if (typeof param.cancelAndHoldAtTime === 'function') {
    try { param.cancelAndHoldAtTime(now); }
    catch { param.cancelScheduledValues(now); }
  } else {
    param.cancelScheduledValues(now);
  }
  if (dur <= 0.015) {
    param.setValueAtTime(end, now);
  } else {
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(end, now + dur);
  }
}

// 隔着一道门只剩低频；回忆里去掉一点高频；其余时候全开。
const ACOUSTIC_FREQ = { clear: 20000, memory: 2600, muffled: 680 };
function acousticFreq(name) {
  const top = ac ? ac.sampleRate * 0.45 : 20000;
  return Math.min(top, ACOUSTIC_FREQ[name] || ACOUSTIC_FREQ.clear);
}
function setAcoustics(name) {
  const next = ACOUSTIC_FREQ[name] ? name : 'clear';
  if (next === acoustics) return;
  // 门闩一拔声音就进来；关上和入梦要慢一些。
  const dur = acoustics === 'muffled' ? 0.42 : next === 'muffled' ? 0.7 : 1.4;
  acoustics = next;
  if (!ac || !acousticFilter) return;
  const f = acousticFilter.frequency;
  const now = ac.currentTime;
  const from = Math.max(40, f.value);
  f.cancelScheduledValues(now);
  f.setValueAtTime(from, now);
  f.exponentialRampToValueAtTime(acousticFreq(next), now + dur);
}
export function getAcoustics() {
  return { name: acoustics, frequency: acousticFilter ? acousticFilter.frequency.value : acousticFreq(acoustics) };
}

function ensureAc() {
  if (webAudioBroken || !isBrowser()) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) {
    webAudioBroken = true;
    return null;
  }
  if (!ac) {
    try {
      ac = new AC();
      masterBus = ac.createGain();
      bgmBus = ac.createGain();
      ambBus = ac.createGain();
      sfxBus = ac.createGain();
      synthBus = ac.createGain();

      masterBus.gain.value = enabled && !hiddenByPage ? 1 : 0;
      bgmBus.gain.value = bgmVol / 100;
      ambBus.gain.value = ambVol / 100;
      sfxBus.gain.value = sfxVol / 100;
      synthBus.gain.value = SYNTH_GAIN_SCALE;

      acousticFilter = ac.createBiquadFilter();
      acousticFilter.type = 'lowpass';
      acousticFilter.Q.value = 0.5;
      acousticFilter.frequency.value = acousticFreq(acoustics);
      bgmBus.connect(acousticFilter);
      ambBus.connect(acousticFilter);
      acousticFilter.connect(masterBus);
      sfxBus.connect(masterBus);
      synthBus.connect(sfxBus);
      masterBus.connect(ac.destination);

      ac.onstatechange = () => {
        if (!ac) return;
        if (ac.state === 'running' && enabled && !hiddenByPage) {
          if (masterBus) rampGain(masterBus.gain, 1, 140, ac);
          resumePendingTracks();
        }
      };
    } catch {
      webAudioBroken = true;
      ac = null;
      return null;
    }
  }
  if (!iosSilentPrimed && ac) {
    iosSilentPrimed = true;
    try {
      const silent = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = silent;
      src.connect(ac.destination);
      src.start(0);
    } catch {}
  }
  if ((ac.state === 'suspended' || ac.state === 'interrupted') && enabled && !hiddenByPage) {
    ac.resume().then(() => {
      if (ac && ac.state === 'running' && enabled && !hiddenByPage) {
        if (masterBus) rampGain(masterBus.gain, 1, 120, ac);
        resumePendingTracks();
      }
    }).catch(() => {});
  }
  return ac;
}

function decodeAudio(ctx, arrayBuf) {
  const copy = arrayBuf.slice(0);
  return new Promise((resolve, reject) => {
    try {
      const maybePromise = ctx.decodeAudioData(copy, resolve, reject);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(resolve, reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

function fetchRawAudio(url) {
  if (rawCache.has(url)) return Promise.resolve(rawCache.get(url));
  if (rawPending.has(url)) return rawPending.get(url);
  if (typeof fetch !== 'function') return Promise.reject(new Error('fetch unavailable'));
  const p = fetch(url)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then(buf => {
      rawPending.delete(url);
      rawCache.set(url, buf);
      return buf;
    })
    .catch(err => {
      rawPending.delete(url);
      throw err;
    });
  rawPending.set(url, p);
  return p;
}

function touchBgmLru(url) {
  const idx = bgmLru.indexOf(url);
  if (idx >= 0) bgmLru.splice(idx, 1);
  bgmLru.push(url);
  while (bgmLru.length > BGM_CACHE_LIMIT) {
    const oldest = bgmLru.shift();
    if (oldest && oldest !== BGM_URLS[currentBgmName]) {
      decodedCache.delete(oldest);
      rawCache.delete(oldest);
    }
  }
}

function loadAudioBuffer(ctx, url, isBgm = false) {
  if (decodedCache.has(url)) {
    if (isBgm) touchBgmLru(url);
    return Promise.resolve(decodedCache.get(url));
  }
  if (decodePending.has(url)) return decodePending.get(url);
  const p = fetchRawAudio(url)
    .then(buf => decodeAudio(ctx, buf))
    .then(decoded => {
      decodePending.delete(url);
      decodedCache.set(url, decoded);
      if (isBgm) {
        rawCache.delete(url);
        touchBgmLru(url);
      }
      return decoded;
    })
    .catch(err => {
      decodePending.delete(url);
      throw err;
    });
  decodePending.set(url, p);
  return p;
}

function stopLoopNode(node, fadeMs, ctx) {
  if (!node) return;
  if (node.stopTimer) {
    clearTimeout(node.stopTimer);
    node.stopTimer = null;
  }
  if (ctx && node.gain) {
    rampGain(node.gain.gain, 0, fadeMs, ctx);
  }
  const wait = Math.max(30, fadeMs + 60);
  node.stopTimer = setTimeout(() => {
    try { node.src.stop(); } catch {}
    try { node.src.disconnect(); } catch {}
    try { node.gain.disconnect(); } catch {}
  }, wait);
}

// ---------- HTMLAudio 降级辅助 ----------
function fadeFallbackAudio(el, targetVol, ms, onDone) {
  if (!el) return;
  const prev = fallbackTimers.get(el);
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
    el.volume = Math.max(0, Math.min(1, start + (end - start) * (step / steps)));
    if (step >= steps) {
      clearInterval(timer);
      fallbackTimers.delete(el);
      el.volume = end;
      if (onDone) onDone();
    }
  }, 30);
  fallbackTimers.set(el, timer);
}

function bgmFallbackTarget() { return enabled ? Math.min(1, (bgmVol / 100) * bgmDesiredGain) : 0; }
function ambFallbackTarget() { return enabled ? Math.min(1, (ambVol / 100) * ambDesiredGain) : 0; }

function playFallbackLoop(kind, name, url, targetVol, fadeMs) {
  if (typeof Audio === 'undefined') return;
  const pool = kind === 'bgm' ? fallbackBgmPool : fallbackAmbPool;
  const old = kind === 'bgm' ? fallbackBgmEl : fallbackAmbEl;
  let next = pool.get(name);
  if (!next) {
    next = new Audio(url);
    next.loop = true;
    next.preload = 'auto';
    pool.set(name, next);
  }
  if (old === next) {
    fadeFallbackAudio(next, targetVol, fadeMs);
    return;
  }
  next.volume = 0;
  if (kind === 'bgm') fallbackBgmEl = next;
  else fallbackAmbEl = next;
  next.play().then(() => {
    const active = kind === 'bgm' ? fallbackBgmEl : fallbackAmbEl;
    if (active === next) fadeFallbackAudio(next, targetVol, fadeMs);
  }).catch(() => {});
  if (old) {
    fadeFallbackAudio(old, 0, Math.min(fadeMs, 900), () => { try { old.pause(); } catch {} });
  }
}

// ---------- 舞台氛围与分情绪镜头状态 ----------
const listeners = new Set();
let stageState = {
  fx: 'embers',       // 'embers' | 'snow' | 'blizzard' | 'rain' | 'rift' | 'warm' | 'calm'
  vignette: 'soft',   // 'soft' | 'tense' | 'cold' | 'warm'
  era: 'present',     // 'present' | 'mem3' | 'mem30'
  prop: null,         // null | note | map | slip | seal | paper
  camera: 'drift',    // 'drift' | 'push' | 'still' | 'warmBloom'
  shot: 'wide',       // 'wide' | 'left' | 'right' | 'close'  长单图里的取景
  light: null,        // null | 'dim' | 'relit' | 'ember' | 'emberHold' | 'ignite' | 'snuff' | 'dark'
  acoustics: 'clear', // 'clear' | 'muffled' | 'memory'
  chapterId: '',      // 当前所在章节，供按场合判断的演出使用
  chapter: null,      // { id, time, place, seq }
  chapterSeq: 0,
};
let lastChapterId = '';
let trialAudioSnap = null;

const NOTE_BASE_ORDER = [
  '碗上的豁口朝自己。',
  '周莹，辫子上的红棉绳，是我给的。',
  '孟铎，别看他右手。',
  '师尊问灯，答诸灯安好。',
];

// 设置页要翻开才装载，关掉的动态氛围得在开场就认得。
if (typeof document !== 'undefined' && document.documentElement) {
  try { document.documentElement.dataset.zctyFx = localStorage.getItem('zcty2026:fx:v1') === '0' ? 'off' : 'on'; } catch {}
}

function syncStageDataset(state) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const data = document.documentElement.dataset;
  data.zctyCam = state.camera || 'drift';
  data.zctyShot = state.shot || 'wide';
  data.zctyLight = state.light || 'none';
  data.zctyAcoustics = state.acoustics || 'clear';
}

function emitStage() {
  syncStageDataset(stageState);
  for (const fn of listeners) {
    try { fn(stageState); } catch {}
  }
}

syncStageDataset(stageState);

export function getStageState() { return stageState; }

export function subscribeStageState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function sameProp(a, b) {
  if (a === b) return true;
  if (!a || !b || a.type !== b.type) return false;
  if (a.type === 'map') return a.reveal === b.reveal;
  if (a.type === 'slip') return a.stage === b.stage;
  if (a.type === 'paper') return a.side === b.side;
  if (a.type === 'seal') {
    return a.mode === b.mode
      && a.lines.length === b.lines.length
      && a.lines.every((l, i) => l === b.lines[i]);
  }
  if (a.type === 'note') {
    return a.emphasizeLast === b.emphasizeLast
      && a.lines.length === b.lines.length
      && a.lines.every((l, i) => l === b.lines[i]);
  }
  return false;
}

function updateStage(patch) {
  const next = { ...stageState, ...patch };
  if (
    next.fx === stageState.fx &&
    next.vignette === stageState.vignette &&
    next.era === stageState.era &&
    next.camera === stageState.camera &&
    next.shot === stageState.shot &&
    next.light === stageState.light &&
    next.acoustics === stageState.acoustics &&
    next.chapterId === stageState.chapterId &&
    sameProp(next.prop, stageState.prop) &&
    next.chapter === stageState.chapter
  ) return;
  stageState = next;
  setAcoustics(next.acoustics);
  emitStage();
}

export function resetStageSession() {
  stopAudioPreview();
  lastLine = '';
  lastChapterId = '';
  trialAudioSnap = null;
  stageSyncedInSession = true;
  updateStage({ fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', shot: 'wide', light: null, acoustics: 'clear', chapterId: '', chapter: null });
}

export function resetCueLineCache() {
  lastLine = '';
}

export function prepareContinueSync() {
  stopAudioPreview();
  lastLine = '';
  stageSyncedInSession = false;
}

export function isStageSynced() {
  return stageSyncedInSession;
}

// ---------- 静默场景图预加载 ----------
const TITLE_PRELOAD_ART = [
  'lotus', 'embers', 'ink', 'cold', 'kitchen', 'ginger', 'hands', 'look_back',
];

const CHAPTER_ART = {
  c1: ['lotus', 'embers', 'ink', 'cold', 'kitchen', 'snow_steps', 'ginger', 'hands', 'look_back'],
  c2: ['ginger', 'hands', 'look_back', 'assembly', 'master', 'whisper', 'worried'],
  c3: ['assembly', 'master', 'whisper', 'worried', 'rival', 'boots', 'right_hand'],
  c4: ['rival', 'boots', 'right_hand', 'cold', 'kitchen', 'visitor', 'lamp', 'still', 'smile', 'ink', 'candle', 'question'],
  c5: ['visitor', 'lamp', 'still', 'smile', 'candle', 'question', 'zhouying_door', 'master_confront', 'frost_wrist', 'snow_steps', 'supper_hall'],
  c6: ['supper_hall', 'lotus', 'assembly', 'master', 'snow_steps', 'torn_ledger'],
  c7: ['lotus', 'assembly', 'master', 'torn_ledger', 'snow_steps', 'ginger', 'hands'],
  c8: ['snow_steps', 'ginger', 'hands', 'assembly', 'master', 'rival'],
  c9: ['assembly', 'master', 'rival', 'lotus', 'zhouying_door', 'lamp', 'ink'],
  c10: ['lotus', 'zhouying_door', 'lamp', 'ink', 'linsu_apothecary', 'snow_pavilion', 'red_mud_slope', 'right_hand'],
  c11a: ['linsu_apothecary', 'snow_steps', 'snow_pavilion', 'red_mud_slope', 'right_hand', 'fourth_move', 'rabbit_needle'],
  c12a: ['snow_pavilion', 'red_mud_slope', 'right_hand', 'linsu_apothecary', 'snow_steps', 'fourth_move', 'rabbit_needle'],
  c11b: ['linsu_apothecary', 'snow_steps', 'fourth_move', 'rabbit_needle', 'ginger', 'lotus'],
  c12b: ['snow_pavilion', 'red_mud_slope', 'right_hand', 'fourth_move', 'rabbit_needle', 'ginger', 'lotus'],
  c13: ['fourth_move', 'rabbit_needle', 'ginger', 'lotus'],
  c14: ['ginger', 'lotus', 'frost_wrist', 'pillar_story', 'door_footprints'],
  c15: ['lotus', 'frost_wrist', 'pillar_story', 'door_footprints', 'master_sweep', 'no_shadow_snow'],
  c15b: ['master_sweep', 'no_shadow_snow', 'zhouying_door'],
  c16: ['no_shadow_snow', 'zhouying_door', 'linsu_dumplings', 'rain_duel'],
  c17: ['linsu_dumplings', 'rain_duel', 'cold_yard_axe'],
  c18: ['rain_duel', 'cold_yard_axe', 'lotus', 'return_two_drops'],
  c19: ['cold_yard_axe', 'lotus', 'return_two_drops', 'assembly', 'master_confront', 'master_cushion', 'mem_shenhe_door', 'hall_confront'],
  c20: ['assembly', 'master_confront', 'master_cushion', 'mem_shenhe_door', 'hall_confront', 'lotus', 'lamp', 'cold', 'zhouying_door', 'empty_shelf', 'snow_ashes', 'long_night', 'red_mud_slope', 'break_array'],
  c20b: ['mem_shenhe_door', 'master_cushion', 'master_confront', 'hall_confront'],
  c21: ['lotus', 'lamp', 'cold', 'zhouying_door', 'snow_steps', 'left_sword', 'master_confront'],
  c22: ['snow_steps', 'left_sword', 'master_confront', 'red_mud_slope', 'fading_spirit', 'two_drops'],
  c23: ['red_mud_slope', 'fading_spirit', 'two_drops', 'relight_flame', 'reunion_pine', 'snow_ashes', 'lantern_market', 'break_array'],
  ce1: ['empty_shelf', 'assembly', 'snow_ashes', 'lantern_market', 'long_night', 'reunion_pine', 'ink', 'cold'],
  ce2: ['long_night', 'snow_ashes'],
  ce3: ['assembly', 'empty_shelf'],
};

const preloadedArt = new Set();
const preloadQueue = [];
const decodedArtKeep = new Map();
const MAX_DECODED_ART_KEEP = 18;
let preloadActive = 0;

function isSaveData() {
  try { return Boolean(navigator.connection && navigator.connection.saveData); }
  catch { return false; }
}

function pumpPreload() {
  if (!isBrowser() || typeof Image === 'undefined' || isPortable()) return;
  const limit = isSaveData() ? 1 : 2;
  while (preloadActive < limit && preloadQueue.length > 0) {
    const id = preloadQueue.shift();
    if (!id) continue;
    preloadActive++;
    const img = new Image();
    img.decoding = 'async';
    const done = () => {
      preloadActive = Math.max(0, preloadActive - 1);
      pumpPreload();
    };
    img.onload = () => {
      decodedArtKeep.set(id, img);
      while (decodedArtKeep.size > MAX_DECODED_ART_KEEP) {
        const firstKey = decodedArtKeep.keys().next().value;
        decodedArtKeep.delete(firstKey);
      }
      if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(done);
      else done();
    };
    img.onerror = done;
    img.src = artUrl(id);
  }
}

export function preloadArt(ids) {
  if (!isBrowser() || typeof Image === 'undefined' || isPortable() || !Array.isArray(ids)) return;
  const list = isSaveData() ? ids.slice(0, 4) : ids;
  for (const id of list) {
    if (!id || preloadedArt.has(id)) continue;
    preloadedArt.add(id);
    preloadQueue.push(id);
  }
  pumpPreload();
}

// 每章之后会接上的配乐。进章后趁空闲先取原始文件，换曲时不用等。
const CHAPTER_AUDIO = {
  c1: ['warmth'], c2: ['hall'], c3: ['hall', 'tower'], c4: ['tower'], c5: ['hall', 'farewell'], c6: ['tower'],
  c7: ['hall'], c8: ['hall'], c9: ['tower', 'apothecary'], c10: ['apothecary'],
  c11a: ['apothecary', 'warmth'], c12a: ['apothecary', 'warmth'], c11b: ['warmth'], c12b: ['warmth'],
  c13: ['warmth', 'tower'], c14: ['tower', 'farewell'], c15: ['farewell', 'tower'], c15b: ['warmth'],
  c16: ['apothecary', 'trial'], c17: ['trial', 'farewell'], c18: ['apothecary'], c19: ['tower', 'hall'],
  c20: ['trial', 'farewell'], c20b: ['hall', 'tower'], c21: ['clash'], c22: ['farewell'],
  c23: ['clash', 'reunion'], ce1: [], ce2: [], ce3: [],
};

function preloadChapterAudio(chapterId) {
  const names = CHAPTER_AUDIO[chapterId];
  if (!names?.length || !isBrowser() || isPortable() || !enabled || isSaveData()) return;
  const run = () => {
    if (!enabled) return;
    for (const name of names) {
      const url = BGM_URLS[name];
      if (url && name !== currentBgmName && !decodedCache.has(url)) fetchRawAudio(url).catch(() => {});
    }
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 1500);
}

export function preloadTitleArt() {
  if (!isBrowser() || isPortable()) return;
  const run = () => preloadArt(TITLE_PRELOAD_ART);
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 1200 });
  } else {
    setTimeout(run, 350);
  }
}

// ---------- 三层声音控制 API ----------
export function setBgm(name, gain = 0.62, fadeMs = 1350) {
  bgmDesiredGain = gain;
  if (!name || name === 'silence') {
    currentBgmName = 'silence';
    bgmLoadingName = '';
    bgmLoadingSeq = 0;
    bgmSeq++;
    if (currentBgmNode) {
      const old = currentBgmNode;
      currentBgmNode = null;
      stopLoopNode(old, fadeMs, ac);
    }
    if (fallbackBgmEl) {
      const old = fallbackBgmEl;
      fallbackBgmEl = null;
      fadeFallbackAudio(old, 0, fadeMs, () => { try { old.pause(); } catch {} });
    }
    return;
  }

  const url = BGM_URLS[name];
  if (!url) return;

  if (name === currentBgmName) {
    if (currentBgmNode && ac) {
      rampGain(currentBgmNode.gain.gain, gain, Math.min(fadeMs, 800), ac);
      return;
    }
    if (fallbackBgmEl && !fallbackBgmEl.paused) {
      fadeFallbackAudio(fallbackBgmEl, bgmFallbackTarget(), Math.min(fadeMs, 800));
      return;
    }
    if (bgmLoadingName === name && bgmLoadingSeq === bgmSeq) {
      return;
    }
  }

  currentBgmName = name;
  const seq = ++bgmSeq;
  if (!enabled || !unlocked || isPortable()) {
    bgmLoadingName = '';
    bgmLoadingSeq = 0;
    if (isBrowser() && !isPortable() && enabled) fetchRawAudio(url).catch(() => {});
    return;
  }

  const ctx = ensureAc();
  if (!ctx || !bgmBus) {
    bgmLoadingName = '';
    bgmLoadingSeq = 0;
    playFallbackLoop('bgm', name, url, bgmFallbackTarget(), fadeMs);
    return;
  }

  bgmLoadingName = name;
  bgmLoadingSeq = seq;
  loadAudioBuffer(ctx, url, true).then(buffer => {
    if (bgmLoadingSeq === seq) { bgmLoadingName = ''; bgmLoadingSeq = 0; }
    if (seq !== bgmSeq || currentBgmName !== name || !enabled) return;
    const old = currentBgmNode;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    src.connect(g);
    g.connect(bgmBus);
    src.start(0);
    const node = { name, src, gain: g, stopTimer: null };
    currentBgmNode = node;
    rampGain(g.gain, bgmDesiredGain, fadeMs, ctx);
    if (old) stopLoopNode(old, Math.min(fadeMs, 950), ctx);
  }).catch(() => {
    if (bgmLoadingSeq === seq) { bgmLoadingName = ''; bgmLoadingSeq = 0; }
    if (seq !== bgmSeq || currentBgmName !== name || !enabled) return;
    playFallbackLoop('bgm', name, url, bgmFallbackTarget(), fadeMs);
  });
}

export function setAmbience(name, gain = 0.46, fadeMs = 900) {
  ambDesiredGain = gain;
  if (!name || name === 'silence') {
    currentAmbName = 'silence';
    ambLoadingName = '';
    ambLoadingSeq = 0;
    ambSeq++;
    if (currentAmbNode) {
      const old = currentAmbNode;
      currentAmbNode = null;
      stopLoopNode(old, fadeMs, ac);
    }
    if (fallbackAmbEl) {
      const old = fallbackAmbEl;
      fallbackAmbEl = null;
      fadeFallbackAudio(old, 0, fadeMs, () => { try { old.pause(); } catch {} });
    }
    return;
  }

  const url = AMB_URLS[name];
  if (!url) return;

  if (name === currentAmbName) {
    if (currentAmbNode && ac) {
      rampGain(currentAmbNode.gain.gain, gain, Math.min(fadeMs, 600), ac);
      return;
    }
    if (fallbackAmbEl && !fallbackAmbEl.paused) {
      fadeFallbackAudio(fallbackAmbEl, ambFallbackTarget(), Math.min(fadeMs, 600));
      return;
    }
    if (ambLoadingName === name && ambLoadingSeq === ambSeq) {
      return;
    }
  }

  currentAmbName = name;
  const seq = ++ambSeq;
  if (!enabled || !unlocked || isPortable()) {
    ambLoadingName = '';
    ambLoadingSeq = 0;
    if (isBrowser() && !isPortable() && enabled) fetchRawAudio(url).catch(() => {});
    return;
  }

  const ctx = ensureAc();
  if (!ctx || !ambBus) {
    ambLoadingName = '';
    ambLoadingSeq = 0;
    playFallbackLoop('amb', name, url, ambFallbackTarget(), fadeMs);
    return;
  }

  ambLoadingName = name;
  ambLoadingSeq = seq;
  loadAudioBuffer(ctx, url, false).then(buffer => {
    if (ambLoadingSeq === seq) { ambLoadingName = ''; ambLoadingSeq = 0; }
    if (seq !== ambSeq || currentAmbName !== name || !enabled) return;
    const old = currentAmbNode;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    src.connect(g);
    g.connect(ambBus);
    src.start(0);
    const node = { name, src, gain: g, stopTimer: null };
    currentAmbNode = node;
    rampGain(g.gain, ambDesiredGain, fadeMs, ctx);
    if (old) stopLoopNode(old, Math.min(fadeMs, 700), ctx);
  }).catch(() => {
    if (ambLoadingSeq === seq) { ambLoadingName = ''; ambLoadingSeq = 0; }
    if (seq !== ambSeq || currentAmbName !== name || !enabled) return;
    playFallbackLoop('amb', name, url, ambFallbackTarget(), fadeMs);
  });
}

function playFallbackSfx(key, url, scale) {
  if (typeof Audio === 'undefined') return false;
  let el = fallbackSfxPool.get(key);
  if (!el) {
    el = new Audio(url);
    el.preload = 'auto';
    fallbackSfxPool.set(key, el);
  }
  try {
    el.currentTime = 0;
    el.volume = Math.max(0, Math.min(1, (sfxVol / 100) * scale));
    el.play().catch(() => {});
    return true;
  } catch { return false; }
}

function playSfxFile(key, scale = 0.72) {
  if (!enabled || sfxVol <= 0 || isPortable() || !isBrowser()) return false;
  const url = SFX_URLS[key];
  if (!url) return false;
  const ctx = ensureAc();
  if (!ctx || !sfxBus) return playFallbackSfx(key, url, scale);

  const fire = buffer => {
    if (!enabled || sfxVol <= 0 || !ac || !sfxBus) return;
    try {
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const g = ac.createGain();
      g.gain.value = scale;
      src.connect(g);
      g.connect(sfxBus);
      src.onended = () => {
        try { src.disconnect(); } catch {}
        try { g.disconnect(); } catch {}
      };
      src.start(0);
    } catch {}
  };

  const cached = decodedCache.get(url);
  if (cached) {
    fire(cached);
    return true;
  }
  loadAudioBuffer(ctx, url, false)
    .then(fire)
    .catch(() => playFallbackSfx(key, url, scale));
  return true;
}

function resumePendingTracks() {
  if (!enabled || !unlocked || hiddenByPage || isPortable()) return;
  if (
    currentBgmName && currentBgmName !== 'silence'
    && !currentBgmNode
    && (!fallbackBgmEl || fallbackBgmEl.paused)
    && !(bgmLoadingName === currentBgmName && bgmLoadingSeq === bgmSeq)
  ) {
    const target = currentBgmName;
    currentBgmName = '';
    setBgm(target, bgmDesiredGain, 950);
  }
  if (
    currentAmbName && currentAmbName !== 'silence'
    && !currentAmbNode
    && (!fallbackAmbEl || fallbackAmbEl.paused)
    && !(ambLoadingName === currentAmbName && ambLoadingSeq === ambSeq)
  ) {
    const target = currentAmbName;
    currentAmbName = '';
    setAmbience(target, ambDesiredGain, 800);
  }
}

if (isBrowser()) {
  const unlock = () => {
    unlocked = true;
    if (enabled) setAudioSessionPlayback();
    const ctx = ensureAc();
    if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted') && enabled && !hiddenByPage) {
      ctx.resume().then(() => {
        if (ac && masterBus && enabled && !hiddenByPage) rampGain(masterBus.gain, 1, 140, ac);
        resumePendingTracks();
      }).catch(() => {});
    } else {
      resumePendingTracks();
    }
  };
  for (const evt of ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown']) {
    window.addEventListener(evt, unlock, { passive: true });
  }
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Escape' && Date.now() < suppressEscapeUpUntil) {
      suppressEscapeUpUntil = 0;
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  const resumeFromBackground = () => {
    hiddenByPage = Boolean(typeof document !== 'undefined' && document.hidden);
    if (!ac || !masterBus) return;
    if (hiddenByPage) {
      rampGain(masterBus.gain, 0, 120, ac);
      ac.suspend().catch(() => {});
    } else if (enabled) {
      ac.resume().then(() => {
        if (ac && masterBus && enabled && !hiddenByPage) {
          rampGain(masterBus.gain, 1, 180, ac);
          resumePendingTracks();
        }
      }).catch(() => {});
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', resumeFromBackground);
  }
  window.addEventListener('pageshow', () => {
    if (enabled && unlocked && ac && (ac.state === 'suspended' || ac.state === 'interrupted')) {
      resumeFromBackground();
    }
  });
}

export function isSoundEnabled() { return enabled; }
export function getBgmVolume() { return bgmVol; }
export function getAmbVolume() { return ambVol; }
export function getSfxVolume() { return sfxVol; }

const soundListeners = new Set();
export function subscribeSound(fn) {
  soundListeners.add(fn);
  return () => soundListeners.delete(fn);
}
export function toggleSound() {
  setSoundEnabled(!enabled);
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  for (const fn of soundListeners) {
    try { fn(enabled); } catch {}
  }
  try { localStorage.setItem(SOUND_KEY, enabled ? '1' : '0'); } catch {}
  if (enabled) setAudioSessionPlayback();
  if (ac && masterBus) {
    rampGain(masterBus.gain, enabled && !hiddenByPage ? 1 : 0, 140, ac);
  }
  if (!enabled) {
    stopAudioPreview();
    if (fallbackBgmEl) fadeFallbackAudio(fallbackBgmEl, 0, 180, () => { try { fallbackBgmEl?.pause(); } catch {} });
    if (fallbackAmbEl) fadeFallbackAudio(fallbackAmbEl, 0, 180, () => { try { fallbackAmbEl?.pause(); } catch {} });
  } else {
    unlocked = true;
    ensureAc();
    resumePendingTracks();
  }
}

export function setBgmVolume(v) {
  bgmVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { localStorage.setItem(VOL_BGM_KEY, String(bgmVol)); } catch {}
  if (ac && bgmBus) rampGain(bgmBus.gain, bgmVol / 100, 90, ac);
  if (fallbackBgmEl && enabled) fadeFallbackAudio(fallbackBgmEl, bgmFallbackTarget(), 120);
}

export function setAmbVolume(v) {
  ambVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { localStorage.setItem(VOL_AMB_KEY, String(ambVol)); } catch {}
  if (ac && ambBus) rampGain(ambBus.gain, ambVol / 100, 90, ac);
  if (fallbackAmbEl && enabled) fadeFallbackAudio(fallbackAmbEl, ambFallbackTarget(), 120);
}

export function setSfxVolume(v) {
  sfxVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  try { localStorage.setItem(VOL_SFX_KEY, String(sfxVol)); } catch {}
  if (ac && sfxBus) rampGain(sfxBus.gain, sfxVol / 100, 60, ac);
}

export function stopAudioPreview() {
  if (bgmPreviewTimer) {
    clearTimeout(bgmPreviewTimer);
    bgmPreviewTimer = null;
  }
  if (bgmPreviewSnap) {
    const snap = bgmPreviewSnap;
    bgmPreviewSnap = null;
    if (snap.bgmName && snap.bgmName !== 'silence') setBgm(snap.bgmName, snap.bgmGain ?? 0.6, 480);
    else setBgm('silence', 0, 420);
  }
  if (ambPreviewTimer) {
    clearTimeout(ambPreviewTimer);
    ambPreviewTimer = null;
  }
  if (ambPreviewSnap) {
    const snap = ambPreviewSnap;
    ambPreviewSnap = null;
    if (snap.ambName && snap.ambName !== 'silence') setAmbience(snap.ambName, snap.ambGain ?? 0.4, 420);
    else setAmbience('silence', 0, 380);
  }
}

export function previewAudioTrack(kind) {
  if (!enabled || isPortable() || !isBrowser()) return false;
  unlocked = true;
  setAudioSessionPlayback();
  ensureAc();
  if (kind === 'sfx') {
    if (sfxVol <= 0) return false;
    return playSfxFile('note', 0.62);
  }
  if (kind === 'bgm') {
    if (bgmVol <= 0) return false;
    const isAudible = currentBgmName && currentBgmName !== 'silence'
      && (Boolean(currentBgmNode) || Boolean(fallbackBgmEl && !fallbackBgmEl.paused));
    if (isAudible && !bgmPreviewSnap) {
      if (ac && bgmBus) rampGain(bgmBus.gain, bgmVol / 100, 80, ac);
      return true;
    }
    if (!bgmPreviewSnap) {
      bgmPreviewSnap = { bgmName: currentBgmName, bgmGain: bgmDesiredGain };
    }
    if (bgmPreviewTimer) clearTimeout(bgmPreviewTimer);
    setBgm('tower', 0.62, 260);
    bgmPreviewTimer = setTimeout(() => {
      bgmPreviewTimer = null;
      const snap = bgmPreviewSnap;
      bgmPreviewSnap = null;
      if (!snap) return;
      if (snap.bgmName && snap.bgmName !== 'silence') setBgm(snap.bgmName, snap.bgmGain ?? 0.6, 520);
      else setBgm('silence', 0, 480);
    }, 2000);
    return true;
  }
  if (kind === 'amb') {
    if (ambVol <= 0) return false;
    const isAudible = currentAmbName && currentAmbName !== 'silence'
      && (Boolean(currentAmbNode) || Boolean(fallbackAmbEl && !fallbackAmbEl.paused));
    if (isAudible && !ambPreviewSnap) {
      if (ac && ambBus) rampGain(ambBus.gain, ambVol / 100, 80, ac);
      return true;
    }
    if (!ambPreviewSnap) {
      ambPreviewSnap = { ambName: currentAmbName, ambGain: ambDesiredGain };
    }
    if (ambPreviewTimer) clearTimeout(ambPreviewTimer);
    setAmbience('snow', 0.48, 240);
    ambPreviewTimer = setTimeout(() => {
      ambPreviewTimer = null;
      const snap = ambPreviewSnap;
      ambPreviewSnap = null;
      if (!snap) return;
      if (snap.ambName && snap.ambName !== 'silence') setAmbience(snap.ambName, snap.ambGain ?? 0.4, 480);
      else setAmbience('silence', 0, 440);
    }, 2000);
    return true;
  }
  return false;
}

export function stopAmbience() { setAmbience('silence', 0, 320); }

export function playTitleAtmosphere() {
  stopAudioPreview();
  lastLine = '';
  lastChapterId = '';
  stageSyncedInSession = false;
  updateStage({ fx: 'snow', vignette: 'soft', era: 'present', prop: null, camera: 'drift', shot: 'wide', light: null, acoustics: 'clear', chapterId: '', chapter: null });
  setBgm('tower', 0.52, 1400);
  setAmbience('snow', 0.34, 1200);
  preloadTitleArt();
  if (isBrowser() && !isPortable() && enabled) {
    fetchRawAudio(SFX_URLS.click).catch(() => {});
  }
}

export function playUiClick() { playSfxFile('click', 0.42); }
export function playPageFlip() { playSfxFile('page', 0.68); }
export function playClueChime() { playSfxFile('note', 0.56); }

export function getAudioState() {
  return {
    bgmName: currentBgmName,
    bgmGain: bgmDesiredGain,
    ambName: currentAmbName,
    ambGain: ambDesiredGain,
  };
}

export function snapshotAudio() {
  return {
    bgmName: currentBgmName,
    bgmGain: bgmDesiredGain,
    ambName: currentAmbName,
    ambGain: ambDesiredGain,
  };
}

export function restoreAudio(snap) {
  if (!snap) return;
  if (snap.bgmName) setBgm(snap.bgmName, snap.bgmGain ?? 0.6, 900);
  else setBgm('silence', 0, 600);
  if (snap.ambName) setAmbience(snap.ambName, snap.ambGain ?? 0.4, 800);
  else setAmbience('silence', 0, 600);
}

export function enterTrialAudio() {
  stopAudioPreview();
  if (currentBgmName !== 'trial') {
    trialAudioSnap = snapshotAudio();
  }
  setBgm('trial', 0.56, 850);
  setAmbience('silence', 0, 600);
}

export function exitTrialAudio() {
  const snap = trialAudioSnap;
  trialAudioSnap = null;
  if (currentBgmName === 'trial' && snap) {
    restoreAudio(snap);
  }
}

// ---------- 程序合成拟音（走 synthBus -> sfxBus -> masterBus） ----------
function playSpark(vol = 0.24) {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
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
  src.connect(bp); bp.connect(g); g.connect(synthBus);
  src.start(now);
}

function playQuake() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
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
  src.connect(lp); lp.connect(g); g.connect(synthBus);
  src.start(now);
}

function playSword() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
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
  noise.connect(hp); hp.connect(ng); ng.connect(synthBus);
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
    osc.connect(g); g.connect(synthBus);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

function playWarmFlame() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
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
    osc.connect(g); g.connect(synthBus);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

export function playBronzeChime() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
  const now = ctx.currentTime;
  for (const [freq, amp, dur] of [[1980, 0.18, 0.72], [2970, 0.12, 0.54], [4120, 0.08, 0.40], [5340, 0.04, 0.28]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g); g.connect(synthBus);
    osc.start(now); osc.stop(now + dur + 0.04);
  }
}

export function playPaperCut() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
  const now = ctx.currentTime;
  const dur = 0.42;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length;
    const env = Math.sin(Math.min(1, t * 6) * Math.PI * 0.5) * Math.pow(1 - t, 0.7);
    const rasp = 0.78 + 0.22 * Math.sin(i * 0.09);
    d[i] = (Math.random() * 2 - 1) * env * rasp;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1400, now);
  bp.frequency.exponentialRampToValueAtTime(3200, now + dur);
  bp.Q.value = 1.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.42, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp); bp.connect(g); g.connect(synthBus);
  src.start(now);
}

export function playBlowOut() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
  const now = ctx.currentTime;
  const dur = 0.46;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length;
    const env = Math.sin(Math.min(1, t * 3.5) * Math.PI * 0.5) * Math.pow(1 - t, 1.35);
    d[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(480, now);
  bp.frequency.exponentialRampToValueAtTime(200, now + dur);
  bp.Q.value = 0.9;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.55, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp); bp.connect(g); g.connect(synthBus);
  src.start(now);
}

export function playTrialBreak() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
  const now = ctx.currentTime;
  const sub = ctx.createOscillator();
  const subG = ctx.createGain();
  sub.type = 'triangle';
  sub.frequency.setValueAtTime(148, now);
  sub.frequency.exponentialRampToValueAtTime(56, now + 0.34);
  subG.gain.setValueAtTime(0.55, now);
  subG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  sub.connect(subG); subG.connect(synthBus);
  sub.start(now); sub.stop(now + 0.45);
  for (const [freq, amp, dur, delay] of [[587.33, 0.22, 0.85, 0.02], [880, 0.16, 0.72, 0.05], [1760, 0.08, 0.50, 0.06]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + delay);
    g.gain.setValueAtTime(0.001, now + delay);
    g.gain.linearRampToValueAtTime(amp, now + delay + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
    osc.connect(g); g.connect(synthBus);
    osc.start(now + delay); osc.stop(now + delay + dur + 0.04);
  }
}

export function playTrialMiss() {
  if (!enabled || sfxVol <= 0) return;
  const ctx = ensureAc();
  if (!ctx || !synthBus) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(98, now + 0.18);
  g.gain.setValueAtTime(0.32, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(g); g.connect(synthBus);
  osc.start(now); osc.stop(now + 0.24);
}

// 一段带包络的噪声：扫雪、布帘、运笔这类摩擦声都由它拼出来。
function noiseSweep(ctx, { at = 0, dur, from, to, q = 1, gain, type = 'bandpass', attack = 0.3, grain = 0 }) {
  const now = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length;
    const env = t < attack ? Math.sin((t / attack) * Math.PI / 2) : Math.pow(1 - (t - attack) / (1 - attack), 1.5);
    const rough = grain ? 1 - grain + grain * Math.abs(Math.sin(i * 0.013) * Math.sin(i * 0.0037)) * 2 : 1;
    d[i] = (Math.random() * 2 - 1) * env * rough;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, now);
  f.frequency.exponentialRampToValueAtTime(to, now + dur);
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(synthBus);
  src.start(now);
}

function tone(ctx, { at = 0, freq, to = freq, gain, dur, attack = 0.006, type = 'sine' }) {
  const now = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, now + dur);
  g.gain.setValueAtTime(0.0008, now);
  g.gain.linearRampToValueAtTime(gain, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
  osc.connect(g); g.connect(synthBus);
  osc.start(now); osc.stop(now + dur + 0.04);
}

function synthReady() {
  if (!enabled || sfxVol <= 0) return null;
  const ctx = ensureAc();
  return ctx && synthBus ? ctx : null;
}

// 竹扫帚扫雪：两下，一重一轻
export function playBrushSnow() {
  const ctx = synthReady();
  if (!ctx) return;
  noiseSweep(ctx, { dur: 0.62, from: 1500, to: 3400, q: 0.8, gain: 0.34, attack: 0.36, grain: 0.5 });
  noiseSweep(ctx, { at: 0.92, dur: 0.56, from: 1700, to: 3100, q: 0.8, gain: 0.24, attack: 0.32, grain: 0.5 });
}

// 剪灯花：铁剪合一下，灯花落下来细细一声
export function playSnipWick() {
  const ctx = synthReady();
  if (!ctx) return;
  noiseSweep(ctx, { dur: 0.06, from: 4200, to: 6400, q: 2.4, gain: 0.4, attack: 0.1 });
  noiseSweep(ctx, { at: 0.11, dur: 0.05, from: 5200, to: 3800, q: 2.4, gain: 0.5, attack: 0.06 });
  tone(ctx, { at: 0.11, freq: 3150, gain: 0.07, dur: 0.2 });
  noiseSweep(ctx, { at: 0.34, dur: 0.12, from: 2600, to: 1500, q: 1.2, gain: 0.14, attack: 0.08 });
}

// 炭火：三两声轻爆
export function playCharcoalPop() {
  const ctx = synthReady();
  if (!ctx) return;
  for (const [at, gain] of [[0, 0.42], [0.13, 0.2], [0.37, 0.3]]) {
    noiseSweep(ctx, { at, dur: 0.045, from: 2300, to: 900, q: 1.6, gain, attack: 0.04 });
    tone(ctx, { at, freq: 420, to: 160, gain: gain * 0.35, dur: 0.07 });
  }
}

export function playCurtainSwish() {
  const ctx = synthReady();
  if (!ctx) return;
  noiseSweep(ctx, { dur: 0.5, from: 620, to: 1500, q: 0.7, gain: 0.4, attack: 0.42, grain: 0.25 });
  noiseSweep(ctx, { at: 0.42, dur: 0.44, from: 1100, to: 480, q: 0.7, gain: 0.24, attack: 0.2, grain: 0.25 });
}

// 粗瓷碗搁下，筷子挨着碗沿碰了一下
export function playBowlClink() {
  const ctx = synthReady();
  if (!ctx) return;
  tone(ctx, { freq: 210, to: 150, gain: 0.26, dur: 0.12 });
  for (const [freq, gain, dur] of [[1420, 0.16, 0.34], [2310, 0.09, 0.24], [3680, 0.045, 0.16]]) {
    tone(ctx, { freq, gain, dur });
    tone(ctx, { at: 0.19, freq: freq * 1.06, gain: gain * 0.45, dur: dur * 0.7 });
  }
}

export function playBrushStroke() {
  const ctx = synthReady();
  if (!ctx) return;
  for (const [at, dur, gain] of [[0, 0.34, 0.17], [0.44, 0.2, 0.12], [0.76, 0.46, 0.15]]) {
    noiseSweep(ctx, { at, dur, from: 2100, to: 1250, q: 0.9, gain, attack: 0.24, grain: 0.35 });
  }
}

// 声音骤停时，只剩自己的心跳：一重一轻，往下沉
export function playHeartbeatDrop() {
  const ctx = synthReady();
  if (!ctx) return;
  tone(ctx, { at: 0.1, freq: 74, to: 40, gain: 0.85, dur: 0.3, attack: 0.018 });
  tone(ctx, { at: 0.4, freq: 60, to: 34, gain: 0.5, dur: 0.38, attack: 0.02 });
}

// 添油：三声泛音，一滴比一滴高
export function playOilDrop(step = 0) {
  const ctx = synthReady();
  if (!ctx) return;
  const base = [293.66, 440, 587.33][Math.max(0, Math.min(2, step))];
  tone(ctx, { freq: 1500, to: 640, gain: 0.1, dur: 0.09 });
  for (const [mul, gain, dur] of [[1, 0.24, 2.4], [2, 0.13, 1.7], [3, 0.05, 1.1]]) {
    tone(ctx, { at: 0.06, freq: base * mul, gain, dur });
  }
}

// 全剧只有这五句会压暗画面、让字浮到正中。「诸灯安好。」只认九年后那一句，早课上那句不算。
const SPOTLIGHT_RE = /^「你叫许照。」$|^她脚边什么也没有。$|^「我没开。」$|^「……哎。」$/;
export function isSpotlight(text, chapterId = stageState.chapterId) {
  const line = String(text || '').trim();
  return SPOTLIGHT_RE.test(line) || (chapterId === 'ce2' && /^「诸灯安好。」$/.test(line));
}

export function lineMood(text, chapterId) {
  const shake = /烫！|啪的一声。一本经书掉在地上|早课念到一半，地动了|楼板颤了一下|脚底下的砖颤了一下|夜里亥时，地又动了一回|斧子劈在木墩上|^子时，口子开了|底下轰隆隆地响|底下的地开始响了/.test(text);
  const slow = /那是灶间的油灯。方才她的袖子一动，它还怕风|这一页，还有谁看过|离她嘴唇两寸远的火苗，一下也没动|^她脚边什么也没有|「你叫许照。」|糟了，姜汤还没熬|小安，我不记得了|^「我没开。」|裁得齐不齐|沈禾，我开门了|^「……哎。」|你嗓子哑了。」$|你是守灯的，对吧|^她在这儿站了一夜|^「诸灯安好。」$/.test(text);
  const detail = /裙摆|踩的泥|他的靴子|靴帮|门槛外头有一双脚印|那两个脚印里|她在这儿站了一夜/.test(text);
  const freeze = /离她嘴唇两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|屏住了气|^她脚边什么也没有|「你叫许照。」|然后她自己站起来了|小安，我不记得了|她用他自己的剑，挑断了|^「我没开。」|你是守灯的，对吧/.test(text);
  return { shake, slow, detail, freeze, spotlight: isSpotlight(text, chapterId) };
}

export const CHAPTER_MARKERS = [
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
  { id: 'c20b', test: /^三十年前的腊月，守灯阁的是个/, time: '三十年前 · 腊月', place: '魂灯阁' },
  { id: 'c21', test: /^酉时，天黑透了|^酉时，灯阁的楼梯/, time: '第三日 · 酉时', place: '魂灯阁' },
  { id: 'c22', test: /^戌时，雪下得/, time: '第三日 · 戌时', place: '山口' },
  { id: 'c23', test: /^亥时，我们上了红泥坡|^亥时三刻，红泥坡上/, time: '除夕 · 亥时', place: '红泥坡' },
  { id: 'ce1', test: /^正月十五/, time: '正月十五', place: '上元' },
  { id: 'ce2', test: /^九年了，又是上元/, time: '九年后', place: '上元' },
  { id: 'ce3', test: /^三十年，说快也快/, time: '三十年后', place: '腊月' },
];

export const AUDIO_URLS = { bgm: BGM_URLS, amb: AMB_URLS, sfx: SFX_URLS };
export const PRELOAD_AUDIO_MAP = CHAPTER_AUDIO;
export const PRELOAD_ART_MAP = { title: TITLE_PRELOAD_ART, chapters: CHAPTER_ART };

// ---------- 纯状态演化函数（供 triggerCue 与读档/跳转/回想同步共用） ----------
const SILENCE_CUT_RE = /贴着我说话，我耳朵要热半天|鼓起腮帮子|两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|屏住了气|^她脚边什么也没有|「你叫许照。」|然后她自己站起来了|小安，我不记得了|^「我没开。」|你是守灯的，对吧|她用他自己的剑，挑断了|雪从她身上穿过去。一片/;
const PUSH_CAM_RE = /大殿里不生火|散了课，孟铎|早课念到一半，地动了|^巳时，我推开了药庐的门|^未时，天又阴了|师尊站在雪里等我|她把手伸过来，手心朝上|左手拔剑|^戌时，雪下得|各位师兄弟，过年好|^子时，口子开了|底下的地开始响了|^亥时，我们上了红泥坡|^亥时三刻，红泥坡上|那道口子，宽得能掉进去一个人|^我低头看怀里的灯。雪落进去，化了|^她提着灯往口子里走/;
const WARM_BLOOM_RE = /^然后，它着了|^正月十五，上元|^正月十五，山门没有关|灯芯红了一下/;
const DRIFT_CAM_RE = /我正往灯里添油|雪下了一夜|捧给我一碗姜汤|我回到灯阁，合上门|^下雪天，膳房挤不下|天黑得比往常早|^第二日，雪没停|我跑回灯阁，只比周莹|^申时，雪小了|三年前的腊月，我十六岁|^夜里亥时，地又动了一回|^天还没亮透，楼下有扫雪|^第三日，天晴了|三年前春天那一夜|^午时，孟铎在冷院门口|^三十年前的腊月，守灯阁的是个|^酉时，天黑透了|^酉时，灯阁的楼梯|^正月十五，周莹端了|^正月十五，我下了山|^九年了，又是上元|^三十年，说快也快/;

// 长单图取景：left / right 偏向画面一侧，close 推近，wide 回到全景。只列七场长戏里的句子，换图、换章、回到现实都会先退回全景。
const SHOT_RULES = [
  ['wide', [
    // 雪亭
    /^我头一回上红泥坡/, /^风从我们中间过去/, /^他点点头，把小刀收了起来/,
    // 敲门
    /^门开了。$/, /^「你要灯做什么？」$/, /^「明天给你。」$/, /^她把图塞给我，靠在灯架的柱子上/, /^我接着往下说。说到窗纸发白/,
    /^「头一回给我送姜汤，你问了我一句话/, /^有张纸从门缝底下推了进来/, /^后来，连这个声音也没有了/, /^天快亮的时候，我开了门/,
    // 三副碗筷
    /^「要害她，三年前就用不着/, /^我没有说话。火盆里的炭/, /^「孟铎看过一本手记/, /^她把饺子端上了锅/, /^我一只脚已经在门外了/,
    // 冷院
    /^他蹲下去，蹲了很久/, /^我走到院门口/,
    // 三十年前
    /^门外安静了很久/, /^天亮的时候，他拔开了门闩/,
    // 红泥坡与各结局开头
    /^她在袖子里摸了半天/, /^风很大。我(?:把那张纸攥在手里|以为我听错了)/, /^我低头看怀里的灯。雪落进去/, /^灭了三天了。$/, /^山口那边，剑还在响/,
    /^我叫她。许照。$/, /^火把的光从坡底下照了上来/, /^坡底下有人喊师姐/, /^她提着灯往口子里走/,
    /^「再点一回。」$/, /^然后，它着了。$/, /^子时。山下的炮仗一下子全响了/, /^头一天夜里，我睡到一半/, /^我喝了一口。糖放多了/, /^她把手塞进我手里/,
  ]],
  ['left', [
    /^「昨天你说，她的灯好好的。」$/, /^「早说。」$/, /^「她开口了。」$/, /^「三年前我进过禁阁/,
    /^归而索灯。$/, /^我把她拉进来，按在炭盆边上/, /^炭塌了一块/,
    /^「守灯的，又来讨冻疮膏/, /^她又包好一个饺子/, /^「三十年前下去的，叫沈禾。」$/, /^她拿围裙擦了擦手/, /^「说完了？」$/, /^「还有一桩。三年前春天/,
    /^斧子劈在木墩上/, /^他伸右手去拔木墩上/,
    /^沈禾下去那一夜/, /^他看着案头那行字/, /^他站在门后头，一直站到窗纸发白/,
    /^孟铎靠在山门边上/,
  ]],
  ['right', [
    /^「寅时，坡上响了一声/,
    /^我还没想明白，就听见有人敲门/, /^三下，很轻。$/, /^我就从那碗姜汤说起/, /^外头没有声音。$/, /^我靠着门坐下来/,
    /^我看着桌上三副碗筷/, /^我走到门口，看见桌上那三副碗筷/,
    /^「她的事少跟我说。」$/, /^「……你再说一遍。」$/, /^他把右手从袖子里抽出来/, /^「她今晚上坡？」$/, /^「还有。我跟你说的那句/, /^「她的灯，是二十八那天灭的/, /^「你走吧。我得想想。」$/,
    /^窗纸透着一点雪光/, /^「师弟，是我。」$/, /^「外头冷。开开门。」$/, /^「不开也好。把灯守好。」$/,
    /^「药到时候了。」$/, /^雪从她身上穿过去。一片/, /^第三片雪落在她肩上/, /^「小安，我冷。」$/, /^松枝上掉下来一点雪/,
  ]],
  ['close', [
    /^「我再问一遍。就这一遍。」$/, /^「没气了。我摸过脖子/, /^「我跟她有仇/,
    /^「不疼的。什么都不疼。」$/, /^「昨天是不疼。今天早上/, /^她没有答。$/, /^「那我，是不是很喜欢你呀？」$/, /^「小安，我不记得了。」$/, /^「你叫许照。你叫许照。」$/,
    /^「你手里有什么，就拿出来/, /^「灯矮下去，是人要死了/, /^「回来看我。顺路要灯。」$/, /^「那你告诉我，什么东西借了人的样子/, /^「要问，就得先告诉他们/,
    /^「能拿。」$/, /^「头一回我问你，山门还没封/,
    /^门闩就在他手边/, /^他没有应声。手按在门闩上/,
    /^「我就想，这人真傻/, /^「你是守灯的，对吧？」$/, /^「你怕辣，是不是？」$/, /^灯芯是黑的。盏底却汪着/, /^「小安，灯给我吧。」$/, /^我把灯放进她手里/,
    /^我把手指伸进灯盏/, /^「……哎。」$/, /^走近了，她抬起头/, /^还没碰着，它就化了/,
  ]],
];

// 灯光只管当句（和紧挨着的下一句），不匹配就复原，所以读档时按当句就能还原。
const LIGHT_RULES = [
  ['dim', /灯阁的窗子暗了下去/],
  ['relit', /^我数着。数到三，又亮了/],
  ['ember', /^灯芯红了一下。$/],
  ['emberHold', /^就红了一下。二十八那天夜里/],
  ['ignite', /^然后，它着了。$/],
  ['snuff', /^我吹了一口。灭了。$/],
  ['dark', /^一口气就灭了。许照看着我/],
];

// 隔着门听：第二夜隔门试她、三十年前那夜门外的声音。门一开就恢复。
const MUFFLE_RE = /^「头一回给我送姜汤，你问了我一句话。是什么？」$|^外头没有声音。$|^灯阁的门响了。$/;
const UNMUFFLE_RE = /^门开了。$|^天快亮的时候，我开了门|^天亮的时候，他拔开了门闩/;

export function computeCueTransition(prev, raw) {
  const text = String(raw || '').trim();
  const next = {
    bgm: prev.bgm ?? '',
    bgmGain: prev.bgmGain ?? 0.62,
    bgmFadeMs: 1200,
    amb: prev.amb ?? '',
    ambGain: prev.ambGain ?? 0.46,
    ambFadeMs: 900,
    fx: prev.fx || 'embers',
    vignette: prev.vignette || 'soft',
    era: prev.era || 'present',
    prop: prev.prop || null,
    camera: prev.camera || 'drift',
    shot: prev.shot || 'wide',
    light: null,
    acoustics: prev.acoustics || 'clear',
    chapterId: prev.chapterId || '',
    chapterMatch: null,
    audioChanged: false,
  };
  if (!text) return next;

  // 若上一句是骤停定格态，本句默认恢复到流动镜（若本句仍定格会在下方重新置 still）
  if (next.camera === 'still') next.camera = 'drift';

  for (const ch of CHAPTER_MARKERS) {
    if (ch.test.test(text)) {
      next.chapterMatch = ch;
      next.chapterId = ch.id;
      next.shot = 'wide';
      next.prop = null;
      if (ch.id === 'c14' || ch.id === 'c18') next.era = 'mem3';
      else if (ch.id === 'c20b') next.era = 'mem30';
      else next.era = 'present';
      next.camera = 'drift';
      break;
    }
  }

  // 回忆年代暗角切换（补充不跨 chapter 边界的回返句）
  if (/三年前的腊月，我十六岁|三年前春天那一夜|^师尊站在雨廊底下/.test(text)) {
    next.era = 'mem3';
  } else if (/^三十年前的腊月，守灯阁的是个/.test(text)) {
    next.era = 'mem30';
  } else if (/^夜里亥时，地又动了一回|^午时，孟铎在冷院门口|殿角的柱子后头，许照动了一下|我想起门槛外头那双脚印|天亮，我把灯送去了坡上/.test(text)) {
    next.era = 'present';
  }

  // 年代一换，先退回全景；再按句取景
  if (next.era !== (prev.era || 'present')) next.shot = 'wide';
  for (const [shot, rules] of SHOT_RULES) {
    if (rules.some(re => re.test(text))) { next.shot = shot; break; }
  }
  next.light = LIGHT_RULES.find(([, re]) => re.test(text))?.[0] || null;

  // 声场：隔门 > 回忆 > 现实
  if (MUFFLE_RE.test(text)) next.acoustics = 'muffled';
  else if (next.acoustics !== 'muffled' || next.chapterMatch || UNMUFFLE_RE.test(text)) {
    next.acoustics = next.era === 'present' ? 'clear' : 'memory';
  }

  // 非阻塞纸墨器物特写（5 处：字条、逆光红泥坡图、旧灯簿竹签、霜引药封/小签、桥上四折旧纸翻面）
  if (/我背过身，把它展开了/.test(text)) {
    next.prop = { type: 'note', lines: [], emphasizeLast: false };
  } else if (/^「小安怕辣。红糖半勺。别忘。别忘。」$/.test(text)) {
    next.prop = { type: 'note', lines: ['小安怕辣。红糖半勺。别忘。别忘。'], emphasizeLast: false };
  } else if (/^「小安怕辣。红糖半勺。」$/.test(text)) {
    next.prop = { type: 'note', lines: ['小安怕辣。红糖半勺。'], emphasizeLast: false };
  } else if (/^「(?:碗上的豁口朝自己。|周莹，辫子上的红棉绳，是我给的。|孟铎，别看他右手。|师尊问灯，答诸灯安好。)」$/.test(text)) {
    const line = text.slice(1, -1);
    const cur = next.prop?.type === 'note' ? next.prop.lines : [];
    const idx = NOTE_BASE_ORDER.indexOf(line);
    const lines = cur.length > 0
      ? (cur.includes(line) ? cur : [...cur, line])
      : NOTE_BASE_ORDER.slice(0, idx + 1);
    next.prop = { type: 'note', lines, emphasizeLast: false };
  } else if (/^「你叫许照。」$/.test(text)) {
    const cur = next.prop?.type === 'note' ? next.prop.lines : [...NOTE_BASE_ORDER];
    const lines = cur.includes('你叫许照。') ? cur : [...cur, '你叫许照。'];
    next.prop = { type: 'note', lines, emphasizeLast: true };
  } else if (/系好了没有？/.test(text)) {
    if (next.prop?.type === 'note') next.prop = null;
  } else if (/日头太亮，把纸照穿了/.test(text)) {
    next.prop = { type: 'map', reveal: 'paper' };
  } else if (/刮薄的那一处，底下还有字/.test(text)) {
    next.prop = { type: 'map', reveal: 'hint' };
  } else if (/^周莹。$/.test(text)) {
    next.prop = { type: 'map', reveal: 'zhou' };
  } else if (/师兄！师姐！过年好！|我把图一折/.test(text)) {
    if (next.prop?.type === 'map') next.prop = null;
  } else if (/三十年前那本里，掉出一根竹签/.test(text)) {
    next.prop = { type: 'slip', stage: 'found' };
  } else if (/^「朔月子时，寒潮将起。」$/.test(text)) {
    next.prop = { type: 'slip', stage: 'text' };
  } else if (/收笔都带个小钩。和那一年灯簿上的字/.test(text)) {
    if (next.prop?.type === 'slip') next.prop = { type: 'slip', stage: 'hook' };
  } else if (/我把匣子推回去/.test(text)) {
    if (next.prop?.type === 'slip') next.prop = null;
  } else if (/我从火盆里抢出半张纸/.test(text)) {
    next.prop = { type: 'seal', mode: 'burnt', lines: [] };
  } else if (/^「霜引。敷心口。无痛，无息。一瓶十八个时辰。」$/.test(text)) {
    next.prop = { type: 'seal', mode: 'burnt', lines: ['霜引。敷心口。无痛，无息。一瓶十八个时辰。'] };
  } else if (/腊月二十七，亥时，取两瓶。素。/.test(text)) {
    next.prop = {
      type: 'seal',
      mode: 'burnt',
      lines: ['霜引。敷心口。无痛，无息。一瓶十八个时辰。', '腊月二十七，亥时，取两瓶。素。'],
    };
  } else if (/帘子响了/.test(text)) {
    if (next.prop?.type === 'seal') next.prop = null;
  } else if (/格子底下贴着张小签/.test(text)) {
    next.prop = { type: 'seal', mode: 'tag', lines: ['霜引 · 敷心口 · 无痛，无息'] };
  } else if (/镇纸底下压着本脉案/.test(text)) {
    if (next.prop?.type === 'seal' && next.prop.mode === 'tag') next.prop = null;
  } else if (/摸到一张折成四折的旧纸|把那张旧纸也带了出来|^是我的字，像虫爬。/.test(text)) {
    next.prop = { type: 'paper', side: 'front' };
  } else if (/纸背后还有一行小字，不是我写的|^「小安写的。留着。」$/.test(text)) {
    next.prop = { type: 'paper', side: 'back' };
  } else if (/我在桥上蹲了很久|师兄，灯灭了|^风很大。我把那张纸攥在手里/.test(text)) {
    if (next.prop?.type === 'paper') next.prop = null;
  }

  // 1. 骤然抽声（短暂屏息，随后按情绪节拍逐处回声）
  if (SILENCE_CUT_RE.test(text)) {
    next.bgm = 'silence';
    next.bgmGain = 0;
    next.bgmFadeMs = 75;
    next.amb = 'silence';
    next.ambGain = 0;
    next.ambFadeMs = 60;
    next.vignette = 'cold';
    next.camera = 'still';
    next.audioChanged = true;
  }
  // 2. 仅起风雪底噪（抽声后的冷风留白，再接配乐回潮）
  else if (/^风从我们中间过去|^风很大。我以为我听错了/.test(text)) {
    next.amb = 'snow';
    next.ambGain = 0.46;
    next.ambFadeMs = 900;
    next.fx = 'snow';
    next.vignette = 'cold';
    next.audioChanged = true;
  }
  // 3. 每场的配乐、底噪和画面氛围
  else if (/我正往灯里添油|三百多盏魂灯|我回到灯阁，合上门|楼梯响了。有人一步两级地往上跑|我把灯捧回楼上|天黑得比往常早|我跑回灯阁，只比周莹|去大殿以前，我回了一趟灯阁|^酉时，天黑透了|^天亮以后，师尊来了灯阁|匣子里是旧灯簿|^夜里亥时，地又动了/.test(text)) {
    next.bgm = 'tower'; next.bgmGain = 0.58; next.bgmFadeMs = 1200;
    next.amb = 'tower'; next.ambGain = 0.40; next.ambFadeMs = 900;
    next.fx = 'embers'; next.vignette = 'soft';
    next.audioChanged = true;
  } else if (/雪下了一夜|^天还没亮透，楼下有扫雪|^第二日，雪没停|^第三日，天晴了/.test(text)) {
    next.bgm = 'tower'; next.bgmGain = 0.54; next.bgmFadeMs = 1200;
    next.amb = 'snow'; next.ambGain = 0.44; next.ambFadeMs = 900;
    next.fx = /天晴/.test(text) ? 'calm' : 'snow';
    next.vignette = 'soft';
    next.audioChanged = true;
  } else if (/捧给我一碗姜汤|许照在石凳上坐下来|你手巧多了。刚来那会儿|三年前的腊月，我十六岁|^申时，雪小了|那你跟我说说话|师兄！师姐！过年好！|除夕不能空着肚子|那我陪你守到天亮|^酉时，灯阁的楼梯头一回这么挤/.test(text)) {
    const gentle = /你手巧多了|师兄！师姐！过年好/.test(text);
    const indoors = /酉时，灯阁的楼梯/.test(text);
    next.bgm = 'warmth'; next.bgmGain = gentle ? 0.50 : 0.62; next.bgmFadeMs = gentle ? 1300 : 1400;
    next.amb = indoors ? 'tower' : 'snow';
    next.ambGain = indoors ? 0.32 : (gentle ? 0.20 : 0.24);
    next.ambFadeMs = 950;
    next.fx = indoors ? 'embers' : (gentle ? 'calm' : 'warm');
    next.vignette = gentle ? 'soft' : 'warm';
    next.audioChanged = true;
  } else if (/^午时，我绕开山道|^未时，我赶到了药庐|^巳时，我推开了药庐的门|^午时，我到了雪亭|^未时，我赶到了雪亭|三年前我进过禁阁|^午时，孟铎在冷院门口/.test(text)) {
    const indoors = /药庐/.test(text);
    next.bgm = 'apothecary'; next.bgmGain = indoors ? 0.58 : 0.60; next.bgmFadeMs = 1200;
    next.amb = 'snow'; next.ambGain = indoors ? 0.24 : 0.44; next.ambFadeMs = 900;
    next.fx = indoors ? 'calm' : 'snow';
    next.vignette = 'tense';
    next.era = 'present';
    next.audioChanged = true;
  } else if (/大殿里不生火|^下雪天，膳房挤不下|师尊站在雪里等我|早课念到一半，地动了|^未时，天又阴了|师兄，谁也不填！|^外头又开始下雪了。三百多个人|^从未时问到了酉时|^三十年，说快也快|戌时三刻，我一个人去了大殿/.test(text)) {
    const snowOut = /师尊站在雪里等我|外头又开始下雪了|师兄，谁也不填/.test(text);
    next.bgm = 'hall'; next.bgmGain = /师兄，谁也不填/.test(text) ? 0.64 : 0.60; next.bgmFadeMs = 1150;
    next.amb = 'snow'; next.ambGain = snowOut ? 0.38 : 0.26; next.ambFadeMs = 900;
    next.fx = snowOut ? 'snow' : 'calm';
    next.vignette = /外头又开始下雪了/.test(text) ? 'cold' : 'tense';
    next.audioChanged = true;
  } else if (/散了课，孟铎/.test(text)) {
    next.bgm = 'hall'; next.bgmGain = 0.62; next.bgmFadeMs = 1200;
    next.amb = 'snow'; next.ambGain = 0.44; next.ambFadeMs = 850;
    next.fx = 'snow'; next.vignette = 'tense';
    next.audioChanged = true;
  } else if (/三年前春天那一夜|^师尊站在雨廊底下/.test(text)) {
    next.bgm = 'farewell'; next.bgmGain = 0.58; next.bgmFadeMs = 1350;
    next.amb = 'rain'; next.ambGain = 0.50; next.ambFadeMs = 900;
    next.fx = 'rain'; next.vignette = 'cold'; next.era = 'mem3';
    next.audioChanged = true;
  } else if (/她把手伸过来，手心朝上|她没回自己院里|就听见有人敲门|她站在门槛外头，一身的雪|^我靠着门坐下来。门板很凉|天快亮的时候，我开了门|^等她跑远了，我把图摊开|^三十年前的腊月，守灯阁的是个|第七盏，暗半寸，添油二滴，复明。」$|^我说得很轻。大殿里还是有回声|^许照拽住我的袖子/.test(text)) {
    const soft = /手心朝上|没回自己院里|我靠着门坐下来/.test(text);
    next.bgm = 'farewell'; next.bgmGain = soft ? 0.52 : 0.60; next.bgmFadeMs = 1450;
    next.amb = 'snow'; next.ambGain = /等她跑远了|大殿里还是有回声/.test(text) ? 0.28 : 0.38; next.ambFadeMs = 950;
    next.fx = /等她跑远了|大殿里还是有回声/.test(text) ? 'calm' : 'snow';
    next.vignette = 'cold';
    next.audioChanged = true;
  } else if (/^戌时，雪下得|各位师兄弟，过年好|^子时，口子开了|底下的地开始响了/.test(text)) {
    next.bgm = 'clash'; next.bgmGain = 0.64; next.bgmFadeMs = 1050;
    next.amb = 'snow'; next.ambGain = 0.60; next.ambFadeMs = 800;
    next.fx = 'blizzard'; next.vignette = 'tense';
    next.audioChanged = true;
  } else if (/^亥时，我们上了红泥坡|^亥时三刻，红泥坡上|^我低头看怀里的灯。雪落进去，化了|^她提着灯往口子里走|点不着的。你试过五回了/.test(text)) {
    next.bgm = 'farewell'; next.bgmGain = 0.64; next.bgmFadeMs = 1350;
    next.amb = 'snow'; next.ambGain = 0.48; next.ambFadeMs = 850;
    next.fx = 'rift'; next.vignette = 'cold';
    next.audioChanged = true;
  } else if (/^正月十五，周莹端了|^正月十五，我下了山|^九年了，又是上元|天快亮的时候，许照说想走走/.test(text)) {
    next.bgm = 'farewell'; next.bgmGain = 0.60; next.bgmFadeMs = 1500;
    next.amb = 'tower'; next.ambGain = 0.28; next.ambFadeMs = 1000;
    next.fx = 'embers'; next.vignette = 'soft';
    next.audioChanged = true;
  } else if (/^正月十五，上元|^正月十五，山门没有关|^然后，它着了/.test(text)) {
    next.bgm = 'reunion'; next.bgmGain = 0.66; next.bgmFadeMs = 1600;
    next.amb = 'silence'; next.ambGain = 0; next.ambFadeMs = 1000;
    next.fx = 'warm'; next.vignette = 'warm';
    next.audioChanged = true;
  }

  // 分情绪镜头调度（still > warmBloom > push > drift）
  if (lineMood(text).freeze || SILENCE_CUT_RE.test(text)) {
    next.camera = 'still';
  } else if (WARM_BLOOM_RE.test(text) || next.bgm === 'reunion') {
    next.camera = 'warmBloom';
  } else if (PUSH_CAM_RE.test(text)) {
    next.camera = 'push';
  } else if (DRIFT_CAM_RE.test(text)) {
    next.camera = 'drift';
  }

  return next;
}

// ---------- 场景基态与读档/跳转/回想音画同步 ----------
const SCENE_BASE_STATE = {
  'start.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c1' },
  's2_louxia.txt': { bgm: 'warmth', bgmGain: 0.62, amb: 'snow', ambGain: 0.24, fx: 'warm', vignette: 'warm', era: 'present', prop: null, camera: 'drift', chapterId: 'c2' },
  's3_zaoke.txt': { bgm: 'hall', bgmGain: 0.60, amb: 'snow', ambGain: 0.26, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'push', chapterId: 'c3' },
  's4_huilang.txt': { bgm: 'hall', bgmGain: 0.62, amb: 'snow', ambGain: 0.44, fx: 'snow', vignette: 'tense', era: 'present', prop: null, camera: 'push', chapterId: 'c4' },
  's5_dengge.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c5' },
  'a1_s6_zhouying.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c5' },
  'a1_s6b_supper.txt': { bgm: 'hall', bgmGain: 0.60, amb: 'snow', ambGain: 0.26, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'drift', chapterId: 'c6' },
  'a1_s7_night1.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c7' },
  'a2_s8_ginger.txt': { bgm: 'tower', bgmGain: 0.54, amb: 'snow', ambGain: 0.44, fx: 'snow', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c8' },
  'a2_s9_quake.txt': { bgm: 'hall', bgmGain: 0.60, amb: 'snow', ambGain: 0.26, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'push', chapterId: 'c9' },
  'a2_s10_check.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c10' },
  'a2_s11_apothecary.txt': { bgm: 'apothecary', bgmGain: 0.58, amb: 'snow', ambGain: 0.24, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'drift', chapterId: 'c11a' },
  'a2_s12_pavilion.txt': { bgm: 'apothecary', bgmGain: 0.60, amb: 'snow', ambGain: 0.44, fx: 'snow', vignette: 'tense', era: 'present', prop: null, camera: 'drift', chapterId: 'c12a' },
  'a2_s13b_sword.txt': { bgm: 'warmth', bgmGain: 0.62, amb: 'snow', ambGain: 0.24, fx: 'warm', vignette: 'warm', era: 'present', prop: null, camera: 'drift', chapterId: 'c13' },
  'a2_s13_pine.txt': { bgm: 'warmth', bgmGain: 0.62, amb: 'snow', ambGain: 0.24, fx: 'warm', vignette: 'warm', era: 'present', prop: null, camera: 'drift', chapterId: 'c13' },
  'a2_s14_mem1.txt': { bgm: 'warmth', bgmGain: 0.62, amb: 'snow', ambGain: 0.24, fx: 'warm', vignette: 'warm', era: 'mem3', prop: null, camera: 'drift', chapterId: 'c14' },
  'a2_s15_array.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c15' },
  'a3_s15b_sweep.txt': { bgm: 'tower', bgmGain: 0.54, amb: 'snow', ambGain: 0.44, fx: 'snow', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c15b' },
  'a3_s16_shadow.txt': { bgm: 'tower', bgmGain: 0.54, amb: 'snow', ambGain: 0.44, fx: 'calm', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c16' },
  'a3_s17_linsu.txt': { bgm: 'apothecary', bgmGain: 0.58, amb: 'snow', ambGain: 0.24, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'push', chapterId: 'c17' },
  'a3_s18_mem2.txt': { bgm: 'farewell', bgmGain: 0.58, amb: 'rain', ambGain: 0.50, fx: 'rain', vignette: 'cold', era: 'mem3', prop: null, camera: 'drift', chapterId: 'c18' },
  'a3_s19_meng.txt': { bgm: 'apothecary', bgmGain: 0.60, amb: 'snow', ambGain: 0.44, fx: 'snow', vignette: 'tense', era: 'present', prop: null, camera: 'drift', chapterId: 'c19' },
  'a3_s19b_names.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c19' },
  'a3_s20_hall.txt': { bgm: 'hall', bgmGain: 0.60, amb: 'snow', ambGain: 0.26, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'push', chapterId: 'c20' },
  'a3_s20b_mem3.txt': { bgm: 'farewell', bgmGain: 0.60, amb: 'snow', ambGain: 0.38, fx: 'snow', vignette: 'cold', era: 'mem30', prop: null, camera: 'drift', chapterId: 'c20b' },
  'a3_s21_tower.txt': { bgm: 'tower', bgmGain: 0.58, amb: 'tower', ambGain: 0.40, fx: 'embers', vignette: 'soft', era: 'present', prop: null, camera: 'drift', chapterId: 'c21' },
  'a3_s22_sword.txt': { bgm: 'clash', bgmGain: 0.64, amb: 'snow', ambGain: 0.60, fx: 'blizzard', vignette: 'tense', era: 'present', prop: null, camera: 'push', chapterId: 'c22' },
  'a4_s23_cliff.txt': { bgm: 'farewell', bgmGain: 0.64, amb: 'snow', ambGain: 0.48, fx: 'rift', vignette: 'cold', era: 'present', prop: null, camera: 'push', chapterId: 'c23' },
  'a4_e1_xideng.txt': { bgm: 'hall', bgmGain: 0.60, amb: 'snow', ambGain: 0.38, fx: 'snow', vignette: 'cold', era: 'present', prop: null, camera: 'drift', chapterId: 'ce1' },
  'a4_e2_jiehuo.txt': { bgm: 'farewell', bgmGain: 0.64, amb: 'snow', ambGain: 0.48, fx: 'rift', vignette: 'cold', era: 'present', prop: null, camera: 'drift', chapterId: 'ce1' },
  'a4_e3_changye.txt': { bgm: 'farewell', bgmGain: 0.60, amb: 'snow', ambGain: 0.38, fx: 'snow', vignette: 'cold', era: 'present', prop: null, camera: 'drift', chapterId: 'ce2' },
  'a4_e4_poju.txt': { bgm: 'hall', bgmGain: 0.60, amb: 'snow', ambGain: 0.26, fx: 'calm', vignette: 'tense', era: 'present', prop: null, camera: 'drift', chapterId: 'ce1' },
  'a4_e5_zaidian.txt': { bgm: 'farewell', bgmGain: 0.64, amb: 'snow', ambGain: 0.48, fx: 'rift', vignette: 'cold', era: 'present', prop: null, camera: 'drift', chapterId: 'ce1' },
};

const SUBSCENE_PARENT = {
  'inspect.txt': 'start.txt',
  'write.txt': 'start.txt',
  'bell.txt': 'start.txt',
  'steps.txt': 's2_louxia.txt',
  'answer.txt': 's3_zaoke.txt',
  'whisper.txt': 's3_zaoke.txt',
  'noon.txt': 's3_zaoke.txt',
  'mud.txt': 's4_huilang.txt',
  'right_hand.txt': 's4_huilang.txt',
  'reach.txt': 's5_dengge.txt',
  'blow.txt': 's5_dengge.txt',
  'seventh.txt': 's5_dengge.txt',
  'register.txt': 's5_dengge.txt',
  'a3_s20b_mem3.txt': 'a3_s20_hall.txt',
};

const SCENE_SPEAKERS = new Set(['', '何安', '许照', '孟铎', '师尊', '周莹', '林素', '沈禾', '外门弟子']);
let cueSceneIndexCache = null;

function normCueText(s) {
  return String(s || '').replace(/\u00a0/g, ' ').trim();
}

function getCueSceneIndex() {
  if (cueSceneIndexCache !== null) return cueSceneIndexCache;
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('zcty-scenes');
  if (!el?.textContent) {
    cueSceneIndexCache = false;
    return null;
  }
  let rawScenes;
  try { rawScenes = JSON.parse(el.textContent); }
  catch { cueSceneIndexCache = false; return null; }

  const byScene = new Map();
  const byLine = new Map(); // normText -> [{ scene, index }]
  const readScene = name => rawScenes['./game/scene/' + name] || '';

  const walk = (name, out, depth = 0) => {
    if (depth > 4) return;
    const src = readScene(name);
    if (!src) return;
    for (const raw of src.replace(/\r\n/g, '\n').split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith(';')) continue;
      const m = line.replace(/;$/, '').match(/^(.*?)((?: -[A-Za-z].*)?)$/);
      if (!m) continue;
      const main = m[1];
      const k = main.indexOf(':');
      const head = k < 0 ? main : main.slice(0, k);
      const body = k < 0 ? '' : main.slice(k + 1).trim();
      if (head === 'callScene' && body.endsWith('.txt')) {
        walk(body, out, depth + 1);
        continue;
      }
      if (!SCENE_SPEAKERS.has(head) || !body) continue;
      out.push(normCueText(body));
    }
  };

  for (const sceneName of Object.keys(SCENE_BASE_STATE)) {
    const lines = [];
    walk(sceneName, lines, 0);
    byScene.set(sceneName, lines);
    lines.forEach((line, idx) => {
      if (!byLine.has(line)) byLine.set(line, []);
      byLine.get(line).push({ scene: sceneName, index: idx });
    });
  }
  cueSceneIndexCache = { byScene, byLine };
  return cueSceneIndexCache;
}

function applySyncedState(targetState, { chapterId = '', preserveChapterCard = false } = {}) {
  stopAudioPreview();
  trialAudioSnap = null;
  stageSyncedInSession = true;
  lastLine = '';
  if (!preserveChapterCard && chapterId) lastChapterId = chapterId;
  else if (preserveChapterCard) lastChapterId = '';

  if (targetState.bgm) setBgm(targetState.bgm, targetState.bgmGain ?? 0.58, 900);
  if (targetState.amb) setAmbience(targetState.amb, targetState.ambGain ?? 0.40, 750);

  updateStage({
    fx: targetState.fx || 'embers',
    vignette: targetState.vignette || 'soft',
    era: targetState.era || 'present',
    prop: targetState.prop || null,
    camera: targetState.camera || 'drift',
    shot: targetState.shot || 'wide',
    light: targetState.light || null,
    acoustics: targetState.acoustics || (targetState.era && targetState.era !== 'present' ? 'memory' : 'clear'),
    chapterId: targetState.chapterId || chapterId || '',
    chapter: null,
  });

  if (chapterId && CHAPTER_ART[chapterId]) preloadArt(CHAPTER_ART[chapterId]);
  if (chapterId) preloadChapterAudio(chapterId);
}

export function syncStageForJump(targetScene) {
  const cleanName = String(targetScene || '').split('/').pop() || 'start.txt';
  const resolved = SCENE_BASE_STATE[cleanName] ? cleanName : (SUBSCENE_PARENT[cleanName] || 'start.txt');
  const base = SCENE_BASE_STATE[resolved] || SCENE_BASE_STATE['start.txt'];
  applySyncedState({ ...base, prop: null }, { chapterId: base.chapterId, preserveChapterCard: true });
  return true;
}

export function syncAudioAndStageForTarget({ sceneName = '', text = '', contextLines = [] } = {}) {
  const cleanText = normCueText(text);
  const rawScene = String(sceneName || '').split('/').pop() || '';
  const mappedScene = SCENE_BASE_STATE[rawScene] ? rawScene : (SUBSCENE_PARENT[rawScene] || '');
  const index = getCueSceneIndex();

  let pickedScene = mappedScene;
  let pickedLineIdx = -1;

  if (index && pickedScene && index.byScene.has(pickedScene)) {
    const lines = index.byScene.get(pickedScene);
    if (cleanText) pickedLineIdx = lines.indexOf(cleanText);
  }

  if (index && pickedLineIdx < 0 && cleanText) {
    const hits = index.byLine.get(cleanText) || [];
    if (hits.length === 1) {
      pickedScene = hits[0].scene;
      pickedLineIdx = hits[0].index;
    } else if (hits.length > 1) {
      const ctxSet = new Set((Array.isArray(contextLines) ? contextLines : []).map(normCueText).filter(Boolean));
      let best = hits[0];
      let bestScore = -1;
      for (const hit of hits) {
        const lines = index.byScene.get(hit.scene) || [];
        let score = hit.scene === mappedScene ? 10 : 0;
        for (let d = -3; d <= 3; d++) {
          if (d === 0) continue;
          const neighbor = lines[hit.index + d];
          if (neighbor && ctxSet.has(neighbor)) score += 2;
        }
        if (score > bestScore) {
          bestScore = score;
          best = hit;
        }
      }
      pickedScene = best.scene;
      pickedLineIdx = best.index;
    }
  }

  if (!pickedScene) return false;

  const base = SCENE_BASE_STATE[pickedScene] || SCENE_BASE_STATE['start.txt'];
  let cur = { ...base, prop: null };
  let activeChapterId = base.chapterId || '';

  if (index && index.byScene.has(pickedScene) && pickedLineIdx >= 0) {
    const lines = index.byScene.get(pickedScene);
    for (let i = 0; i <= pickedLineIdx; i++) {
      const next = computeCueTransition(cur, lines[i]);
      if (next.chapterMatch) activeChapterId = next.chapterMatch.id;
      cur = next;
    }
  } else if (cleanText) {
    const next = computeCueTransition(cur, cleanText);
    if (next.chapterMatch) activeChapterId = next.chapterMatch.id;
    cur = next;
  }

  applySyncedState(cur, { chapterId: activeChapterId, preserveChapterCard: false });
  return true;
}

// 拟音表：一句可以命中几样，按先后最多出两样，互不挤掉。
const FOLEY = [
  [/早课念到一半，地动了|楼板颤了一下|脚底下的砖颤了一下|后山闷闷地响了一声|夜里亥时，地又动了一回|地动的时候，三百多盏灯|底下的地开始响了|^子时，口子开了|底下轰隆隆地响/, playQuake],
  [/烫！|啪的一声|斧子劈在木墩上|扑通一声跪倒/, () => playSfxFile('thud', 0.84)],
  [/我裁了三回。头两回，手抖/, playPaperCut],
  [/碰响了门上的铜铃/, playBronzeChime],
  [/我吹了一口。灭了/, playBlowOut],
  [/^三下，很轻。$/, () => playSfxFile('knock', 0.78)],
  [/隐隐约约有人放炮仗|山下的炮仗|炮仗响了/, () => playSfxFile('firecracker', 0.68)],
  [/灯簿翻到新的一页|把灯簿推回我面前|我把灯簿合上了|把灯簿翻开，一笔一笔写|^我高兴坏了，翻开灯簿/, () => playSfxFile('page', 0.72)],
  [/八个字，我写了很久|把这件事端端正正写了上去|把灯簿翻开，一笔一笔写|我就在窗纸上画一道/, playBrushStroke],
  [/^天还没亮透，楼下有扫雪|^他一个人，拿着把竹扫帚|扫帚绕了过去|楼下有执事在扫雪/, playBrushSnow],
  [/灯花长了。我回头找剪子/, playSnipWick],
  [/那盆快灭的炭拨旺了|^炭塌了一块|^炭火噼啪响了一声|火盆里的炭轻轻响了一声|我从火盆里抢出半张纸/, playCharcoalPop],
  [/^帘子响了|掀开帘子/, playCurtainSwish],
  [/一碗姜汤搁在我面前|^我端着碗过去坐下|^她端着碗，筷子一直在动|^她把手上那只饺子，放进了第二只碗里|把碗还给她|^她把碗放下，忽然站直了|周莹端了碗姜汤上来|^初十，她摆碗筷/, playBowlClink],
  [/石阶上有个人|我一路跑回灯阁|楼梯响了|雪下得看不见路/, () => playSfxFile('snow', 0.62)],
  [/捧给我一碗姜汤|雪水顺着袖子往下淌|往我那盏灯里倒/, () => playSfxFile('pour', 0.6)],
  [/推开一线窗|去推窗，看后山|我推开了药庐的门|^门开了|我开了门。$|把门拉开|推开了门。$|我把窗关上，闩了门|天亮的时候，他拔开了门闩|然后我推开窗/, () => playSfxFile('door', 0.66)],
  [/钟绳就垂在窗外|^钟响了/, () => playSfxFile('bell', 0.78)],
  [/火折子/, () => playSpark(0.28)],
  [/左手拔剑|她用他自己的剑，挑断了|剑还在响/, playSword],
  [/灯芯红了一下|^然后，它着了|还没碰着，它就化了/, playWarmFlame],
  [SILENCE_CUT_RE, playHeartbeatDrop],
];

export function matchFoley(text) {
  return FOLEY.filter(([re]) => re.test(text)).slice(0, 2).map(([, play]) => play);
}

export function triggerCue(raw) {
  const text = String(raw || '').trim();
  if (!text || text === lastLine) return;
  lastLine = text;
  stageSyncedInSession = true;

  const prev = {
    bgm: currentBgmName,
    bgmGain: bgmDesiredGain,
    amb: currentAmbName,
    ambGain: ambDesiredGain,
    fx: stageState.fx,
    vignette: stageState.vignette,
    era: stageState.era,
    prop: stageState.prop,
    camera: stageState.camera,
    shot: stageState.shot,
    acoustics: stageState.acoustics,
    chapterId: stageState.chapterId,
  };
  const next = computeCueTransition(prev, text);

  const stagePatch = {
    fx: next.fx,
    vignette: next.vignette,
    era: next.era,
    prop: next.prop,
    camera: next.camera,
    shot: next.shot,
    light: next.light,
    acoustics: next.acoustics,
    chapterId: next.chapterId,
  };

  if (next.chapterMatch && lastChapterId !== next.chapterMatch.id) {
    lastChapterId = next.chapterMatch.id;
    const nextSeq = stageState.chapterSeq + 1;
    stagePatch.chapter = {
      id: next.chapterMatch.id,
      time: next.chapterMatch.time,
      place: next.chapterMatch.place,
      seq: nextSeq,
    };
    stagePatch.chapterSeq = nextSeq;
    if (CHAPTER_ART[next.chapterMatch.id]) preloadArt(CHAPTER_ART[next.chapterMatch.id]);
    preloadChapterAudio(next.chapterMatch.id);
  }
  updateStage(stagePatch);

  if (next.audioChanged) {
    if (next.bgm && next.bgm !== prev.bgm || next.bgmGain !== prev.bgmGain) {
      setBgm(next.bgm, next.bgmGain, next.bgmFadeMs);
    }
    if (next.amb && next.amb !== prev.amb || next.ambGain !== prev.ambGain) {
      setAmbience(next.amb, next.ambGain, next.ambFadeMs);
    }
    if (/楼梯响了。有人一步两级地往上跑/.test(text)) {
      preloadArt(['zhouying_door', 'visitor', 'cold', 'master_confront', 'frost_wrist', 'snow_steps', 'supper_hall']);
    }
  }

  // 4. 拟音（只在实时推进台词时播，读档/回想同步不重播过时拟音）
  for (const play of matchFoley(text)) play();
}
