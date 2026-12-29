// 每幅画只在首次出现时收进这一次的画卷。顺序和剧中切图一致，check-script.mjs 会核对。
export function paintings(code) {
  const [deng, da, meng, tan, zhou, xian, xin, lin, hall, end] = [...code];
  const ally = meng !== '2';
  const list = [
    ['lotus', '添油'],
    ['embers', '灯灭'],
    ...(deng === '1' ? [['ink', '寅时三刻'], ['cold', '第七盏']] : [['kitchen', '代灯']]),
    ['snow_steps', '雪阶'],
    ['ginger', '姜汤'],
    ['hands', '烫吗'],
    ['look_back', '上元之约'],
    ['assembly', '早课'],
    ['master', '问灯'],
    da === '3' ? ['worried', '谁出事了'] : ['whisper', '耳语'],
    ['rival', '廊下'],
    ['boots', '红泥'],
    ...(meng !== '1' ? [['right_hand', '三年前']] : []),
    ['visitor', '来客'],
    ...(deng === '1' ? [['candle', '念簿'], ['question', '何安']]
      : [['lamp', '灶间的灯'], ['still', '一动不动'], ['smile', '回眸']]),
    ['zhouying_door', '封山'],
    ...(da === '3' ? [['cold', '第七盏'], ['master_confront', '不敲钟']] : []),
    ...(tan === '1' ? [['frost_wrist', '没有脉']] : []),
    ['supper_hall', '晚饭'],
    ['torn_ledger', '旧灯簿'],
    ...(xian === '1' ? [['linsu_apothecary', '寒泉药庐'], ['snow_pavilion', '雪亭']]
      : [['snow_pavilion', '雪亭'], ['red_mud_slope', '红泥坡'], ['linsu_apothecary', '寒泉药庐']]),
    ['fourth_move', '第四招'],
    ['rabbit_needle', '补灯'],
    ...(xin === '1' ? [['frost_wrist', '开门'], ['pillar_story', '靠柱听话']] : [['door_footprints', '门外脚印']]),
    ['master_sweep', '扫雪的人'],
    ['no_shadow_snow', '晴'],
    ['linsu_dumplings', '三副碗筷'],
    ['rain_duel', '那一剑'],
    ['cold_yard_axe', '冷院劈柴'],
    ...(xin === '1' ? [['return_two_drops', '还你两滴']] : []),
    ['master_confront', '裁页的人'],
    ...(hall === '1' ? [['master_cushion', '二十二岁'], ['mem_shenhe_door', '三十年前']] : []),
    ...(lin === '1' && hall === '1' ? [['hall_confront', '一个一个念']] : []),
  ];
  if (end === '1') {
    list.push(['empty_shelf', '空格子']);
  } else if (end === '3') {
    list.push(['snow_ashes', '往山下去'], ['long_night', '诸灯安好']);
  } else if (end === '4') {
    list.push(['red_mud_slope', '红泥坡'], ['break_array', '三百盏灯'], ['ink', '补上的几页'],
      ['cold', '敲钟'], ['lantern_market', '多看两盏']);
  } else {
    if (deng === '1') list.push(['cold', '第七盏']);
    if (ally) list.push(['left_sword', '过年好']);
    list.push(['red_mud_slope', '红泥坡'], ['fading_spirit', '差一个时辰'], ['two_drops', '两滴油']);
    if (end === '5') {
      list.push(['relight_flame', '再点'], ['reunion_pine', '是许照']);
    } else {
      list.push(['snow_ashes', '交岁'], ['lantern_market', '山下的灯']);
    }
  }
  const seen = new Set();
  return list.filter(([id]) => (seen.has(id) ? false : (seen.add(id), true)));
}

// 全画卷唯一真相清单（按剧情主序，与 game/background/*.webp 活跃分镜一致）。
export const ALL_PAINTINGS = [
  ['lotus', '添油'],
  ['embers', '灯灭'],
  ['ink', '寅时三刻'],
  ['cold', '第七盏'],
  ['kitchen', '代灯'],
  ['snow_steps', '雪阶'],
  ['ginger', '姜汤'],
  ['hands', '烫吗'],
  ['look_back', '上元之约'],
  ['assembly', '早课'],
  ['master', '问灯'],
  ['whisper', '耳语'],
  ['worried', '谁出事了'],
  ['rival', '廊下'],
  ['boots', '红泥'],
  ['right_hand', '三年前'],
  ['visitor', '来客'],
  ['candle', '念簿'],
  ['question', '何安'],
  ['lamp', '灶间的灯'],
  ['still', '一动不动'],
  ['smile', '回眸'],
  ['zhouying_door', '封山'],
  ['frost_wrist', '没有脉'],
  ['supper_hall', '晚饭'],
  ['torn_ledger', '旧灯簿'],
  ['linsu_apothecary', '寒泉药庐'],
  ['snow_pavilion', '雪亭'],
  ['fourth_move', '第四招'],
  ['rabbit_needle', '补灯'],
  ['pillar_story', '靠柱听话'],
  ['door_footprints', '门外脚印'],
  ['master_sweep', '扫雪的人'],
  ['no_shadow_snow', '晴'],
  ['linsu_dumplings', '三副碗筷'],
  ['rain_duel', '那一剑'],
  ['cold_yard_axe', '冷院劈柴'],
  ['return_two_drops', '还你两滴'],
  ['master_confront', '裁页的人'],
  ['master_cushion', '二十二岁'],
  ['mem_shenhe_door', '三十年前'],
  ['hall_confront', '一个一个念'],
  ['empty_shelf', '空格子'],
  ['long_night', '诸灯安好'],
  ['left_sword', '过年好'],
  ['red_mud_slope', '红泥坡'],
  ['fading_spirit', '差一个时辰'],
  ['two_drops', '两滴油'],
  ['break_array', '三百盏灯'],
  ['snow_ashes', '交岁'],
  ['lantern_market', '山下的灯'],
  ['relight_flame', '再点'],
  ['reunion_pine', '是许照'],
];

export const artUrl = id => globalThis.__ZCTY_ART__?.[id] ?? './game/background/' + id + '.webp';
