// 剧本检查。用法：
//   node scripts/check-script.mjs         走完所有路线，核对定稿、画卷、灯簿和重回
//   node scripts/check-script.mjs --json  导出 12 条代表路线，供 check-browser.mjs 逐句比对
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { paintings } from '../game/template/paintings.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = p => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const json = process.argv.includes('--json');
const problems = new Set();

// 灯簿直接用游戏里的那份代码，只补上它需要的浏览器环境。
globalThis.__WEBGAL_UI_SDK__ = { react: {} };
const { CLUE_CATALOG, getLedgerState, observeLineForLedger, resetLedger } = await import('../game/template/ledger.js');

// ---------- 解析与走读 ----------
const COMMANDS = new Set(['setVar', 'changeBg', 'changeFigure', 'choose', 'label', 'jumpLabel', 'changeScene', 'intro', 'end', 'callScene', 'return']);
const SPEAKERS = new Set(['', '何安', '许照', '孟铎', '师尊', '周莹', '林素', '外门弟子']);
const ACTIVITIES = new Set(['checked', 'compared', 'old_ledger', 'zhou_oil', 'zhou_book', 'apothecary', 'resonate_drops']);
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

// pick(标签, 选项数, 变量) 返回选第几项。replay 为 0～5 时，走到回望后再从那处重回一次。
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
          return { route, said, pictures, picks, activities, marks, used, replayFrom, replays: options.length - 1 };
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
(function explore(prefix) {
  let options = 0, i = 0;
  const run = play((_, count) => {
    if (i < prefix.length) return prefix[i++];
    options ||= count;
    return 0;
  });
  if (!options) return runs.push(run);
  for (let n = 0; n < options; n++) explore([...prefix, n]);
})([]);

const used = new Set(runs.flatMap(r => [...r.used]));
for (const code of scenes.values()) {
  for (const x of code) if (SPEAKERS.has(x.head) && !used.has(x)) problems.add(x.at + ' 这句哪条路线都看不到');
}

// 画卷：和真正切过的图一致。寒纹出现的早晚取决于是否当面追问，只核对有没有。
for (const run of runs) {
  const seen = [...new Set(run.pictures)];
  const listed = paintings(run.route).map(([id]) => id);
  const order = list => list.filter(id => id !== 'frost_wrist').join();
  if (order(seen) !== order(listed) || seen.includes('frost_wrist') !== listed.includes('frost_wrist')) {
    problems.add('画卷与实际不符 ' + run.route);
  }
}

// 灯簿：逐句喂给游戏代码。一路读下来时间只能往后走，不能出现「以后」的线索。
const clueTime = new Map(CLUE_CATALOG.map(c => [c.id, c.time]));
const checkLedger = (run, from = 0) => {
  let last = from ? -1 : 0;
  for (const line of run.said.slice(from)) {
    observeLineForLedger(line.split('|')[1]);
    const { at, clues, time } = getLedgerState();
    if (at < last) return problems.add('灯簿时间倒退：' + line.slice(0, 40));
    last = at;
    const spoiler = clues.find(id => CLUE_CATALOG.findIndex(c => c.id === id) > CLUE_CATALOG.findLastIndex(c => c.time === time)
      && CLUE_CATALOG.some(c => c.time === time) && !(time === '第三日 · 辰时' && clueTime.get(id) === time));
    if (spoiler) return problems.add(`灯簿在${time}提前出现「${spoiler}」：` + line.slice(0, 40));
  }
};

// 重回：沿用原来的决定再走一遍，应当和第一次读到的一模一样。
const sample = runs.filter((_, i) => i % 7 === 0);
for (const run of sample) {
  resetLedger();
  checkLedger(run);
  const made = new Map(run.picks.map(([label, n]) => [label, n]));
  if (run.replays !== 6) problems.add('重回入口应有 6 处');
  for (let k = 0; k < 6; k++) {
    const again = play(label => made.get(label), k);
    const { to, at } = again.replayFrom;
    if (again.said.slice(at).join() !== run.said.slice(run.marks.get(to)).join()) problems.add(`从 ${to} 重回后剧情对不上`);
    if (run === sample[0]) checkLedger(again, at);
    if (run === sample[0]) { resetLedger(); checkLedger(run); }
  }
}

// ---------- 对稿：定稿里的每一句都要在脚本里 ----------
// 查验、亮证的操作说明由界面呈现，不逐句对。下面是有意与定稿不同的句子。
const KNOWN = [
  '等他连夜查清师尊暗中传给执法执事的密谕', // 引号改破折号
  '趁执事被林素或周莹的惊呼绊住半息', // 林素未必在场，改成「众人」
  '压着茫然无措的周莹', // 「压着」改「押着」
  '竟一个字也反驳不出来', // 脚本作「竟然」
  '后山雪崩了吗', '快看灯阁那边', '地动了', // 三名弟子的喊声合成一句
];
const plain = s => s.replace(/[^\u4e00-\u9fff]/g, '');
const script = [...scenes.values()].flat().filter(x => SPEAKERS.has(x.head)).map(x => plain(x.body)).join('')
  + plain(read('game/template/screens/choose/watch/activities.js'));
let matched = 0;
for (const name of readdirSync(join(root, 'docs')).filter(f => /^(opening|act\d)-draft\.md$/.test(f)).sort()) {
  let skip = true; // 第一个场次标题以前是写给作者的说明
  for (const [i, raw] of read('docs/' + name).split('\n').entries()) {
    const line = raw.trim();
    if (/^## 给作者看的备注/.test(line)) break;
    if (line.startsWith('#')) { skip = /^# [^#]*逐句稿|玩法|选择[一二三四五六七八]|质问|对质/.test(line); continue; }
    if (skip && !/^(\s*- )?\*\*(何安|林素|师尊|周莹)\*\*：/.test(line)) continue;
    if (!line || /^(［|---|（线索|（状态|\*「|\*\*(结局|真结局))/.test(line)) continue;
    const text = line.replace(/^[>\-\s]+/, '');
    if (/`|→|注：|提示入簿|^\*\*[^*]*[若（]|^(这里|按具体|承接|用户于|此稿|读法|只有「|\*（|（若)/.test(text)) continue;
    const body = text.replace(/^选过[甲乙丙][^\u4e00-\u9fff*「]*/, '').replace(/^\*\*[^*]{1,8}\*\*(（[^）]*）)?：/, '');
    for (const sentence of body.split(/(?<=[。！？…])/)) {
      const key = plain(sentence);
      if (key.length < 3) continue;
      if (script.includes(key)) matched++;
      else if (!KNOWN.some(k => key.includes(plain(k)))) problems.add(`docs/${name}:${i + 1} 脚本里没有：${sentence.slice(0, 60)}`);
    }
  }
}

// ---------- 浏览器实测用的代表路线 ----------
const wanted = [
  ['11111115', 1], ['23311225', 2], ['22112114', 1], ['13311114', 2], ['21222213', 2], ['12111113', 1],
  ['11111111', 1], ['23222221', 2], ['12111112', 1], ['21211112', 1], ['13112222', 2], ['22321212', 1],
];
const plans = wanted.map(([route, tan]) => {
  const run = runs.find(r => r.route === route && r.picks.some(([l, n]) => l === 'tan_ask' && n === tan - 1));
  if (!run) problems.add('没有代表路线 ' + route);
  return run && { route, said: run.said, picks: run.picks.map(([label, n, text, count]) => ({ label, n, text, count })) };
});

if (problems.size) {
  console.error('发现问题：\n' + [...problems].slice(0, 60).map(p => ' - ' + p).join('\n'));
  process.exit(1);
}
if (json) {
  process.stdout.write(JSON.stringify(plans));
} else {
  const count = runs.map(r => plain(r.said.join('')).length);
  const ends = ['熄灯', '借火', '长夜', '破局', '再点'].map((n, i) => n + ' ' + runs.filter(r => r.route[7] === String(i + 1)).length);
  console.log(`全部 ${runs.length} 条走法都能到结局：${ends.join('，')}`);
  console.log(`对稿 ${matched} 句，全部在脚本里`);
  console.log(`画卷、灯簿时序和 6 处重回一致`);
  console.log(`单周目正文 ${Math.min(...count)}～${Math.max(...count)} 个汉字`);
}
