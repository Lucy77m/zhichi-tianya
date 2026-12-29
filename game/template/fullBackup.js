// 完整备份：把引擎存档（IndexedDB）和本机的灯簿、五灯、设置（localStorage）装进同一个文件。
// 文件的前半截和引擎自带的导出一模一样，所以旧版「导入」认得它，它也认得旧版导出的文件。
import { rememberMany } from './journal.js';

const GAME_KEY = 'zcty2026';
const LOCAL_PREFIX = GAME_KEY + ':';
const ROUTES_KEY = LOCAL_PREFIX + 'routes:v4';
const META_KEY = LOCAL_PREFIX + 'routeMeta:v1';

const done = request => new Promise((ok, fail) => {
  request.onsuccess = () => ok(request.result);
  request.onerror = () => fail(request.error);
});

// 只开引擎已经建好的库，不替它新建。
async function openSaves() {
  const request = indexedDB.open('localforage');
  let fresh = false;
  request.onupgradeneeded = () => { fresh = true; request.transaction.abort(); };
  const db = await done(request).catch(error => { if (fresh) return null; throw error; });
  if (db && !db.objectStoreNames.contains('keyvaluepairs')) { db.close(); return null; }
  return db;
}

const slotOf = key => {
  const found = String(key).match(/^zcty2026-saves(\d+)$/);
  return found ? Number(found[1]) : -1;
};

function localData() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(LOCAL_PREFIX)) out[key] = localStorage.getItem(key);
  }
  return out;
}

export async function makeFullBackup() {
  const db = await openSaves();
  if (!db) throw Error('没有找到存档');
  try {
    const store = db.transaction('keyvaluepairs').objectStore('keyvaluepairs');
    const [keys, values] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
    const saveData = [];
    let userData = null, quickSaveData = null;
    keys.forEach((key, i) => {
      const slot = slotOf(key);
      if (key === GAME_KEY) userData = values[i];
      else if (key === GAME_KEY + '-saves-fast') quickSaveData = values[i] ?? null;
      else if (slot >= 0 && slot < 10000) saveData[slot] = values[i] ?? null;
    });
    return {
      userData,
      saves: { saveData: Array.from(saveData, save => save ?? null), quickSaveData },
      zcty: { format: 1, exportedAt: new Date().toISOString(), local: localData() },
    };
  } finally {
    db.close();
  }
}

export async function downloadFullBackup() {
  const blob = new Blob([JSON.stringify(await makeFullBackup())], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const now = new Date();
  link.href = url;
  link.download = `咫尺天涯-完整备份-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isSave = value => value === null || (isObject(value) && isObject(value.nowStageState) && isObject(value.sceneData));

// 先整份验过，再动本机的东西。
export function parseBackup(text) {
  const data = JSON.parse(text);
  const saves = data?.saves;
  if (!isObject(data?.userData?.optionData) || !isObject(data.userData.globalGameVar)
    || !Array.isArray(saves?.saveData) || !saves.saveData.every(isSave) || !isSave(saves.quickSaveData ?? null)) {
    throw Error('不是《咫尺天涯》的存档文件');
  }
  const local = {};
  for (const [key, value] of Object.entries(isObject(data.zcty?.local) ? data.zcty.local : {})) {
    if (key.startsWith(LOCAL_PREFIX) && typeof value === 'string' && value.length < 500000) local[key] = value;
  }
  const count = saves.saveData.filter(Boolean).length + (saves.quickSaveData ? 1 : 0);
  return { userData: data.userData, saveData: saves.saveData, quickSaveData: saves.quickSaveData ?? null, local, count, full: Boolean(data.zcty) };
}

export async function restoreBackup(backup) {
  const db = await openSaves();
  if (!db) throw Error('这个浏览器不让写存档');
  try {
    // 放在同一笔里写，中途出错就整笔作废，原来的存档还在。
    const tx = db.transaction('keyvaluepairs', 'readwrite');
    const store = tx.objectStore('keyvaluepairs');
    const finished = new Promise((ok, fail) => {
      tx.oncomplete = ok;
      tx.onabort = tx.onerror = () => fail(tx.error);
    });
    for (const key of await done(store.getAllKeys())) {
      if (slotOf(key) >= 0 && !backup.saveData[slotOf(key)]) store.delete(key);
    }
    backup.saveData.forEach((save, i) => { if (save) store.put(save, `${GAME_KEY}-saves${i}`); });
    store.put(backup.quickSaveData, GAME_KEY + '-saves-fast');
    store.put(backup.userData, GAME_KEY);
    await finished;
  } finally {
    db.close();
  }
  // 走过的路两边合起来，本机已经点亮的灯不会因为导入灭掉。
  let routes = [], meta = {};
  try { routes = JSON.parse(backup.local[ROUTES_KEY] || '[]'); } catch {}
  try { meta = JSON.parse(backup.local[META_KEY] || '{}'); } catch {}
  for (const [key, value] of Object.entries(backup.local)) {
    if (key === ROUTES_KEY || key === META_KEY) continue;
    localStorage.setItem(key, value);
    if (sessionStorage.getItem(key) !== null) sessionStorage.setItem(key, value);
  }
  rememberMany(routes, meta);
  // 引擎离开页面时会把眼下这一句存进快速存档，重开之前拦住它，免得盖掉刚导入的。
  window.addEventListener('beforeunload', event => event.stopImmediatePropagation(), { capture: true, once: true });
  location.reload();
}
