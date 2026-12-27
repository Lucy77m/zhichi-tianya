// 每幅画只在首次出现时收进这一次的画卷（支持 2.5 小时完全版 8 位路线码）。
export function paintings(code) {
  const [deng, da, meng, , , lin, hall, end] = [...code];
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
    ['zhouying_door', '封山雪讯'],
    ...(da === '3' ? [['cold', '第七盏'], ['master_confront', '压钟三日']] : []),
    // 寒纹可能在第一日午后或第二夜看见（tan 不进路线码），统一收在这里。
    ['frost_wrist', '寒纹漫臂'],
    ['torn_ledger', '旧簿撕页'],
    ['linsu_apothecary', '寒泉药庐'],
    ['red_mud_slope', '后山红泥'],
    ['no_shadow_snow', '日光无影'],
    ['rain_duel', '春雨旧怨'],
    ['master_confront', '大殿问心'],
    ...(lin === '1' && hall === '1' ? [['hall_confront', '大殿拍卷']] : []),
  ];
  if (end === '1') {
    list.push(['empty_shelf', '空盏上元']);
  } else if (end === '3') {
    list.push(['snow_ashes', '代灯立约'], ['long_night', '长夜守灯']);
  } else if (end === '4') {
    list.push(['left_sword', '并肩登崖'], ['two_drops', '两滴余油'], ['break_array', '分引破阵'], ['reunion_pine', '山外明灯']);
  } else {
    if (meng !== '2') list.push(['left_sword', '左手雪剑']);
    list.push(['fading_spirit', '透明残魂'], ['two_drops', '两滴余油']);
    if (end === '5') {
      list.push(['relight_flame', '活火再点'], ['reunion_pine', '松下重逢']);
    } else {
      list.push(['snow_ashes', '残魂散雪'], ['lantern_market', '灯市独行']);
    }
  }
  // 首次出现去重
  const seen = new Set();
  return list.filter(([id]) => (seen.has(id) ? false : (seen.add(id), true)));
}

export const artUrl = id => globalThis.__ZCTY_ART__?.[id] ?? './game/background/' + id + '.webp';
