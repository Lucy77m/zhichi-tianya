// 把剧情脚本导出成方便通读的 docs/script.md。
//   node scripts/export-script.mjs   改过 game/scene/ 之后运行一次，check-script.mjs 会核对有没有漏导
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL('../' + p, import.meta.url));
const ORDER = ['start', 's2_louxia', 's3_zaoke', 's4_huilang', 's5_dengge', 'a1_s6_zhouying', 'a1_s6b_supper', 'a1_s7_night1',
  'a2_s8_ginger', 'a2_s9_quake', 'a2_s10_check', 'a2_s11_apothecary', 'a2_s12_pavilion', 'a2_s13b_sword', 'a2_s13_pine', 'a2_s14_mem1', 'a2_s15_array',
  'a3_s15b_sweep', 'a3_s16_shadow', 'a3_s17_linsu', 'a3_s18_mem2', 'a3_s19_meng', 'a3_s19b_names', 'a3_s20_hall', 'a3_s21_tower', 'a3_s22_sword',
  'a4_s23_cliff', 'a4_e1_xideng', 'a4_e2_jiehuo', 'a4_e3_changye', 'a4_e4_poju', 'a4_e5_zaidian'];
const WHEN = {
  'deng==1': '记过灯簿', 'deng==2': '拿油灯顶过', 'da==1': '答过「诸灯安好」', 'da==2': '说要单独禀报', 'da==3': '说灭了一盏',
  'meng==1': '一开始就对孟铎说了实话', 'meng==2': '一直瞒着孟铎', 'meng==3': '第二回才对孟铎说实话',
  'tan==1': '当面点破过', 'tan==2': '装作不知', 'tang==1': '说过没放糖', 'tang==2': '说过甜',
  'zhao==1': '告诉过赵平', 'zhao==2': '瞒着赵平', 'zhou==1': '告诉过周莹', 'zhou==2': '赶走过周莹', 'xian==1': '先去的药庐', 'xian==2': '先去的雪亭',
  'xin==1': '开过门', 'xin==2': '没开门', 'lin==1': '问开了林素', 'lin==2': '没问开林素', 'hall==1': '问开了师尊', 'hall==2': '没问开师尊',
  'meng_ally==1': '孟铎肯帮忙', 'meng_ally==0': '孟铎不肯帮忙', 'can_break==0': '孟铎和周莹有一个不在',
  'ways==1': '大殿没问开', 'ways==2': '没有人先站出来', 'ways==3': '有人站了出来',
};
const NAMES = { present_linsu_ok: '药庐问开了', present_linsu_fail: '药庐没问开', present_hall_ok: '大殿问开了', present_hall_fail: '大殿没问开' };

function scene(name, depth = 0) {
  const text = readFileSync(here(`game/scene/${name}.txt`), 'utf8').replace(/\r\n/g, '\n');
  const out = [], named = { ...NAMES };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const title = line.match(/^; ((第.+场|结局.|真结局.)　.+)/);
    if (title && !depth) out.push('## ' + title[1]);
    if (!line || line.startsWith(';')) continue;
    const [, main, args = ''] = line.replace(/;$/, '').match(/^(.*?)((?: -[A-Za-z].*)?)$/);
    const k = main.indexOf(':');
    const [head, body] = k < 0 ? [main, ''] : [main.slice(0, k), main.slice(k + 1)];
    const when = args.match(/-when=(\S+)/)?.[1];
    const note = when ? `*（${WHEN[when] ?? when}）* ` : '';
    if (head === '') out.push(note + body);
    else if (head === 'choose') {
      const options = body.split('|').map(o => [o.slice(0, o.lastIndexOf(':')), o.slice(o.lastIndexOf(':') + 1)]);
      if (options.length === 1) { out.push('［' + options[0][0] + '］'); continue; }
      for (const [t, label] of options) named[label] ??= t;
      if (!NAMES[options[0][1]]) out.push(note + '**选择**\n' + options.map(([t]) => '- ' + t).join('\n'));
      else out.push('［对质］');
    } else if (head === 'label') {
      if (named[body]) out.push('### ' + named[body]);
      else if (depth === 0 && !out.at(-1)?.startsWith('---')) out.push('---');
    } else if (head === 'jumpLabel' && when) out.push(`*（${WHEN[when] ?? when}，跳到后面对应的一段）*`);
    else if (head === 'intro') out.push('> ' + body.split('|').join('　/　'));
    else if (head === 'callScene') out.push(...scene(body.replace('.txt', ''), depth + 1));
    else if (/^[\u4e00-\u9fff]+$/.test(head)) out.push(`${note}**${head}**：${body}`);
  }
  return out;
}

export const render = () => [
  '# 全剧本（自动导出，含全部剧透）',
  '> 由 `node scripts/export-script.mjs` 从 `game/scene/` 导出，方便通读。改字请改 `game/scene/`，再重新导出。',
  ...ORDER.flatMap(name => scene(name)),
].join('\n\n') + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(here('docs/script.md'), render());
  console.log('已导出 docs/script.md');
}
