// Inkblade: Story mode bosses (one per chapter) and the seven chapter fight backdrops.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== bosses
// Every boss node (levels 5, 10 and 15 of a chapter) is that chapter's boss: a bigger, recoloured fighter
// with its own name, an aura, a title card before the fight, and an enrage at half health.
const BOSSES = [ // monsters and spirits from African folklore, built on a base fighter
  { id: 'shaka', name: 'ADZE', title: 'Firefly Spirit of Kushaba', size: 1.22, look: { skin: '#5a1a10', hairColor: '#ff8a2a', accColor: '#ffd27a', sash: '#ffb13a', pants: '#3a120a', blade: '#ffb13a' } },
  { id: 'mamiwata', name: 'MAMLAMBO', title: 'River Goddess of Maji', size: 1.2, look: { coat: '#0d2a4a', patternColor: '#7fe0ff', hairColor: '#e8f6ff', accColor: '#7fe0ff', sash: '#e8f6ff' } },
  { id: 'anansi', name: 'POPOBAWA', title: 'Night Terror of Pwani', size: 1.22, look: { coat: '#1a1424', patternColor: '#6a5a8a', skin: '#241a22', accColor: '#ff4a6a', sash: '#ff4a6a' } },
  { id: 'mekatilili', name: 'NINKI NANKA', title: 'Dragon of Mlima Pass', size: 1.24, look: { coat: '#1d3a2c', pattern: 'scales', patternColor: '#9fffc8', accColor: '#2f8a5a', sash: '#9fffc8', skin: '#3a4a3a' } },
  { id: 'nzinga', name: 'GROOTSLANG', title: 'Serpent of Jangwani', size: 1.24, look: { coat: '#6a4a1a', pattern: 'scales', patternColor: '#ffe08a', hairColor: '#2a1a0a', accColor: '#ffd27a', sash: '#c8462a' } },
  { id: 'shaka', name: 'KISHI', title: 'Two-Faced Hunter of Msitu', size: 1.24, look: { skin: '#2a3a1a', hairColor: '#8fe07a', accColor: '#2e6a2a', sash: '#2e6a2a', pants: '#1e2a1a', wraps: '#8fe07a' } },
  { id: 'sango', name: 'IMPUNDULU', title: 'Lightning Bird of Kilele', size: 1.32, look: { skin: '#2a2236', coat: '#14101c', patternColor: '#d4c0ff', hairColor: '#f4f0ff', accColor: '#d4140f', sash: '#d4140f', pants: '#14101c', acc: 'feathers' } },
];
const bossIndex = (ch) => Math.max(0, ROSTER.findIndex((d) => d.id === BOSSES[ch % BOSSES.length].id));
// A boss fighter: its own copy of the base fighter's def (so enrage can speed it up without touching the roster).
function makeBoss(ch, team) {
  const B = BOSSES[ch % BOSSES.length], base = ROSTER[bossIndex(ch)];
  const def = Object.assign({}, base, { name: B.name, title: B.title, puppet: false, look: Object.assign({}, base.look, B.look) });
  const f = new Fighter(def, team);
  f.size = B.size; f.boss = { name: B.name, title: B.title, ch, enraged: false };
  return f;
}
const BOSS_INTRO = 2.2; // seconds the title card holds before FIGHT
function enrageBoss(f, B) {
  f.boss.enraged = true; f.pow *= 1.2; f.def.speed = (f.def.speed || 1) * 1.15; f.energy = 100;
  B.ai.react *= 0.75; B.ai.aggr = Math.min(0.95, B.ai.aggr + 0.1);
  B.shake = 14; B.flash = 0.3; B.flashColor = f.E.main; B.bossBanner = { t: 0, f };
  emit(f.el, f.x, GROUND - f.y - 120, 30, 420); spawnFX(f.x); Sound.play('ult');
}
// Called every frame in play: a boss on the field turns enraged once at half health, then throws off sparks.
function updateBosses(B, dt) {
  B.teams[1].f.forEach((f) => {
    if (!f.boss || !f.onField || f.hp <= 0) return;
    if (!f.boss.enraged && f.hp <= f.maxHp * 0.5) enrageBoss(f, B);
    if (f.boss.enraged && !Quality.low && Math.random() < dt * 10) emit(f.el, f.x + rand(-40, 40) * f.size, GROUND - f.y - rand(30, 230) * f.size, 1, 90);
  });
}
// Soft pulsing aura behind a boss (red once enraged).
function drawBossAura(c, f, t) {
  if (!f.boss || f.state === 'ko' || !f.onField) return;
  const en = f.boss.enraged, s = f.size || 1, cy = GROUND - f.y - 115 * s, r = 175 * s, k = 0.5 + 0.5 * Math.sin(t * (en ? 9 : 4));
  const g = c.createRadialGradient(f.x, cy, 20, f.x, cy, r);
  g.addColorStop(0, rgba(en ? '#ff3a1a' : f.E.main, (en ? 0.32 : 0.2) + 0.12 * k)); g.addColorStop(1, rgba(en ? '#ff3a1a' : f.E.main, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(f.x - r, cy - r, r * 2, r * 2); c.restore();
}
// Title card during the intro, and the ENRAGED card mid-fight.
function drawBossCards(c, B) {
  const card = (f, t, hold, top, big, small, col) => {
    const inK = easeOut(clamp(t / 0.25, 0, 1)), outK = t > hold ? clamp((t - hold) / 0.3, 0, 1) : 0, w = 700, x = lerp(W, W - w, inK) + outK * 260;
    c.save(); c.globalAlpha = 1 - outK;
    brushBand(c, x, 160, w, 120, rgba(f.E.dark, 0.94), 31);
    drawPortrait(c, f, x + 92, 220, 56, -1); ringFrame(c, x + 92, 220, 56, col, 5);
    text(c, top, x + 170, 186, 22, col, { align: 'left' });
    text(c, big, x + 170, 228, 50, '#ffffff', { align: 'left', lw: 7 });
    text(c, small, x + 170, 262, 20, f.E.light, { align: 'left' });
    c.restore();
  };
  const lead = B.teams[1].f[0];
  if (lead.boss && B.phase === 'intro') card(lead, B.pt, BOSS_INTRO - 0.3, `CHAPTER ${lead.boss.ch + 1} BOSS`, lead.boss.name, lead.boss.title, '#ffd36b');
  if (B.bossBanner) card(B.bossBanner.f, B.bossBanner.t, 1.2, 'HALF HEALTH', 'ENRAGED', 'Faster and hits harder', '#ff5a3a');
}

// ============================================================== chapter fight backdrops
// One painted stage per chapter (STAGES in economy.js). amb picks the moving weather drawn on top in battle;
// reflect says whether the floor mirrors the fighters.
const STAGE_THEMES = [
  { amb: 'embers', reflect: false }, // KUSHABA: savanna village at dusk
  { amb: 'mist', reflect: true },    // MAJI FALLS: waterfall pool
  { amb: 'spray', reflect: true },   // PWANI COAST: wet sand at sunset
  { amb: 'snow', reflect: false },   // MLIMA PASS: night mountain pass
  { amb: 'dust', reflect: false },   // JANGWANI: desert dunes
  { amb: 'leaves', reflect: false }, // MSITU: deep forest
  { amb: 'storm', reflect: true },   // KILELE: stormy summit shrine
];
const stageTheme = (ch) => STAGE_THEMES[ch % STAGE_THEMES.length];
function stageBG(ch) { const k = ch % STAGE_THEMES.length; BG.stage = BG.stage || []; if (!BG.stage[k]) BG.stage[k] = makeStageBG(k); return BG.stage[k]; }
const HORIZON = 440;
function sky(g, stops) { const gr = g.createLinearGradient(0, 0, 0, HORIZON); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); g.fillStyle = gr; g.fillRect(0, 0, W, HORIZON); }
function orb(g, x, y, r, col, glow) {
  const gg = g.createRadialGradient(x, y, r * 0.5, x, y, r * 6); gg.addColorStop(0, rgba(glow, 0.45)); gg.addColorStop(1, rgba(glow, 0)); g.fillStyle = gg; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function peaks(g, base, hi, col, seed, snow) {
  const R = mulberry32(seed), pts = []; for (let x = -60; x <= W + 60; x += 90 + R() * 80) pts.push([x, base - hi * (0.45 + R() * 0.55)]);
  g.beginPath(); g.moveTo(-60, HORIZON + 10); pts.forEach(([x, y], i) => { if (i) g.lineTo((pts[i - 1][0] + x) / 2, base - hi * 0.15 * R()); g.lineTo(x, y); }); g.lineTo(W + 60, HORIZON + 10); g.closePath(); g.fillStyle = col; g.fill();
  if (snow) pts.forEach(([x, y]) => { g.fillStyle = snow; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y + 44); g.lineTo(x + 12, y + 36); g.lineTo(x - 6, y + 50); g.lineTo(x - 30, y + 40); g.closePath(); g.fill(); });
}
function dunes(g, y, amp, col, seed) {
  const R = mulberry32(seed), ph = R() * 10; g.beginPath(); g.moveTo(0, HORIZON + 10);
  for (let x = 0; x <= W; x += 10) g.lineTo(x, y - Math.abs(Math.sin(x * 0.0045 + ph)) * amp - Math.sin(x * 0.011 + ph) * amp * 0.2);
  g.lineTo(W, HORIZON + 10); g.closePath(); g.fillStyle = col; g.fill();
}
function trunk(g, x, w, col, dark) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, 0); g.bezierCurveTo(x - w * 0.6, 180, x - w * 0.4, 320, x - w * 0.9, HORIZON + 6); g.lineTo(x + w * 0.9, HORIZON + 6); g.bezierCurveTo(x + w * 0.4, 320, x + w * 0.6, 180, x + w / 2, 0); g.closePath(); g.fill();
  g.strokeStyle = dark; g.lineWidth = 3; g.stroke();
}
function pine(g, x, y, s, col) { g.fillStyle = col; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, y - (90 - i * 26) * s); g.lineTo(x + (26 + i * 10) * s, y - (40 - i * 22) * s); g.lineTo(x - (26 + i * 10) * s, y - (40 - i * 22) * s); g.closePath(); g.fill(); } g.fillRect(x - 3 * s, y - 20 * s, 6 * s, 22 * s); }
function floor(g, top, bottom, kind, R) {
  const gr = g.createLinearGradient(0, HORIZON, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, HORIZON, W, H - HORIZON);
  if (kind === 'water' || kind === 'wet') {
    g.save(); g.globalAlpha = kind === 'water' ? 0.3 : 0.16; g.translate(0, HORIZON * 2); g.scale(1, -1); g.drawImage(g.canvas, 0, HORIZON - 150, W, 150, 0, HORIZON - 150, W, 150); g.restore();
    for (let i = 0; i < 220; i++) { const y = HORIZON + 4 + Math.pow(R(), 1.4) * (H - HORIZON), x = R() * W, w = 10 + R() * 50; g.strokeStyle = `rgba(230,240,250,${0.04 + R() * 0.1})`; g.lineWidth = 1 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  } else if (kind === 'sand') {
    g.strokeStyle = 'rgba(90,55,20,0.18)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = HORIZON + 10 + i * 6.5, ph = R() * 10; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x * 0.02 + ph) * 3); g.stroke(); }
  } else if (kind === 'grass') {
    for (let i = 0; i < 420; i++) { const x = R() * W, y = HORIZON + 2 + R() * 30, h = 6 + R() * 16; g.strokeStyle = `rgba(${30 + R() * 40},${40 + R() * 40},${10 + R() * 20},0.7)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + (R() - 0.5) * 8, y); g.stroke(); }
  } else if (kind === 'rock' || kind === 'snow') {
    for (let i = 0; i < 60; i++) { g.fillStyle = kind === 'snow' ? `rgba(240,248,255,${0.2 + R() * 0.4})` : `rgba(20,20,30,${0.1 + R() * 0.15})`; g.beginPath(); g.ellipse(R() * W, HORIZON + 8 + R() * (H - HORIZON), 20 + R() * 70, 4 + R() * 8, 0, 0, TAU); g.fill(); }
  }
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, HORIZON, W, 2);
}
// Each backdrop is painted as depth layers so the battle camera can slide them at different speeds (parallax):
// sky (barely moves), far, mid and near scenery, then the floor, which shears from the near speed at the horizon
// to full speed at the fighters' feet. fg is a strip of dark foreground silhouettes drawn in front of the fighters.
const PARALLAX = { far: 0.16, mid: 0.45, near: 0.68 };
// Key light per stage: which side it comes from and the rim colour it puts on the fighters.
const STAGE_LIGHT = [
  { dir: 1, rim: '#ffb35a', fg: '#1a0c08', fgKind: 'grass' },  // KUSHABA: low sun on the right
  { dir: -1, rim: '#a8f2ff', fg: '#06181c', fgKind: 'reeds' }, // MAJI FALLS
  { dir: -1, rim: '#ffc890', fg: '#2a1a14', fgKind: 'beach' }, // PWANI COAST: sunset on the left
  { dir: 1, rim: '#bcc8ff', fg: '#0a0a18', fgKind: 'rocks' },  // MLIMA PASS: moon on the right
  { dir: 1, rim: '#ffe2a0', fg: '#3a1c0a', fgKind: 'rocks' },  // JANGWANI
  { dir: -1, rim: '#d8ffb0', fg: '#030a04', fgKind: 'fern' },  // MSITU: light shafts from the left
  { dir: 1, rim: '#d4e0ff', fg: '#0a0a10', fgKind: 'rocks' },  // KILELE: lightning on the right
];
const stageLight = (ch) => STAGE_LIGHT[ch % STAGE_LIGHT.length];
function opaqueBox(cv) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, w = cv.width, h = cv.height;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 4) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return [0, 0, 0, 0];
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w, x1 + 3); y1 = Math.min(h, y1 + 3);
  return [x0, y0, x1 - x0, y1 - y0];
}
function layerCanvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function makeStageLayers(k) {
  const L = { sky: layerCanvas(), far: layerCanvas(), mid: layerCanvas(), near: layerCanvas(), ground: layerCanvas() };
  const sk = L.sky.getContext('2d'), fa = L.far.getContext('2d'), mi = L.mid.getContext('2d'), ne = L.near.getContext('2d'), gr = L.ground.getContext('2d');
  const R = mulberry32(900 + k * 37);
  if (k === 0) { // KUSHABA
    sky(sk, ['#3a1c4a', '#a8402a', '#f09a3a', '#f6c46a']); orb(sk, 900, 330, 70, '#ffdf8a', '#ff7a2a');
    hills(fa, 380, 50, '#5a2a22', 3); hills(mi, 410, 30, '#3a1c18', 8);
    [[260, 400, 1.1], [420, 392, 0.8], [1010, 404, 1.2], [1130, 396, 0.9]].forEach(([x, y, s]) => hut(mi, x, y, s));
    acacia(ne, 60, 150, 1.1, '#24100e'); acacia(ne, 1180, 120, 1.25, '#24100e'); acacia(mi, 640, 250, 0.6, '#3a1c18');
  } else if (k === 1) { // MAJI FALLS
    sky(sk, ['#0d3a4a', '#2a8a96', '#7fd0d4']);
    peaks(fa, 300, 220, '#1c5458', 11, null);
    waterfall(mi, 560, 40, 170, HORIZON - 40, R);
    ne.fillStyle = '#163a3c'; ne.beginPath(); ne.moveTo(0, 0); ne.lineTo(330, 0); ne.lineTo(300, 200); ne.lineTo(360, HORIZON + 6); ne.lineTo(0, HORIZON + 6); ne.closePath(); ne.fill();
    ne.beginPath(); ne.moveTo(W, 0); ne.lineTo(W - 300, 0); ne.lineTo(W - 340, 220); ne.lineTo(W - 290, HORIZON + 6); ne.lineTo(W, HORIZON + 6); ne.closePath(); ne.fill();
    waterfall(ne, 220, 120, 60, HORIZON - 120, R); waterfall(ne, W - 250, 160, 50, HORIZON - 160, R);
    for (let i = 0; i < 18; i++) { mi.fillStyle = `rgba(230,250,255,${0.05 + R() * 0.08})`; mi.beginPath(); mi.ellipse(R() * W, HORIZON - R() * 120, 120 + R() * 120, 30 + R() * 30, 0, 0, TAU); mi.fill(); }
  } else if (k === 2) { // PWANI COAST
    sky(sk, ['#4a2a6a', '#d0507a', '#f7a26a', '#ffd9a0']); orb(sk, 420, 320, 56, '#fff0c0', '#ff9a6a');
    fa.fillStyle = '#3a6a9a'; fa.fillRect(0, 330, W, HORIZON - 330 + 4);
    for (let i = 0; i < 70; i++) { fa.fillStyle = `rgba(255,220,170,${0.2 + R() * 0.4})`; fa.fillRect(360 + R() * 140 - 70 * R(), 334 + R() * 100, 20 + R() * 40, 2); }
    mi.fillStyle = '#2a1a2a'; mi.beginPath(); mi.moveTo(760, 330); mi.lineTo(840, 330); mi.lineTo(826, 342); mi.lineTo(770, 342); mi.closePath(); mi.fill();
    mi.beginPath(); mi.moveTo(800, 328); mi.lineTo(800, 262); mi.lineTo(842, 318); mi.closePath(); mi.fill();
    [[90, 446, 1.6], [200, 448, 1.2], [1110, 446, 1.7], [1220, 450, 1.3]].forEach(([x, y, s]) => palm(ne, x, y, s));
  } else if (k === 3) { // MLIMA PASS
    sky(sk, ['#0a0a24', '#2a1a4a', '#5a3a7a']);
    for (let i = 0; i < 160; i++) { sk.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; sk.fillRect(R() * W, R() * 300, 1.6, 1.6); }
    orb(sk, 1020, 90, 34, '#f2f0ff', '#b8a8ff');
    peaks(fa, 280, 220, '#2a2450', 21, '#dfe6ff'); peaks(mi, 360, 150, '#1c1838', 23, '#b8c4ea');
    for (let i = 0; i < 16; i++) pine(ne, R() * W, 420 + R() * 24, 0.8 + R() * 0.6, '#0e0c1c');
  } else if (k === 4) { // JANGWANI
    sky(sk, ['#e8823a', '#f2b45a', '#fadf9a']); orb(sk, 640, 160, 80, '#fff4d0', '#ffd27a');
    dunes(fa, 330, 70, '#d08a40', 31); dunes(mi, 380, 60, '#b87030', 33);
    mi.fillStyle = '#7a3e1c'; mi.beginPath(); mi.moveTo(940, HORIZON); mi.lineTo(950, 270); mi.quadraticCurveTo(1040, 200, 1130, 270); mi.lineTo(1140, HORIZON); mi.lineTo(1100, HORIZON); mi.lineTo(1100, 300); mi.quadraticCurveTo(1040, 250, 980, 300); mi.lineTo(980, HORIZON); mi.closePath(); mi.fill();
    dunes(ne, 425, 30, '#9a5a24', 35);
  } else if (k === 5) { // MSITU
    sky(sk, ['#06180e', '#123a20', '#2a5a30']);
    for (let i = 0; i < 6; i++) { const x = 120 + i * 220 + R() * 40, g2 = fa.createLinearGradient(x, 0, x + 140, HORIZON); g2.addColorStop(0, 'rgba(220,255,180,0.14)'); g2.addColorStop(1, 'rgba(220,255,180,0)'); fa.fillStyle = g2; fa.beginPath(); fa.moveTo(x, 0); fa.lineTo(x + 50, 0); fa.lineTo(x + 190, HORIZON); fa.lineTo(x + 90, HORIZON); fa.closePath(); fa.fill(); }
    [[80, 90], [330, 50], [560, 36], [800, 60], [1060, 44], [1230, 96]].forEach(([x, w], i) => trunk(i % 2 ? mi : ne, x, w, i % 2 ? '#1a2a1a' : '#22361e', '#0a140a'));
    ne.strokeStyle = 'rgba(60,120,50,0.8)'; ne.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = R() * W; ne.beginPath(); ne.moveTo(x, 0); ne.quadraticCurveTo(x + 30, 120, x - 10, 160 + R() * 160); ne.stroke(); }
    for (let i = 0; i < 30; i++) { ne.fillStyle = `rgba(${30 + R() * 30},${70 + R() * 50},${30 + R() * 20},0.85)`; ne.beginPath(); ne.ellipse(R() * W, R() * 80, 80 + R() * 80, 30 + R() * 30, 0, 0, TAU); ne.fill(); }
  } else { // KILELE
    sky(sk, ['#14161e', '#2a2e3e', '#4a5060']);
    for (let i = 0; i < 26; i++) { sk.fillStyle = `rgba(${20 + R() * 30},${22 + R() * 30},${30 + R() * 30},0.7)`; sk.beginPath(); sk.ellipse(R() * W, R() * 160, 160 + R() * 140, 30 + R() * 30, 0, 0, TAU); sk.fill(); }
    fa.strokeStyle = 'rgba(220,230,255,0.85)'; fa.lineWidth = 3; fa.beginPath(); fa.moveTo(880, 0); fa.lineTo(860, 70); fa.lineTo(900, 90); fa.lineTo(870, 180); fa.lineTo(910, 200); fa.lineTo(890, 280); fa.stroke();
    for (let i = 0; i < 30; i++) { mi.fillStyle = `rgba(200,210,225,${0.25 + R() * 0.3})`; mi.beginPath(); mi.ellipse(R() * W, 380 + R() * 50, 90 + R() * 90, 18 + R() * 14, 0, 0, TAU); mi.fill(); }
    [[180, 24], [1100, 24]].forEach(([x, w]) => { ne.fillStyle = '#3a3440'; ne.fillRect(x - w / 2, 150, w, HORIZON - 150); ne.fillStyle = '#5a5060'; ne.fillRect(x - w / 2 - 10, 140, w + 20, 16); ne.fillStyle = '#d4140f'; ne.fillRect(x - 3, 180, 6, 60); });
    ne.fillStyle = '#2a2430'; ne.fillRect(150, 120, 980, 22); ne.fillStyle = '#4a4050'; ne.fillRect(130, 108, 1020, 14);
  }
  // atmospheric haze: farther layers fade toward the sky's horizon colour, which is what makes them read as distant
  const hz = sk.getImageData(W / 2, HORIZON - 4, 1, 1).data, haze = (a) => `rgba(${hz[0]},${hz[1]},${hz[2]},${a})`;
  L.haze = [hz[0], hz[1], hz[2]]; // the lighting looks' fog uses the same colour (js/lighting.js)
  [[fa, 0.34], [mi, 0.16]].forEach(([g, a]) => { g.save(); g.globalCompositeOperation = 'source-atop'; const h = g.createLinearGradient(0, 120, 0, HORIZON + 10); h.addColorStop(0, haze(a * 0.5)); h.addColorStop(1, haze(a)); g.fillStyle = h; g.fillRect(0, 0, W, H); g.restore(); });
  // the floor: painted over the flattened scenery so water and wet sand reflect it, then cut off above the horizon
  ['sky', 'far', 'mid', 'near'].forEach((n) => gr.drawImage(L[n], 0, 0));
  // the sky and the far scenery move together (one less full-screen picture to draw each frame)
  sk.drawImage(L.far, 0, 0); L.far = L.sky; delete L.sky;
  const FL = [['#7a4a22', '#2e1a0c', 'grass'], ['#3a8a96', '#0b2a34', 'water'], ['#e0b47a', '#7a5432', 'wet'], ['#8a8aa8', '#2a2a40', 'snow'], ['#e0a050', '#8a5020', 'sand'], ['#2e5a24', '#0a1a0a', 'grass'], ['#5a5866', '#1a1820', 'wet']][k];
  floor(gr, FL[0], FL[1], FL[2], R);
  gr.clearRect(0, 0, W, HORIZON);
  L.fg = makeForeground(k);
  // only draw the painted part of each layer: find its bounding box once
  L.box = {};
  for (const n of ['far', 'mid', 'near', 'ground']) L.box[n] = n === 'far' ? [0, 0, W, H] : opaqueBox(L[n]);
  return L;
}
// Dark silhouettes along the bottom of the screen, in front of the fighters (drawn in screen space, wider than the
// screen so they can slide). Tall ones sit in the corners so the middle of the floor stays clear.
const FG_H = 150, FG_PAD = 160;
function makeForeground(k) {
  const c = layerCanvas(W + FG_PAD * 2, FG_H), g = c.getContext('2d'), R = mulberry32(5100 + k * 13), Lt = STAGE_LIGHT[k], w = c.width;
  const tall = (x) => { const e = Math.min(x, w - x) / w; return e < 0.16 ? 1 - e / 0.16 : 0; }; // 1 at the corners, 0 inside
  g.fillStyle = Lt.fg; g.strokeStyle = Lt.fg; g.lineCap = 'round';
  // a low uneven bank along the bottom edge
  g.beginPath(); g.moveTo(0, FG_H);
  for (let x = 0; x <= w; x += 24) g.lineTo(x, FG_H - 10 - R() * 8 - tall(x) * 46);
  g.lineTo(w, FG_H); g.closePath(); g.fill();
  if (Lt.fgKind === 'grass' || Lt.fgKind === 'reeds' || Lt.fgKind === 'beach') {
    const n = Lt.fgKind === 'beach' ? 70 : 170;
    for (let i = 0; i < n; i++) {
      const x = R() * w, t = tall(x), h = (Lt.fgKind === 'reeds' ? 26 : 14) + R() * 22 + t * (Lt.fgKind === 'beach' ? 70 : 110) * (0.4 + R() * 0.6);
      g.lineWidth = Lt.fgKind === 'reeds' ? 3.5 : 2.5 + R() * 2;
      g.beginPath(); g.moveTo(x, FG_H); g.quadraticCurveTo(x + (R() - 0.5) * 20, FG_H - h * 0.6, x + (R() - 0.5) * 34, FG_H - h); g.stroke();
      if (Lt.fgKind === 'reeds' && t > 0.3 && R() < 0.4) { g.beginPath(); g.ellipse(x + (R() - 0.5) * 10, FG_H - h, 4, 11, 0, 0, TAU); g.fill(); }
    }
  }
  if (Lt.fgKind === 'rocks' || Lt.fgKind === 'beach') {
    for (let i = 0; i < 16; i++) {
      const x = R() * w, t = tall(x), rw = 26 + R() * 40 + t * 60, rh = 12 + R() * 14 + t * 50;
      g.beginPath(); g.moveTo(x - rw, FG_H); g.quadraticCurveTo(x - rw * 0.8, FG_H - rh, x - rw * 0.1, FG_H - rh * 1.05); g.quadraticCurveTo(x + rw * 0.7, FG_H - rh * 0.9, x + rw, FG_H); g.closePath(); g.fill();
    }
    if (k === 3) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(220,230,255,0.22)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(R() * w, FG_H - 30 - R() * 60, 20 + R() * 30, 4, 0, 0, TAU); g.fill(); } g.restore(); }
  }
  if (Lt.fgKind === 'fern') {
    for (let i = 0; i < 26; i++) {
      const x = R() * w, t = tall(x), len = 40 + R() * 40 + t * 90, a0 = -Math.PI / 2 + (R() - 0.5) * 1.6;
      for (let j = 0; j < 9; j++) {
        const q = j / 9, px = x + Math.cos(a0) * len * q, py = FG_H + Math.sin(a0) * len * q;
        g.beginPath(); g.ellipse(px, py, 16 * (1 - q * 0.6), 4.5, a0 + 0.9, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(px, py, 16 * (1 - q * 0.6), 4.5, a0 - 0.9, 0, TAU); g.fill();
      }
    }
  }
  return c;
}
// The current stage's layers (only one stage is kept, the layers are large).
function stageLayers(ch) { const k = ch % STAGE_THEMES.length; if (!BG.layers || BG.layers.k !== k) BG.layers = Object.assign(makeStageLayers(k), { k }); return BG.layers; }
let VIGNETTE = null;
function vignette() {
  if (VIGNETTE) return VIGNETTE;
  const c = layerCanvas(), g = c.getContext('2d'), v = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,8,14,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return (VIGNETTE = c);
}
// A flat painting of a stage (the lobby backdrop, and battle on low effects quality).
function makeStageBG(k) {
  const L = makeStageLayers(k), c = layerCanvas(), g = c.getContext('2d');
  ['far', 'mid', 'near', 'ground'].forEach((n) => g.drawImage(L[n], 0, 0));
  g.drawImage(vignette(), 0, 0);
  return c;
}
// Draw a stage in world space for a camera at (cx, cy), zoom z. Each layer is offset by how far the camera has
// panned from centre times (1 - its parallax speed), so far layers drift slowly and the floor shears with depth.
// The lighting look (Lighting.cur, js/lighting.js) adds fog between the layers, a key light on the scenery, or
// drops the vignette for Flat; with no look applied it draws exactly as before.
function drawStageParallax(c, ch, cx, cy, z) {
  const LT = Lighting.cur;
  if (Quality.low) { c.drawImage(stageBG(ch), 0, 0); if (LT && LT.fog) drawFogLow(c, LT); return; }
  const L = stageLayers(ch), px = cx - W / 2, py = cy - H / 2, fog = LT && LT.fog;
  for (const n of ['far', 'mid', 'near']) {
    const k = 1 - PARALLAX[n], [bx, by, bw, bh] = L.box[n];
    if (bw && bh) c.drawImage(L[n], bx, by, bw, bh, bx + px * k, by + py * k, bw, bh);
    if (fog) drawLayerFog(c, LT, n, py, cx, z); // haze thickest over the far layer, thinnest over the near one
  }
  // floor rows: near speed at the horizon, full speed from the fighters' feet down
  const y0 = HORIZON, step = 6;
  for (let y = y0; y < H; y += step) {
    const d = clamp((y + step / 2 - HORIZON) / (GROUND - HORIZON), 0, 1), sp = lerp(PARALLAX.near, 1, d), k = 1 - sp;
    c.drawImage(L.ground, 0, y, W, step + 1, px * k, y + py * k, W, step + 1);
  }
  if (fog) drawGroundMist(c, LT, cx, z);
  if (LT && LT.stageKey) drawStageKey(c, LT, cx, cy, z);
  // vignette stays on the screen, not the world
  if (LT && !LT.vignette) return;
  const hw = W / 2 / z, hh = H / 2 / z;
  c.drawImage(vignette(), cx - hw, cy - hh, hw * 2, hh * 2);
}
// Foreground silhouettes, in screen space after the world is drawn: they slide faster than the floor.
function drawStageForeground(c, ch, cx, z) {
  if (Quality.low) return;
  const L = stageLayers(ch), sp = 1.6, off = -(cx - W / 2) * z * (sp - 1);
  c.save(); c.globalAlpha = 0.92; c.drawImage(L.fg, -FG_PAD + off, H - FG_H + 18); c.restore();
}
// Moving weather over a chapter backdrop (drawn in world space, like the forest's ambient).
function stageAmbient(c, amb, t) {
  c.save();
  const drift = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
  if (amb === 'embers' || amb === 'dust' || amb === 'leaves' || amb === 'snow') {
    if (amb === 'embers') c.globalCompositeOperation = 'lighter';
    drift(amb === 'snow' ? 60 : 34, (i) => {
      const sp = amb === 'dust' ? 160 : amb === 'snow' ? 26 : 22, rise = amb === 'embers' ? -1 : 1;
      const x = ((i * 157 + t * sp * (0.6 + (i % 5) * 0.2)) % (W + 100)) - 50 + Math.sin(t + i) * 14;
      const y = (((i * 97) % H) + rise * t * (amb === 'dust' ? 6 : 34) * (0.5 + (i % 3) * 0.3) + H * 2) % H;
      if (amb === 'embers') { c.fillStyle = `rgba(255,${140 + (i % 4) * 25},60,${0.5 + 0.4 * Math.sin(t * 4 + i)})`; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
      else if (amb === 'dust') { c.strokeStyle = 'rgba(255,225,170,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40, y + 2); c.stroke(); }
      else if (amb === 'snow') { c.fillStyle = 'rgba(245,250,255,0.75)'; c.beginPath(); c.arc(x, y, 1.5 + (i % 3), 0, TAU); c.fill(); }
      else { c.save(); c.translate(x, y); c.rotate(t * 2 + i); c.fillStyle = i % 2 ? 'rgba(120,180,70,0.7)' : 'rgba(200,190,80,0.6)'; c.beginPath(); c.ellipse(0, 0, 6, 3, 0, 0, TAU); c.fill(); c.restore(); }
    });
  }
  if (amb === 'mist' || amb === 'spray') {
    drift(24, (i) => { const y = 445 + ((i * 37) % 150), x = ((i * 211 + t * (12 + (i % 5) * 6)) % (W + 160)) - 80; c.strokeStyle = `rgba(220,240,250,${0.07 + 0.06 * Math.sin(t * 2 + i)})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + (i % 4) * 20, y); c.stroke(); });
    const mx = (t * 22) % (W * 2) - W * 0.5, g = c.createRadialGradient(mx, 400, 20, mx, 400, 460); g.addColorStop(0, 'rgba(235,248,255,0.14)'); g.addColorStop(1, 'rgba(235,248,255,0)'); c.fillStyle = g; c.fillRect(mx - 460, 260, 920, 300);
  }
  if (amb === 'storm') {
    c.strokeStyle = 'rgba(190,205,230,0.35)'; c.lineWidth = 1.5;
    drift(70, (i) => { const x = (i * 83 + t * 160) % (W + 200) - 100, y = (i * 61 + t * 900) % (H + 100) - 50; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 26); c.stroke(); });
    const ph = t % 6.5; if (ph < 0.18) { c.fillStyle = `rgba(220,230,255,${0.35 * (1 - ph / 0.18)})`; c.fillRect(-50, -50, W + 100, H + 100); }
  }
  c.restore();
}
