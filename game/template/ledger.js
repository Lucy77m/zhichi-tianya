// 随身「灯簿」线索录与人物志（22 条疑点录 + 6 位人物志 + 亮证对质数据层）
// maybe：只有某些走法才拿得到的线索，读档补录时不会凭空补上。
import { playClueChime, playPageFlip, playUiClick } from './cues.js';

const LEDGER_KEY = 'zcty2026:ledger:v2';

export const CLUE_CATALOG = [
  {
    id: 'lamp_out',
    title: '第七盏灯灭',
    tag: '魂灯',
    time: '第一日 · 寅时',
    summary: '第三层左数第七盏魂灯熄灭，灯芯尚温，火折子连点五次皆灭。宗门铁律：人死，灯灭。',
    match: /是许照师姐的灯|人死，灯灭/,
  },
  {
    id: 'window_oil',
    title: '窗闩严实，油盏尚丰',
    tag: '现场',
    time: '第一日 · 寅时',
    summary: '灯阁窗闩紧闭，雪沫未透，油盏未干；魂灯熄灭绝非风吹油尽。',
    match: /插销严丝合缝|灯芯还温着/,
  },
  {
    id: 'burn_no_pain',
    title: '滚烫姜汤与藏起的手',
    tag: '异状',
    time: '第一日 · 卯时',
    summary: '许照被滚烫姜汤碗烫红了指尖却浑然不觉，转身立刻将手藏进袖中；可她仍记得何安怕辣，多放了半勺红糖。',
    match: /烫起泡|多放了半勺糖|碗沿的豁口转向她自己/,
  },
  {
    id: 'rabbit_lantern',
    title: '旧兔灯与上元之约',
    tag: '旧约',
    time: '第一日 · 卯时',
    summary: '距上元节还有二十三天。床头仍挂着去年没去成灯市留下的旧兔子灯；她说山下的灯灭了还能再点。',
    match: /兔子灯|还有二十三天|灭了还能再点/,
  },
  {
    id: 'master_out',
    title: '闭关三月，今朝出关',
    tag: '师尊',
    time: '第一日 · 辰时',
    summary: '闭关三个月的师尊偏在灯灭后的清晨亲临早课，点名问灯，目光数次停在许照身上。',
    match: /闭关三个月的师尊|昨夜，诸灯可安好/,
  },
  {
    id: 'red_mud_match',
    title: '同色锈红泥',
    tag: '证物',
    time: '第一日 · 巳时',
    summary: '满山皆白雪，唯独许照裙摆边缘与孟铎靴帮都沾着同样的锈红泥点——二人昨夜皆近后山。',
    match: /跟许照裙摆上的，一个颜色/,
  },
  {
    id: 'meng_hand',
    title: '三年前废手旧怨',
    tag: '同门',
    time: '第一日 · 巳时',
    summary: '孟铎右手三年前废于许照剑下，却称当年曾替她瞒过一回，临走前叮嘱切莫把魂灯交予她。',
    match: /三年前我也替她瞒过|我从前，用这只手握剑|她要是开口跟你要那盏灯，别给/,
  },
  {
    id: 'no_breath',
    title: '两寸不动的火苗',
    tag: '铁证',
    time: '第一日 · 午时',
    summary: '离唇两寸的火苗纹丝不动，周莹满嘴白气而许照嘴边干干净净——眼前的师姐早已没了呼吸。',
    match: /离她嘴唇两寸远的火苗|那是灶间的油灯。方才她的袖子一动/,
  },
  {
    id: 'seal_herb',
    title: '封山三日与苦寒药气',
    tag: '异象',
    time: '第一日 · 午时',
    summary: '师尊下令暴雪封山三日、甚至反常压下丧钟；周莹在许照青袖上嗅出极苦寒的药气，似出自林素师叔的寒泉药庐。',
    match: /三日之内全山禁行|袖子上怎么有一股好苦的药味儿|不准敲钟，不准报丧/,
  },
  {
    id: 'torn_page',
    title: '旧簿缺页与暗褐药渍',
    tag: '铁证',
    time: '第一日 · 子时',
    summary: '灯阁底匣里三年前腊月、三十年前与六十年前大雪年的旧灯簿皆被齐根撕去一页，残缝渗着与许照袖口同味的暗褐药渍。',
    match: /齐根撕走了|暗褐色印子|三年前那条毛糙的撕痕/,
  },
  {
    id: 'bamboo_slip',
    title: '朔月子时旧签条',
    tag: '线索',
    time: '第一日 · 子时',
    summary: '旧灯簿书脊夹着师尊亲笔竹签：「朔月子时，寒潮将起」。算来朔月子时就在灯灭后第三夜。',
    match: /朔月子时，寒潮将起/,
  },
  {
    id: 'tasteless_ginger',
    title: '失味的姜汤与青灰指腹',
    tag: '异状',
    time: '第二日 · 卯时',
    summary: '第二日清晨姜汤辣得呛喉，许照尝不出半点味道，昨早烫出的红泡边缘已泛出青灰色——她正一日日衰败。',
    match: /像喝白水一样面不改色|边缘反而泛出了一圈死气沉沉的青灰色/,
  },
  {
    id: 'quake_pulse',
    title: '早课地鸣与净灵之脉',
    tag: '危机',
    time: '第二日 · 辰时',
    summary: '后山红泥坡闷雷震响，周莹的魂灯险些熄灭；师尊追问她生辰与净灵之脉，目光冷如掂玉，随即命她进灯阁核灯。',
    match: /弟子是少见的净灵之脉|像在掂量一块合不合尺寸的玉料/,
  },
  {
    id: 'frost_seal',
    title: '霜引寒膏残封',
    tag: '铁证',
    time: '第二日 · 午时',
    summary: '寒泉药庐火盆里抢出的半片焦封：「霜引寒膏 · 忌火 · 仅压寒毒死气七十二时辰」，落款「腊月二十七 · 亥时 · 素」。',
    match: /仅压寒毒死气七十二时辰|腊月二十七 · 亥时 · 素/,
  },
  {
    id: 'old_pulse_corner',
    title: '旧脉录残角',
    tag: '证物',
    time: '第二日 · 午时',
    summary: '林素药案镇纸下的残纸，撕口与灯阁旧灯簿严丝合缝，记着三年前腊月十九许照寒脉入骨，师尊压卷封口。',
    match: /寒脉入骨，裂隙阴煞侵心|师兄压卷封口/,
  },
  {
    id: 'meng_stone',
    title: '红泥阵石与崖下铁链',
    tag: '证物',
    time: '第二日 · 未时',
    maybe: true,
    summary: '孟铎从红泥坡带回的碎石：缝里嵌着锈红湿泥，石面凝着幽蓝薄霜，刻着半道古阵纹。前夜子时，他听见崖底铁链绷紧的闷响。',
    match: /表面还凝着一层幽蓝发冷的薄霜|一块沾满锈红泥与幽蓝冷霜的残阵石/,
  },
  {
    id: 'zhou_array',
    title: '周莹朱砂圈阵图',
    tag: '铁证',
    time: '第二日 · 亥时',
    summary: '第二夜许照掌心滑落的半残合阵图：阵眼写着许照本命魂灯，备选一栏竟用朱砂细细圈着十六岁的「周莹 · 净灵之脉」。',
    match: /周莹 · 净灵之脉|半残后山合阵图/,
  },
  {
    id: 'no_shadow',
    title: '日光无影与残魂极限',
    tag: '异状',
    time: '第三日 · 辰时',
    summary: '大雪初晴，冬日斜阳下人人皆有长影，唯独走在雪坪上的许照脚下空空荡荡——她的残魂已撑到了最后一日。',
    match: /可她脚下的雪地上，空空荡荡|日光太亮了，压不住了/,
  },
  {
    id: 'split_scroll',
    title: '完整旧脉录与分引残卷',
    tag: '底牌',
    time: '第三日 · 巳时',
    maybe: true,
    summary: '林素交出的创派祖师禁书《分引残卷》：合众人之力共分反噬可彻底拔除裂隙，唯须震碎灵脉、弃山迁宗。',
    match: /创派祖师留下的绝密禁书|合全宗长老与剑修之力共分反噬/,
  },
  {
    id: 'spring_rain',
    title: '春雨夜废手真相',
    tag: '真相',
    time: '第三日 · 午时',
    summary: '三年前春雨夜，师尊欲将涉密查卷的孟铎一并收押作备选阵引；许照含泪一剑挑断其右手筋脉，只为将他干干净净摘出死局。',
    match: /干脆利落地一挑，挑断了他握剑的右手手筋|演了三年仇人，够本了/,
  },
  {
    id: 'old_rule',
    title: '百年填阵酷规',
    tag: '真相',
    time: '第三日 · 未时',
    maybe: true,
    summary: '红泥坡裂隙是祖师封阵留下的旧疾。每数十年松动一次，历代掌门便拿一名同脉弟子填阵，再撕去那一页灯簿抹掉死讯。',
    match: /历代掌门就悄悄拿一个同脉弟子去填阵/,
  },
  {
    id: 'two_drops',
    title: '每夜多添的两滴油',
    tag: '伏笔',
    time: '第三夜 · 子时',
    summary: '三年一千多个夜晚偏心多添的两滴松脂油，竟在熄灭的莲花灯底攒下守灯人半缕活火——散尽灵脉，可替她再点一回。',
    match: /攒下了属于我这个守灯人的半缕活火/,
  },
];

export const PEOPLE_CATALOG = [
  {
    id: 'xuzhao',
    name: '许照',
    role: '大师姐 · 青衣红带金簪泪痣',
    base: '温和妥帖，发间常系一条红发带。今晨如常端来姜汤、赴早课，却无人知晓她的魂灯已灭。',
    updates: [
      { need: 'burn_no_pain', text: '指尖烫出红泡却不见痛色，裙摆沾着一圈反常的锈红泥。' },
      { need: 'no_breath', text: '已无呼吸，却仍强撑着最后三日回来送姜汤、护同门。' },
      { need: 'tasteless_ginger', text: '第二日舌尖彻底失味，淡青霜纹漫过小臂；第三日冬阳之下竟无影子。' },
      { need: 'zhou_array', text: '寅时三刻抢先赴死先封半阵，只为不让师尊拿十六岁的周莹顶缺。' },
      { need: 'spring_rain', text: '三年前春雨夜挑断孟铎右手后，转身步入雨幕，剑试了三次都归不进鞘。' },
    ],
  },
  {
    id: 'zhouying',
    name: '周莹',
    role: '见习守灯小师妹 · 麻花辫红棉绳',
    base: '十六岁，手脚麻利、怕黑爱吃甜，辫梢总缠着许照去年随手赏的旧红棉绳，常替何安搬油擦灯台。',
    updates: [
      { need: 'seal_herb', text: '冒雪来报封山三日，进门时一团团热腾腾的白气反衬出许照的异常，无意道破苦寒药气。' },
      { need: 'quake_pulse', text: '天生罕见的净灵之脉，早课地鸣时魂灯剧烈摇晃，被师尊冷眼追问生辰并派往灯阁核灯。' },
      { need: 'zhou_array', text: '名字赫然被师尊用朱砂圈在后山合阵图的备选栏里——她正是许照拼命要护住的那盏灯。' },
    ],
  },
  {
    id: 'linsu',
    name: '林素',
    role: '寒泉药庐女师叔 · 素灰道袍乌木簪',
    base: '与师尊同辈，年约四十许，独居山腰寒泉药庐，冷淡寡言如一把没有温度的药秤，指腹常染焦褐焙药渍。',
    updates: [
      { need: 'frost_seal', text: '白天冷口封禁，实则腊月二十七亥时亲手配了压魂七十二时辰的「霜引寒膏」替许照借命三日。' },
      { need: 'old_pulse_corner', text: '三年前腊月十九曾为许照诊出寒脉入骨，苦求开山求援却被师尊以三百弟子名册强压封口。' },
      { need: 'split_scroll', text: '心防击破后暗格取出《旧脉录》与祖师《分引残卷》，愿以老骨头陪何安上殿顶撞师兄。' },
    ],
  },
  {
    id: 'mengduo',
    name: '孟铎',
    role: '同门师兄 · 黑衣废右手',
    base: '性情冷硬，三年前右手废于许照剑下，宗门上下皆道二人积怨已深。',
    updates: [
      { need: 'red_mud_match', text: '靴帮沾有与许照裙摆一模一样的锈红泥，前夜在山口苦等到后半夜。' },
      { need: 'meng_hand', text: '嘴上恨极，却暗中提醒守灯人留心，称三年前曾替她瞒过一回。' },
      { need: 'spring_rain', text: '得知春雨夜废手实为救他免遭收押后心结尽释，愿以苦练三年的左手孤剑守住红泥坡山口。' },
    ],
  },
  {
    id: 'master',
    name: '师尊',
    role: '宗门掌灯长老 · 白须冷峻',
    base: '不设俗名，闭关三月恰在灯灭清晨出关坐镇问灯，林素称其「师兄」。',
    updates: [
      { need: 'seal_herb', text: '看破灯灭却反常压下丧钟、封山三日——因朔月子时前提前击散残魂会致前半截残阵崩塌。' },
      { need: 'torn_page', text: '历代大雪年灯簿皆被撕页；他并非脸谱恶人，却因怯于打破百年招牌，宁可每三十年拿晚辈填阵。' },
      { need: 'split_scroll', text: '隐瞒了祖师留下的《分引残卷》，直到大殿之上被灯簿铁证与林素联手逼问。' },
    ],
  },
  {
    id: 'hean',
    name: '何安',
    role: '魂灯阁守灯弟子',
    base: '司职看守全山三百零七盏魂灯。话少心细，唯独添到第三层左数第七盏时，三年来每夜悄悄多给两滴油。',
    updates: [
      { need: 'torn_page', text: '从听话的守灯小弟子，一步步查清三年前旧案，执灯簿走进药庐与大殿以灯问心。' },
      { need: 'two_drops', text: '三年偏心攒下的半缕活火，成了漫天风雪里唯一能逆天改命、替她再点一盏灯的引子。' },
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

const TIME_RULES = [
  [/我正往灯里添油|回头看，三百多盏魂灯/, '第一日 · 寅时', '魂灯阁'],
  [/雪下了一夜|石阶上有个人|递过来一碗姜汤/, '第一日 · 卯时', '山道雪阶'],
  [/大殿里不生火|闭关三个月的师尊/, '第一日 · 辰时', '宗门大殿'],
  [/散了课，孟铎|回廊上堵住/, '第一日 · 巳时', '后廊风雪'],
  [/回到灯阁，合上门|楼梯板忽然急促地响了起来/, '第一日 · 午时', '魂灯阁'],
  [/天黑得比往常早/, '第一日 · 戌时', '魂灯阁'],
  [/戌时三刻，我提着风灯跨进大殿/, '第一日 · 戌时', '宗门大殿'],
  [/子时初刻，后山深处|木匣铜扣已经锈死了/, '第一日 · 子时', '魂灯阁'],
  [/大雪封山的第二日/, '第二日 · 卯时', '山道雪阶'],
  [/早课念到一半|脚下的青石板狠狠一震/, '第二日 · 辰时', '宗门大殿'],
  [/我一路跑回灯阁，喘息还没定下来/, '第二日 · 巳时', '魂灯阁'],
  [/午时，雪势稍歇|一路摸到了山腰的寒泉药庐/, '第二日 · 午时', '寒泉药庐'],
  [/未时，我踩着雪赶到回廊尽头的雪亭/, '第二日 · 未时', '回廊雪亭'],
  [/申时，雪终于小了些/, '第二日 · 申时', '演武场旧松'],
  [/三年前的腊月，山道上还没那么多/, '三年前 · 腊月', '旧日山门'],
  [/回忆收束。夜风卷起碎雪/, '第二日 · 亥时', '红泥山道口'],
  [/连下两日的大雪，在第三日天亮前骤然停了/, '第三日 · 辰时', '山道雪坪'],
  [/早课草草散场|我点点头，深吸一口冷气，推开了寒泉药庐/, '第三日 · 巳时', '寒泉药庐'],
  [/三年前的春夜，雷声滚过山巅/, '三年前 · 春雨夜', '演武场'],
  [/我推开竹门走出来时，孟铎正靠在|我一路跑下山腰，敲开了冷院/, '第三日 · 午时', '冷院回廊'],
  [/未时刚过，刚刚放晴半日的天色陡然暗了下来/, '第三日 · 未时', '宗门大殿'],
  [/酉时，天色彻底沉了下来/, '第三日 · 酉时', '魂灯阁'],
  [/戌时，暴雪遮天蔽日/, '第三日 · 戌时', '山门雪道'],
  [/亥时三刻，朔月阴潮如期而至|我拉着许照的手，一路跌跌撞撞冲上了后山红泥坡/, '第三夜 · 亥时', '后山红泥坡'],
  [/我低头看怀里那盏本该冰凉死透的莲花魂灯/, '第三夜 · 子时', '红泥阵眼'],
  [/二十三天后的上元夜，山脚下的小城|二十三天后的上元夜。/, '二十三日后', '上元夜'],
  [/第二年上元，山下的灯市比往年更热闹/, '次年上元', '山下灯市'],
  [/又是一年上元夜/, '多年后 · 上元', '魂灯阁'],
  [/春初的小灯节夜里/, '数月后 · 春夜', '新址灯阁'],
];

// 剧情时间的先后。回忆不在其中，进出回忆不影响线索。
const TIME_ORDER = [
  '第一日 · 寅时', '第一日 · 卯时', '第一日 · 辰时', '第一日 · 巳时', '第一日 · 午时', '第一日 · 戌时', '第一日 · 子时',
  '第二日 · 卯时', '第二日 · 辰时', '第二日 · 巳时', '第二日 · 午时', '第二日 · 未时', '第二日 · 申时', '第二日 · 亥时',
  '第三日 · 辰时', '第三日 · 巳时', '第三日 · 午时', '第三日 · 未时', '第三日 · 酉时', '第三日 · 戌时',
  '第三夜 · 亥时', '第三夜 · 子时', '二十三日后', '次年上元', '多年后 · 上元', '数月后 · 春夜',
];

// 灯簿存在浏览器里，不随存档走。每换一个时辰就按剧情时间对一次账：
// 读旧档或重回前面的场次时收起「以后」才知道的线索，跳到后面时补上早该记下的。
function cluesAt(time, had, back) {
  const now = TIME_ORDER.indexOf(time);
  if (now < 0) return had;
  return CLUE_CATALOG.filter(c => {
    const at = TIME_ORDER.indexOf(c.time);
    if (at === now) return !back && had.includes(c.id);
    return at < now && (!c.maybe || had.includes(c.id));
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
          h('h2', null, tab === 'clues' ? '守灯疑点录' : '山门人物志'),
          h('span', null, tab === 'clues' ? '凡异象证物，随行朱笔谨记，对质可出示' : '六人心迹，随三日查证渐明')),
        tab === 'clues'
          ? h('div', { className: 'ledgerList' },
              ...CLUE_CATALOG.map((item, idx) => {
                const found = unlocked.has(item.id);
                return h('article', { key: item.id, className: 'ledgerEntry' + (found ? ' found' : ' locked') },
                  h('div', { className: 'ledgerMeta' },
                    h('em', null, String(idx + 1).padStart(2, '0')),
                    h('span', { className: 'ledgerTag' }, found ? item.tag : '未明'),
                    h('h3', null, found ? item.title : '尚待查证'),
                    found && h('time', null, item.time)),
                  h('p', null, found ? item.summary : '……此间隐情尚未入簿，继续留心言行细节。'));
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
