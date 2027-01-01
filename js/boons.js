// Inkblade: Story boons, boss wind-ups and close finishes.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== boons: pick one of three after each story win
// They last until the chapter ends. Each changes how a fight plays, and most of them set each other off:
// anything that hits (an echo, a bolt, a skill) also burns if you hold Ember Ink.
const BOONS = [
  { id: 'ember', name: 'EMBER INK', tag: 'FIRE', color: '#ff6a2a', text: 'Your hits burn for 3 seconds.', with: ['echo', 'bolt', 'rain'] },
  { id: 'echo', name: 'TALKING DRUM', tag: 'RHYTHM', color: '#ffb627', text: 'Every 4th hit of a combo strikes twice.', with: ['ember', 'cheetah'] },
  { id: 'bolt', name: "SANGO'S CALL", tag: 'STORM', color: '#ffd23a', text: 'Combo finishers call down lightning. It hurts burning foes twice as much.', with: ['ember'] },
  { id: 'cheetah', name: 'CHEETAH STEP', tag: 'SPEED', color: '#5fd69a', text: 'Dash more often. The first hit after a dash does 60% more.', with: ['echo', 'tag'] },
  { id: 'rain', name: 'RAINMAKER', tag: 'STORM', color: '#3fb6ff', text: 'Skills come back 30% sooner.', with: ['ember', 'breath'] },
  { id: 'breath', name: 'LONG BREATH', tag: 'SPIRIT', color: '#c79bff', text: 'Energy builds 40% faster.', with: ['parry'] },
  { id: 'parry', name: 'ELDER SHIELD', tag: 'GUARD', color: '#cfe8ff', text: 'A parry heals you and gives 25 energy. Blocking costs no health.', with: ['breath'] },
  { id: 'tag', name: 'ONE PEOPLE', tag: 'SPIRIT', color: '#ff7ad9', text: 'Tag in twice as often. A fresh fighter hits 40% harder for 4 seconds.', with: ['cheetah', 'last'] },
  { id: 'last', name: 'LAST STAND', tag: 'GUARD', color: '#ff5a3a', text: 'Below a third of your health you hit 35% harder.', with: ['tag'] },
];
const boonOf = (id) => BOONS.find((b) => b.id === id);
const Boons = {
  has(B, id) { return !!(B.boons && B.boons.includes(id)); },
  // a new chapter starts fresh; inside a chapter you hold at most one boon per fight already won
  begin(B, st) {
    B.boons = null; B.boonOffer = null;
    if (!st) return;
    let r = Save.data.run;
    if (!r || r.ch !== st.ch || !Array.isArray(r.b) || (st.lv === 0 && r.b.length)) r = Save.data.run = { ch: st.ch, b: [] };
    B.boons = r.b;
    if (r.b.length < st.lv) {
      const left = shuffle(BOONS.filter((b) => !r.b.includes(b.id))), out = [];
      const mate = left.find((b) => b.with.some((w) => r.b.includes(w)));   // one that works with what you hold, if there is one
      if (mate) out.push(mate);
      for (const b of left) if (out.length < 3 && !out.includes(b) && !out.some((o) => o.tag === b.tag)) out.push(b);
      B.boonOffer = shuffle(out);
    }
    // the enemy answers each boon with a little more health, so a chapter still builds to its boss
    const f = B.teams[1].f[0]; f.maxHp = f.hp = f.hpShow = Math.round(f.maxHp * (1 + 0.07 * (r.b.length + (B.boonOffer ? 1 : 0))));
    this.fit(B);
  },
  fit(B) {
    for (const f of B.teams[0].f) {
      f.breathK = f.breathK || f.breath; f.breath = f.breathK * (this.has(B, 'breath') ? 1.4 : 1);
      f.cdMax = f.def.skills.map((s) => SKILLS[s[0]].cd * (this.has(B, 'rain') ? 0.7 : 1));
    }
  },
  take(B, id) {
    if (!B.boonOffer) return;
    B.boonOffer = null; Save.data.run.b.push(id); B.boons = Save.data.run.b; Save.store(); this.fit(B); B.pt = 0; Sound.play('win');
  },
  // ---------- in Battle.applyHit ----------
  damage(B, att, def, h) {
    if (att.team !== 0 || !B.boons) return 1;
    let m = 1;
    if (this.has(B, 'cheetah') && att.stepT > 0 && !h.proj && !h.boon) { m *= 1.6; att.stepT = 0; }
    if (this.has(B, 'tag') && att.freshT > 0) m *= 1.4;
    if (this.has(B, 'last') && att.hp < att.maxHp / 3) m *= 1.35;
    if (h.boon === 'bolt' && def.burnT > 0) m *= 2;
    return m;
  },
  onHit(B, att, def, dmg, h) {
    if (att.team !== 0 || !B.boons) return;
    if (this.has(B, 'ember')) { def.burnT = 3; def.burnBy = att; }
    if (h.boon) return;   // a boon's own hit can burn, but never starts another boon hit
    B.boonN = (B.combo.t > 0 ? B.boonN || 0 : 0) + 1;
    if (this.has(B, 'echo') && B.boonN % 4 === 0) B.boonQ.push({ t: 0.09, att, h: { dmg: h.dmg * 0.8, kb: h.kb * 0.3, stun: h.stun || 0.3, hy: h.hy, airPop: 300, boon: 'echo', dir: h.dir || att.facing } });
    if (this.has(B, 'bolt') && h.fin) B.boonQ.push({ t: 0.16, att, h: { dmg: 26, kb: 40, stun: 0.45, airPop: 320, aoe: true, boon: 'bolt' } });
  },
  onParry(B, def) {
    if (def.team !== 0 || !this.has(B, 'parry')) return;
    def.hp = Math.min(def.maxHp, def.hp + def.maxHp * 0.05); def.energy = Math.min(100, def.energy + 25);
    FX.add({ type: 'text', x: def.x, y: GROUND - def.y - 250, text: '+HEALTH', size: 26, color: '#7dff9a', life: 0.8 });
  },
  tick(B, dt) {
    if (!B.boons) return;
    for (const f of B.teams[0].f) { if (f.stepT > 0) f.stepT -= dt; if (f.freshT > 0) f.freshT -= dt; }
    const e = B.active(1);
    if (e.burnT > 0) {
      e.burnT -= dt;
      if (e.onField && e.state !== 'ko') { e.hp = Math.max(1, e.hp - 11 * dt); if (Math.random() < 0.5) emit('fire', e.x + rand(-26, 26), GROUND - e.y - rand(40, 190), 1, 60, { life: 0.4 }); }
    }
    for (let i = B.boonQ.length - 1; i >= 0; i--) {
      const q = B.boonQ[i]; q.t -= dt; if (q.t > 0) continue;
      B.boonQ.splice(i, 1);
      if (!e.onField || e.state === 'ko' || e.hp <= 0) continue;
      if (q.h.boon === 'bolt') { B.bolt(e.x, '#ffd23a'); Sound.play('zap'); }
      if (B.applyHit(q.att, e, q.h)) FX.add({ type: 'text', x: e.x + rand(-20, 20), y: GROUND - e.y - 230, text: q.h.boon === 'bolt' ? 'LIGHTNING' : 'ECHO', size: 22, color: boonOf(q.h.boon).color, life: 0.6 });
    }
  },
};

// ---------- the choice, drawn in place of the story card ----------
function drawBoonPick(c, B) {
  const k = easeOut(clamp(B.pt / 0.3, 0, 1));
  c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(6,8,14,0.78)'; c.fillRect(0, 0, W, H);
  fbegin(c);
  stonePanel(c, 70, 26, 734, 350);
  label(c, 'CHOOSE A BOON', 437, 50, 20, { font: OJ, ls: 3, color: '#ffd36b' });
  label(c, 'It stays with you until this chapter ends', 437, 71, 10, { weight: 500, color: 'rgba(255,255,255,0.8)' });
  B.boonOffer.forEach((b, i) => {
    const x = 94 + i * 234, y = 88, w = 218, h = 238;
    creamBox(c, x, y, w, h);
    c.beginPath(); c.arc(x + w / 2, y + 48, 31, 0, TAU); c.fillStyle = b.color; c.fill(); c.lineWidth = 4; c.strokeStyle = '#1a1208'; c.stroke();
    boonMark(c, b.id, x + w / 2, y + 48);
    label(c, b.name, x + w / 2, y + 98, 16, { font: OJ, ls: 1, color: '#1a1208', shadow: false });
    label(c, b.tag, x + w / 2, y + 116, 9, { color: '#9a1a0a', shadow: false, weight: 700 });
    wrapText(c, b.text, x + w / 2, y + 138, w - 28, 15, 11, { align: 'center', color: '#1a1208', shadow: false });
    const mates = b.with.filter((id) => B.boons.includes(id)).map((id) => boonOf(id).name);
    if (mates.length) wrapText(c, 'Works with ' + mates.join(' and '), x + w / 2, y + h - 30, w - 24, 12, 9, { align: 'center', color: '#1b6b2f', shadow: false, weight: 700 });
    fhit(x, y, w, h, () => Boons.take(B, b.id));
  });
  if (B.boons.length) label(c, 'You hold: ' + B.boons.map((id) => boonOf(id).name).join('  ·  '), 437, 344, 9, { weight: 600, color: '#ffe9b0' });
  if (!isTouch && !Pad.active) label(c, 'Click one, or press 1, 2 or 3', 437, 360, 9, { weight: 500, color: 'rgba(255,255,255,0.65)' });
  fend(c); c.restore();
}
// simple ink marks, drawn so they work without emoji fonts
function boonMark(c, id, x, y) {
  c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = '#1a1208'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  const L = (...p) => p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
  switch (id) {
    case 'ember': c.moveTo(0, -18); c.quadraticCurveTo(15, -2, 10, 9); c.quadraticCurveTo(0, 20, -10, 9); c.quadraticCurveTo(-13, 0, -5, -5); c.quadraticCurveTo(-3, -10, 0, -18); c.fill(); break;
    case 'echo': L([-12, -14], [12, -14], [4, 0], [12, 14], [-12, 14], [-4, 0], [-12, -14]); c.stroke(); break;
    case 'bolt': L([4, -18], [-8, 2], [1, 2], [-4, 18], [10, -4], [1, -4], [4, -18]); c.fill(); break;
    case 'cheetah': L([-14, -10], [-2, 0], [-14, 10]); L([0, -10], [12, 0], [0, 10]); c.stroke(); break;
    case 'rain': for (const d of [-10, 0, 10]) L([d + 3, -12], [d - 3, 12]); c.stroke(); break;
    case 'breath': for (const r of [5, 11, 17]) { c.moveTo(r, 0); c.arc(0, 0, r, 0, Math.PI * 1.4); } c.stroke(); break;
    case 'parry': L([-13, -13], [0, -17], [13, -13], [10, 6], [0, 17], [-10, 6], [-13, -13]); c.stroke(); break;
    case 'tag': c.arc(-7, 0, 9, 0, TAU); c.moveTo(16, 0); c.arc(7, 0, 9, 0, TAU); c.stroke(); break;
    default: L([0, -17], [0, 17]); L([-11, -6], [0, -17], [11, -6]); c.stroke();
  }
  c.restore();
}
// what you hold, small, under your health during a story fight
function drawBoonRow(c, B) {
  if (!B.boons || !B.boons.length || B.phase === 'story' || B.phase === 'end') return;
  B.boons.forEach((id, i) => {
    const x = 34 + i * 34, y = 150;
    c.save(); c.globalAlpha = 0.92; c.beginPath(); c.arc(x, y, 14, 0, TAU); c.fillStyle = boonOf(id).color; c.fill(); c.lineWidth = 3; c.strokeStyle = '#14100a'; c.stroke();
    c.translate(x, y); c.scale(0.5, 0.5); boonMark(c, id, 0, 0); c.restore();
  });
}
window.addEventListener('keydown', (e) => {
  const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
  if (i >= 0 && Game.scene === 'battle' && Battle.boonOffer && !Battle.paused && Battle.boonOffer[i]) Boons.take(Battle, Battle.boonOffer[i].id);
});

// ============================================================== boss wind-ups
// A boss shows each skill before it comes out: its own mark, sound and length. Hitting the boss during it stops the skill.
const TELL = { rush: [0.42, '>>', '#ff5a3a'], wave: [0.45, 'O', '#ffd23a'], rise: [0.38, '^', '#7dff9a'], burst: [0.62, 'X', '#ff7ad9'], rain: [0.55, '!!', '#4fd2ff'] };
function bossTell(f, i) {
  if (!f.boss || f.tellGo) return false;
  const type = f.def.skills[i][0], [t, mark, color] = TELL[type] || TELL.wave;
  f.tell = { i, t, dur: t, mark, color }; f.state = 'tell'; f.t = 0; f.vx = 0; f.action = null;
  Sound.play('tick', { n: { rush: 9, rise: 12, wave: 5, rain: 3, burst: 1 }[type] || 4 });
  return true;
}
function bossTellTick(f, dt, B) {   // called at the start of Fighter.update
  if (!f.tell) return;
  if (f.state !== 'tell') {   // stopped by a hit
    f.cd[f.tell.i] = f.cdMax[f.tell.i] * 0.5; f.tell = null;
    FX.add({ type: 'text', x: f.x, y: GROUND - f.y - 260 * (f.size || 1), text: 'STOPPED!', size: 38, font: BRUSH, lw: 7, pop: 8, rise: 20, color: '#ffffff', life: 0.7 });
    return;
  }
  f.tell.t -= dt; f.vx = 0;
  if (f.tell.t <= 0) { const i = f.tell.i; f.tell = null; f.state = 'idle'; f.tellGo = true; f.startSkill(i, B); f.tellGo = false; }
}
function drawTell(c, f) {
  if (!f.tell || !f.onField) return;
  const T = f.tell, k = 1 - T.t / T.dur, s = f.size || 1, x = Battle.inView(f.x + f.facing * 78 * s, 60), y = GROUND - f.y - 214 * s;   // beside the head, clear of the clock
  c.save(); c.lineWidth = 6; c.strokeStyle = '#14100a'; c.fillStyle = T.color;
  c.beginPath(); c.arc(x, y, 25, 0, TAU); c.fill(); c.stroke();
  c.lineWidth = 6; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 33, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke();
  text(c, T.mark, x, y + 2, 27, '#14100a', { stroke: false });
  c.restore();
}

// ============================================================== close finishes
function drawCloseBar(c, B) {
  const r = B.result; if (r.win || r.draw || B.training) return false;
  const T = B.teams[1].f, left = T.reduce((a, f) => a + Math.max(0, f.hp), 0) / T.reduce((a, f) => a + f.maxHp, 0);
  const who = B.campN >= 0 ? T[0].def.name : 'Their team', pc = Math.max(1, Math.ceil(left * 100));
  Feel.bar(c, { x: W / 2 - 230, y: 312, w: 460, h: 16, value: 1 - left, color: '#ff8a3a', label: `${who} had ${pc}% health left`, size: 20, font: 'Poppins, sans-serif' });
  return true;
}
