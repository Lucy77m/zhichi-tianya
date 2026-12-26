// 先运行 node scripts/preview.mjs，需要 Playwright 和 Chromium。
// node scripts/check-browser.mjs 112 231 --shots   或   node scripts/check-browser.mjs --all
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { paintings } from '../game/template/paintings.mjs';

const { chromium, firefox, devices } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const url = process.env.PLAY_URL || 'http://127.0.0.1:8420/';
const script = fileURLToPath(new URL('./check-script.mjs', import.meta.url));
const lines = JSON.parse(execFileSync(process.execPath, [script, '--json'], { encoding: 'utf8' }));
const routes = args.includes('--all') ? Object.keys(lines) : args.filter(a => !a.startsWith('--'));
if (!routes.length) routes.push('112', '231');
const portable = url.endsWith('.html') && (url.startsWith('file:') || url.endsWith('/reader.html'));
const gecko = args.includes('--firefox');
const device = args.includes('--iphone') ? 'iPhone 13' : args.includes('--android') ? 'Pixel 5' : null;
const touch = !!device;
const shots = args.includes('--shots');
const replay = args.includes('--replay');
const save = args.includes('--save');
const entryPoints = ['|我正往灯里添油', '|大殿里不生火。', '|散了课，孟铎'];
const dir = '.downloads/shots/' + (portable ? 'reader-' : '') + (gecko ? 'firefox-' : '') + (device || 'desktop');
if (shots) mkdirSync(dir, { recursive: true });

function readScreen() {
  const el = selector => document.querySelector(selector);
  const text = selector => el(selector)?.textContent || '';
  if (el('.journal')) return { route: el('.journal').dataset.route };
  if (el('.compare')) return { activity: 'compare' };
  if (el('.inspect')) return { activity: 'inspect' };
  if (el('.decision')) return { activity: 'choice' };
  const box = el('.TextBox_text');
  if (!box?.textContent) return {};
  const end = box.offsetTop + box.offsetHeight + box.offsetParent.offsetTop;
  return { line: text('.TextBox_showName') + '|' + box.textContent, end };
}

async function run(browser, route) {
  assert(lines[route], '未知路线 ' + route);
  const settings = device ? devices[device] : {};
  const viewport = touch ? { width: settings.viewport.height, height: settings.viewport.width }
    : { width: 1280, height: 720 };
  if (args.includes('--portrait')) [viewport.width, viewport.height] = [viewport.height, viewport.width];
  const context = await browser.newContext({ ...settings, locale: 'zh-CN', viewport, deviceScaleFactor: 1 });
  const errors = [];
  if (url.startsWith('file:')) {
    // 本地试玩不得请求其他文件、脚本或任何联网资源。
    context.on('request', r => {
      if (r.url() !== new URL(url).href && !/^(blob|data):/.test(r.url())) errors.push('额外请求 ' + r.url().slice(0, 200));
    });
  }
  context.setDefaultTimeout(20000);
  context.on('page', current => {
    current.on('pageerror', e => errors.push(e.message));
    current.on('dialog', dialog => dialog.accept());
  });
  context.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  let page = await context.newPage();
  const hit = async target => touch ? target.tap() : target.click();
  const button = name => page.getByRole('button', { name, exact: true });
  const shot = async name => {
    if (!shots) return;
    await page.waitForTimeout(1650);
    await page.screenshot({ path: dir + '/' + route + '-' + name + '.jpg', quality: 93 });
  };

  const history = [];
  let restored = false;
  const restore = async line => {
    // 特意在有父场景、且第一步选择已生效的子场景内存档。
    const slot = () => page.locator('.slot[data-slot="8"]');
    const fontSize = () => page.locator('.TextBox_text').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    const normal = await fontSize();
    await hit(page.locator('[data-action="options"]'));
    await hit(button('大'));
    await hit(button('返回'));
    assert(await fontSize() > normal, '大字号未生效');
    await hit(page.locator('[data-action="save"]'));
    await hit(page.locator('.book').getByRole('button', { name: '下一页' }));
    await hit(slot());
    await slot().locator('.previewLine').waitFor();
    await shot('save');
    await hit(slot());
    const dialog = page.locator('.GlobalDialog_main');
    await dialog.waitFor();
    await shot('overwrite');
    await hit(dialog.locator('.GlobalDialog_button').last());
    await dialog.waitFor({ state: 'hidden' });
    await page.close();
    page = await context.newPage();
    await page.goto(url);
    await hit(page.locator('.front').getByRole('button', { name: '读档' }));
    await slot().locator('.previewLine').waitFor();
    await shot('load');
    await hit(slot());
    await page.locator('.TextBox_text').filter({ hasText: line.slice(1) }).waitFor();
    assert.equal((await page.evaluate(readScreen)).line, line, '读档后的文字不符');
    assert(await fontSize() > normal, '字号没有随浏览器保存');
    restored = true;
    console.log(route, '第八格存档、取消覆盖、关页重开、读档和字号保存通过');
  };
  const walk = async entry => {
    let position = lines[route].findIndex(line => line.startsWith(entryPoints[entry]));
    assert(position >= 0, '找不到场景开头');
    let choices = entry, checked = 0, compared = 0, idle = 0;
    await page.locator('.TextBox_text').filter({ hasText: lines[route][position].slice(1) }).first().waitFor();
    const picks = [...route].map(Number);
    for (;;) {
      const state = await page.evaluate(readScreen);
      if (state.route) {
        assert.equal(state.route, route);
        assert.equal(position, lines[route].length, '结尾漏句');
        assert.deepEqual([checked, compared, choices], [entry === 0 ? 1 : 0, 1, 3]);
        await shot('end');
        console.log(route, device || '桌面', entry === 0 ? '完整走通' : '重走' + ['灯阁', '早课', '回廊'][entry],
          position + ' 句，查验和选择正确');
        return;
      }
      if (++idle > 80) throw Error('推进停住：' + JSON.stringify(state));
      if (state.activity === 'inspect') {
        checked++;
        if (picks[0] === 1) {
          await hit(button('查看窗闩'));
          await shot('oil');
          await hit(button('查看灯盏'));
        } else await hit(button('略过查验'));
      } else if (state.activity === 'compare') {
        compared++;
        if (picks[2] === 1) {
          for (const name of ['指尖', '鬓边', '裙摆']) await hit(button(name));
          await shot('compare');
          await hit(button('对上了，听他怎么说'));
        } else await hit(button('略过对照'));
      } else if (state.activity === 'choice') {
        await shot('choice-' + choices);
        await hit(page.locator('.decisionLine').nth(picks[choices++] - 1));
      } else {
        if (state.line && state.line !== lines[route][position - 1]) {
          assert.equal(state.line, lines[route][position], route + ' 第 ' + (position + 1) + ' 句');
          assert(state.end < 1338, '对白与底栏重叠：' + state.line + ' y=' + state.end);
          if (/背后暗了|提着灯笼|站在风口|烫吗|裙摆上沾|大殿里|昨夜，诸灯|凑到我耳边|那团布|蹭着一点|洇成了一团|堵住我|他的靴子|缩回袖子|伸不直|哪盏是我的|鼓起腮帮子|两寸远的火苗|还有谁看过|还怕风|真的吹不灭/.test(state.line)) {
            await shot('line-' + (position + 1));
          }
          if (save && !restored && state.line.includes('往常我只消答四个字')) {
            await restore(state.line);
          }
          position++;
          idle = 0;
        }
        const x = viewport.width / 2, y = viewport.height / 2;
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      }
      await page.waitForTimeout(portable ? 15 : 65);
    }
  };
  const openArt = async () => {
    await hit(button('此行画卷'));
    const art = paintings(route);
    assert.deepEqual(await page.locator('.plates button').evaluateAll(items => items.map(el => el.dataset.art)),
      art.map(([id]) => id), '画卷里有未走过的分支');
    await shot('gallery');
    await hit(button(art.at(-1)[1]));
    await hit(button('下一幅'));
    assert.equal(await page.locator('.painting img').getAttribute('alt'), art[0][1]);
    await hit(button('上一幅'));
    await hit(button('隐藏画卷操作'));
    assert.equal(await page.locator('.painting img').getAttribute('alt'), art.at(-1)[1]);
    await shot('painting');
    await hit(button('显示画卷操作'));
    await hit(button('返回画卷'));
    await hit(button('返回回望'));
  };
  try {
    await page.goto(url);
    await page.locator('.begin').waitFor();
    await shot('title');
    await hit(button('开始守灯'));
    await walk(0);
    history.push(route);
    if (save) assert(restored, '没有执行存读档检查');
    if (replay) {
      for (const entry of [2, 1, 0]) {
        const picks = [...route].map(Number);
        picks[entry] = picks[entry] % [2, 3, 2][entry] + 1;
        route = picks.join('');
        await hit(button('重回' + ['灯阁', '早课', '回廊'][entry]));
        await walk(entry);
        history.unshift(route);
      }
    }
    await openArt();
    await hit(button('返回标题'));
    await hit(button('回望'));
    for (const [i, code] of history.entries()) {
      if (i) await hit(button('下一页'));
      assert.equal(await page.locator('.journal').getAttribute('data-route'), code);
    }
    await hit(button('返回标题'));
    await page.locator('.begin').waitFor();
    assert.deepEqual(errors, []);
    console.log('画卷、回望一致，未发现资源或页面错误。');
  } catch (error) {
    mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: dir + '/' + route + '-error.jpg' });
    console.error('运行错误', errors, await page.evaluate(() => {
      const rect = document.querySelector('#root')?.getBoundingClientRect();
      return { stage: rect?.toJSON(), top: document.body.scrollTop, left: document.body.scrollLeft,
        hit: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.className };
    }));
    throw error;
  } finally {
    await context.close();
  }
}

// 额外核对文件版。用同一份临时进度交替执行回看、改选、重新开始。
async function controls(browser) {
  assert(portable, '--controls 只用于单文件版');
  const page = await browser.newPage({ locale: 'zh-CN', reducedMotion: 'reduce' });
  const action = id => page.locator('[data-action="' + id + '"]');
  const button = name => page.getByRole('button', { name, exact: true });
  const text = () => page.locator('.TextBox_text').textContent();
  try {
    await page.goto(url);
    await button('开始守灯').click();
    const first = await text();
    await action('toggle-textbox').click();
    await page.locator('.TextBox_text').waitFor({ state: 'hidden' });
    await button('显示对白').click();
    assert.equal(await text(), first);
    await page.keyboard.press('ArrowRight');
    await action('backlog').click();
    const entries = page.locator('.rewind > div > button');
    assert.equal(await entries.count(), 2);
    await entries.first().click();
    assert.equal(await text(), first);
    await action('fast').click();
    await page.locator('.TextBox_text').filter({ hasText: '先看窗' }).waitFor();
    assert(await action('fast').isDisabled(), '跳过了未读的句子');
    await action('options').click();
    await button('圆体').click();
    await button('播放').click();
    await button('全部').click();
    await page.getByLabel('自动播放速度').press('End');
    await page.keyboard.press('Escape');
    assert.match(await page.locator('.TextBox_Container').evaluate(el => getComputedStyle(el).fontFamily), /圆体/);
    await action('auto').click();
    await button('查看窗闩').click();
    await button('查看灯盏').click();
    assert.equal(await action('auto').getAttribute('aria-pressed'), 'false');
    await action('fast').click();
    await page.locator('.decision').waitFor();
    await action('save').click();
    const slot = page.locator('.slot[data-slot="1"]');
    await slot.click();
    await slot.click();
    await button('覆盖').click();
    await button('返回').click();
    await page.locator('.decisionLine').nth(1).click();
    const result = await text();
    await page.reload();
    await button('继续守灯').click();
    assert.equal(await text(), result);
    await action('load').click();
    await slot.click();
    await page.locator('.decisionLine').first().click();
    assert.match(await text(), /寅时三刻/);
    await action('backlog').click();
    assert.doesNotMatch(await page.locator('.rewind').textContent(), /灶间/);
    await page.keyboard.press('Escape');
    await action('title').click();
    await button('重来').click();
    assert.equal(await text(), first);
    console.log('隐藏、回想、自动、快进、选项页存读档、继续与重来通过。');
  } finally {
    await page.close();
  }
}

const browser = gecko ? await firefox.launch() : await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  if (args.includes('--controls')) await controls(browser);
  for (const route of routes) await run(browser, route);
} finally {
  await browser.close();
}
