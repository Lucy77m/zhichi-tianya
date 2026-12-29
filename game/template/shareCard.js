// 藏书票：把这一趟的结局画成一张竖图，全部在本机画，不联网。
import { artUrl } from './paintings.mjs';

const W = 900, H = 1420;
const SERIF = '"灯阁宋体", "思源宋体", "Songti SC", serif';

// 三枚印记只说做过什么，不说后来怎样。
export function cardMarks(code, litCount) {
  return [
    code[6] === '1' ? '开过门' : '没有开门',
    code[2] === '2' ? '瞒过人' : '说过实话',
    `已亮 ${litCount}/5 灯`,
  ];
}

const loadImage = src => new Promise((ok, fail) => {
  const image = new Image();
  image.onload = () => ok(image);
  image.onerror = () => fail(Error('画没有取到'));
  image.src = src;
});

// 同一张票每次画出来都一样，纹路用定死的种子。
function paper(ctx) {
  const ground = ctx.createLinearGradient(0, 0, W * .4, H);
  ground.addColorStop(0, '#19212e');
  ground.addColorStop(.55, '#111824');
  ground.addColorStop(1, '#0a0f18');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);
  let seed = 20260117;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rand() > .5 ? `rgba(232,214,180,${rand() * .05})` : `rgba(0,0,0,${rand() * .14})`;
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 1.6, 1 + rand() * 1.6);
  }
  ctx.lineWidth = .8;
  for (let i = 0; i < 130; i++) {
    const x = rand() * W, y = rand() * H, a = rand() * Math.PI, len = 14 + rand() * 46;
    ctx.strokeStyle = `rgba(236,220,188,${.03 + rand() * .06})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * .5 + rand() * 9, y + Math.sin(a) * len * .5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
}

function spaced(ctx, text, x, y, gap) {
  const chars = [...text];
  const width = chars.reduce((sum, c) => sum + ctx.measureText(c).width, 0) + gap * (chars.length - 1);
  let at = x - width / 2;
  const align = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const c of chars) {
    ctx.fillText(c, at, y);
    at += ctx.measureText(c).width + gap;
  }
  ctx.textAlign = align;
  return width;
}

function wrap(ctx, text, max) {
  const lines = [''];
  for (const c of text) {
    // 句尾的标点跟着上一行走，不单独起一行。
    if (ctx.measureText(lines.at(-1) + c).width > max && !/[，。？！、」…]/.test(c)) lines.push('');
    lines[lines.length - 1] += c;
  }
  return lines;
}

function redSeal(ctx, x, y, w, h) {
  const red = ctx.createLinearGradient(x, y, x + w, y + h);
  red.addColorStop(0, '#a5392a');
  red.addColorStop(1, '#7c2116');
  ctx.fillStyle = red;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#e9b08a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  ctx.fillStyle = '#fdebd2';
}

export async function drawShareCard({ code, ending, litCount }) {
  const [image] = await Promise.all([
    loadImage(artUrl(ending.art)),
    document.fonts?.load(`40px ${SERIF}`, '咫尺天涯守灯记').catch(() => {}),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  paper(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.strokeStyle = '#c9a26a99';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.strokeStyle = '#c9a26a44';
  ctx.strokeRect(46, 46, W - 92, H - 92);

  // 朱印
  redSeal(ctx, 236, 104, 428, 88);
  ctx.font = `38px ${SERIF}`;
  spaced(ctx, '咫尺天涯 · 守灯记', W / 2, 149, 5);

  // 原画
  const px = 78, pw = W - 156, py = 252, ph = Math.round(pw * 9 / 16);
  ctx.save();
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#080c14';
  ctx.fillRect(px - 12, py - 12, pw + 24, ph + 24);
  ctx.restore();
  const scale = Math.max(pw / image.naturalWidth, ph / image.naturalHeight);
  const sw = pw / scale, sh = ph / scale;
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, px, py, pw, ph);
  ctx.strokeStyle = '#d6b178';
  ctx.lineWidth = 2;
  ctx.strokeRect(px - 12, py - 12, pw + 24, ph + 24);

  // 结局名与判词
  ctx.fillStyle = '#d9b57f';
  ctx.font = `32px ${SERIF}`;
  spaced(ctx, ending.num, W / 2, 762, 12);
  ctx.fillStyle = '#fff1d6';
  ctx.font = `112px ${SERIF}`;
  spaced(ctx, ending.title, W / 2, 866, 40);
  ctx.fillStyle = '#e6ddcc';
  ctx.font = `38px ${SERIF}`;
  wrap(ctx, ending.quote, 680).forEach((line, i) => spaced(ctx, line, W / 2, 994 + i * 62, 4));

  // 三枚印记
  ctx.font = `30px ${SERIF}`;
  const marks = cardMarks(code, litCount);
  marks.forEach((text, i) => {
    const w = 220, x = W / 2 + (i - 1) * 244 - w / 2, y = 1150;
    ctx.fillStyle = '#2a1c14d9';
    ctx.fillRect(x, y, w, 76);
    ctx.strokeStyle = '#c98a5c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 76);
    ctx.fillStyle = '#f6cf99';
    spaced(ctx, text, x + w / 2, y + 39, 3);
  });

  // 只有正式发布的页面才写了 canonical，本地试玩不印网址。
  const site = document.querySelector('link[rel="canonical"]')?.href;
  ctx.fillStyle = '#b8a482';
  ctx.font = `28px ${SERIF}`;
  if (site) ctx.fillText(site.replace(/^https:\/\//, '').replace(/\/$/, ''), W / 2, 1312, W - 160);
  else spaced(ctx, '灯灭人未归', W / 2, 1312, 14);

  const blob = await new Promise((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(Error('没有画成')), 'image/png'));
  return { blob, dataUrl: canvas.toDataURL('image/png'), fileName: `咫尺天涯-${ending.title}.png` };
}

export function downloadCard({ blob, fileName }) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
