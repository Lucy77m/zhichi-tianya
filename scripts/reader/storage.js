// 文件版不占用 WebGAL 的进度。只存路径、页号和时间，存档图从已嵌入的画面取。
import { validRoute } from '../../game/template/journal.js';

const story = JSON.parse(document.getElementById('reader-story').textContent);
export const pages = Object.fromEntries(Object.entries(story.paths)
  .map(([route, indices]) => [route, indices.map(i => story.frames[i])]));
export const initial = { route: Object.keys(story.paths)[0], index: 0 };
export const defaults = {
  textSpeed: 50, autoSpeed: 50, textboxOpacity: 75, textSize: 1, textboxFont: 0, skipAll: false,
};
const key = 'zcty2026:reader:' + story.version;
const valid = value => validRoute(value?.route) && Number.isInteger(value.index) && pages[value.route][value.index];

export function getData() {
  const empty = { last: null, slSlot: 1, slots: {}, options: defaults, read: [] };
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (!data) return empty;
    const options = { ...defaults };
    for (const [name, base] of Object.entries(defaults)) {
      const value = data.options?.[name];
      if (typeof base === 'boolean' ? typeof value === 'boolean' :
          Number.isInteger(value) && value >= 0 && value <= ({ textSize: 2, textboxFont: 2 }[name] ?? 100)) {
        options[name] = value;
      }
    }
    const slots = Object.fromEntries(Object.entries(data.slots || {}).filter(([id, slot]) =>
      Number.isInteger(+id) && id > 0 && id <= 204 && valid(slot) && typeof slot.time === 'string'));
    const slSlot = Number.isInteger(data.slSlot) && data.slSlot > 0 && data.slSlot <= 204 ? data.slSlot : 1;
    return { slSlot, last: valid(data.last) ? data.last : null, options, slots,
      read: Array.isArray(data.read) ? data.read.filter(i => story.frames[i]) : [] };
  } catch {
    return empty;
  }
}

export function store(data) {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { /* 文件预览器禁用本地存储时，仍然能在当前窗口中进行游戏。 */ }
}

export const frameId = point => story.paths[point.route][point.index];
