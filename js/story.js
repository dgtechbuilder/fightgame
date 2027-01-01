// Inkblade: Story mode bosses (one per chapter) and the moving weather over each arena.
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

// ============================================================== weather
// Moving weather over an arena, drawn in world space. vx is the world x of the view's left edge: particles keep their
// place in the world as the camera passes and wrap round at the edges of the view, so a wide level costs no more.
function stageAmbient(c, amb, t, vx) {
  c.save();
  const wrap = (x, span, pad) => vx - pad + (((x - vx) % span) + span) % span;
  const drift = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
  if (amb === 'embers' || amb === 'dust' || amb === 'leaves' || amb === 'snow') {
    if (amb === 'embers') c.globalCompositeOperation = 'lighter';
    drift(amb === 'snow' ? 60 : 34, (i) => {
      const sp = amb === 'dust' ? 160 : amb === 'snow' ? 26 : 22, rise = amb === 'embers' ? -1 : 1;
      const x = wrap(i * 157 + t * sp * (0.6 + (i % 5) * 0.2), W + 100, 50) + Math.sin(t + i) * 14;
      const y = (((i * 97) % H) + rise * t * (amb === 'dust' ? 6 : 34) * (0.5 + (i % 3) * 0.3) + H * 2) % H;
      if (amb === 'embers') { c.fillStyle = `rgba(255,${140 + (i % 4) * 25},60,${0.5 + 0.4 * Math.sin(t * 4 + i)})`; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
      else if (amb === 'dust') { c.strokeStyle = 'rgba(255,225,170,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40, y + 2); c.stroke(); }
      else if (amb === 'snow') { c.fillStyle = 'rgba(245,250,255,0.75)'; c.beginPath(); c.arc(x, y, 1.5 + (i % 3), 0, TAU); c.fill(); }
      else { c.save(); c.translate(x, y); c.rotate(t * 2 + i); c.fillStyle = i % 2 ? 'rgba(120,180,70,0.7)' : 'rgba(200,190,80,0.6)'; c.beginPath(); c.ellipse(0, 0, 6, 3, 0, 0, TAU); c.fill(); c.restore(); }
    });
  }
  if (amb === 'mist' || amb === 'spray') {
    drift(24, (i) => { const y = 445 + ((i * 37) % 150), x = wrap(i * 211 + t * (12 + (i % 5) * 6), W + 160, 80); c.strokeStyle = `rgba(220,240,250,${0.07 + 0.06 * Math.sin(t * 2 + i)})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + (i % 4) * 20, y); c.stroke(); });
    const mx = wrap(t * 22, W * 2, W * 0.5), g = c.createRadialGradient(mx, 400, 20, mx, 400, 460); g.addColorStop(0, 'rgba(235,248,255,0.14)'); g.addColorStop(1, 'rgba(235,248,255,0)'); c.fillStyle = g; c.fillRect(mx - 460, 260, 920, 300);
  }
  if (amb === 'storm') {
    c.strokeStyle = 'rgba(190,205,230,0.35)'; c.lineWidth = 1.5;
    drift(70, (i) => { const x = wrap(i * 83 + t * 160, W + 200, 100), y = (i * 61 + t * 900) % (H + 100) - 50; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 26); c.stroke(); });
    const ph = t % 6.5; if (ph < 0.18) { c.fillStyle = `rgba(220,230,255,${0.35 * (1 - ph / 0.18)})`; c.fillRect(vx - 50, -50, W + 100, H + 100); }
  }
  c.restore();
}
