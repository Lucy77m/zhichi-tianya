// 标点气口：字还是逐个浮现，读到标点稍停一下。只改字上的动画延迟，不动引擎的计时。
const { useRef, useLayoutEffect, useEffect, useState } = globalThis.__WEBGAL_UI_SDK__.react;

// 记下玩家最近一次点按，用来分清「自己读完」和「被点了一下」。
let lastInputAt = -1e9;
if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'click', 'keydown', 'wheel']) {
    window.addEventListener(type, () => { lastInputAt = performance.now(); }, { capture: true, passive: true });
  }
}

const FAST_DELAY_MS = 8;   // 文字速度拉到顶时不再停顿
const EXTRA_LIMIT_MS = 1400;

export function slowDelay(ms) { return Math.round((ms || 35) * 1.85); }

export function pauseAfter(ch, slow) {
  if ('，、：'.includes(ch)) return slow ? 150 : 95;
  if ('。？！'.includes(ch)) return slow ? 260 : 180;
  if ('…—'.includes(ch)) return 120;
  return 0;
}

// 每一格该推迟多少；最后一格之后的停顿不算。引擎会把标点和前一个字并成一格，所以逐字加。
export function breathOffsets(cells, slow) {
  let sum = 0;
  return cells.map(cell => {
    const mine = sum;
    for (const ch of cell || '') sum = Math.min(EXTRA_LIMIT_MS, sum + pauseAfter(ch, slow));
    return mine;
  });
}

// 引擎按「字数 × 字速 + 淡入」计时，到点就通知全句落定。加了气口的句子这时还没走完：
// 到点的通知不理会，让它走完；玩家点出来的通知照旧立刻全句落定。
export function useBreathing(props, rawText, slow) {
  const textRef = useRef(null);
  const run = useRef({ key: null, startedAt: 0, engineEnd: 0, endsAt: 0, natural: false, signal: 0 });
  const [cutKey, setCutKey] = useState(null);
  const step = slow ? slowDelay(props.textDelayMs) : props.textDelayMs;
  const bypass = props.isPreview || !(props.textDelayMs > FAST_DELAY_MS);
  const signal = props.isPreview ? 0 : props.settledSignal;
  const cur = run.current;

  if (cur.key !== props.currentDialogKey) {
    Object.assign(cur, { key: props.currentDialogKey, startedAt: performance.now(), engineEnd: 0, endsAt: 0, natural: false, signal: 0 });
  }
  if (signal !== cur.signal) {
    // 从 0 变成有信号的那一刻，看是不是引擎自己到的点。
    if (!cur.signal && signal > 0) {
      const now = performance.now();
      cur.natural = !bypass && cur.engineEnd > 0 && now - lastInputAt > 160 && now >= cur.engineEnd - 300 && now < cur.endsAt;
    }
    cur.signal = signal;
  }
  const running = cur.natural && cutKey !== props.currentDialogKey;
  const settled = signal > 0 && !running;

  useLayoutEffect(() => {
    if (bypass || settled || !textRef.current) return;
    const spans = [...textRef.current.querySelectorAll('.TextBox_textElement_start')];
    if (!spans.length) return;
    const offsets = breathOffsets(spans.map(el => el.textContent), slow);
    spans.forEach((el, i) => { el.style.animationDelay = `${Math.round(i * step + offsets[i])}ms`; });
    const last = spans.length - 1;
    cur.engineEnd = cur.startedAt + spans.length * props.textDelayMs + props.textDurationMs;
    cur.endsAt = cur.startedAt + last * step + offsets[last] + props.textDurationMs;
  }, [props.currentDialogKey, rawText, step, bypass, settled]);

  // 引擎以为已经说完、字还在走的这一小段，头一下点击先把全句落定，不跳到下一句。
  useEffect(() => {
    if (!running) return;
    const left = cur.endsAt - performance.now();
    if (left <= 0) return;
    const key = props.currentDialogKey;
    const onClick = event => {
      if (event.target.closest?.('button, input, .stageProp, .BottomControlPanel_main, .webgal-screen .watchPane')) return;
      event.stopPropagation();
      event.preventDefault();
      setCutKey(key);
    };
    window.addEventListener('click', onClick, true);
    const timer = setTimeout(() => window.removeEventListener('click', onClick, true), left);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', onClick, true);
    };
  }, [running, props.currentDialogKey]);

  return { textRef, settled };
}
