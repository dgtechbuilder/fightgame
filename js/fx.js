// Inkblade: Particles and hit effects.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== FX
const FX = {
  list: [],
  cap: 600, // particles beyond this are dropped (text, rings and big effects always get in)
  minor: { dot: 1, spark: 1, ink: 1, smoke: 1, petal: 1, bubble: 1, shard: 1, streak: 1 },
  add(p) {
    p.t = 0; if (p.vx === undefined) { p.vx = 0; p.vy = 0; }
    if (this.minor[p.type] && this.list.length >= (Quality.low ? this.cap / 2 : this.cap)) return p;
    this.list.push(p); return p;
  },
  clear() { this.list.length = 0; },
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.t += dt;
      if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
      if (p.follow) { p.x = p.follow.x + (p.ox || 0); }
      if (p.type === 'ink' && !p.splat && p.y >= GROUND + 4 && p.vy > 0) { p.splat = true; p.vx = 0; p.vy = 0; p.g = 0; p.t = Math.max(p.t, p.life * 0.4); }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.g) p.vy += p.g * dt;
      if (p.drag) { const d = Math.pow(p.drag, dt); p.vx *= d; p.vy *= d; }
      if (p.vr) p.rot += p.vr * dt;
    }
  },
};
function emit(el, x, y, n, spd, opt) {
  const E = ELEMENTS[el];
  if (Quality.low) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = rand(spd * 0.3, spd);
    const p = { type: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.7), size: rand(2, 4.5), color: pick([E.main, E.light]), drag: 0.15 };
    switch (E.particle) {
      case 'petal': Object.assign(p, { type: 'petal', size: rand(4, 7), rot: rand(0, TAU), vr: rand(-9, 9), g: 140, drag: 0.25, color: pick(['#ffd36b', '#fff0b8', '#ffb627']), life: rand(0.5, 1) }); break;
      case 'bubble': Object.assign(p, { type: 'bubble', size: rand(3, 7), vy: p.vy - 40 }); break;
      case 'spark': Object.assign(p, { type: 'spark', size: rand(1.5, 3), drag: 0.05, life: rand(0.15, 0.35) }); break;
      case 'smoke': Object.assign(p, { type: 'smoke', size: rand(8, 16), color: pick(['#5a2d9c', '#a46bff', '#2a1640']), life: rand(0.4, 0.8), drag: 0.1 }); break;
      case 'ember': Object.assign(p, { type: 'dot', g: -260, size: rand(2, 4), color: pick(['#ffb13a', '#ff6a2a', '#ffe08a']) }); break;
      case 'shard': Object.assign(p, { type: 'shard', size: rand(3, 6), rot: rand(0, TAU), vr: rand(-10, 10), g: 300 }); break;
    }
    if (opt) Object.assign(p, opt);
    FX.add(p);
  }
}
function spawnFX(x) {
  FX.add({ type: 'swirl', x, y: GROUND + 4, life: 1.2, size: 90, layer: 'back', color: '#5aa0ff' });
  FX.add({ type: 'ring', x, y: GROUND + 4, life: 0.6, size: 20, r1: 150, flat: 0.22, w: 8, color: '#a8d0ff', layer: 'back' });
  for (let i = 0; i < 16; i++) FX.add({ type: 'streak', x: x + rand(-70, 70), y: GROUND + rand(-4, 10), life: rand(0.5, 1.1), size: rand(2, 5), h: rand(140, 300), color: pick(['#6fb0ff', '#a8d0ff', '#3f7dff', '#ffffff']) });
  for (let i = 0; i < 14; i++) FX.add({ type: 'dot', x: x + rand(-60, 60), y: GROUND - rand(0, 20), vx: rand(-40, 40), vy: rand(-260, -80), life: rand(0.5, 1), size: rand(2, 4), color: '#bfe0ff', drag: 0.4 });
}
function dust(x, n = 6) { for (let i = 0; i < n; i++) FX.add({ type: 'smoke', x: x + rand(-20, 20), y: GROUND - 4, vx: rand(-120, 120), vy: rand(-60, -10), life: rand(0.3, 0.6), size: rand(6, 12), color: '#9fb3bd', drag: 0.05 }); }
function drawFX(c, layer) {
  for (const p of FX.list) {
    if ((p.layer || 'front') !== layer) continue;
    const k = p.t / p.life, a = 1 - k;
    switch (p.type) {
      case 'dot': c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (1 - k * 0.5), 0, TAU); c.fill(); break;
      case 'spark': c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.strokeStyle = p.color; c.lineWidth = p.size; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); c.stroke(); break;
      case 'petal': c.globalAlpha = a; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.color; c.beginPath(); c.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, TAU); c.fill(); c.restore(); break;
      case 'bubble': c.globalAlpha = a; c.strokeStyle = p.color; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.stroke(); break;
      case 'smoke': c.globalAlpha = a * 0.45; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + k), 0, TAU); c.fill(); break;
      case 'shard': c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.color; c.beginPath(); c.moveTo(0, -p.size); c.lineTo(p.size * 0.4, 0); c.lineTo(0, p.size); c.lineTo(-p.size * 0.4, 0); c.closePath(); c.fill(); c.restore(); break;
      case 'ring': {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.strokeStyle = p.color; c.lineWidth = Math.max(0.5, p.w * a);
        const r = lerp(p.size, p.r1, easeOut(k)); c.beginPath(); c.ellipse(p.x, p.y, r, r * (p.flat || 1), 0, 0, TAU); c.stroke(); break;
      }
      case 'arc': {
        const prog = clamp(k * 3.5, 0, 1), span = p.span * easeOut(prog);
        c.save(); c.translate(p.x, p.y); c.scale(p.facing, 1); c.globalCompositeOperation = 'lighter';
        const n = 16, pts = [];
        for (let i = 0; i <= n; i++) { const u = i / n, ang = p.a0 + span * u; pts.push([Math.cos(ang), Math.sin(ang), Math.sin(Math.PI * u)]); }
        const shape = (w) => { c.beginPath(); pts.forEach(([cx, cy], i) => (i ? c.lineTo(cx * p.r, cy * p.r) : c.moveTo(cx * p.r, cy * p.r))); for (let i = n; i >= 0; i--) { const [cx, cy, s] = pts[i]; const rr = p.r - w * s; c.lineTo(cx * rr, cy * rr); } c.closePath(); };
        c.globalAlpha = a * 0.75; shape(p.w); c.fillStyle = p.color; c.fill();
        c.globalAlpha = a; shape(p.w * 0.35); c.fillStyle = '#ffffff'; c.fill();
        c.restore(); break;
      }
      case 'text': {
        const s = 1 + (k < 0.15 ? (0.15 - k) * (p.pop || 4) : 0);
        c.globalAlpha = clamp(a * 1.5, 0, 1); c.save(); c.translate(p.x, p.y - k * (p.rise ?? 40)); c.rotate(p.rot || 0); c.scale(s, s);
        c.font = `${p.size}px ${p.font || FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = p.lw || 5; c.strokeStyle = INK; c.strokeText(p.text, 0, 0); c.fillStyle = p.color; c.fillText(p.text, 0, 0); c.restore(); break;
      }
      case 'impact': { // anime impact burst: radial speed lines
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.save(); c.translate(p.x, p.y);
        const grow = easeOut(Math.min(1, k * 2.2));
        for (const [ang, len, w] of p.rays) {
          const r0 = p.size * (0.25 + grow * 0.6), r1 = r0 + len * (0.4 + grow * 0.6), ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa * w * a, ny = ca * w * a;
          c.fillStyle = p.color; c.beginPath(); c.moveTo(ca * r0 + nx, sa * r0 + ny); c.lineTo(ca * r1, sa * r1); c.lineTo(ca * r0 - nx, sa * r0 - ny); c.closePath(); c.fill();
        }
        c.restore(); break;
      }
      case 'slash': { // thin lens-shaped flash across the target
        c.globalCompositeOperation = 'lighter'; c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        const L2 = p.size * (0.6 + easeOut(Math.min(1, k * 4)) * 0.4), w = p.w * Math.sin(Math.PI * Math.min(1, k * 1.4 + 0.15));
        const lens = (ww) => { c.beginPath(); c.moveTo(-L2, 0); c.quadraticCurveTo(0, -ww, L2, 0); c.quadraticCurveTo(0, ww, -L2, 0); c.closePath(); };
        c.globalAlpha = a * 0.8; lens(w * 2.2); c.fillStyle = p.color; c.fill();
        c.globalAlpha = a; lens(w * 0.8); c.fillStyle = '#ffffff'; c.fill();
        c.restore(); break;
      }
      case 'flare': {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1;
        const r = p.size * (0.6 + easeOut(k) * 0.6), g = c.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
        g.addColorStop(0, rgba('#ffffff', 0.9 * a)); g.addColorStop(0.25, rgba(p.color, 0.6 * a)); g.addColorStop(1, rgba(p.color, 0));
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); break;
      }
      case 'ink': { // ink droplets that splat on the floor
        c.globalAlpha = p.splat ? a : 1; c.fillStyle = p.color;
        if (p.splat) { c.beginPath(); c.ellipse(p.x, GROUND + 4, p.size * 1.9, p.size * 0.45, 0, 0, TAU); c.fill(); }
        else { const sp = Math.hypot(p.vx, p.vy) || 1, st = Math.min(3, sp / 250); c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx)); c.beginPath(); c.ellipse(0, 0, p.size * (1 + st * 0.5), p.size, 0, 0, TAU); c.fill(); c.restore(); }
        break;
      }
      case 'streak': {
        c.globalCompositeOperation = 'lighter'; const h = p.h * easeOut(Math.min(1, k * 1.6));
        const g = c.createLinearGradient(p.x, p.y, p.x, p.y - h); g.addColorStop(0, rgba(p.color, a)); g.addColorStop(1, rgba(p.color, 0));
        c.strokeStyle = g; c.lineWidth = p.size; c.lineCap = 'round'; c.globalAlpha = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - h); c.stroke(); break;
      }
      case 'swirl': {
        c.globalCompositeOperation = 'lighter'; c.save(); c.translate(p.x, p.y); c.scale(1, 0.24);
        const fadeIn = Math.min(1, k * 5), alpha = fadeIn * a;
        const g = c.createRadialGradient(0, 0, 4, 0, 0, p.size); g.addColorStop(0, rgba('#cfe6ff', 0.8 * alpha)); g.addColorStop(0.5, rgba(p.color, 0.45 * alpha)); g.addColorStop(1, rgba(p.color, 0));
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.size, 0, TAU); c.fill();
        c.strokeStyle = rgba('#e6f2ff', 0.8 * alpha); c.lineWidth = 3;
        for (let i = 0; i < 4; i++) { const r0 = p.size * (0.3 + i * 0.18), st = p.t * (6 - i) + i * 1.7; c.beginPath(); c.arc(0, 0, r0, st, st + 2.2); c.stroke(); }
        c.restore(); break;
      }
      case 'bolt': {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.lineJoin = 'round';
        const draw = () => { c.beginPath(); p.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
        c.strokeStyle = p.color; c.lineWidth = 12 * a + 2; draw(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; draw(); break;
      }
      case 'pillar': {
        c.globalCompositeOperation = 'lighter';
        const w = p.size * (k < 0.15 ? k / 0.15 : 1) * (1 - k * 0.6), h = p.h || 600;
        const g = c.createLinearGradient(p.x - w, 0, p.x + w, 0);
        g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(0.35, rgba(p.color, 0.7 * a)); g.addColorStop(0.5, rgba('#ffffff', 0.95 * a)); g.addColorStop(0.65, rgba(p.color, 0.7 * a)); g.addColorStop(1, rgba(p.color, 0));
        c.globalAlpha = 1; c.fillStyle = g; c.fillRect(p.x - w, p.y - h, w * 2, h); break;
      }
      case 'star': {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0);
        const r = p.size * (0.5 + easeOut(Math.min(1, k * 2)) * 0.8); c.fillStyle = p.color; c.beginPath();
        for (let i = 0; i < 16; i++) { const ang = (i / 16) * TAU, rr = i % 2 ? r * 0.22 : r * (i % 4 ? 0.7 : 1); c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
        c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fill(); c.restore(); break;
      }
      case 'ghost': { // dash afterimage; image-sprite fighters have no rig colours, so draw their picture instead
        c.globalCompositeOperation = 'lighter'; const o = { alpha: 0.38 * a, noFlash: true };
        if (hasPuppet(p.f.def)) { drawPuppetGhost(c, p, 0.38 * a); break; }
        if (p.f.def && p.f.def.sprite) drawSprite(c, p.f, p.sk, p.pose, o); else drawBody(c, p.f, p.sk, o); break;
      }
      case 'tele': {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, k * 4) * (0.5 + 0.5 * Math.sin(p.t * 30));
        c.strokeStyle = p.color; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, p.y, 55, 12, 0, 0, TAU); c.stroke();
        c.fillStyle = rgba(p.color, 0.25); c.fill(); break;
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
}
