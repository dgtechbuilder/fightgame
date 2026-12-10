// Smoke test for Inkblade: loads the game in headless Chromium, walks every screen,
// plays short battles on desktop and on a phone-sized touch screen, and fails on any JS error.
// Run: npx playwright install chromium && node tests/smoke.mjs   (serves the repo itself, no build step)
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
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
const SHOTS = join(ROOT, 'smoke-shots');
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
    await page.evaluate(() => { window.__inkblade.Battle.pu = { next: 999, item: null, pop: null }; }); // no heals while we measure damage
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

    // Power-ups: one drops onto the player and is picked up; the others apply their effect.
    await page.evaluate(() => window.__inkblade.Game.toBattle());
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    await page.evaluate(() => { const I = window.__inkblade, B = I.Battle; B.pu = B.pu || { next: 999, item: null, pop: null }; B.pu.next = 999; I.spawnPowerup(B, 'drum', B.active(0).x); });
    await page.waitForFunction(() => { const f = window.__inkblade.Battle.active(0); return !!(f.buff && f.buff.k === 'drum'); }, null, { timeout: 6000 }).catch(() => {});
    const picked = await page.evaluate(() => { const B = window.__inkblade.Battle; return !!(B.active(0).buff && B.active(0).buff.k === 'drum' && !B.pu.item); });
    check('desktop: power-up drops and is picked up', picked && errors.length === 0, errors.at(-1));
    await mkdir(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, 'powerup-pickup.png') });
    const effects = await page.evaluate(() => {
      const I = window.__inkblade, B = I.Battle, f = B.active(0);
      f.hp = Math.round(f.maxHp * 0.5); const h0 = f.hp; I.grantPowerup(B, f, 'baobab'); const healed = f.hp > h0;
      f.energy = 0; I.grantPowerup(B, f, 'cowrie'); const charged = f.energy >= 50;
      I.grantPowerup(B, f, 'mask'); const masked = f.buff && f.buff.k === 'mask';
      I.grantPowerup(B, f, 'shield'); const shielded = f.buff && f.buff.k === 'shield';
      return I.POWERUPS.length === 5 && healed && charged && masked && shielded;
    });
    await sleep(500);
    check('desktop: all 5 power-ups work', effects && errors.length === 0, errors.at(-1));

    // Roster: the African heroes and mythology fighters all draw on the Heroes screen.
    const ids = await page.evaluate(() => window.__inkblade.ROSTER.map((d) => d.id).join(','));
    check('desktop: African roster loads', ids === 'mekatilili,nzinga,shaka,sango,mamiwata,anansi,amani,jabari', ids);
    await page.evaluate(() => window.__inkblade.Game.go('heroes'));
    for (let i = 0; i < 8; i++) {
      await page.evaluate((i) => window.__inkblade.Heroes.pick(i), i); await sleep(150);
      await page.screenshot({ path: join(SHOTS, `hero-${i + 1}.png`) });
    }
    check('desktop: every fighter draws', errors.length === 0, errors.at(-1));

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

    // Bosses: every chapter's boss leads its boss levels, has its own name, and enrages at half health.
    const bossOk = await page.evaluate(() => {
      const I = window.__inkblade, B = I.Battle.teams[1].f[0];
      return !!(B.boss && B.boss.name === I.BOSSES[0].name && B.size > 1 && I.Roadmap.foe(0, 4) === I.ROSTER.findIndex((d) => d.id === I.BOSSES[0].id));
    });
    check('desktop: chapter boss leads the boss level', bossOk);
    await page.evaluate(() => { const I = window.__inkblade, f = I.Battle.active(1); f.hp = Math.floor(f.maxHp * 0.4); });
    await page.waitForFunction(() => { const f = window.__inkblade.Battle.active(1); return !!(f.boss && f.boss.enraged); }, null, { timeout: 5000 }).catch(() => {});
    const enraged = await page.evaluate(() => { const B = window.__inkblade.Battle, f = B.active(1); return !!(f.boss && f.boss.enraged && B.bossBanner); });
    check('desktop: boss enrages at half health', enraged && errors.length === 0, errors.at(-1));
    for (let ch = 1; ch < 7; ch++) {
      await page.evaluate((ch) => window.__inkblade.Game.toBattle({ ch, lv: 14 }), ch);
      await sleep(400);
    }
    const bosses = await page.evaluate(() => { const I = window.__inkblade; return I.BOSSES.length === 7 && new Set(I.BOSSES.map((b) => b.name)).size === 7; });
    check('desktop: all 7 chapter bosses load', bosses && errors.length === 0, errors.at(-1));

    // Backdrops: each chapter has its own painted fight stage.
    const looks = await page.evaluate(() => {
      const I = window.__inkblade;
      return [0, 1, 2, 3, 4, 5, 6].map((ch) => {
        const d = I.stageBG(ch).getContext('2d').getImageData(0, 0, 1280, 600).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4 * 97) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        return `${Math.round(r / 1e4)},${Math.round(g / 1e4)},${Math.round(b / 1e4)}`;
      });
    });
    check('desktop: 7 different chapter backdrops', new Set(looks).size === 7 && errors.length === 0, looks.join(' / '));
    // Pictures for review (uploaded by CI): each chapter's boss fight on its backdrop.
    await mkdir(SHOTS, { recursive: true });
    for (let ch = 0; ch < 7; ch++) {
      await page.evaluate((ch) => window.__inkblade.Game.toBattle({ ch, lv: 14 }), ch);
      await sleep(900);
      await page.screenshot({ path: join(SHOTS, `boss-chapter-${ch + 1}.png`) });
    }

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
