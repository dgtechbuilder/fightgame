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
  const def = Object.assign({}, base, { name: B.name, title: B.title, look: Object.assign({}, base.look, B.look) });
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
function makeStageBG(k) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = mulberry32(900 + k * 37);
  if (k === 0) { // KUSHABA
    sky(g, ['#3a1c4a', '#a8402a', '#f09a3a', '#f6c46a']); orb(g, 900, 330, 70, '#ffdf8a', '#ff7a2a');
    hills(g, 380, 50, '#5a2a22', 3); hills(g, 410, 30, '#3a1c18', 8);
    [[260, 400, 1.1], [420, 392, 0.8], [1010, 404, 1.2], [1130, 396, 0.9]].forEach(([x, y, s]) => hut(g, x, y, s));
    acacia(g, 60, 150, 1.1, '#24100e'); acacia(g, 1180, 120, 1.25, '#24100e'); acacia(g, 640, 250, 0.6, '#3a1c18');
    floor(g, '#7a4a22', '#2e1a0c', 'grass', R);
  } else if (k === 1) { // MAJI FALLS
    sky(g, ['#0d3a4a', '#2a8a96', '#7fd0d4']);
    peaks(g, 300, 220, '#1c5458', 11, null);
    g.fillStyle = '#163a3c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(330, 0); g.lineTo(300, 200); g.lineTo(360, HORIZON + 6); g.lineTo(0, HORIZON + 6); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 300, 0); g.lineTo(W - 340, 220); g.lineTo(W - 290, HORIZON + 6); g.lineTo(W, HORIZON + 6); g.closePath(); g.fill();
    waterfall(g, 560, 40, 170, HORIZON - 40, R); waterfall(g, 220, 120, 60, HORIZON - 120, R); waterfall(g, W - 250, 160, 50, HORIZON - 160, R);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(230,250,255,${0.05 + R() * 0.08})`; g.beginPath(); g.ellipse(R() * W, HORIZON - R() * 120, 120 + R() * 120, 30 + R() * 30, 0, 0, TAU); g.fill(); }
    floor(g, '#3a8a96', '#0b2a34', 'water', R);
  } else if (k === 2) { // PWANI COAST
    sky(g, ['#4a2a6a', '#d0507a', '#f7a26a', '#ffd9a0']); orb(g, 420, 320, 56, '#fff0c0', '#ff9a6a');
    g.fillStyle = '#3a6a9a'; g.fillRect(0, 330, W, HORIZON - 330);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,220,170,${0.2 + R() * 0.4})`; g.fillRect(360 + R() * 140 - 70 * R(), 334 + R() * 100, 20 + R() * 40, 2); }
    g.fillStyle = '#2a1a2a'; g.beginPath(); g.moveTo(760, 330); g.lineTo(840, 330); g.lineTo(826, 342); g.lineTo(770, 342); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(800, 328); g.lineTo(800, 262); g.lineTo(842, 318); g.closePath(); g.fill();
    [[90, 446, 1.6], [200, 448, 1.2], [1110, 446, 1.7], [1220, 450, 1.3]].forEach(([x, y, s]) => palm(g, x, y, s));
    floor(g, '#e0b47a', '#7a5432', 'wet', R);
  } else if (k === 3) { // MLIMA PASS
    sky(g, ['#0a0a24', '#2a1a4a', '#5a3a7a']);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; g.fillRect(R() * W, R() * 300, 1.6, 1.6); }
    orb(g, 1020, 90, 34, '#f2f0ff', '#b8a8ff');
    peaks(g, 280, 220, '#2a2450', 21, '#dfe6ff'); peaks(g, 360, 150, '#1c1838', 23, '#b8c4ea');
    for (let i = 0; i < 16; i++) pine(g, R() * W, 420 + R() * 24, 0.8 + R() * 0.6, '#0e0c1c');
    floor(g, '#8a8aa8', '#2a2a40', 'snow', R);
  } else if (k === 4) { // JANGWANI
    sky(g, ['#e8823a', '#f2b45a', '#fadf9a']); orb(g, 640, 160, 80, '#fff4d0', '#ffd27a');
    dunes(g, 330, 70, '#d08a40', 31); dunes(g, 380, 60, '#b87030', 33);
    g.fillStyle = '#7a3e1c'; g.beginPath(); g.moveTo(940, HORIZON); g.lineTo(950, 270); g.quadraticCurveTo(1040, 200, 1130, 270); g.lineTo(1140, HORIZON); g.lineTo(1100, HORIZON); g.lineTo(1100, 300); g.quadraticCurveTo(1040, 250, 980, 300); g.lineTo(980, HORIZON); g.closePath(); g.fill();
    dunes(g, 425, 30, '#9a5a24', 35);
    floor(g, '#e0a050', '#8a5020', 'sand', R);
  } else if (k === 5) { // MSITU
    sky(g, ['#06180e', '#123a20', '#2a5a30']);
    for (let i = 0; i < 6; i++) { const x = 120 + i * 220 + R() * 40, gr = g.createLinearGradient(x, 0, x + 140, HORIZON); gr.addColorStop(0, 'rgba(220,255,180,0.14)'); gr.addColorStop(1, 'rgba(220,255,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 50, 0); g.lineTo(x + 190, HORIZON); g.lineTo(x + 90, HORIZON); g.closePath(); g.fill(); }
    [[80, 90], [330, 50], [560, 36], [800, 60], [1060, 44], [1230, 96]].forEach(([x, w], i) => trunk(g, x, w, i % 2 ? '#1a2a1a' : '#22361e', '#0a140a'));
    g.strokeStyle = 'rgba(60,120,50,0.8)'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = R() * W; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 30, 120, x - 10, 160 + R() * 160); g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${30 + R() * 30},${70 + R() * 50},${30 + R() * 20},0.85)`; g.beginPath(); g.ellipse(R() * W, R() * 80, 80 + R() * 80, 30 + R() * 30, 0, 0, TAU); g.fill(); }
    floor(g, '#2e5a24', '#0a1a0a', 'grass', R);
  } else { // KILELE
    sky(g, ['#14161e', '#2a2e3e', '#4a5060']);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${20 + R() * 30},${22 + R() * 30},${30 + R() * 30},0.7)`; g.beginPath(); g.ellipse(R() * W, R() * 160, 160 + R() * 140, 30 + R() * 30, 0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(220,230,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(880, 0); g.lineTo(860, 70); g.lineTo(900, 90); g.lineTo(870, 180); g.lineTo(910, 200); g.lineTo(890, 280); g.stroke();
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(200,210,225,${0.25 + R() * 0.3})`; g.beginPath(); g.ellipse(R() * W, 380 + R() * 50, 90 + R() * 90, 18 + R() * 14, 0, 0, TAU); g.fill(); }
    [[180, 24], [1100, 24]].forEach(([x, w]) => { g.fillStyle = '#3a3440'; g.fillRect(x - w / 2, 150, w, HORIZON - 150); g.fillStyle = '#5a5060'; g.fillRect(x - w / 2 - 10, 140, w + 20, 16); g.fillStyle = '#d4140f'; g.fillRect(x - 3, 180, 6, 60); });
    g.fillStyle = '#2a2430'; g.fillRect(150, 120, 980, 22); g.fillStyle = '#4a4050'; g.fillRect(130, 108, 1020, 14);
    floor(g, '#5a5866', '#1a1820', 'wet', R);
  }
  const v = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,8,14,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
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
