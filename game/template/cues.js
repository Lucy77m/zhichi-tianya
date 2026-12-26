// 轻量程序化氛围音、关键拟音、抽声（突然静音）与微震/慢吐字节奏。
// 零外部音频文件，WebGAL 与单文件试读版共用。

const SOUND_KEY = 'zcty2026:sound:v1';
let ctx = null;
let master = null;
let windGain = null;
let windFilter = null;
let lastLine = '';
let mode = '';
let crackleTimer = null;

export function isSoundEnabled() {
  try { return localStorage.getItem(SOUND_KEY) !== '0'; }
  catch { return true; }
}

export function setSoundEnabled(enabled) {
  try { localStorage.setItem(SOUND_KEY, enabled ? '1' : '0'); } catch {}
  if (master && ctx) {
    master.gain.setTargetAtTime(enabled ? 0.24 : 0, ctx.currentTime, 0.08);
  }
  if (!enabled) stopAmbience();
  else if (mode && mode !== 'silence') setAmbience(mode);
}

function ensureAudio() {
  if (!isSoundEnabled() || typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.24;
    master.connect(ctx.destination);
    // 柔化粉噪作为雪风/灯阁底噪
    const seconds = 3;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.015) * 0.35;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 1.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    src.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    src.start();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

if (typeof window !== 'undefined') {
  const unlock = () => { if (isSoundEnabled()) ensureAudio(); };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function stopAmbience() {
  if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
  if (windGain && ctx) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
}

function setAmbience(next) {
  mode = next;
  const ac = ensureAudio();
  if (!ac || !windGain || !windFilter) return;
  if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
  const now = ac.currentTime;
  if (next === 'silence') {
    // 骤然抽声，制造脊背发凉的死寂
    windGain.gain.cancelScheduledValues(now);
    windGain.gain.setValueAtTime(windGain.gain.value, now);
    windGain.gain.linearRampToValueAtTime(0, now + 0.04);
    return;
  }
  const presets = {
    tower: { freq: 240, q: 1.9, gain: 0.14 },
    snow: { freq: 440, q: 1.2, gain: 0.24 },
    hall: { freq: 180, q: 2.6, gain: 0.11 },
  };
  const p = presets[next] || presets.tower;
  windFilter.frequency.setTargetAtTime(p.freq, now, 0.35);
  windFilter.Q.setTargetAtTime(p.q, now, 0.35);
  windGain.gain.setTargetAtTime(p.gain, now, 0.45);
  if (next === 'tower') {
    crackleTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || !isSoundEnabled() || mode !== 'tower') return;
      if (Math.random() > 0.35) return;
      playSpark(0.06);
    }, 1800);
  }
}

function playSpark(vol = 0.16) {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.09), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.25));
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = 'highpass';
  bp.frequency.value = 1800;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  src.connect(bp); bp.connect(g); g.connect(master);
  src.start(now);
}

function playThud() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(115, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
  g.gain.setValueAtTime(0.55, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(g); g.connect(master);
  osc.start(now); osc.stop(now + 0.24);
}

function playBell() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const [freq, amp, dur] of [[196, 0.24, 2.2], [392, 0.1, 1.5], [587, 0.04, 0.9]]) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

function playSword() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const [freq, amp, dur] of [[1320, 0.14, 0.85], [1980, 0.1, 0.6], [2840, 0.06, 0.45]]) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.97, now + dur);
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

function playWarmFlame() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const [freq, amp, dur] of [[261.6, 0.16, 1.8], [329.6, 0.12, 1.8], [392, 0.1, 2.0]]) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + dur + 0.05);
  }
}

export function lineMood(text) {
  const shake = /烫！|啪的一声。一本经书掉在地上|砚台啪地摔碎在地|铮的一声剑鸣|身后山风骤裂/.test(text);
  const slow = /那是灶间的油灯。方才她的袖子一动，它还怕风|这一页，还有谁看过|离她嘴唇两寸远的火苗，一下也没动|她的指尖是暖的|今晚不上早课，下山看灯去|笑着问我昨晚睡得好不好了/.test(text);
  const detail = /裙摆|踩的泥|他的靴子|靴帮/.test(text);
  return { shake, slow, detail };
}

export function triggerCue(text) {
  if (!text || text === lastLine) return;
  lastLine = text;
  if (/贴着我说话，我耳朵要热半天|鼓起腮帮子|两寸远的火苗|那是灶间的油灯|这一页，还有谁看过|大雪穿过她的肩头|屏住了气/.test(text)) {
    setAmbience('silence');
  } else if (/雪下了一夜|站在风口|回廊上堵住|石阶下|后山崖口|满山都是白雪|大雪终于停了|风雪呜呜/.test(text)) {
    setAmbience('snow');
  } else if (/大殿里不生火|闭关三个月的师尊/.test(text)) {
    setAmbience('hall');
  } else if (/正往灯里添油|回到灯阁|灯架上|卷起一点青袖|三百多盏魂灯彻夜长明/.test(text)) {
    setAmbience('tower');
  }
  if (/烫！|啪的一声|摔碎在地|身后山风骤裂/.test(text)) playThud();
  else if (/火折子/.test(text)) playSpark(0.24);
  else if (/钟绳就垂在窗外|午时的钟声/.test(text)) playBell();
  else if (/铮的一声剑鸣|山下隐约传来一声剑鸣/.test(text)) playSword();
  else if (/真亮起了一簇|她的指尖是暖的|暖黄色的火光/.test(text)) playWarmFlame();
}
