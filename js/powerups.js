// Inkblade: African power-ups that drop onto the stage during a fight.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== power-ups
// One item at a time falls from the sky, sits on the ground for a few seconds, and goes to whichever
// fighter on the field touches it first. Timed ones show an icon and a ring above the fighter.
const POWERUPS = [
  { k: 'baobab', name: 'BAOBAB FRUIT', desc: 'Heals a quarter of your health', col: '#9fd36a' },
  { k: 'cowrie', name: 'COWRIE SHELLS', desc: '+50 energy for your ultimate', col: '#fff0c8' },
  { k: 'shield', name: 'MAASAI SHIELD', desc: 'Take 40% less damage', col: '#ff5a3a', dur: 7 },
  { k: 'drum', name: 'TALKING DRUM', desc: 'Move 25% faster', col: '#e0a050', dur: 7 },
  { k: 'mask', name: 'SPIRIT MASK', desc: 'Hit 30% harder', col: '#ffd34a', dur: 7 },
];
const PU_BY = Object.fromEntries(POWERUPS.map((p) => [p.k, p]));
const PU_LIFE = 9; // seconds an item waits on the ground
function spawnPowerup(B, k, x) {
  const d = k ? PU_BY[k] : pick(POWERUPS);
  B.pu.item = { k: d.k, x: x != null ? x : rand(LEFT + 140, RIGHT - 140), y: 560, vy: 0, t: 0, landed: false };
}
function grantPowerup(B, f, k) {
  const d = PU_BY[k];
  if (k === 'baobab') f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.25);
  else if (k === 'cowrie') f.energy = Math.min(100, f.energy + 50);
  else f.buff = { k, t: d.dur, dur: d.dur };
  const y = GROUND - f.y - 120;
  FX.add({ type: 'ring', x: f.x, y, life: 0.5, size: 20, r1: 150, w: 10, color: d.col });
  FX.add({ type: 'ring', x: f.x, y: GROUND + 4, life: 0.6, size: 20, r1: 140, w: 8, flat: 0.22, color: d.col, layer: 'back' });
  B.pu.pop = { t: 0, f, d }; B.pu.item = null; B.pu.next = rand(11, 16);
  Sound.play('ui');
}
function updatePowerups(B, dt) {
  if (!B.pu) B.pu = { next: rand(6, 9), item: null, pop: null };
  const P = B.pu;
  for (const T of B.teams) for (const f of T.f) if (f.buff) { f.buff.t -= dt; if (f.buff.t <= 0) f.buff = null; }
  if (P.pop) { P.pop.t += dt; if (P.pop.t > 1.5) P.pop = null; }
  if (B.phase !== 'play') return;
  const it = P.item;
  if (!it) { P.next -= dt; if (P.next <= 0) spawnPowerup(B); return; }
  it.t += dt;
  if (!it.landed) {
    it.vy = Math.max(it.vy - 700 * dt, -520); it.y += it.vy * dt;
    if (it.y <= 0) { it.y = 0; it.landed = true; it.t = 0; FX.add({ type: 'ring', x: it.x, y: GROUND + 4, life: 0.4, size: 10, r1: 80, w: 6, flat: 0.22, color: PU_BY[it.k].col, layer: 'back' }); }
  } else if (it.t > PU_LIFE) { P.item = null; P.next = rand(9, 13); return; }
  for (let t = 0; t < 2; t++) {
    const f = B.active(t);
    if (f.onField && f.state !== 'ko' && f.hp > 0 && Math.abs(f.x - it.x) < 56 && Math.abs(f.y - it.y) < 130) { grantPowerup(B, f, it.k); return; }
  }
}
// hooks used by battle.js (damage) and fighter.js (walk speed)
function puDamage(att, def) { let m = 1; if (att && att.buff && att.buff.k === 'mask') m *= 1.3; if (def && def.buff && def.buff.k === 'shield') m *= 0.6; return m; }
function puSpeed(f) { return f.buff && f.buff.k === 'drum' ? 1.25 : 1; }

// --- drawing (procedural icons, centred on x, y, about 2s px tall)
function puIcon(c, k, x, y, s) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
  const ink = (lw = 2.5) => { c.lineWidth = lw * s / 20; c.strokeStyle = INK; c.stroke(); };
  switch (k) {
    case 'baobab':
      c.beginPath(); c.ellipse(0, 2 * s / 20, s * 0.55, s * 0.95, 0.15, 0, TAU); c.fillStyle = '#a08050'; c.fill(); ink(3);
      c.beginPath(); c.ellipse(-s * 0.15, -s * 0.1, s * 0.15, s * 0.5, 0.15, 0, TAU); c.fillStyle = 'rgba(255,240,200,0.35)'; c.fill();
      c.beginPath(); c.moveTo(s * 0.12, -s * 0.9); c.quadraticCurveTo(s * 0.3, -s * 1.3, s * 0.1, -s * 1.5); c.lineWidth = 4 * s / 20; c.strokeStyle = '#4a6a2a'; c.stroke();
      c.beginPath(); c.ellipse(s * 0.45, -s * 1.25, s * 0.3, s * 0.13, -0.5, 0, TAU); c.fillStyle = '#6ab04a'; c.fill(); ink(2);
      break;
    case 'cowrie':
      [[-s * 0.45, s * 0.2, -0.4], [s * 0.45, s * 0.2, 0.4], [0, -s * 0.35, 0]].forEach(([cx, cy, r]) => {
        c.save(); c.translate(cx, cy); c.rotate(r);
        c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.6, 0, 0, TAU); c.fillStyle = '#fff6e0'; c.fill(); ink(2.5);
        c.beginPath(); c.moveTo(0, -s * 0.45); c.lineTo(0, s * 0.45); c.lineWidth = 2.5 * s / 20; c.strokeStyle = '#7a5a3a'; c.stroke();
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-s * 0.08, i * s * 0.16); c.lineTo(s * 0.08, i * s * 0.16); c.stroke(); }
        c.restore();
      });
      break;
    case 'shield':
      c.beginPath(); c.ellipse(0, 0, s * 0.62, s * 1.15, 0, 0, TAU); c.fillStyle = '#c8261c'; c.fill(); ink(3);
      c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.95, 0, 0, TAU); c.fillStyle = '#f4ead8'; c.fill();
      c.beginPath(); c.ellipse(0, 0, s * 0.24, s * 0.95, 0, 0, TAU); c.fillStyle = '#1a1414'; c.fill();
      c.fillStyle = '#c8261c'; c.beginPath(); c.ellipse(0, 0, s * 0.14, s * 0.3, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(0, -s * 1.35); c.lineTo(0, s * 1.35); c.lineWidth = 3 * s / 20; c.strokeStyle = '#7a5230'; c.stroke();
      break;
    case 'drum':
      c.beginPath(); c.moveTo(-s * 0.6, -s * 0.9); c.lineTo(s * 0.6, -s * 0.9); c.lineTo(s * 0.2, 0); c.lineTo(s * 0.6, s * 0.9); c.lineTo(-s * 0.6, s * 0.9); c.lineTo(-s * 0.2, 0); c.closePath();
      c.fillStyle = '#b07a3a'; c.fill(); ink(3);
      c.strokeStyle = '#f4ead8'; c.lineWidth = 1.6 * s / 20;
      for (let i = 0; i < 6; i++) { const xa = -s * 0.5 + i * s * 0.2; c.beginPath(); c.moveTo(xa, -s * 0.85); c.lineTo(-xa * 0.4, s * 0.85); c.stroke(); }
      [-0.9, 0.9].forEach((v) => { c.beginPath(); c.ellipse(0, v * s, s * 0.6, s * 0.14, 0, 0, TAU); c.fillStyle = '#e8d0a0'; c.fill(); ink(2.2); });
      break;
    case 'mask':
      c.beginPath(); c.moveTo(0, -s * 1.2); c.quadraticCurveTo(s * 0.75, -s * 1.0, s * 0.6, 0); c.quadraticCurveTo(s * 0.45, s * 1.0, 0, s * 1.25); c.quadraticCurveTo(-s * 0.45, s * 1.0, -s * 0.6, 0); c.quadraticCurveTo(-s * 0.75, -s * 1.0, 0, -s * 1.2); c.closePath();
      c.fillStyle = '#d9a030'; c.fill(); ink(3);
      c.fillStyle = INK;
      [-1, 1].forEach((sd) => { c.beginPath(); c.ellipse(sd * s * 0.25, -s * 0.2, s * 0.16, s * 0.07, sd * 0.25, 0, TAU); c.fill(); });
      c.beginPath(); c.moveTo(-s * 0.08, -s * 0.05); c.lineTo(0, s * 0.45); c.lineTo(s * 0.08, -s * 0.05); c.stroke();
      c.beginPath(); c.ellipse(0, s * 0.75, s * 0.14, s * 0.07, 0, 0, TAU); c.fill();
      c.strokeStyle = '#f4ead8'; c.lineWidth = 2 * s / 20;
      [-0.55, -0.75].forEach((v) => { c.beginPath(); c.moveTo(-s * 0.4, v * s); c.quadraticCurveTo(0, v * s - s * 0.15, s * 0.4, v * s); c.stroke(); });
      break;
  }
  c.restore();
}
function drawPowerups(c, B) {
  const P = B.pu; if (!P) return;
  const it = P.item;
  if (it) {
    const d = PU_BY[it.k], blink = it.landed && it.t > PU_LIFE - 2.5 && Math.floor(it.t * 8) % 2;
    const bob = it.landed ? Math.sin(B.time * 4) * 5 : 0, x = it.x, y = GROUND - it.y - 34 + bob;
    if (!it.landed) { c.strokeStyle = rgba(d.col, 0.35); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x, y - 110); c.stroke(); }
    if (it.landed) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, GROUND + 3, 26, 6, 0, 0, TAU); c.fill(); }
    if (!blink) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y, 4, x, y, 52); g.addColorStop(0, rgba(d.col, 0.55)); g.addColorStop(1, rgba(d.col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 52, 0, TAU); c.fill(); c.restore();
      puIcon(c, it.k, x, y, 22);
    }
  }
  if (P.pop) {
    const { f, d, t } = P.pop, a = clamp(1.5 - t, 0, 1);
    c.save(); c.globalAlpha = a;
    text(c, d.name, f.x, GROUND - f.y - 250 - t * 30, 22, d.col);
    text(c, d.desc, f.x, GROUND - f.y - 226 - t * 30, 13, '#ffffff');
    c.restore();
  }
}
// small icon and countdown ring over a fighter with a timed power-up
function drawBuff(c, f, t) {
  if (!f.buff || !f.onField) return;
  const d = PU_BY[f.buff.k], x = f.x - f.facing * 46, y = GROUND - f.y - 228 * (f.size || 1);
  c.beginPath(); c.arc(x, y, 20, 0, TAU); c.fillStyle = 'rgba(20,14,10,0.6)'; c.fill();
  c.beginPath(); c.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * (f.buff.t / f.buff.dur)); c.lineWidth = 4; c.strokeStyle = d.col; c.stroke();
  puIcon(c, f.buff.k, x, y, 11);
  if (!Quality.low) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 8); c.strokeStyle = d.col; c.lineWidth = 6; c.beginPath(); c.ellipse(f.x, GROUND + 2, 46, 11, 0, 0, TAU); c.stroke(); c.restore(); }
}
