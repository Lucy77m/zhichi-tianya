// 每幅画只在首次出现时收进这一次的画卷。对稿检查会核对顺序与实际分支。
export function paintings(code) {
  const [deng, da, meng, xin, jiao] = [...code];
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
    ...(meng === '2' ? [['right_hand', '三年前']] : []),
    ['visitor', '来客'],
    ...(deng === '1' ? [['candle', '念簿'], ['question', '何安']]
      : [['lamp', '灶间的灯'], ['still', '一动不动'], ['smile', '回眸']]),
    ['frost_wrist', '寒纹'],
    ...(xin === '1' ? [['lamp_handover', '托灯']] : []),
    ['master_confront', '师命'],
    ...(meng === '1' ? [['left_sword', '左手拔剑']] : []),
  ];
  if (jiao === '1') {
    list.push(['empty_shelf', '空盏']);
  } else {
    list.push(['red_mud_slope', '红泥坡'], ['fading_spirit', '残魂'], ['two_drops', '两滴余油']);
  }
  return list;
}

// 单文件试读版按名称提供内嵌图，WebGAL 使用项目里的相对路径。
export const artUrl = id => globalThis.__ZCTY_ART__?.[id] ?? './game/background/' + id + '.webp';
