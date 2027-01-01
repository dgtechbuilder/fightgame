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
    // The Hard foe blocks at random and can stop a whole round, so keep attacking for up to four rounds.
    for (let i = 0; i < 160; i++) {
      if (i && i % 40 === 0 && (await foeHp()) < hp0) break;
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
    // training dummy on STAND: this checks that touch input lands hits, so a foe that randomly guards or backs off
    // (versus AI) made it fail now and then
    await page.evaluate(() => window.__inkblade.Game.toBattle(null, 'training'));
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
    check('desktop: African roster loads', ids === 'mekatilili,nzinga,shaka,sango,mamiwata,anansi,amani,jabari,nyota', ids);
    await page.evaluate(() => window.__inkblade.Game.go('heroes'));
    for (let i = 0; i < 9; i++) {
      await page.evaluate((i) => window.__inkblade.Heroes.pick(i), i); await sleep(150);
      await page.screenshot({ path: join(SHOTS, `hero-${i + 1}.png`) });
    }
    check('desktop: every fighter draws', errors.length === 0, errors.at(-1));
    // Paper characters: every roster fighter has one, and every state and attack frame gives a usable pose.
    const paper = await page.evaluate(() => {
      const bad = [], cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 400;
      for (const d of ROSTER) {
        if (!hasPuppet(d)) { bad.push(d.id); continue; }
        const f = new Fighter(d, 0); f.x = 200; f.onField = true;
        const tryPose = (label) => {
          c.clearRect(0, 0, 400, 400); const sk = renderFighter(c, f, { gy: 370, S: 1 });
          if (![...sk.hF, ...sk.blade.flat()].every(Number.isFinite) || !c.getImageData(100, 100, 200, 270).data.some((v) => v)) bad.push(`${d.id} ${label}`);
        };
        for (const st of ['idle', 'enter', 'walk', 'air', 'hurt', 'launched', 'guard', 'down', 'ko', 'victory']) { f.state = st; f.t = 0.2; tryPose(st); }
        f.state = 'action';
        for (const kind of Object.keys(ACTIONS)) for (const k of [0, 0.3, 0.6, 1]) { f.action = { kind, t: ACTIONS[kind].dur * k, flags: {}, done: [] }; tryPose(kind); }
      }
      return bad;
    });
    check('desktop: paper characters pose in every state and attack', paper.length === 0 && errors.length === 0, errors.at(-1) || paper.slice(0, 5).join(', '));

    // Moves: every button and direction gives its own move, and each one does its own thing to the foe. Frames are stepped by
    // hand inside one evaluate, so the result does not depend on how fast this machine draws.
    await page.evaluate(() => { const B = window.__inkblade.Battle; B.dummy = 0; window.__inkblade.Game.toBattle(null, 'training'); });
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    const moves = await page.evaluate(() => {
      const { Battle: B, Keys } = window.__inkblade, dt = 1 / 60, out = {};
      if (B.pu) B.pu.next = 999;
      const run = (name, { hold = [], tap = [], gap = 130, foe = 'stand', y = 0, frames = 75, weapon }) => {
        const p = B.active(0), e = B.active(1);
        for (const f of [p, e]) Object.assign(f, { state: 'idle', action: null, vx: 0, vy: 0, y: 0, inv: 0, dashCd: 0, hp: f.maxHp, guard: 100, comboHits: 0, lifts: 0, stun: 0, bstun: 0, bounce: false, airAtk: 0, guardT: 9, buff: null });
        p.x = 450; e.x = 450 + gap; p.facing = 1; e.facing = -1; if (y) { p.y = y; p.state = 'air'; }
        const own = p.L; if (weapon) p.L = Object.assign({}, own, { weapon });
        B.dummy = { stand: 0, guard: 1, duck: 3 }[foe]; B.hitstop = B.slow = 0; Keys.down = {}; Keys.pressed = {};
        const r = { kinds: [], top: 0, dx: 0, hit: false, guard: 100 }; let x0 = e.x;
        for (let i = 0; i < 25 && foe !== 'stand'; i++) B.update(dt);
        for (const k of hold) Keys.down[k] = true;
        for (let i = 0; i < frames; i++) {
          for (const [at, k] of tap) if (at === i) Keys.pressed[k] = true;
          const h0 = e.hp; B.update(dt); B.hitstop = 0;
          if (p.action && !r.kinds.includes(p.action.kind)) r.kinds.push(p.action.kind);
          if (e.hp < h0 - 8) r.hit = true; // more than block chip
          r.top = Math.max(r.top, e.y); r.guard = Math.min(r.guard, e.guard); if (e.state === 'down') r.down = true;
        }
        r.dx = Math.round(e.x - x0); r.top = Math.round(r.top); Keys.down = {}; p.L = own; out[name] = r;
      };
      run('uppercut', { hold: ['KeyS'], tap: [[3, 'KeyH']] }); run('smash', { tap: [[0, 'KeyH']] }); run('palm', { hold: ['KeyD'], tap: [[0, 'KeyH']] }); run('backfist', { hold: ['KeyA'], tap: [[0, 'KeyH']] });
      run('kicks', { tap: [[0, 'KeyN'], [8, 'KeyN'], [20, 'KeyN']] }); run('push', { hold: ['KeyD'], tap: [[0, 'KeyN']] }); run('spin', { hold: ['KeyA'], tap: [[0, 'KeyN']] }); run('sweep', { hold: ['KeyS'], tap: [[3, 'KeyN']] });
      run('airKick', { y: 130, tap: [[0, 'KeyN']] }); run('mix', { tap: [[0, 'KeyJ'], [8, 'KeyJ'], [20, 'KeyN']] });
      run('knee', { gap: 260, hold: ['KeyD'], tap: [[0, 'ShiftLeft'], [6, 'KeyH']] }); run('slide', { gap: 260, hold: ['KeyD'], tap: [[0, 'ShiftLeft'], [6, 'KeyN']] });
      run('dodge', { tap: [[0, 'ShiftLeft']] }); run('flip', { hold: ['KeyA'], tap: [[0, 'ShiftLeft']] }); run('roll', { hold: ['KeyS'], tap: [[3, 'ShiftLeft']] });
      run('lowVsGuard', { foe: 'guard', tap: [[0, 'KeyN']] }); run('lowVsDuck', { foe: 'duck', tap: [[0, 'KeyN']] }); run('smashVsGuard', { foe: 'guard', tap: [[0, 'KeyH']] }); run('smashVsDuck', { foe: 'duck', tap: [[0, 'KeyH']] }); run('highVsDuck', { foe: 'duck', hold: ['KeyA'], tap: [[0, 'KeyN']] });
      for (const w of ['staff', 'spear', 'axe', 'oshe', 'claws', 'whip', 'club']) run('w_' + w, { weapon: w, tap: [[0, 'KeyJ'], [8, 'KeyJ'], [20, 'KeyJ']] });
      B.dummy = 0; return out;
    });
    if (process.env.VERBOSE) for (const k in moves) console.log(k.padEnd(14), JSON.stringify(moves[k]));
    const M = moves, did = (n, ...k) => k.every((q) => M[n].kinds.includes(q));
    check('moves: buttons and directions pick the move', did('uppercut', 'uppercut') && did('smash', 'smash') && did('palm', 'palm') && did('backfist', 'backfist') && did('kicks', 'kickLow', 'kickMid', 'kickHigh') && did('push', 'kickPush') && did('spin', 'kickSpin') && did('sweep', 'sweep') && did('airKick', 'airKick') && did('mix', 'atk1', 'atk2', 'kickHigh') && did('knee', 'knee') && did('slide', 'slide') && did('dodge', 'dodge') && did('flip', 'flip') && did('roll', 'roll'));
    check('moves: the uppercut lifts highest, push kick shoves on foot, spinning heel throws, sweep trips', ['uppercut', 'smash', 'palm', 'backfist', 'kicks', 'push', 'spin', 'sweep', 'airKick', 'mix', 'knee', 'slide'].every((n) => M[n].hit) && Object.keys(M).every((n) => n === 'uppercut' || M[n].top < M.uppercut.top) && M.push.top === 0 && M.push.dx > 250 && M.spin.dx > 250 && M.spin.top > 20 && M.sweep.down && M.sweep.top < 50, `uppercut ${M.uppercut.top}px up, push ${M.push.dx}px, heel ${M.spin.dx}px`);
    check('moves: lows beat standing guard, overheads beat ducking, high kicks miss a ducker', M.lowVsGuard.hit && !M.lowVsDuck.hit && !M.smashVsGuard.hit && M.smashVsDuck.hit && !M.highVsDuck.hit && M.highVsDuck.guard === 100);
    check('moves: weapons hit differently', M.w_staff.top > 100 && M.w_spear.top === 0 && M.w_spear.dx > 250 && M.w_oshe.dx > 250 && M.w_whip.dx < M.w_spear.dx - 150 && errors.length === 0, ['staff', 'spear', 'axe', 'oshe', 'claws', 'whip', 'club'].map((w) => `${w} ${M['w_' + w].top}up/${M['w_' + w].dx}away`).join(', '));
    // an attack that would have landed during a dodge is slipped
    const slip = await page.evaluate(() => { const B = window.__inkblade.Battle, p = B.active(0), e = B.active(1); p.state = 'idle'; p.action = null; p.y = 0; p.dashCd = 0; p.inv = 0; p.hp = p.maxHp; p.start('dodge', { dir: 1 }); p.inv = 0.3; const h = p.hp; B.applyHit(e, p, { dmg: 30, kb: 100 }); return p.hp === h && p.action.slip === true; });
    check('moves: a dodge slips the hit', slip && errors.length === 0, errors.at(-1));

    // Training: the dummy is never knocked out.
    await page.evaluate(() => window.__inkblade.Game.toBattle(null, 'training'));
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    for (let i = 0; i < 25; i++) { await page.keyboard.press('KeyJ'); await page.keyboard.press('KeyO'); await sleep(80); }
    const dummyOk = await page.evaluate(() => window.__inkblade.Battle.teams[1].f.every((f) => f.hp > 0));
    check('desktop: training dummy stays up', dummyOk && errors.length === 0, errors.at(-1));

    // Story campaign: 30 fights, one enemy each, each with its own story scene, powers and style.
    const campaign = await page.evaluate(() => {
      const I = window.__inkblade, E = I.ENEMIES;
      return E.length === 30 && new Set(E.map((e) => e.name)).size === 30 && I.CAMPAIGN.length === 6
        && E.every((e) => e.story.length > 60 && e.pw.length > 0 && I.STYLES[e.style] && e.stage >= 0 && e.stage < 7)
        && E.filter((e) => e.boss).length === 6 && E.every((e, n) => !!e.boss === (n % 5 === 4));
    });
    check('desktop: 30 campaign enemies with stories, powers and styles', campaign && errors.length === 0, errors.at(-1));
    await mkdir(SHOTS, { recursive: true });
    await page.evaluate(() => window.__inkblade.Game.toBattle({ ch: 0, lv: 0 }));
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'story', null, { timeout: 10000 });
    await sleep(500);
    await page.screenshot({ path: join(SHOTS, 'story-scene-1.png') });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    const one = await page.evaluate(() => { const B = window.__inkblade.Battle; return B.teams[1].f.length === 1 && B.active(1).def.name === window.__inkblade.ENEMIES[0].name; });
    for (let i = 0; i < 15; i++) { await page.keyboard.press('KeyJ'); await sleep(80); }
    check('desktop: story scene, then a one-on-one fight with the first enemy', one && errors.length === 0, errors.at(-1));
    // winning a fight unlocks the next one
    const advanced = await page.evaluate(() => { const I = window.__inkblade; I.Battle.endMatch(0); return I.Save.data.story[0] === 1 && I.Roadmap.foe(0, 1) === 1; });
    check('desktop: winning a story fight unlocks the next enemy', advanced && errors.length === 0, errors.at(-1));

    // Bosses: the fifth fight of each chapter is its boss, tapped in from the story scene; it enrages at half health.
    await page.evaluate(() => window.__inkblade.Game.toBattle({ ch: 0, lv: 4 }));
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'story', null, { timeout: 10000 });
    await sleep(400);
    // inside a chapter you pick a boon first; the same tap must not also start the fight
    const offer = await page.evaluate(() => { const b = window.__inkblade.Battle.boonOffer; return b && b.length === 3 && new Set(b.map((o) => o.tag)).size; });
    await page.screenshot({ path: join(SHOTS, 'boon-pick.png') });
    await page.mouse.click(640, 300); await sleep(200);
    const picked1 = await page.evaluate(() => { const B = window.__inkblade.Battle; return !B.boonOffer && B.boons.length === 1 && B.phase === 'story'; });
    check('desktop: pick one of three boons before a later story fight', offer === 3 && picked1 && errors.length === 0, errors.at(-1));
    await page.mouse.click(640, 300);
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    // a boss shows a skill before it comes out, and a hit during that warning stops it
    const tell = await page.evaluate(() => {
      const B = window.__inkblade.Battle, e = B.active(1), P = B.active(0);
      e.state = 'idle'; e.y = 0; e.inv = 0; e.startSkill(0, B); const warned = e.state === 'tell' && !e.action;
      e.x = P.x + 90; B.applyHit(P, e, { dmg: 10, kb: 60, stun: 0.3 }); e.update(1 / 60, { skill: [] }, P, B);
      return { warned, stopped: !e.tell && e.state !== 'action' };
    });
    check('desktop: boss skills warn first and can be stopped', tell.warned && tell.stopped && errors.length === 0, JSON.stringify(tell));
    const bossOk = await page.evaluate(() => { const I = window.__inkblade, f = I.Battle.teams[1].f[0]; return !!(f.boss && f.boss.name === I.ENEMIES[4].name && f.size > 1); });
    check('desktop: chapter boss leads the boss fight', bossOk && errors.length === 0, errors.at(-1));
    await page.evaluate(() => { const I = window.__inkblade, f = I.Battle.active(1); f.hp = Math.floor(f.maxHp * 0.4); });
    await page.waitForFunction(() => { const f = window.__inkblade.Battle.active(1); return !!(f.boss && f.boss.enraged); }, null, { timeout: 5000 }).catch(() => {});
    const enraged = await page.evaluate(() => { const B = window.__inkblade.Battle, f = B.active(1); return !!(f.boss && f.boss.enraged && B.bossBanner); });
    check('desktop: boss enrages at half health', enraged && errors.length === 0, errors.at(-1));

    // Every enemy: the fight starts and each of its powers fires without errors.
    const fired = [];
    for (let n = 0; n < 30; n++) {
      await page.evaluate((n) => { const I = window.__inkblade; I.Game.toBattle({ ch: Math.floor(n / 5), lv: n % 5 }); I.Battle.boonOffer = null; I.Battle.beginFight(); }, n);
      await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
      await page.evaluate(() => {
        const B = window.__inkblade.Battle, e = B.active(1);
        e.x = Math.min(1150, B.active(0).x + 320); e.state = 'idle';
        e.camp.t = Object.fromEntries([...e.camp.pw].map((k) => [k, 0.01]));
      });
      // every timed power should go off within a couple of seconds (it retries while the enemy is busy)
      await page.waitForFunction(() => { const e = window.__inkblade.Battle.active(1); return [...e.camp.pw].filter((k) => window.__inkblade.TIMED_POWERS.includes(k)).every((k) => e.camp.fired[k]); }, null, { timeout: 4000 }).catch(() => {});
      const got = await page.evaluate(() => { const e = window.__inkblade.Battle.active(1), want = [...e.camp.pw].filter((k) => window.__inkblade.TIMED_POWERS.includes(k)); return { name: e.def.name, missing: want.filter((k) => !e.camp.fired[k]) }; });
      fired.push(got);
      if (n % 5 === 0) await page.screenshot({ path: join(SHOTS, `enemy-${n + 1}.png`) });
    }
    check('desktop: all 30 enemy fights run without errors', errors.length === 0, errors.at(-1));
    const missing = fired.filter((g) => g.missing.length);
    check('desktop: every enemy\'s timed powers fire', missing.length === 0, JSON.stringify(missing));

    // Arenas: every picture tile loads, and each of the seven stages is its own painting.
    const painted = await page.evaluate(async () => { const r = []; for (let ch = 0; ch < 7; ch++) r.push(await window.__inkblade.stageBG(ch).ready); return r; });
    check('desktop: all arena pictures load', painted.every(Boolean), painted.join());
    // Wide level: a fighter can walk from wall to wall, both fighters stay in view, and the camera stays inside the level.
    const walk = await page.evaluate(async () => {
      const I = window.__inkblade, B = I.Battle; I.Game.toBattle(null, 'training'); B.phase = 'play'; B.dummy = 0;
      const out = { min: 1e9, max: -1e9, seen: true, cam: true };
      for (const dir of [-1, 1]) for (let i = 0; i < 60 * 20; i++) {
        const [a, b] = [B.active(0), B.active(1)];
        a.vx = b.vx = dir * 400; a.state = b.state = 'walk'; const x0 = [a.x, b.x];
        a.x = Math.max(I.LEVEL.x0 + 70, Math.min(I.LEVEL.x1 - 70, a.x + dir * 7)); b.x = Math.max(I.LEVEL.x0 + 70, Math.min(I.LEVEL.x1 - 70, b.x + dir * (i % 90 < 45 ? 2 : 9)));
        B.separate(a, b, 1 / 60); B.leash(a, b, x0[0], x0[1]); B.update(1 / 60);
        const hw = 640 / B.cam.z; for (const f of [a, b]) { out.min = Math.min(out.min, f.x); out.max = Math.max(out.max, f.x); if (Math.abs(f.x - B.cam.x) > hw) out.seen = false; }
        if (B.cam.x - hw < I.LEVEL.x0 - 0.01 || B.cam.x + hw > I.LEVEL.x1 + 0.01) out.cam = false;
      }
      return out;
    });
    check('desktop: fighters can cross the whole three-screen level', walk.min === -1210 && walk.max === 2490 && walk.seen && walk.cam && errors.length === 0, JSON.stringify(walk));
    const looks = await page.evaluate(() => {
      const I = window.__inkblade;
      return [0, 1, 2, 3, 4, 5, 6].map((ch) => {
        const d = I.stageBG(ch).getContext('2d').getImageData(0, 0, 1280, 600).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4 * 97) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        return `${Math.round(r / 1e4)},${Math.round(g / 1e4)},${Math.round(b / 1e4)}`;
      });
    });
    check('desktop: 7 different stage backdrops', new Set(looks).size === 7 && errors.length === 0, looks.join(' / '));
    // Pictures for review (uploaded by CI): each chapter's story scene and roadmap.
    for (let ch = 0; ch < 6; ch++) {
      await page.evaluate((ch) => window.__inkblade.Game.toBattle({ ch, lv: 4 }), ch);
      await sleep(700);
      await page.screenshot({ path: join(SHOTS, `story-boss-${ch + 1}.png`) });
    }
    await page.evaluate(() => { const I = window.__inkblade; I.Save.data.story = [5, 5, 2, 0, 0, 0]; I.Game.go('roadmap', 0); });
    await sleep(300);
    await page.screenshot({ path: join(SHOTS, 'roadmap.png') });
    check('desktop: roadmap draws the campaign', errors.length === 0, errors.at(-1));

    // Lighting looks (js/lighting.js): four looks in a fixed order, Fill + rim by default, each one draws a fight with a
    // skill, an ultimate, a power-up and bright hit effects on high and on low effects, picked from the Settings row,
    // and the choice survives a reload (an unknown saved value falls back to the default).
    const lookIds = await page.evaluate(() => window.__inkblade.LIGHTING_LOOKS.map((l) => `${l.id}:${l.label}`).join(','));
    check('desktop: four lighting looks in order', lookIds === 'flat:Flat,key:Key light,rim:Fill + rim,glow:Glow + fog', lookIds);
    check('desktop: Fill + rim is the default look', (await page.evaluate(() => window.__inkblade.getLighting())) === 'rim');
    // training dummy on STAND: this checks that touch input lands hits, so a foe that randomly guards or backs off
    // (versus AI) made it fail now and then
    await page.evaluate(() => window.__inkblade.Game.toBattle(null, 'training'));
    await page.waitForFunction(() => window.__inkblade.Battle.phase === 'play', null, { timeout: 10000 });
    for (const q of ['high', 'low']) {
      await page.evaluate((q) => window.__inkblade.Quality.set(q), q);
      for (const id of ['flat', 'key', 'rim', 'glow']) {
        await page.evaluate((id) => {
          const I = window.__inkblade, B = I.Battle, P = B.active(0), y = 478 - 140;
          I.setLighting(id); B.pu = B.pu || { next: 999, item: null, pop: null }; B.pu.next = 999; I.spawnPowerup(B, 'drum', P.x + 260); P.energy = 100;
          I.FX.add({ type: 'flare', x: P.x + 90, y, size: 90, color: '#ffcf6a', life: 0.5 });
          I.FX.add({ type: 'star', x: P.x + 110, y, size: 60, color: '#7fe0ff', life: 0.5 });
          I.FX.add({ type: 'pillar', x: P.x + 300, y: 486, size: 40, h: 320, color: '#d4e0ff', life: 0.5 });
        }, id);
        await page.keyboard.press('KeyK'); await sleep(120); await page.keyboard.press('KeyO'); await sleep(260);
        if (q === 'high') await page.screenshot({ path: join(SHOTS, `lighting-${id}.png`) });
      }
    }
    await page.evaluate(() => window.__inkblade.Quality.set('auto'));
    check('desktop: every lighting look draws a fight on high and low effects', errors.length === 0, errors.at(-1));
    // the Lighting row in Settings cycles the look (Fill + rim -> Glow + fog)
    await page.evaluate(() => { const I = window.__inkblade; I.setLighting('rim'); I.Game.go('lobby'); I.Lobby.show('settings'); });
    await sleep(250);
    { const K = 1280 / 874, OY = (600 - 402 * K) / 2; await page.mouse.click(437 * K, (222 + 21) * K + OY); }
    await sleep(150);
    await page.screenshot({ path: join(SHOTS, 'settings-lighting.png') });
    check('desktop: Settings Lighting row cycles the look', (await page.evaluate(() => window.__inkblade.getLighting())) === 'glow' && errors.length === 0, errors.at(-1));
    await page.evaluate(() => window.__inkblade.setLighting('key'));
    await page.reload();
    await page.waitForFunction(() => window.__inkblade && window.__inkblade.Game, null, { timeout: 15000 });
    const kept = await page.evaluate(() => [window.__inkblade.getLighting(), localStorage.getItem('inkblade-lighting')].join(','));
    check('desktop: lighting look is saved across a reload', kept === 'key,key', kept);
    await page.evaluate(() => localStorage.setItem('inkblade-lighting', 'neon'));
    await page.reload();
    await page.waitForFunction(() => window.__inkblade && window.__inkblade.Game, null, { timeout: 15000 });
    check('desktop: unknown saved lighting falls back to Fill + rim', (await page.evaluate(() => window.__inkblade.getLighting())) === 'rim');

    await page.keyboard.press('Digit0'); await sleep(200);
    check('desktop: no JS errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // ---------------------------------------------------------------- phone (iPhone 13 landscape, touch)
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await page.evaluate(() => window.__inkblade.Game.go('lobby')); await sleep(250);
    // training dummy on STAND: this checks that touch input lands hits, so a foe that randomly guards or backs off
    // (versus AI) made it fail now and then
    await page.evaluate(() => window.__inkblade.Game.toBattle(null, 'training'));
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
    // the dummy heals once it is left alone for a moment, and it isn't pinned on a wall in the wide level, so keep the lowest health seen
    let low = hp0;
    for (let i = 0; i < 20; i++) {
      await touch('touchStart', [{ x: stick.x + 40, y: stick.y, id: 1 }, { x: atk.x, y: atk.y, id: 2 }]); await sleep(40);
      await touch('touchEnd', [{ x: stick.x + 40, y: stick.y, id: 1 }]); await sleep(90); low = Math.min(low, await stamp());
    }
    await touch('touchEnd', []);
    check('phone: touch attack button lands hits', low < hp0 && errors.length === 0, errors.at(-1));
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
