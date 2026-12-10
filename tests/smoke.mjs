// Smoke test for Inkblade: loads the game in headless Chromium, walks every screen,
// plays short battles on desktop and on a phone-sized touch screen, and fails on any JS error.
// Run: npx playwright install chromium && node tests/smoke.mjs   (serves the repo itself, no build step)
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(ROOT, path || 'index.html');
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/index.html`;

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, opts) {
  const context = await browser.newContext(opts);
  // Web fonts are optional; keep the test independent of the network.
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|fonts\./.test(m.text())) errors.push(`console: ${m.text()}`); });
  await page.goto(URL_);
  await page.waitForFunction(() => window.__inkblade && window.__inkblade.Game, null, { timeout: 15000 });
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* ignore */ } });
  return { context, page, errors };
}

const browser = await chromium.launch();
try {
  // ---------------------------------------------------------------- desktop
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 600 } });
    for (const scene of ['title', 'lobby', 'shop', 'heroes', 'roadmap', 'lobby']) {
      await page.evaluate((s) => window.__inkblade.Game.go(s), scene);
      await sleep(250);
      check(`desktop: ${scene} screen draws`, (await page.evaluate(() => window.__inkblade.Game.scene)) === scene && errors.length === 0, errors.at(-1));
    }

    // Versus on Hard: attack, skills, dash, guard; the foe should lose health.
    await page.evaluate(() => { const I = window.__inkblade; I.Save.data.diff = 2; I.Game.toBattle(); });
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    const foeHp = () => page.evaluate(() => { const B = window.__inkblade.Battle; return B.teams[1].f.reduce((a, f) => a + Math.max(0, f.hp), 0); });
    const hp0 = await foeHp();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.down('KeyD'); await sleep(40); await page.keyboard.up('KeyD');
      await page.keyboard.press('KeyJ');
      if (i % 8 === 3) await page.keyboard.press(['KeyK', 'KeyL', 'KeyU', 'KeyI'][(i >> 3) % 4]);
      if (i % 10 === 7) await page.keyboard.press('ShiftLeft');
      await sleep(60);
    }
    await page.keyboard.down('KeyS'); await sleep(400); await page.keyboard.up('KeyS');
    check('desktop: attacks land in versus', (await foeHp()) < hp0 && errors.length === 0, errors.at(-1));

    await page.keyboard.press('KeyQ'); await sleep(300);
    await page.evaluate(() => { window.__inkblade.Battle.clock = 0.05; });
    await page.waitForFunction(() => !!window.__inkblade.Battle.result, null, { timeout: 8000 }).catch(() => {});
    check('desktop: time-out ends the match', !!(await page.evaluate(() => window.__inkblade.Battle.result)) && errors.length === 0, errors.at(-1));

    // Training: the dummy is never knocked out.
    await page.evaluate(() => window.__inkblade.Game.toBattle(null, 'training'));
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    for (let i = 0; i < 25; i++) { await page.keyboard.press('KeyJ'); await page.keyboard.press('KeyO'); await sleep(80); }
    const dummyOk = await page.evaluate(() => window.__inkblade.Battle.teams[1].f.every((f) => f.hp > 0));
    check('desktop: training dummy stays up', dummyOk && errors.length === 0, errors.at(-1));

    // Story: a boss level from chapter 1.
    await page.evaluate(() => window.__inkblade.Game.toBattle({ ch: 0, lv: 4 }));
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    for (let i = 0; i < 15; i++) { await page.keyboard.press('KeyJ'); await sleep(80); }
    check('desktop: story boss battle runs', errors.length === 0, errors.at(-1));

    await page.keyboard.press('KeyF'); await sleep(200);
    check('desktop: no JS errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------------------------------------------------------------- phone (iPhone 13 landscape, touch)
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await page.evaluate(() => window.__inkblade.Game.go('lobby')); await sleep(250);
    await page.evaluate(() => window.__inkblade.Game.toBattle());
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    const at = (name) => page.evaluate((n) => { const { view, CTRL } = window.__inkblade; const b = CTRL[n]; return { x: view.x + b.x * view.s, y: view.y + b.y * view.s }; }, name);
    const atk = await at('atk');
    const stamp = () => page.evaluate(() => { const B = window.__inkblade.Battle; return B.teams[1].f.reduce((a, f) => a + Math.max(0, f.hp), 0); });
    const hp0 = await stamp();
    // walk toward the foe with the stick, then tap attack
    const stick = await at('stick');
    const cdp = await context.newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await touch('touchStart', [{ x: stick.x, y: stick.y, id: 1 }]);
    await touch('touchMove', [{ x: stick.x + 40, y: stick.y, id: 1 }]);
    await sleep(900);
    for (let i = 0; i < 20; i++) {
      await touch('touchStart', [{ x: stick.x + 40, y: stick.y, id: 1 }, { x: atk.x, y: atk.y, id: 2 }]); await sleep(40);
      await touch('touchEnd', [{ x: stick.x + 40, y: stick.y, id: 1 }]); await sleep(90);
    }
    await touch('touchEnd', []);
    check('phone: touch attack button lands hits', (await stamp()) < hp0 && errors.length === 0, errors.at(-1));
    const canvasOk = await page.evaluate(() => { const c = document.getElementById('game'); return c.width > 0 && c.height > 0; });
    check('phone: canvas fills the screen', canvasOk);
    check('phone: no JS errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
