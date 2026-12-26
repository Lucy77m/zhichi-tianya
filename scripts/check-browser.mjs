// 先运行 node scripts/preview.mjs，需要 Playwright 和 Chromium。
// node scripts/check-browser.mjs 112 231 --shots   或   node scripts/check-browser.mjs --all
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { paintings } from '../game/template/paintings.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const url = process.env.PLAY_URL || 'http://127.0.0.1:8420/';
const script = fileURLToPath(new URL('./check-script.mjs', import.meta.url));
const lines = JSON.parse(execFileSync(process.execPath, [script, '--json'], { encoding: 'utf8' }));
const routes = args.includes('--all') ? Object.keys(lines) : args.filter(a => !a.startsWith('--'));
if (!routes.length) routes.push('112', '231');
const device = args.includes('--iphone') ? 'iPhone 13' : args.includes('--android') ? 'Pixel 5' : null;
const touch = !!device;
const shots = args.includes('--shots');
const dir = '.downloads/shots/' + (device || 'desktop');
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
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url()); });
  page.on('dialog', dialog => dialog.accept());
  const hit = async target => touch ? target.tap() : target.click();
  const button = name => page.getByRole('button', { name, exact: true });
  const shot = async name => {
    if (!shots) return;
    await page.waitForTimeout(1650);
    await page.screenshot({ path: dir + '/' + route + '-' + name + '.jpg', quality: 93 });
  };

  try {
    await page.goto(url);
    await page.locator('.begin').waitFor();
    await shot('title');
    await hit(button('开始守灯'));
    let position = 0, choices = 0, checked = 0, compared = 0, idle = 0;
    const picks = [...route].map(Number);
    for (;;) {
      const state = await page.evaluate(readScreen);
      if (state.route) {
        assert.equal(state.route, route);
        assert.equal(position, lines[route].length, '结尾漏句');
        assert.deepEqual([checked, compared, choices], [1, 1, 3]);
        await shot('end');
        break;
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
          position++;
          idle = 0;
        }
        const x = viewport.width / 2, y = viewport.height / 2;
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      }
      await page.waitForTimeout(65);
    }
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
    await hit(button('返回标题'));
    await hit(button('回望'));
    assert.equal(await page.locator('.journal').getAttribute('data-route'), route);
    await hit(button('返回标题'));
    await page.locator('.begin').waitFor();
    assert.deepEqual(errors, []);
    const transfer = await page.evaluate(() => performance.getEntriesByType('resource').reduce((n,r) => n+r.transferSize, 0));
    console.log(route, device || '桌面', position, '句，三次选择、两次查验与回望一致。资源传输', (transfer / 1048576).toFixed(2), 'MiB');
  } catch (error) {
    mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: dir + '/' + route + '-error.jpg' });
    console.error('运行错误', errors);
    throw error;
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const route of routes) await run(browser, route);
} finally {
  await browser.close();
}
