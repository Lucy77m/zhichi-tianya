// 用真浏览器把整条路线走完，逐句核对台词、分支、玩法和结局。需要 Playwright 和 Chromium，见 docs/engine.md。
// node scripts/check-browser.mjs                       五个结局各走一条（桌面）
// node scripts/check-browser.mjs 1111111115 --phone    手机横屏，触屏点击
// node scripts/check-browser.mjs --all                 全部代表路线
// 可加：--save 存读档  --replay 各处重回，上过红泥坡的路线有八处（可只测几处：--replay=核灯,大殿）  --large 大字号  --shots 截图  --dev 测源文件而不是 dist/
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { paintings } from '../game/template/paintings.mjs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const args = process.argv.slice(2);
const has = flag => args.includes(flag);
const here = name => fileURLToPath(new URL(name, import.meta.url));
// ROUTES：几个检查同时跑时，先导出一份路线共用。
const routes = new Map(JSON.parse(process.env.ROUTES ? readFileSync(process.env.ROUTES, 'utf8')
  : execFileSync(process.execPath, [here('./check-script.mjs'), '--json'], { encoding: 'utf8', maxBuffer: 1 << 28 })).map(r => [r.route, r]));
let wanted = has('--all') ? [...routes.keys()] : args.filter(a => !a.startsWith('--'));
if (!wanted.length) wanted = ['1', '2', '3', '4', '5'].map(end => [...routes.keys()].find(r => r[9] === end));
const phone = has('--phone');
const replay = args.find(a => a.startsWith('--replay'))?.split('=');
const dir = here('../.downloads/shots/' + (phone ? 'phone' : 'desktop'));
mkdirSync(dir, { recursive: true });

const REPLAYS = [['灯阁', 'ji'], ['早课', 'anhao'], ['回廊', 'gaosu'], ['核灯', 'zhou_warn'], ['敲门', 'xin_trust'],
  ['药庐', 'present_linsu_ok'], ['大殿', 'present_hall_ok'],
  ['红泥坡', 'jie_relight']];
const WRONG = '第七盏灯灭'; // 两场对质都不认的证物
const SAVE_AT = '往常我只消答四个字';
const LEDGER = 'zcty2026:ledger:v3';
const norm = s => s.replace(/\u00a0/g, ' ');

function readScreen() {
  const el = s => document.querySelector(s);
  const count = s => document.querySelectorAll(s).length;
  const out = [];
  const stage = el('.journal, .presentStage, .resonateStage, .inspect, .compare, .decision');
  if (stage) {
    // 会滚动的证物列表除外，其余文字都必须留在画面里。
    for (const node of stage.querySelectorAll('button, p, h2, h3, small, blockquote, .line, .inspectMsg, .echo')) {
      if (node.closest('.presentGrid')) continue;
      const r = node.getBoundingClientRect();
      if (r.width && (r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2)) {
        out.push(node.textContent.slice(0, 20));
      }
    }
  }
  const left = el('.presentLeft')?.getBoundingClientRect();
  for (const b of document.querySelectorAll('.presentLeft button')) {
    if (b.getBoundingClientRect().bottom > left.bottom - 8) out.push(b.textContent + '（被面板裁掉）');
  }
  const label = stage?.getAttribute('aria-label') || '';
  const common = { label, out };
  if (el('.journal')) return { type: 'journal', route: el('.journal').dataset.route, ...common };
  if (el('.presentStage')) {
    return { type: 'present', round: '一二三'.indexOf(el('.presentStep').textContent[1]),
      struck: !!el('[data-action="trial-next"]'),
      done: !!el('.presentSubmit.pass, .presentSubmit.fail') && !el('[data-action="trial-next"]'), ...common };
  }
  if (el('.resonateStage')) return { type: 'resonate', left: count('.resonateCard:not(.lit)'), ...common };
  if (el('.inspectMulti')) return { type: 'spots', left: count('.point:not(.pointSeen)'), ...common };
  if (el('.inspect')) return { type: 'inspect', ...common };
  if (el('.compare')) return { type: 'compare', matched: !!el('.compare .line.matched'), ...common };
  if (el('.decision')) {
    return { type: 'decision', ready: !el('.decisionLine:disabled'), count: count('.decisionLine'), ...common };
  }
  const intro = el('#introContainer');
  if (intro && getComputedStyle(intro).display !== 'none' && intro.textContent.trim()) {
    const bar = el('.BottomControlPanel_main')?.getBoundingClientRect();
    for (const line of intro.querySelectorAll(':scope > div > div > div')) {
      const r = line.getBoundingClientRect();
      if (r.left < 0 || r.right > innerWidth || r.bottom > (bar?.height ? bar.top : innerHeight)) out.push(line.textContent.slice(0, 20));
    }
    return { type: 'intro', label: '幕间题词', out };
  }
  const box = el('.TextBox_text');
  if (!box?.textContent) return { type: 'blank' };
  const range = document.createRange();
  range.selectNodeContents(box);
  const text = range.getBoundingClientRect();
  const bar = el('.BottomControlPanel_main')?.getBoundingClientRect();
  return { type: 'line', prop: !!el('.stageProp:not(.stagePropStill)'), line: (el('.TextBox_showName')?.textContent || '') + '|' + box.textContent,
    over: Math.round(Math.max(text.bottom - (bar?.height ? bar.top : innerHeight),
      el('.TextBox_Background').getBoundingClientRect().top - text.top)) };
}

async function run(browser, url, code) {
  const route = routes.get(code);
  assert(route, '没有这条代表路线：' + code + '。可选 ' + [...routes.keys()].join(' '));
  const settings = phone
    ? { ...devices['Pixel 5'], viewport: { width: 851, height: 393 } }
    : { viewport: { width: 1280, height: 720 } };
  const context = await browser.newContext({ ...settings, locale: 'zh-CN' });
  context.setDefaultTimeout(20000);
  const errors = new Set(), layout = new Set();
  context.on('response', r => { if (r.status() >= 400) errors.add(r.status() + ' ' + r.url()); });
  const watch = page => {
    page.on('pageerror', e => errors.add('脚本报错：' + e.message));
    page.on('dialog', d => d.accept());
    return page;
  };
  let page = watch(await context.newPage());
  const hit = target => phone ? target.tap() : target.click();
  const button = name => page.getByRole('button', { name, exact: true });
  const shot = async (name, wait = 700) => {
    if (!has('--shots')) return;
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `${dir}/${code}-${name}.jpg`, quality: 88, type: 'jpeg' });
  };
  const ledger = () => page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || '{}');
    return { time: saved.time, clues: saved.clues || [] };
  }, LEDGER);
  const slot = () => page.locator('.slot[data-slot="8"]');
  const openSlot = async line => {
    await page.goto(url);
    await hit(page.locator('.front').getByRole('button', { name: '读档' }));
    await slot().locator('.previewLine').waitFor();
    await hit(slot());
    await page.waitForFunction(t => document.querySelector('.TextBox_text')?.textContent.includes(t), line);
  };

  let saved;
  const save = async () => {
    saved = await ledger();
    await hit(page.locator('[data-action="save"]'));
    // 引擎开菜单时会异步读一次旧设置，偶尔把页码盖回第 1 页，和玩家一样再点一次。
    for (let i = 0; i < 3 && !await slot().count(); i++) {
      await hit(page.locator('.book').getByRole('button', { name: '下一页' }));
      await page.waitForTimeout(500);
    }
    await hit(slot());
    await slot().locator('.previewLine').waitFor();
    await shot('save');
    await page.close();
    page = watch(await context.newPage());
    await openSlot(SAVE_AT);
  };

  // stopAt：走到灯簿换了时辰就停，用来核对读旧档后的灯簿。
  const walk = async (from, pick, stopAt) => {
    let at = from, idle = 0, intros = -1;
    const seen = new Set();
    for (;;) {
      const s = await page.evaluate(readScreen);
      for (const text of s.out || []) layout.add(`${s.label}：「${text}」超出画面`);
      if (++idle > 300) throw Error(`停在第 ${at} 句之后：${JSON.stringify(s)}，应为 ${route.said[at]}`);
      if (s.type !== 'line' && s.type !== 'blank' && s.type !== 'intro' && !seen.has(s.label + s.round)) {
        seen.add(s.label + s.round);
        await shot(`${String(at).padStart(3, '0')}-${s.type}`);
      }
      if (s.type === 'journal') {
        assert.equal(s.route, code, '路线码');
        assert.equal(at, route.said.length, '结尾漏句，应为 ' + route.said[at]);
        assert.equal(pick, route.picks.length, '还有没走到的选择');
        return { at, seen: seen.size, intros };
      }
      if (s.type === 'line') {
        const line = norm(s.line);
        if (line !== norm(route.said[at - 1] ?? '')) {
          assert.equal(line, norm(route.said[at] ?? '（应当已经结束）'), `第 ${at + 1} 句`);
          if (s.over > 0) layout.add(`对白超出文字框 ${s.over}px：${line.slice(0, 24)}`);
          if (line.length > 95) await shot(`${String(at).padStart(3, '0')}-long`, 5000);
          at++;
          idle = 0;
          if (stopAt && (await ledger()).time !== stopAt) return { at };
          if (has('--save') && !saved && line.includes(SAVE_AT)) await save();
        }
      } else if (s.type === 'intro') {
        if (intros !== at) {
          intros = at;
          await shot(`${String(at).padStart(3, '0')}-intro`, await page.locator('#introContainer > div > div > div').count() * 2100);
        }
      } else if (s.type === 'inspect') {
        await hit(page.locator('.inspect .point'));
      } else if (s.type === 'spots') {
        await hit(s.left ? page.locator('.point:not(.pointSeen)').first() : page.locator('.inspect .skip'));
      } else if (s.type === 'compare') {
        if (!s.matched) {
          for (const item of await page.locator('.compare figcaption button').all()) {
            await hit(item);
            if ((await page.evaluate(readScreen)).matched) break;
          }
        }
        assert((await page.evaluate(readScreen)).matched, s.label + '找不到对得上的一处');
        await hit(page.locator('.compare .leave'));
      } else if (s.type === 'resonate') {
        await hit(s.left ? page.locator('.resonateCard:not(.lit)').first() : page.locator('.resonateStage .leave'));
      } else if (s.type === 'present') {
        const where = s.label.includes('药庐') ? '药庐' : '大殿';
        if (s.struck) {
          await shot(where + '-struck-' + s.round, 250);
          await hit(page.locator('[data-action="trial-next"]'));
        } else if (s.done) {
          await shot(where + '-done', 300);
          await hit(page.locator('.presentSubmit'));
          pick++;
        } else if (route.picks[pick].n === 1 && code[0] === '1') {
          await hit(page.locator('.presentSkip'));
          await hit(page.locator('.presentSkipConfirm'));
          pick++;
        } else {
          // 该失败的路线：头一问答对，后面一直答错，直到没有机会。
          const right = route.proofs[where === '药庐' ? 'linsu' : 'hall'][s.round];
          const proof = s.round && route.picks[pick].n === 1 ? WRONG : right;
          await hit(page.locator('.presentCard', { hasText: proof }).first());
          await hit(page.locator('.presentSubmit'));
        }
      } else if (s.type === 'decision') {
        if (s.ready) {
          assert.equal(s.count, route.picks[pick].count, route.picks[pick].label + ' 的选项数');
          const choice = page.locator('.decisionLine').nth(route.picks[pick].n);
          assert.equal(norm(await choice.locator('.decisionText').textContent()), norm(route.picks[pick].text));
          await hit(choice);
          pick++;
        }
      }
      if (['line', 'intro', 'blank'].includes(s.type)) {
        const { width, height } = page.viewportSize();
        // 器物特写点上去是翻看，不往下读；和玩家一样改点画面左边的空处（手机两侧留白不算画面）。
        const stage = Math.min(width, height * 16 / 9);
        const x = s.prop ? (width - stage * .9) / 2 : width / 2;
        if (phone) await page.touchscreen.tap(x, height * .4);
        else await page.mouse.click(x, height * .4);
      } else idle = Math.min(idle, 200);
      await page.waitForTimeout(s.type === 'line' ? 15 : 90);
    }
  };

  try {
    await page.goto(url);
    await button('开始守灯').waitFor();
    await shot('title');
    await hit(button('开始守灯'));
    if (has('--large')) {
      await page.locator('.TextBox_text').waitFor();
      if (await page.locator('[data-action="options"]').isVisible()) {
        await hit(page.locator('[data-action="options"]'));
      } else {
        await hit(page.locator('[data-action="more-toggle"]'));
        await hit(page.locator('[data-drawer-action="options"]'));
      }
      await hit(button('大'));
      await hit(button('返回'));
    }
    const whole = await walk(0, 0);
    console.log(`${code} ${phone ? '手机横屏' : '桌面'}：${whole.at} 句逐句一致，结局正确`);

    if (replay) {
      for (const [place, label] of REPLAYS) {
        if (replay[1] && !replay[1].split(',').includes(place)) continue;
        // 没有上过坡的路线不该露出这一处。
        if (place === '红泥坡' && !/[25]$/.test(code)) {
          assert.equal(await button('重回红泥坡').count(), 0, '这条路线不该有重回红泥坡');
          continue;
        }
        await hit(button('重回' + place));
        await page.locator('.journal').waitFor({ state: 'detached' });
        let at = -1;
        for (let i = 0; at < 0 && i < 80; i++) {
          const s = await page.evaluate(readScreen);
          if (s.type === 'line') at = route.said.findIndex(l => norm(l) === norm(s.line));
          else await page.waitForTimeout(100);
        }
        assert(at >= 0, '重回' + place + '后没有找到开头');
        // 借火的几条岔路在坡上没有选择，从末尾接着数就行。
        const next = route.picks.findIndex(p => p.label === label);
        await walk(at, next < 0 ? route.picks.length : next);
        console.log(`  重回${place}：从第 ${at + 1} 句走到同一结局`);
      }
    }

    await hit(button('此行画卷'));
    const art = await page.locator('.plates button').evaluateAll(all => all.map(el => el.dataset.art));
    assert.deepEqual(art, paintings(code).map(([id]) => id), '画卷');
    await shot('gallery');
    await hit(button('返回回望'));
    await hit(button('返回标题'));
    await button('开始守灯').waitFor();

    if (has('--save')) {
      assert(saved, '没有走到存档的那一句');
      const later = await ledger();
      await openSlot(SAVE_AT);
      const at = route.said.findIndex(l => l.includes(SAVE_AT)) + 1;
      await walk(at, route.picks.findIndex(p => p.label === 'anhao'), later.time);
      const now = await ledger();
      assert(now.clues.length < later.clues.length && now.clues.length <= saved.clues.length + 2,
        `读旧档后灯簿没有收起：存档时 ${saved.clues.length}，通关时 ${later.clues.length}，现在 ${now.clues.length}`);
      console.log(`  第八格存档、关页重开、读档通过；灯簿由 ${later.clues.length} 条收回 ${now.clues.length} 条`);
    }
  } catch (error) {
    await page.screenshot({ path: `${dir}/${code}-error.jpg`, type: 'jpeg' }).catch(() => {});
    error.message = `${code}：${error.message}`;
    throw error;
  } finally {
    await context.close();
    for (const text of errors) console.log('  资源或脚本错误：' + text);
    for (const text of layout) console.log('  排版：' + text);
  }
  return errors.size + layout.size;
}

const port = Number(process.env.PORT) || 8431;
const url = process.env.PLAY_URL || `http://127.0.0.1:${port}/`;
const server = !process.env.PLAY_URL && spawn(process.execPath,
  [here('./preview.mjs'), ...(has('--dev') ? [] : ['--dist'])],
  { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
let browser, problems = 0;
try {
  if (server) {
    await new Promise((ok, fail) => {
      server.stdout.once('data', ok);
      server.once('exit', () => fail(Error('预览没有启动')));
    });
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--enable-unsafe-swiftshader'] });
  // 几条路线同时走，各用各的浏览器存储。
  const queue = [...wanted];
  await Promise.all(Array.from({ length: Number(process.env.JOBS) || 5 }, async () => {
    for (let code; (code = queue.shift());) {
      try {
        problems += await run(browser, url, code);
      } catch (error) {
        problems++;
        console.error('失败 ' + error.message);
      }
    }
  }));
} finally {
  await browser?.close();
  server?.kill?.();
}
console.log(problems ? `发现 ${problems} 处问题` : '全部通过，没有资源、脚本或排版问题');
process.exitCode = problems ? 1 : 0;
