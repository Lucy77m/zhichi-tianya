// 剧本检查。用法：
//   node scripts/check-script.mjs         走完所有路线，核对开场定稿、画卷、灯簿、对质和重回
//   node scripts/check-script.mjs --json  导出 12 条代表路线，供 check-browser.mjs 逐句比对
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { paintings } from '../game/template/paintings.mjs';
import { render } from './export-script.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = p => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const json = process.argv.includes('--json');
const problems = new Set();

// 灯簿直接用游戏里的那份代码，只补上它需要的浏览器环境。
globalThis.__WEBGAL_UI_SDK__ = { react: {} };
const { CLUE_CATALOG, evidenceAt, getLedgerState, observeLineForLedger, resetLedger, TIME_RULES } = await import('../game/template/ledger.js');
const { CHOICES, TRIALS } = await import('../game/template/screens/choose/watch/activities.js');

// ---------- 解析与走读 ----------
const COMMANDS = new Set(['setVar', 'changeBg', 'changeFigure', 'choose', 'label', 'jumpLabel', 'changeScene', 'intro', 'end', 'callScene', 'return']);
const SPEAKERS = new Set(['', '何安', '许照', '孟铎', '师尊', '周莹', '林素', '沈禾', '外门弟子']);
const ACTIVITIES = new Set(['checked', 'compared', 'old_ledger', 'zhou_oil', 'zhou_book', 'apothecary', 'apothecary_late', 'resonate_drops']);
const scenes = new Map();

function parse(file) {
  if (scenes.has(file)) return scenes.get(file);
  const code = [];
  scenes.set(file, code);
  if (!existsSync(join(root, 'game/scene', file))) throw new Error('缺少场景 ' + file);
  read('game/scene/' + file).split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith(';')) return;
    const at = file + ':' + (i + 1);
    if (!line.endsWith(';')) problems.add(at + ' 没有用英文分号结尾');
    const [, main, args = ''] = line.replace(/;$/, '').match(/^(.*?)((?: -[A-Za-z].*)?)$/);
    if (main.includes(';')) problems.add(at + ' 句中有英文分号，后半句会丢');
    const k = main.indexOf(':');
    const head = k < 0 ? main : main.slice(0, k);
    const body = k < 0 ? '' : main.slice(k + 1);
    if (!COMMANDS.has(head) && !SPEAKERS.has(head)) problems.add(at + ' 不认识的命令或人名 ' + head);
    const dir = { changeBg: 'background', changeFigure: 'figure' }[head];
    const art = head === 'intro' ? args.match(/-backgroundImage=(\S+)/)?.[1] ?? '(空)' : body;
    if ((head === 'intro' || (dir && body !== 'none')) && !existsSync(join(root, 'game', dir ?? 'background', art))) {
      problems.add(at + ' 缺图片 ' + art);
    }
    const when = args.match(/-when=(\S+)/)?.[1];
    const test = when?.match(/^(\w+)==(\d+)$/);
    if (when && !test) problems.add(at + ' 条件只支持「变量==数字」');
    code.push({ at, head, body, test });
  });
  return code;
}

// pick(标签, 选项数, 变量) 返回选第几项。replay 为 0～7 时，走到回望后再从那处重回一次。
function play(pick, replay = null) {
  const vars = {};
  const said = [], pictures = [], picks = [], activities = [], marks = new Map(), used = new Set();
  const stack = [];
  let file = 'start.txt', code = parse(file), replayFrom = null;
  const jump = to => {
    if (to.endsWith('.txt')) {
      [file, code] = [to, parse(to)];
      if (!marks.has(to)) marks.set(to, said.length);
      return -1;
    }
    const i = code.findIndex(x => x.head === 'label' && x.body === to);
    if (i < 0) throw new Error(file + ' 找不到标签 ' + to);
    return i;
  };
  for (let i = 0, steps = 0; i < code.length; i++) {
    if (++steps > 20000) throw new Error(file + ' 像是死循环');
    const step = code[i];
    const { head, body, test, at } = step;
    if (test) {
      if (vars[test[1]] === undefined) throw new Error(at + ' 用了没赋值的变量 ' + test[1]);
      if (vars[test[1]] !== Number(test[2])) continue;
    }
    used.add(step);
    if (head === 'setVar') {
      const [k, v] = body.split('=');
      vars[k] = Number(v);
    } else if (head === 'callScene') {
      stack.push([file, code, i]);
      i = jump(body);
    } else if (head === 'return') {
      [file, code, i] = stack.pop();
    } else if (head === 'jumpLabel' || head === 'changeScene') {
      i = jump(body);
    } else if (head === 'changeBg') {
      if (body !== 'none') pictures.push(body.replace('.webp', ''));
    } else if (head === 'choose') {
      const options = body.replace(/\{(\w+)\}/g, (_, k) => vars[k]).split('|').map(o => {
        const k = o.lastIndexOf(':');
        return [o.slice(0, k), o.slice(k + 1)];
      });
      const label = options[0][1];
      if (label === 'finish') {
        const route = options[0][0].split('·')[1];
        if (replay === null || replayFrom) {
          return { route, vars, said, pictures, picks, activities, marks, used, replayFrom, replays: options.length - 1 };
        }
        const to = options[replay + 1][1];
        replayFrom = { to, at: said.length };
        i = jump(to);
        continue;
      }
      let n = 0;
      if (ACTIVITIES.has(label)) activities.push(label);
      else picks.push([label, n = pick(label, options.length, vars), options[n][0], options.length]);
      i = jump(options[n][1]);
    } else if (SPEAKERS.has(head)) {
      said.push(head + '|' + body);
    }
  }
  throw new Error(file + ' 没走到回望就断了');
}

// ---------- 走完全部路线 ----------
const runs = [];
// 像拨里程表：每次把最后一个还没试完的选项往后拨一格，重走一遍，直到全部试完。
for (let prefix = []; prefix;) {
  let i = 0;
  const run = play(() => prefix[i++] ?? 0);
  runs.push(run);
  let k = run.picks.length - 1;
  while (k >= 0 && run.picks[k][1] + 1 >= run.picks[k][3]) k--;
  prefix = k < 0 ? null : [...run.picks.slice(0, k).map(p => p[1]), run.picks[k][1] + 1];
}

const used = new Set(runs.flatMap(r => [...r.used]));
for (const code of scenes.values()) {
  for (const x of code) if (SPEAKERS.has(x.head) && !used.has(x)) problems.add(x.at + ' 这句哪条路线都看不到');
}

// 画卷：和真正切过的图一致。
for (const run of runs) {
  const seen = [...new Set(run.pictures)];
  const listed = paintings(run.route).map(([id]) => id);
  if (seen.join() !== listed.join()) {
    problems.add(`画卷与实际不符 ${run.route}\n     实际 ${seen}\n     画卷 ${listed}`);
  }
}

// 灯簿只认得一部分句子。每句先查一次认不认得，认得的才喂，省得几百万次重复比对。
const stirs = new Map();
const feed = line => {
  if (!stirs.has(line)) {
    const text = line.split('|')[1];
    stirs.set(line, [...TIME_RULES.map(r => r[0]), ...CLUE_CATALOG.map(c => c.match)].some(re => re.test(text)));
  }
  if (!stirs.get(line)) return false;
  observeLineForLedger(line.split('|')[1]);
  return true;
};

// 灯簿：逐句喂给游戏代码。一路读下来时间只能往后走，不能出现「以后」的线索。
const checkLedger = (run, from = 0) => {
  let last = from ? -1 : 0;
  for (const line of run.said.slice(from)) {
    if (!feed(line)) continue;
    const { at, clues, time } = getLedgerState();
    if (at < last) return problems.add('灯簿时间倒退：' + line.slice(0, 40));
    last = at;
    // shown 的几条随先去哪儿而早晚不同，只差一个时辰。
    const now = CLUE_CATALOG.findLastIndex(c => c.time === time);
    const spoiler = now >= 0 && clues.find(id => CLUE_CATALOG.findIndex(c => c.id === id && !c.shown) > now);
    if (spoiler) return problems.add(`灯簿在${time}提前出现「${spoiler}」：` + line.slice(0, 40));
  }
};

// 重回：沿用原来的决定再走一遍，应当和第一次读到的一模一样。
const sample = runs.filter((_, i) => i % 7 === 0);
for (const run of sample) {
  resetLedger();
  checkLedger(run);
  const made = new Map(run.picks.map(([label, n]) => [label, n]));
  // 上过红泥坡的（path 为 4）多一处，别的路线不能露出这个名字。
  const doors = run.vars.path === 4 ? 8 : 7;
  if (run.replays !== doors) problems.add(`重回入口应有 ${doors} 处，实为 ${run.replays} 处：` + run.route);
  if ((run.vars.path === 4) !== /[25]$/.test(run.route)) problems.add('红泥坡入口和结局对不上：' + run.route);
  for (let k = 0; k < doors; k++) {
    const again = play(label => made.get(label), k);
    const { to, at } = again.replayFrom;
    if (again.said.slice(at).join() !== run.said.slice(run.marks.get(to)).join()) problems.add(`从 ${to} 重回后剧情对不上`);
    if (run === sample[0]) checkLedger(again, at);
    if (run === sample[0]) { resetLedger(); checkLedger(run); }
  }
}

// 灯簿：每条线索都要有路线拿得到。拿到的和对质时能出示的必须是同一批。
const proofs = (trial, vars) => {
  const has = new Set(evidenceAt(trial.time, vars).map(c => c.id));
  return trial.rounds.map(round => round.accept.filter(id => has.has(id)));
};
const known = new Set(CLUE_CATALOG.map(c => c.id));
for (const { rounds } of Object.values(TRIALS)) {
  for (const r of rounds) if (!r.focus || !r.quote.includes(r.focus)) problems.add('对质的点题短语不在原话里：' + r.step + r.quote);
  for (const id of rounds.flatMap(r => [...r.accept, ...Object.keys(r.replies)])) if (!known.has(id)) problems.add('对质里有不存在的证物 ' + id);
}
const got = new Set();
for (const run of sample) {
  resetLedger();
  run.said.forEach(feed);
  const have = new Set(getLedgerState().clues);
  have.forEach(id => got.add(id));
  for (const [key, trial] of Object.entries(TRIALS)) {
    for (const c of CLUE_CATALOG) {
      const usable = evidenceAt(trial.time, run.vars).includes(c);
      if (usable && !have.has(c.id)) problems.add(`${key} 对质能出示「${c.title}」，但这一趟没有读到：` + run.route);
      if (c.need && have.has(c.id) !== Boolean(c.need(run.vars))) problems.add(`线索「${c.title}」的条件和剧情对不上：` + run.route);
    }
    proofs(trial, run.vars).forEach((list, i) => { if (!list.length) problems.add(`${key} 第 ${i + 1} 问这一趟没有答案：` + run.route); });
  }
}
for (const c of CLUE_CATALOG) if (!got.has(c.id)) problems.add('没有路线能拿到线索 ' + c.id);
if (CHOICES.join() !== 'deng,da,meng,tan,zhou,xian,xin') problems.add('对质用的决定顺序和场景脚本不一致');

// ---------- 对稿：用户确认过的开场，逐句都要在脚本里 ----------
const plain = s => s.replace(/[^\u4e00-\u9fff]/g, '');
const script = [...scenes.values()].flat().filter(x => SPEAKERS.has(x.head)).map(x => plain(x.body)).join('');
let matched = 0, skip = true; // 第一个场次标题以前是写给作者的说明
for (const [i, raw] of read('docs/opening-draft.md').split('\n').entries()) {
  const line = raw.trim();
  if (/^## 给作者看的备注/.test(line)) break;
  if (line.startsWith('#')) { skip = /^# |选择[一二三四五六七八]/.test(line); continue; }
  if (skip || !line || /^(［|---)/.test(line)) continue;
  const text = line.replace(/^[>\-\s]+/, '');
  if (/^\*\*[^*]*[若（]|^\*（|^这里按|^只有「/.test(text)) continue;
  const body = text.replace(/^选过[甲乙丙][^\u4e00-\u9fff*「]*/, '').replace(/^\*\*[^*]{1,8}\*\*(（[^）]*）)?：/, '');
  for (const sentence of body.split(/(?<=[。！？…])/)) {
    const key = plain(sentence);
    if (key.length < 3) continue;
    if (script.includes(key)) matched++;
    else problems.add(`docs/opening-draft.md:${i + 1} 脚本里没有：${sentence.slice(0, 60)}`);
  }
}
if (!existsSync(join(root, 'docs/script.md')) || read('docs/script.md') !== render()) {
  problems.add('docs/script.md 不是最新，运行 node scripts/export-script.mjs');
}

// ---------- 浏览器实测用的代表路线 ----------
// 路线码，加上两场对质该输该赢都在里面。尽量让每个选项至少走到一次。
const wanted = [
  '1111111115', '1232111125', '2132121225', '1111121114', '2312212111', '1331112114',
  '1211111113', '2122221213', '1111111111', '2322222221', '1111111112', '2221122112', '1312211112', '2122112222',
];
const titles = new Map(CLUE_CATALOG.map(c => [c.id, c.title]));
const plans = wanted.map((route, i) => {
  const run = runs.find(r => r.route === route && r.vars.tang === i % 2 + 1);
  if (!run) problems.add('没有代表路线 ' + route);
  const show = key => run && proofs(TRIALS[key], run.vars).map(list => titles.get(list[i % list.length]));
  return run && { route, said: run.said, proofs: { linsu: show('linsu'), hall: show('hall') },
    picks: run.picks.map(([label, n, text, count]) => ({ label, n, text, count })) };
});

if (problems.size) {
  console.error('发现问题：\n' + [...problems].slice(0, 60).map(p => ' - ' + p).join('\n'));
  process.exit(1);
}
if (json) {
  process.stdout.write(JSON.stringify(plans));
} else {
  const count = runs.map(r => plain(r.said.join('')).length);
  const ends = ['熄灯', '借火', '长夜', '破局', '再点'].map((n, i) => n + ' ' + runs.filter(r => r.route[9] === String(i + 1)).length);
  console.log(`全部 ${runs.length} 条走法都能到结局：${ends.join('，')}`);
  console.log(`开场定稿 ${matched} 句，全部在脚本里`);
  console.log(`画卷、灯簿、对质证物和 7 处重回（上过红泥坡的 8 处）一致`);
  console.log(`单周目正文 ${Math.min(...count)}～${Math.max(...count)} 个汉字`);
}
