// 随身灯簿：疑点录、人物志，以及对质时能出示的证物。
// need：只有某些走法才拿得到的线索，读档补录时不会凭空补上。
import { playClueChime, playPageFlip, playUiClick, suppressEscapePanic } from './cues.js';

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
    id: 'pulse_record', title: '涂黑的脉案', tag: '旧事', time: '第二日 · 未时', shown: '第二日 · 午后',
    summary: '药庐镇纸底下的旧脉案，摊开那页是许照：「腊月十九，寒脉入骨。」后头的字都被墨涂黑了。',
    match: /腊月十九，寒脉入骨/,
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
      { need: 'pulse_record', text: '三年前腊月十九，寒脉入骨。脉案后头的字被墨涂了。' },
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
  [/^未时，天又阴了|天亮，我把灯送去了坡上/, '第三日 · 未时', '大殿'],
  [/^三十年前的腊月，守灯阁的是个/, '三十年前 · 腊月', '魂灯阁'],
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

// 各场景对应的起始叙事时辰（回忆场挂靠其所在现实时辰），用于读档时按行即时收回后续线索。
const SCENE_BASE_TIME = [
  ['start.txt', '第一日 · 寅时', '魂灯阁'],
  ['s2_louxia.txt', '第一日 · 卯时', '山道'],
  ['s3_zaoke.txt', '第一日 · 辰时', '大殿'],
  ['s4_huilang.txt', '第一日 · 巳时', '回廊'],
  ['s5_dengge.txt', '第一日 · 午时', '魂灯阁'],
  ['a1_s6_zhouying.txt', '第一日 · 午时', '魂灯阁'],
  ['a1_s6b_supper.txt', '第一日 · 酉时', '大殿'],
  ['a1_s7_night1.txt', '第一日 · 戌时', '魂灯阁'],
  ['a2_s8_ginger.txt', '第二日 · 卯时', '山道'],
  ['a2_s9_quake.txt', '第二日 · 辰时', '大殿'],
  ['a2_s10_check.txt', '第二日 · 巳时', '魂灯阁'],
  ['a2_s11_apothecary.txt', '第二日 · 午时', '寒泉药庐'],
  ['a2_s12_pavilion.txt', '第二日 · 午时', '雪亭'],
  ['a2_s13b_sword.txt', '第二日 · 申时', '演武场'],
  ['a2_s13_pine.txt', '第二日 · 申时', '演武场'],
  ['a2_s14_mem1.txt', '第二日 · 申时', '演武场'],
  ['a2_s15_array.txt', '第二日 · 亥时', '魂灯阁'],
  ['a3_s15b_sweep.txt', '第三日 · 卯时', '灯阁楼下'],
  ['a3_s16_shadow.txt', '第三日 · 辰时', '雪坪'],
  ['a3_s17_linsu.txt', '第三日 · 巳时', '寒泉药庐'],
  ['a3_s18_mem2.txt', '第三日 · 巳时', '寒泉药庐'],
  ['a3_s19_meng.txt', '第三日 · 午时', '冷院'],
  ['a3_s19b_names.txt', '第三日 · 午时', '魂灯阁'],
  ['a3_s20_hall.txt', '第三日 · 未时', '大殿'],
  ['a3_s20b_mem3.txt', '第三日 · 未时', '大殿'],
  ['a3_s21_tower.txt', '第三日 · 酉时', '魂灯阁'],
  ['a3_s22_sword.txt', '第三日 · 戌时', '山口'],
  ['a4_s23_cliff.txt', '第三夜 · 亥时', '红泥坡'],
  ['a4_e1_xideng.txt', '第三日 · 未时', '大殿'],
  ['a4_e2_jiehuo.txt', '第三夜 · 亥时', '红泥坡'],
  ['a4_e3_changye.txt', '第三日 · 未时', '大殿'],
  ['a4_e4_poju.txt', '第三日 · 未时', '大殿'],
  ['a4_e5_zaidian.txt', '第三夜 · 亥时', '红泥坡'],
];

const SCENE_SPEAKERS = new Set(['', '何安', '许照', '孟铎', '师尊', '周莹', '林素', '沈禾', '外门弟子']);
let sceneIndexCache = null;

function normLineText(s) {
  return String(s || '').replace(/\u00a0/g, ' ').trim();
}

function getSceneTimeIndex() {
  if (sceneIndexCache !== null) return sceneIndexCache;
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('zcty-scenes');
  if (!el?.textContent) {
    sceneIndexCache = false;
    return null;
  }
  let rawScenes;
  try { rawScenes = JSON.parse(el.textContent); }
  catch { sceneIndexCache = false; return null; }

  const byLine = new Map();
  const byScene = new Map();
  const readScene = name => rawScenes['./game/scene/' + name] || '';

  const walk = (name, cur, out) => {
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
        walk(body, cur, out);
        continue;
      }
      if (!SCENE_SPEAKERS.has(head) || !body) continue;
      for (const [re, t, p] of TIME_RULES) {
        if (re.test(body)) {
          const idx = TIME_ORDER.indexOf(t);
          if (idx >= 0) {
            cur.time = t;
            cur.place = p;
            cur.at = idx;
          }
          break;
        }
      }
      const entry = { text: normLineText(body), time: cur.time, place: cur.place, at: cur.at };
      out.push(entry);
      const prev = byLine.get(entry.text);
      if (!prev || entry.at > prev.maxAt) {
        byLine.set(entry.text, { maxAt: entry.at, time: entry.time, place: entry.place });
      }
    }
  };

  for (const [name, time, place] of SCENE_BASE_TIME) {
    const out = [];
    walk(name, { time, place, at: TIME_ORDER.indexOf(time) }, out);
    byScene.set(name, out);
  }
  sceneIndexCache = { byLine, byScene };
  return sceneIndexCache;
}

// 对质时能拿出来的证物，只看这一趟的决定，不看浏览器里存了什么。
export function evidenceAt(time, choices) {
  const now = TIME_ORDER.indexOf(time);
  return CLUE_CATALOG.filter(c => TIME_ORDER.indexOf(c.time) < now && (!c.need || c.need(choices)));
}

// 灯簿存在浏览器里，不随存档走。每换一个时辰或读档时按剧情时间对一次账：
// 读旧档或重回前面的场次时即时收起「以后」才知道的线索，跳到后面时补上早该记下的。
function cluesAt(time, had, back) {
  const now = TIME_ORDER.indexOf(time);
  if (now < 0) return had;
  return CLUE_CATALOG.filter(c => {
    const at = TIME_ORDER.indexOf(c.time);
    if (at === now) return !back && had.includes(c.id);
    return at < now && (!c.need || had.includes(c.id));
  }).map(c => c.id);
}

// 存档停在第几日、什么时辰、哪儿。存档格上的小字和读档后的灯簿用同一个答案。
export function resolveTimePlaceForSave(save) {
  if (!save) return null;
  const text = normLineText(save.nowStageState?.showText);
  const scenePath = String(save.sceneData?.sceneName || save.sceneData?.sceneUrl || '');
  const sceneName = scenePath.split('/').pop() || '';
  let target = null;

  if (text) {
    for (const [re, time, place] of TIME_RULES) {
      if (re.test(text)) {
        const at = TIME_ORDER.indexOf(time);
        if (at >= 0) target = { time, place, at };
        break;
      }
    }
  }
  const index = getSceneTimeIndex();
  if (!target && index && sceneName && index.byScene.has(sceneName)) {
    const rows = index.byScene.get(sceneName);
    const exact = text && rows.find(r => r.text === text);
    const pick = exact || rows[0];
    if (pick) target = { time: pick.time, place: pick.place, at: pick.at };
  }
  if (!target && index && text && index.byLine.has(text)) {
    const hit = index.byLine.get(text);
    target = { time: hit.time, place: hit.place, at: hit.maxAt };
  }
  if (!target) {
    const base = SCENE_BASE_TIME.find(([n]) => n === sceneName);
    if (base) target = { time: base[1], place: base[2], at: TIME_ORDER.indexOf(base[1]) };
  }
  return target && target.at >= 0 ? target : null;
}

export function syncLedgerForSave(save) {
  const target = resolveTimePlaceForSave(save);
  if (!target) return;

  const back = target.at < state.at;
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  state = {
    ...state,
    time: target.time,
    place: target.place,
    at: target.at,
    clues: cluesAt(target.time, state.clues, back || target.at === state.at),
    unread: back ? 0 : state.unread,
    toast: null,
  };
  saveState();
  emit();
}

export const REPLAY_TARGETS = [
  'start.txt',
  's3_zaoke.txt',
  's4_huilang.txt',
  'a2_s10_check.txt',
  'a2_s15_array.txt',
  'a3_s17_linsu.txt',
  'a3_s20_hall.txt',
  'a4_s23_cliff.txt',
];

export function seedLedgerForJump(routeCode, targetScene) {
  if (!targetScene || targetScene === 'start.txt' || typeof routeCode !== 'string' || routeCode.length < 9) {
    resetLedger();
    return;
  }
  const base = SCENE_BASE_TIME.find(([n]) => n === targetScene);
  if (!base) {
    resetLedger();
    return;
  }
  const [, time, place] = base;
  const at = TIME_ORDER.indexOf(time);
  const digits = [...routeCode].map(Number);
  const choices = {
    deng: digits[0],
    da: digits[1],
    meng: digits[2],
    tan: digits[3],
    zhou: digits[4],
    xian: digits[5],
    xin: digits[6],
    lin: digits[7],
    hall: digits[8],
  };
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  state = {
    clues: evidenceAt(time, choices).map(c => c.id),
    unread: 0,
    at: at >= 0 ? at : 0,
    time,
    place,
    toast: null,
  };
  saveState();
  emit();
}

export function rewindLedgerToLine(text) {
  const clean = normLineText(text);
  if (!clean) return;
  let target = null;
  for (const [re, time, place] of TIME_RULES) {
    if (re.test(clean)) {
      const at = TIME_ORDER.indexOf(time);
      if (at >= 0) target = { time, place, at };
      break;
    }
  }
  if (!target) {
    const index = getSceneTimeIndex();
    const hit = index?.byLine.get(clean);
    if (hit && hit.maxAt >= 0) target = { time: hit.time, place: hit.place, at: hit.maxAt };
  }
  if (!target) return;
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  state = {
    ...state,
    time: target.time,
    place: target.place,
    at: target.at,
    clues: cluesAt(target.time, state.clues, target.at <= state.at),
    unread: target.at <= state.at ? 0 : state.unread,
    toast: null,
  };
  saveState();
  emit();
}

export function observeLineForLedger(text) {
  if (!text) return;
  let timeChanged = false;
  let matchedRule = false;
  for (const [re, time, place] of TIME_RULES) {
    if (re.test(text)) {
      matchedRule = true;
      if (state.time !== time || state.place !== place) {
        const at = TIME_ORDER.indexOf(time);
        const back = at >= 0 && at < state.at;
        state = {
          ...state, time, place, at: at < 0 ? state.at : at,
          clues: cluesAt(time, state.clues, back), unread: back ? 0 : state.unread,
          toast: back ? null : state.toast,
        };
        timeChanged = true;
      }
      break;
    }
  }
  if (!matchedRule) {
    const index = getSceneTimeIndex();
    const hit = index?.byLine.get(normLineText(text));
    if (hit && hit.maxAt >= 0 && hit.maxAt < state.at) {
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
      state = {
        ...state,
        time: hit.time,
        place: hit.place,
        at: hit.maxAt,
        clues: cluesAt(hit.time, state.clues, true),
        unread: 0,
        toast: null,
      };
      timeChanged = true;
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

const LEDGER_DAY_FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'day1', label: '第一日' },
  { id: 'day2', label: '第二日' },
  { id: 'day3', label: '第三日' },
];

function dayOfClue(item) {
  const t = item.shown || item.time || '';
  if (t.startsWith('第一日')) return 'day1';
  if (t.startsWith('第二日')) return 'day2';
  if (t.startsWith('第三日') || t.startsWith('第三夜')) return 'day3';
  return 'day3';
}

export function LedgerModal({ open, onClose }) {
  const [snap, setSnap] = useState(getLedgerState);
  const [tab, setTab] = useState('clues'); // 'clues' | 'people'
  const [dayFilter, setDayFilter] = useState('all');

  useEffect(() => subscribeLedger(setSnap), []);
  useEffect(() => {
    if (!open) return;
    markLedgerRead();
    playPageFlip();
    const onKey = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        suppressEscapePanic();
        playPageFlip();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const unlocked = new Set(snap.clues);
  const foundEntries = CLUE_CATALOG.filter(item => unlocked.has(item.id)).reverse();
  const visibleEntries = dayFilter === 'all'
    ? foundEntries
    : foundEntries.filter(item => dayOfClue(item) === dayFilter);
  const countByDay = id => (id === 'all' ? foundEntries.length : foundEntries.filter(item => dayOfClue(item) === id).length);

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
          h('small', null, '本趟已录'),
          h('strong', null, `${foundEntries.length} 条`),
          h('span', null, '不同走法所见各异')),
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
          h('span', null, tab === 'clues' ? '看见的，听见的，都记在这儿（最新在前）' : '山上的人')),
        tab === 'clues' && h('nav', { className: 'ledgerDayFilters', 'aria-label': '按日筛选' },
          ...LEDGER_DAY_FILTERS.map(f => h('button', {
            key: f.id,
            type: 'button',
            className: 'ledgerDayBtn' + (dayFilter === f.id ? ' active' : ''),
            'aria-pressed': dayFilter === f.id,
            'data-day': f.id,
            onClick: () => { playUiClick(); setDayFilter(f.id); },
          }, `${f.label} (${countByDay(f.id)})`))),
        tab === 'clues'
          ? h('div', { className: 'ledgerList' },
              visibleEntries.length === 0
                ? h('div', { className: 'ledgerEmpty' },
                    foundEntries.length === 0
                      ? '灯阁初夜，尚未落笔。看见的、听见的，都会记在这儿。'
                      : '此日尚未录得疑点。')
                : [
                    ...visibleEntries.map((item, idx) => h('article', { key: item.id, className: 'ledgerEntry found' },
                      h('div', { className: 'ledgerMeta' },
                        h('em', null, String(visibleEntries.length - idx).padStart(2, '0')),
                        h('span', { className: 'ledgerTag' }, item.tag),
                        h('h3', null, item.title),
                        h('time', null, item.shown || item.time)),
                      h('p', null, item.summary))),
                    h('p', { key: 'note', className: 'ledgerFootNote' }, '不同走法所见各异，灯簿只记这一趟亲眼所见。'),
                  ])
          : h('div', { className: 'ledgerPeople' },
              ...PEOPLE_CATALOG.map(p => {
                const notes = p.updates.filter(u => unlocked.has(u.need));
                return h('article', { key: p.id, className: 'personCard' },
                  h('header', null,
                    h('h3', null, p.name),
                    h('span', null, p.role)),
                  h('p', { className: 'personBase' }, p.base),
                  ...notes.map((n, i) => h('p', { key: i, className: 'personNote' },
                    h('i', { className: 'personNoteSeal', 'aria-hidden': true }, '新录'),
                    n.text)));
              })))));
}
