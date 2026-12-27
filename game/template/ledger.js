// 随身灯簿：疑点录、人物志，以及对质时能出示的证物。
// need：只有某些走法才拿得到的线索，读档补录时不会凭空补上。
import { playClueChime, playPageFlip, playUiClick } from './cues.js';

const LEDGER_KEY = 'zcty2026:ledger:v3';

export const CLUE_CATALOG = [
  {
    id: 'lamp_out', title: '第七盏灯灭', tag: '魂灯', time: '第一日 · 寅时',
    summary: '第三层，左数第七，许照的灯。寅时三刻灭的，火点不着。',
    match: /是许照师姐的灯/,
  },
  {
    id: 'window_oil', title: '窗关着，油是满的', tag: '现场', time: '第一日 · 寅时',
    summary: '不是风，也不是油尽了。',
    match: /窗关着。油是满的/,
  },
  {
    id: 'burn_no_pain', title: '烫起泡的手', tag: '异状', time: '第一日 · 卯时',
    summary: '碗烫得我端不住。许照十根手指都起了泡，她说只是冻木了。',
    match: /指肚上已经起了泡/,
  },
  {
    id: 'rabbit_lantern', title: '上元之约', tag: '旧约', time: '第一日 · 卯时',
    summary: '去年上元她带回一盏兔子灯。今年说好一起下山，还有十七天。她说，山下的灯，灭了还能再点。',
    match: /还有十七天/,
  },
  {
    id: 'master_out', title: '师尊出关', tag: '师尊', time: '第一日 · 辰时',
    summary: '闭关三个月，偏偏在灯灭的这天早上出来，头一件事是问灯。',
    match: /闭关三个月的师尊/,
  },
  {
    id: 'red_mud_match', title: '红泥', tag: '证物', time: '第一日 · 巳时',
    summary: '许照的裙摆上有一圈，孟铎的靴帮上也有。一个颜色。',
    match: /跟许照裙摆上的，一个颜色/,
  },
  {
    id: 'no_breath', title: '不动的火苗', tag: '异状', time: '第一日 · 午时',
    summary: '火苗离她嘴唇两寸，一下也没动。',
    match: /离她嘴唇两寸远的火苗|那是灶间的油灯。方才她的袖子一动/,
  },
  {
    id: 'seal_order', title: '封山告示', tag: '师尊', time: '第一日 · 午时',
    summary: '封山三天，从腊月二十八封到除夕夜。师尊亲笔，字写得瘦，收笔都带个小钩。',
    match: /她抖开一张告示/,
  },
  {
    id: 'herb_smell', title: '袖子上的药味', tag: '异状', time: '第一日 · 午时', need: v => v.da !== 3,
    summary: '周莹说，许照袖子上的苦味，跟林素屋里一个样。许照说是冻疮膏。她从来不抹冻疮膏。',
    match: /跟林素师叔屋里一个味道/,
  },
  {
    id: 'master_touch', title: '灯沿底下的两根指头', tag: '师尊', time: '第一日 · 午时', need: v => v.da === 3,
    summary: '师尊接过灯，不看名牌，先摸灯沿底下试余温。天天添油的人，才知道摸那儿。',
    match: /那是试余温的地方/,
  },
  {
    id: 'no_pulse', title: '没有脉', tag: '异状', time: '第一日 · 午时', need: v => v.tan === 1,
    summary: '她把手腕伸给我。我数到二十，什么也没数着。她叫我夜里闩门。',
    match: /什么也没数着/,
  },
  {
    id: 'reciting', title: '松树底下背书', tag: '异状', time: '第一日 · 午时', need: v => v.tan === 2,
    summary: '「红糖半勺。碗口朝我。小安怕辣。」她站在雪里念了十一遍。',
    match: /她念了十一遍/,
  },
  {
    id: 'full_bowl', title: '一口没动的粥', tag: '异状', time: '第一日 · 酉时',
    summary: '她拿筷子夹起来，又放下。赵平来了五年，她问我他叫什么。师尊在看她的碗。',
    match: /他在看许照的碗/,
  },
  {
    id: 'master_scissors', title: '第三只抽屉里的剪子', tag: '师尊', time: '第一日 · 戌时', need: v => v.da === 1,
    summary: '剪灯花的剪子压在旧抹布底下，只有守灯的人知道。师尊伸手就拿了出来。',
    match: /剪子收在第三只抽屉里/,
  },
  {
    id: 'master_page', title: '「是你撕的？」', tag: '师尊', time: '第一日 · 戌时', need: v => v.da === 2,
    summary: '师尊问我，三年前的灯簿少了一页，是不是我撕的。他翻过那些旧簿子。',
    match: /三年前腊月的灯簿，少了一页/,
  },
  {
    id: 'pine_bottle', title: '松根底下的瓷瓶', tag: '林素', time: '第一日 · 子时', need: v => v.da === 3,
    summary: '半夜，林素在老松树底下埋了只小瓷瓶。许照随后就来，径直挖走了。',
    match: /是只小瓷瓶/,
  },
  {
    id: 'torn_page', title: '撕掉的一页', tag: '旧簿', time: '第一日 · 子时',
    summary: '三年前，腊月十九，我自己记的那一页。撕得很急，毛边上沾着两点苦的药渍。',
    match: /撕得很急，留下一条毛边/,
  },
  {
    id: 'cut_pages', title: '裁掉的两页', tag: '旧簿', time: '第一日 · 子时',
    summary: '三十年前，六十年前，也都是腊月，各少一页。拿刀贴着线裁的，裁得很齐。',
    match: /是拿刀裁的，贴着线/,
  },
  {
    id: 'bamboo_slip', title: '旧竹签', tag: '旧簿', time: '第一日 · 子时',
    summary: '夹在三十年前那本里。「朔月子时，寒潮将起。」收笔都带个小钩，和那年守灯人的字一样。',
    match: /收笔都带个小钩。和那一年灯簿上的字/,
  },
  {
    id: 'no_sugar', title: '没放糖的姜汤', tag: '异状', time: '第二日 · 卯时',
    summary: '一千多碗，头一回没放糖。她自己尝不出来。',
    match: /^三年，一千多碗，头一回/,
  },
  {
    id: 'zhou_pulse', title: '净灵之脉', tag: '周莹', time: '第二日 · 辰时',
    summary: '地动的时候，周莹疼得跪倒了。师尊留下她，问她生辰，问她的脉。',
    match: /她说我是净灵之脉/,
  },
  {
    id: 'frost_seal', title: '半张药封', tag: '林素', time: '第二日 · 午时', need: v => v.xian === 1,
    summary: '从药庐火盆里抢出来的。「霜引。敷心口。无痛，无息。一瓶十八个时辰。」腊月二十七亥时，取两瓶。素。',
    match: /腊月二十七，亥时，取两瓶/,
  },
  {
    id: 'slope_bottle', title: '坡上的药瓶', tag: '林素', time: '第二日 · 午时', need: v => v.xian === 2,
    summary: '孟铎在红泥坡上捡的，就在她躺过的地方。跟药庐柜子里的空格子正好合上。',
    match: /旁边捡的。林素屋里的东西/,
  },
  {
    id: 'three_slots', title: '三只空格子', tag: '林素', time: '第二日 · 未时', shown: '第二日 · 午后',
    summary: '药柜里装霜引的格子空了三只。两只是新空的，还有一只，灰都积平了。',
    match: /三只空格子/,
  },
  {
    id: 'meng_saw', title: '「姜汤还没熬」', tag: '孟铎', time: '第二日 · 未时', shown: '第二日 · 午后', need: v => v.meng !== 2,
    summary: '孟铎说，那天寅时她躺在泥里，没气了。他背她下山，她自己站了起来，说姜汤还没熬。',
    match: /糟了，姜汤还没熬/,
  },
  {
    id: 'borrow_face', title: '归而索灯', tag: '传闻', time: '第二日 · 未时', shown: '第二日 · 午后',
    summary: '禁阁手记上的一句。「坡下之物，能借亡者形貌，归而索灯。」后半本叫人裁了。',
    match: /坡下之物，能借亡者形貌/,
  },
  {
    id: 'her_list', title: '「你叫许照」', tag: '异状', time: '第二日 · 申时',
    summary: '兔子灯里塞着一卷纸，是许照的字，记着每个人的事。最末一行墨最新。',
    match: /^「你叫许照。」/,
  },
  {
    id: 'first_note', title: '头一笔', tag: '旧簿', time: '第二日 · 申时',
    summary: '撕掉的那页是我写的。腊月十九，许照的灯矮了半寸，我多添了两滴油，又起来了。',
    match: /那是我记的头一笔/,
  },
  {
    id: 'array_map', title: '红泥坡的图', tag: '证物', time: '第二日 · 亥时',
    summary: '子时要有一盏灯下去堵那道口子。图上写着许照，她名字那一处的纸，被刀刮过。',
    match: /口子正中间写着两个字，许照/,
  },
  {
    id: 'swept_snow', title: '扫雪的人', tag: '师尊', time: '第三日 · 卯时',
    summary: '师尊看见门槛外头的脚印，绕了过去。他问：「她说冷了没有？」',
    match: /她说冷了没有/,
  },
  {
    id: 'no_shadow', title: '没有影子', tag: '异状', time: '第三日 · 辰时',
    summary: '天晴了。人人脚边都有影子，她没有。',
    match: /^她脚边什么也没有/,
  },
  {
    id: 'zhou_name', title: '刮掉的名字', tag: '证物', time: '第三日 · 辰时',
    summary: '拿日头一照，「许照」底下还有字。周莹。是师尊写的，是许照刮的。',
    match: /^周莹。$/,
  },
  {
    id: 'shen_he', title: '沈禾', tag: '旧事', time: '第三日 · 巳时', need: v => v.lin === 1,
    summary: '三十年前下坡的人。她死后也回来过，回来看林素，顺路要灯。',
    match: /三十年前下去的，叫沈禾/,
  },
  {
    id: 'split_scroll', title: '分引', tag: '旧事', time: '第三日 · 巳时', need: v => v.lin === 1,
    summary: '一盏灯担不动，就叫三百盏灯一起担。难处是得一个一个去问，还得先说出从前那几页是谁。',
    match: /叫分引。一盏灯担不动/,
  },
  {
    id: 'hand_truth', title: '能拿筷子', tag: '孟铎', time: '第三日 · 午时',
    summary: '许照下剑以前，问过林素往哪儿断才养得回来。废了手的人，填不了坡。',
    match: /下坡的人，得是囫囵的/,
  },
  {
    id: 'master_door', title: '「我没开」', tag: '师尊', time: '第三日 · 未时', need: v => v.hall === 1,
    summary: '三十年前守灯的是师尊。沈禾来敲门，说外头冷。',
    match: /死了一天半，来敲灯阁的门/,
  },
  {
    id: 'two_drops', title: '两滴油', tag: '魂灯', time: '第三夜 · 亥时',
    summary: '灯灭了三天，盏底的油还是温的。每夜两滴，攒了三年。',
    match: /那些油，还没烧完/,
  },
];

export const PEOPLE_CATALOG = [
  {
    id: 'xuzhao', name: '许照', role: '大师姐 · 二十二岁',
    base: '每天早上送姜汤到灯阁楼下。碗上的豁口，总是转向她自己。',
    updates: [
      { need: 'no_breath', text: '她没有气息。她好像还不知道，又好像早就知道。' },
      { need: 'no_sugar', text: '尝不出味道了。' },
      { need: 'her_list', text: '她把每个人的事都写在纸上，也写了她自己叫什么。' },
      { need: 'zhou_name', text: '图上本来不是她。' },
      { need: 'hand_truth', text: '她废孟铎那只手以前，先去问了大夫。' },
    ],
  },
  {
    id: 'zhouying', name: '周莹', role: '小师妹 · 十六岁',
    base: '上山两年。上楼一步两级。辫梢缠着截旧红棉绳，是许照给的。',
    updates: [
      { need: 'zhou_pulse', text: '净灵之脉。师尊看她的样子，像在掂油壶。' },
      { need: 'zhou_name', text: '图上本来是她。' },
    ],
  },
  {
    id: 'mengduo', name: '孟铎', role: '同门师兄',
    base: '右手三年前废在许照剑下，后来改用左手。说话不好听。',
    updates: [
      { need: 'red_mud_match', text: '靴子上有后山的红泥。他说他只在山口守着。' },
      { need: 'meng_saw', text: '是他把许照背下来的。' },
      { need: 'hand_truth', text: '能拿筷子了，今年开春的事。' },
    ],
  },
  {
    id: 'linsu', name: '林素', role: '药庐师叔',
    base: '一个人住在半山腰的寒泉药庐，三年没到前山来过。',
    updates: [
      { need: 'three_slots', text: '柜子里的霜引，少了三瓶。' },
      { need: 'torn_page', text: '那条毛边上的药渍，是她屋里的味道。' },
      { need: 'shen_he', text: '她八岁上山，是沈禾带大的。每年除夕，摆三副碗筷。' },
    ],
  },
  {
    id: 'master', name: '师尊', role: '一山之主',
    base: '话少，稳当。每天早课后问一回灯。',
    updates: [
      { need: 'seal_order', text: '封山封到除夕夜。没有敲钟。' },
      { need: 'bamboo_slip', text: '收笔带个小钩。' },
      { need: 'master_door', text: '三十年前，他也是守灯的。' },
    ],
  },
  {
    id: 'hean', name: '何安', role: '守灯弟子 · 十九岁',
    base: '守了三年灯。一说谎就攥袖子。',
    updates: [
      { need: 'first_note', text: '十六岁那年手抖，多添了两滴油。后来夜夜都多添两滴。' },
      { need: 'two_drops', text: '灯灭了，油还没烧完。' },
    ],
  },
];

const listeners = new Set();
let state = loadState();
let toastTimer = null;

function defaultState() {
  return {
    clues: [],
    unread: 0,
    at: 0,
    time: '第一日 · 寅时',
    place: '魂灯阁',
    toast: null,
  };
}

function loadState() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(LEDGER_KEY) || localStorage.getItem(LEDGER_KEY) || 'null');
    if (raw && Array.isArray(raw.clues)) {
      return { ...defaultState(), ...raw, toast: null };
    }
  } catch {}
  return defaultState();
}

function saveState() {
  const payload = JSON.stringify({
    clues: state.clues,
    unread: state.unread,
    at: state.at,
    time: state.time,
    place: state.place,
  });
  try { sessionStorage.setItem(LEDGER_KEY, payload); } catch {}
  try { localStorage.setItem(LEDGER_KEY, payload); } catch {}
}

function emit() {
  for (const fn of listeners) {
    try { fn(state); } catch {}
  }
}

export function getLedgerState() {
  return state;
}

export function subscribeLedger(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function resetLedger() {
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  state = defaultState();
  saveState();
  emit();
}

export function markLedgerRead() {
  if (!state.unread) return;
  state = { ...state, unread: 0 };
  saveState();
  emit();
}

export function ensureCluesUnlocked(ids) {
  let changed = false;
  const next = [...state.clues];
  for (const id of ids) {
    if (CLUE_CATALOG.some(c => c.id === id) && !next.includes(id)) {
      next.push(id);
      changed = true;
    }
  }
  if (changed) {
    state = { ...state, clues: next };
    saveState();
    emit();
  }
}

export function recordClueById(id, { silent = false } = {}) {
  const item = CLUE_CATALOG.find(c => c.id === id);
  if (!item || state.clues.includes(id)) return false;
  state = {
    ...state,
    clues: [...state.clues, id],
    unread: silent ? state.unread : state.unread + 1,
    toast: silent ? state.toast : { id: item.id, title: item.title, tag: item.tag },
  };
  saveState();
  if (!silent) playClueChime();
  emit();
  if (!silent) {
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state = { ...state, toast: null };
      emit();
    }, 3400);
  }
  return true;
}

export const TIME_RULES = [
  [/我正往灯里添油|回头看，三百多盏魂灯/, '第一日 · 寅时', '魂灯阁'],
  [/雪下了一夜/, '第一日 · 卯时', '山道'],
  [/大殿里不生火/, '第一日 · 辰时', '大殿'],
  [/散了课，孟铎/, '第一日 · 巳时', '回廊'],
  [/回到灯阁，合上门/, '第一日 · 午时', '魂灯阁'],
  [/^下雪天，膳房挤不下/, '第一日 · 酉时', '大殿'],
  [/天黑得比往常早/, '第一日 · 戌时', '魂灯阁'],
  [/戌时三刻，我一个人去了大殿/, '第一日 · 戌时', '大殿'],
  [/^子时，楼板颤了一下|^子时，后山闷闷地响了一声|匣子里是旧灯簿/, '第一日 · 子时', '魂灯阁'],
  [/^第二日，雪没停/, '第二日 · 卯时', '山道'],
  [/早课念到一半，地动了/, '第二日 · 辰时', '大殿'],
  [/我跑回灯阁，只比周莹/, '第二日 · 巳时', '魂灯阁'],
  [/^午时，我绕开山道/, '第二日 · 午时', '寒泉药庐'],
  [/^午时，我到了雪亭/, '第二日 · 午时', '雪亭'],
  [/^未时，我赶到了药庐/, '第二日 · 未时', '寒泉药庐'],
  [/^未时，我赶到了雪亭/, '第二日 · 未时', '雪亭'],
  [/^申时，雪小了/, '第二日 · 申时', '演武场'],
  [/三年前的腊月，我十六岁/, '三年前 · 腊月', '魂灯阁'],
  [/^夜里亥时，地又动了一回/, '第二日 · 亥时', '魂灯阁'],
  [/^天还没亮透，楼下有扫雪/, '第三日 · 卯时', '灯阁楼下'],
  [/^第三日，天晴了/, '第三日 · 辰时', '雪坪'],
  [/^巳时，我推开了药庐的门/, '第三日 · 巳时', '寒泉药庐'],
  [/三年前春天那一夜/, '三年前 · 春雨夜', '演武场'],
  [/^午时，孟铎在冷院门口/, '第三日 · 午时', '冷院'],
  [/^未时，天又阴了/, '第三日 · 未时', '大殿'],
  [/^酉时，天黑透了|^酉时，灯阁的楼梯/, '第三日 · 酉时', '魂灯阁'],
  [/^戌时，雪下得/, '第三日 · 戌时', '山口'],
  [/^亥时，我们上了红泥坡|^亥时三刻，红泥坡上/, '第三夜 · 亥时', '红泥坡'],
  [/^子时。|^子时以前|^子时，口子开了|^子时，山下的炮仗/, '第三夜 · 子时', '交岁'],
  [/^正月十五/, '正月十五', '上元'],
  [/^九年了，又是上元/, '九年后 · 上元', '魂灯阁'],
  [/^三十年，说快也快/, '三十年后 · 腊月', '大殿'],
];

// 剧情时间的先后。回忆不在其中，进出回忆不影响线索。
const TIME_ORDER = [
  '第一日 · 寅时', '第一日 · 卯时', '第一日 · 辰时', '第一日 · 巳时', '第一日 · 午时', '第一日 · 酉时', '第一日 · 戌时', '第一日 · 子时',
  '第二日 · 卯时', '第二日 · 辰时', '第二日 · 巳时', '第二日 · 午时', '第二日 · 未时', '第二日 · 申时', '第二日 · 亥时',
  '第三日 · 卯时', '第三日 · 辰时', '第三日 · 巳时', '第三日 · 午时', '第三日 · 未时', '第三日 · 酉时', '第三日 · 戌时',
  '第三夜 · 亥时', '第三夜 · 子时', '正月十五', '九年后 · 上元', '三十年后 · 腊月',
];

// 对质时能拿出来的证物，只看这一趟的决定，不看浏览器里存了什么。
export function evidenceAt(time, choices) {
  const now = TIME_ORDER.indexOf(time);
  return CLUE_CATALOG.filter(c => TIME_ORDER.indexOf(c.time) < now && (!c.need || c.need(choices)));
}

// 灯簿存在浏览器里，不随存档走。每换一个时辰就按剧情时间对一次账：
// 读旧档或重回前面的场次时收起「以后」才知道的线索，跳到后面时补上早该记下的。
function cluesAt(time, had, back) {
  const now = TIME_ORDER.indexOf(time);
  if (now < 0) return had;
  return CLUE_CATALOG.filter(c => {
    const at = TIME_ORDER.indexOf(c.time);
    if (at === now) return !back && had.includes(c.id);
    return at < now && (!c.need || had.includes(c.id));
  }).map(c => c.id);
}

export function observeLineForLedger(text) {
  if (!text) return;
  let timeChanged = false;
  for (const [re, time, place] of TIME_RULES) {
    if (re.test(text) && (state.time !== time || state.place !== place)) {
      const at = TIME_ORDER.indexOf(time);
      const back = at >= 0 && at < state.at;
      state = {
        ...state, time, place, at: at < 0 ? state.at : at,
        clues: cluesAt(time, state.clues, back), unread: back ? 0 : state.unread,
      };
      timeChanged = true;
      break;
    }
  }
  let added = false;
  for (const item of CLUE_CATALOG) {
    if (!state.clues.includes(item.id) && item.match.test(text)) {
      recordClueById(item.id);
      added = true;
      break;
    }
  }
  if (timeChanged && !added) {
    saveState();
    emit();
  }
}

// ---------- React 古籍「灯簿」弹窗 ----------
const sdk = globalThis.__WEBGAL_UI_SDK__;
const { createElement: h, useState, useEffect } = sdk.react;

export function LedgerModal({ open, onClose }) {
  const [snap, setSnap] = useState(getLedgerState);
  const [tab, setTab] = useState('clues'); // 'clues' | 'people'

  useEffect(() => subscribeLedger(setSnap), []);
  useEffect(() => {
    if (!open) return;
    markLedgerRead();
    playPageFlip();
    const onKey = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        playPageFlip();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const unlocked = new Set(snap.clues);

  return h('div', {
    className: 'ledgerBackdrop',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': '随身灯簿',
    onClick: e => { if (e.target === e.currentTarget) { playPageFlip(); onClose(); } },
  },
    h('section', { className: 'ledgerBook' },
      h('aside', { className: 'ledgerSpine' },
        h('div', { className: 'ledgerSeal' }, '灯簿'),
        h('div', { className: 'ledgerClock' },
          h('small', null, '当前时辰'),
          h('strong', null, snap.time),
          h('span', null, snap.place)),
        h('div', { className: 'ledgerCount' },
          h('small', null, '已录疑点'),
          h('strong', null, `${snap.clues.length} / ${CLUE_CATALOG.length}`)),
        h('nav', { className: 'ledgerTabs', 'aria-label': '灯簿分类' },
          h('button', {
            type: 'button',
            className: tab === 'clues' ? 'active' : '',
            onClick: () => { playUiClick(); setTab('clues'); },
          }, '疑点录'),
          h('button', {
            type: 'button',
            className: tab === 'people' ? 'active' : '',
            onClick: () => { playUiClick(); setTab('people'); },
          }, '人物志')),
        h('button', {
          type: 'button',
          className: 'ledgerClose',
          onClick: () => { playPageFlip(); onClose(); },
        }, '合上灯簿')),
      h('div', { className: 'ledgerPages' },
        h('header', { className: 'ledgerHead' },
          h('h2', null, tab === 'clues' ? '疑点' : '人物'),
          h('span', null, tab === 'clues' ? '看见的，听见的，都记在这儿' : '山上的人')),
        tab === 'clues'
          ? h('div', { className: 'ledgerList' },
              ...CLUE_CATALOG.map((item, idx) => {
                const found = unlocked.has(item.id);
                return h('article', { key: item.id, className: 'ledgerEntry' + (found ? ' found' : ' locked') },
                  h('div', { className: 'ledgerMeta' },
                    h('em', null, String(idx + 1).padStart(2, '0')),
                    h('span', { className: 'ledgerTag' }, found ? item.tag : '未明'),
                    h('h3', null, found ? item.title : '——'),
                    found && h('time', null, item.shown || item.time)),
                  h('p', null, found ? item.summary : '还没有记上。'));
              }))
          : h('div', { className: 'ledgerPeople' },
              ...PEOPLE_CATALOG.map(p => {
                const notes = p.updates.filter(u => unlocked.has(u.need));
                return h('article', { key: p.id, className: 'personCard' },
                  h('header', null,
                    h('h3', null, p.name),
                    h('span', null, p.role)),
                  h('p', { className: 'personBase' }, p.base),
                  ...notes.map((n, i) => h('p', { key: i, className: 'personNote' }, n.text)));
              })))));
}
