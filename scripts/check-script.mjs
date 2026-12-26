// 对稿：把完整版 54 种走法各走一遍，逐句核对游戏脚本与 docs/opening-draft.md + docs/part2-draft.md 是否一致。
// 用法：node scripts/check-script.mjs          只报结果
//       node scripts/check-script.mjs --frames 为无 WebGL 的单文件试读版导出已经核对的画面和选择
//       node scripts/check-script.mjs --json   另外输出每种走法应出现的句子（给浏览器试玩核对用）
import { paintings } from '../game/template/paintings.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');

// ---------- 定稿（前半段 + 后半段） ----------
const opening = read('docs/opening-draft.md').split('## 给作者看的备注')[0];
const part2 = read('docs/part2-draft.md');

function cut(doc, from, to) {
  const i = doc.indexOf(from);
  if (i < 0) throw new Error(`定稿里找不到「${from}」`);
  const j = to ? doc.indexOf(to, i + from.length) : doc.length;
  if (j < 0) throw new Error(`定稿里找不到「${to}」`);
  return doc.slice(i + from.length, j).split('\n').slice(1).join('\n');
}

function lines(block, pick) {
  const out = [];
  for (const part of block.split(/\n(?=>)|\n(?!>)/).reduce((acc, l) => {
    const quoted = l.startsWith('>');
    const last = acc.at(-1);
    if (last && last.quoted === quoted) last.text.push(l);
    else acc.push({ quoted, text: [l] });
    return acc;
  }, [])) {
    const raw = part.quoted ? pick(part.text.map((l) => l.replace(/^>\s?/, ''))) : part.text;
    for (let l of raw) {
      l = l.trim();
      if (!l || /^(#|---|［|（自动转入|- \*\*[甲乙丙]\*\*)/.test(l)) continue;
      const m = l.match(/^\*\*(.+?)\*\*：(.*)$/);
      out.push(m ? `${m[1]}|${m[2]}` : `|${l}`);
    }
  }
  return out;
}

function splitBullets(q, marker) {
  const start = q.findIndex((l) => l.trim().startsWith(marker));
  if (start < 0) throw new Error(`找不到条件块：${marker}`);
  const rest = [];
  for (let i = start + 1; i < q.length; i++) {
    if (q[i].trim().startsWith('- ')) break;
    rest.push(q[i]);
  }
  return rest;
}

function expected([deng, da, meng, xin, jiao, jie]) {
  const pickOpening = (q) => {
    const head = q.find((l) => l.trim()) ?? '';
    const variant = head.match(/^这里按「选择([一二三])」换一句/);
    if (variant) {
      const choice = { 一: deng, 二: da, 三: meng }[variant[1]];
      const key = `- 选过${'甲乙丙'[choice - 1]}`;
      return [q.find((l) => l.startsWith(key)).slice(key.length).trim()];
    }
    if (head.startsWith('只有「选择一选乙')) return deng === 2 && da === 3 ? q.slice(q.indexOf(head) + 1) : [];
    throw new Error(`看不懂的前半段条件：${head}`);
  };

  const pickPart2 = (q) => {
    const head = q.find((l) => l.trim()) ?? '';
    if (head.startsWith('这里按「选择一」承接')) {
      return splitBullets(q, deng === 1 ? '- 选过甲' : '- 选过乙');
    }
    if (head.startsWith('这里按「选择二（早课）」换开场')) {
      const marker = da === 1 ? '- 选过甲' : da === 2 ? '- 选过乙' : '- 选过丙';
      const chunk = splitBullets(q, marker);
      if (da !== 1) return chunk;
      // 选过甲时，按 deng 区分袖口墨痕与窗缝旧布
      const out = [];
      for (const l of chunk) {
        const t = l.trim();
        if (t.startsWith('（若 `deng==1`')) {
          if (deng === 1) out.push(t.replace(/^（若 `deng==1` 则改为：/, '').replace(/）$/, ''));
        } else if (t.includes('窗缝那团旧布')) {
          if (deng === 2) out.push(t);
        } else {
          out.push(l);
        }
      }
      return out;
    }
    if (head.startsWith('这里按「选择三（回廊）」决定孟铎')) {
      return splitBullets(q, meng === 1 ? '- 选过甲' : '- 选过乙');
    }
    if (head.startsWith('若 `meng==1` 多两句')) {
      return meng === 1 ? q.slice(q.indexOf(head) + 1) : [];
    }
    if (head.startsWith('这里按前面是否集齐条件')) {
      return [];
    }
    if (head.startsWith('按缺失原因换一句')) {
      return splitBullets(q, meng === 2 ? '- 若 `meng==2`' : '- 若 `meng==1` 且 `xin==2`');
    }
    throw new Error(`看不懂的后半段条件：${head}`);
  };

  const firstHalf = [
    cut(opening, '## 第一场', '### 选择一'),
    deng === 1 ? cut(opening, '#### 选了甲：写进灯簿', '#### 选了乙') : cut(opening, '#### 选了乙：拿油灯顶上', '### 接着往下'),
    cut(opening, '### 接着往下', '## 第二场'),
    cut(opening, '## 第二场', '## 第三场'),
    cut(opening, '## 第三场', '### 选择二'),
    [
      cut(opening, '#### 选了甲：「诸灯安好。」', '#### 选了乙'),
      cut(opening, '#### 选了乙：「弟子', '#### 选了丙'),
      cut(opening, '#### 选了丙：「灭了', '## 第四场'),
    ][da - 1],
    cut(opening, '## 第四场', '### 选择三'),
    meng === 1 ? cut(opening, '#### 选了甲：告诉孟铎', '#### 选了乙') : cut(opening, '#### 选了乙：瞒着孟铎', '## 第五场'),
    cut(opening, '## 第五场', '### 结尾一'),
    deng === 2 ? cut(opening, '### 结尾一', '### 结尾二') : cut(opening, '### 结尾二', null),
  ].flatMap((x) => lines(x, pickOpening));

  const secondHalfBlocks = [
    cut(part2, '## 第六场', '### 选择四'),
    xin === 1 ? cut(part2, '#### 选了甲：交灯交心', '#### 选了乙：扣灯逼问') : cut(part2, '#### 选了乙：扣灯逼问', '## 第七场'),
    cut(part2, '## 第七场', '### 选择五'),
  ];
  if (jiao === 1) {
    secondHalfBlocks.push(cut(part2, '#### 选了甲：交出魂灯', '#### 选了乙：闯往后山'));
  } else {
    secondHalfBlocks.push(cut(part2, '#### 选了乙：闯往后山', '##### 情况一：条件齐备'));
    if (meng === 1 && xin === 1) {
      secondHalfBlocks.push(cut(part2, '##### 情况一：条件齐备', '### 选择六'));
    } else {
      secondHalfBlocks.push(cut(part2, '##### 情况二：条件不足', '### 结局二：《借火》'));
    }
    if (jie === 1) {
      secondHalfBlocks.push(cut(part2, '### 结局三：《再点》', null));
    } else {
      secondHalfBlocks.push(cut(part2, '### 结局二：《借火》', '### 结局三：《再点》'));
    }
  }

  return [...firstHalf, ...secondHalfBlocks.flatMap((x) => lines(x, pickPart2))];
}

// 核对 6 组按钮文案
const decisions = [
  ...['一', '二', '三'].map((n) => {
    const block = cut(opening, '### 选择' + n, '#### 选了甲');
    return [...block.matchAll(/^- \*\*[甲乙丙]\*\*：(.*)$/gm)].map((m) => m[1].trim());
  }),
  ...[
    ['四', '#### 选了甲：交灯交心'],
    ['五', '#### 选了甲：交出魂灯'],
    ['六', '##### 情况二'],
  ].map(([n, endMark]) => {
    const block = cut(part2, '### 选择' + n, endMark);
    return [...block.matchAll(/^- \*\*[甲乙丙]\*\*：(.*)$/gm)].map((m) => m[1].trim());
  }),
];

// ---------- 游戏脚本（只实现本项目用到的语法） ----------
const problems = new Set();
const COMMANDS = ['setVar', 'changeBg', 'changeFigure', 'choose', 'label', 'jumpLabel', 'changeScene', 'intro', 'end', 'callScene', 'return'];

function parse(scene) {
  const out = [];
  for (const line of read(`game/scene/${scene}`).split('\n')) {
    if (!line.trim() || line.startsWith(';')) continue;
    if (!line.trimEnd().endsWith(';')) problems.add(`${scene}：这句没有用英文分号结尾：${line}`);
    let s = line.slice(0, line.lastIndexOf(';'));
    let when = null;
    const args = [];
    const at = s.search(/ -[A-Za-z]/);
    if (at >= 0) {
      args.push(...s.slice(at + 1).split(/ (?=-[A-Za-z])/));
      s = s.slice(0, at);
      when = args.find((x) => x.startsWith('-when='))?.slice(6) ?? null;
    }
    const k = s.indexOf(':');
    const head = k < 0 ? s : s.slice(0, k);
    const body = k < 0 ? '' : s.slice(k + 1);
    if (/^[A-Za-z]/.test(head) && !COMMANDS.includes(head)) problems.add(`${scene}：不认识的命令 ${head}`);
    const dir = { changeBg: 'background', changeFigure: 'figure' }[head];
    if (dir && body !== 'none' && !existsSync(join(root, 'game', dir, body))) problems.add(`${scene}：缺图片 ${dir}/${body}`);
    const introBg = args.find((x) => x.startsWith('-backgroundImage='))?.split('=')[1];
    if (head === 'intro' && (!introBg || !existsSync(join(root, 'game/background', introBg)))) {
      problems.add(scene + '：过场缺少背景图');
    }
    out.push({ head, body, when });
  }
  return out;
}

function decisionCount(route) {
  const [, , meng, xin, jiao] = route;
  return jiao === 2 && meng === 1 && xin === 1 ? 6 : 5;
}

function play(picks, replay, frames) {
  let image = '';
  const show = (frame) => frames?.push({ image, scene: stack[0]?.scene || scene, ...frame });
  const stack = [];
  let decision = 0;
  let rewound = false;
  const vars = {};
  const said = [];
  const shown = new Set();
  let queue = picks.slice(0, decisionCount(picks));
  let scene = 'start.txt';
  let code = parse(scene);
  const jump = (to) => {
    if (to.endsWith('.txt')) {
      scene = to;
      code = parse(to);
      return 0;
    }
    const i = code.findIndex((x) => x.head === 'label' && x.body === to);
    if (i < 0) throw new Error(`${scene}：找不到标签 ${to}`);
    return i;
  };
  for (let i = 0, n = 0; i < code.length; i++) {
    if (++n > 4000) throw new Error('剧情绕圈了');
    const { head, body, when } = code[i];
    if (when) {
      const m = when.match(/^(\w+)==(\d+)$/);
      if (!m) throw new Error(`${scene}：检查工具只认识「变量==数字」：${when}`);
      if (vars[m[1]] !== Number(m[2])) continue;
    }
    if (head === 'changeBg' && body !== 'none') {
      image = body.replace(/\.webp$/, '');
      shown.add(image);
    }
    if (head === 'setVar') {
      const [k, v] = body.split('=');
      vars[k] = Number(v);
    } else if (head === 'callScene') {
      stack.push({ scene, code, i });
      i = jump(body) - 1;
    } else if (head === 'return') {
      if (!stack.length) throw new Error(scene + '：多余的 return');
      ({ scene, code, i } = stack.pop());
    } else if (head === 'choose') {
      const options = body.replace(/\{(\w+)\}/g, (_, k) => vars[k]).split('|').map((o) => o.split(':'));
      let option;
      if (['checked', 'compared'].includes(options[0][1])) {
        show({ type: options[0][1] });
        option = options[0];
      } else if (options[0][1] === 'finish') {
        show({ type: 'finish' });
        const route = rewound ? replay.route : picks;
        if (queue.length || options[0][0] !== '返回标题·' + route.join('')) {
          throw new Error('回望记录与实际选择不一致：' + options[0][0] + ' != ' + route.join(''));
        }
        if (!rewound && paintings(route.join('')).map(([id]) => id).join() !== [...shown].join()) {
          throw new Error(route.join('') + ' 画卷与实际看到的插图不一致：' + [...shown].join());
        }
        if (replay && !rewound) {
          rewound = true;
          decision = replay.index;
          queue = replay.route.slice(replay.index, decisionCount(replay.route));
          said.length = 0;
          option = options[replay.index + 1];
        } else option = options[0];
      } else {
        if (options.map(([text]) => text).join('|') !== decisions[decision]?.join('|')) {
          problems.add(scene + '：第 ' + (decision + 1) + ' 个选择和稿中选项不符');
        }
        show({ type: 'decision', index: decision, options });
        decision++;
        option = options[queue.shift() - 1];
      }
      if (!option) throw new Error(scene + '：选项数量不对');
      i = jump(option[1]) - 1;
    } else if (head === 'jumpLabel' || head === 'changeScene') i = jump(body) - 1;
    else if (head === 'end') {
      if (stack.length || queue.length || (replay && !rewound)) throw new Error('提前结束');
      return said;
    } else if (head === 'intro') show({ type: 'title', body });
    else if (!COMMANDS.includes(head) && body) {
      show({ type: 'line', name: head, body });
      said.push(`${head}|${body}`);
    }
  }
  throw new Error(`${scene}：走到头了也没有 end`);
}

// 生成全部 54 条有效完整路线
const allRoutes = [];
for (const deng of [1, 2]) {
  for (const da of [1, 2, 3]) {
    for (const meng of [1, 2]) {
      for (const xin of [1, 2]) {
        allRoutes.push([deng, da, meng, xin, 1, 0]);
        if (meng === 1 && xin === 1) {
          allRoutes.push([deng, da, meng, xin, 2, 1]);
          allRoutes.push([deng, da, meng, xin, 2, 2]);
        } else {
          allRoutes.push([deng, da, meng, xin, 2, 2]);
        }
      }
    }
  }
}

const asFrames = process.argv.includes('--frames');
const asJSON = process.argv.includes('--json');
const report = {};
let bad = 0;
const replayStarts = ['', '|大殿里不生火。', '|散了课，孟铎', null, null];

for (const route of allRoutes) {
  const name = route.join('');
  const want = expected(route);
  const frames = asFrames ? [] : undefined;
  const got = play(route, null, frames);
  report[name] = frames ?? want;

  // 对代表性路线做全部 5 处重走校验
  if (route[0] === 1 && route[1] === 1 && route[3] === 1 && route[4] === 2) {
    for (const index of [0, 1, 2, 3, 4]) {
      const next = [...route];
      const max = [2, 3, 2, 2, 2][index];
      next[index] = next[index] % max + 1;
      // 调整第 6 位（jie）确保路线合法
      if (next[4] === 1) next[5] = 0;
      else if (!(next[2] === 1 && next[3] === 1)) next[5] = 2;
      else if (next[5] === 0) next[5] = 1;

      const again = play(route, { index, route: next });
      const all = expected(next);
      let firstLine;
      if (index <= 2) {
        firstLine = all.findIndex((line) => line.startsWith(replayStarts[index]));
      } else if (index === 3) {
        firstLine = all.findIndex((line) =>
          line.startsWith('|我没去合灯簿') || line.startsWith('|我的笑僵在嘴角'));
      } else {
        firstLine = all.findIndex((line) =>
          line.startsWith('|还没等天黑透') || line.startsWith('|还没到入夜') || line.startsWith('|午时的钟声'));
      }
      if (firstLine < 0 || again.join('\n') !== all.slice(firstLine).join('\n')) {
        problems.add(name + ' 从第 ' + (index + 1) + ' 处重走为 ' + next.join('') + ' 后不一致');
      }
    }
  }

  const i = Array.from({ length: Math.max(want.length, got.length) }).findIndex((_, k) => want[k] !== got[k]);
  if (i >= 0) {
    bad++;
    console.error(`走法 ${name} 第 ${i + 1} 句不一致\n  定稿：${want[i]}\n  脚本：${got[i]}`);
  } else if (!asJSON && !asFrames) {
    const endName = { 0: '结局一·熄灯', 2: '结局二·借火', 1: '结局三·再点' }[route[5]];
    console.log(`走法 ${name}（${endName}）：${want.length} 句，和定稿一致`);
  }
}

for (const p of problems) console.error(p);
if (asJSON || asFrames) console.log(JSON.stringify(report));
else if (!bad && !problems.size) console.log(`全部 ${allRoutes.length} 条走法、三结局、画卷顺序与五处重走校验通过。`);
process.exitCode = bad || problems.size ? 1 : 0;
