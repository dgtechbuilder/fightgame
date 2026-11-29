// Inkblade: Stage backgrounds and shared UI drawing helpers.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== backgrounds
const BG = {};
function makeForest() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const R = mulberry32(1234);
  let gr = g.createLinearGradient(0, 0, 0, 440); gr.addColorStop(0, '#2b3e54'); gr.addColorStop(0.6, '#56727f'); gr.addColorStop(1, '#6e8a90');
  g.fillStyle = gr; g.fillRect(0, 0, W, 440);
  const mg = g.createRadialGradient(990, 80, 10, 990, 80, 280); mg.addColorStop(0, 'rgba(230,240,255,0.38)'); mg.addColorStop(1, 'rgba(230,240,255,0)'); g.fillStyle = mg; g.fillRect(0, 0, W, 440);
  g.fillStyle = 'rgba(240,248,255,0.85)'; g.beginPath(); g.arc(990, 80, 26, 0, TAU); g.fill();
  const cluster = (cx, cy, rx, ry, n, cols, outline) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.sqrt(R()); pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d + (Math.sin(a) > 0 ? ry * 0.6 : 0), 12 + R() * 26]); }
    if (outline) pts.forEach((p) => { g.beginPath(); g.arc(p[0], p[1], p[2] + 3, 0, TAU); g.fillStyle = outline; g.fill(); });
    pts.forEach((p) => { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fillStyle = cols[(R() * cols.length) | 0]; g.fill(); });
    for (let i = 0; i < 40; i++) { const a = R() * TAU, d = Math.sqrt(R()); g.fillStyle = 'rgba(160,190,185,0.16)'; g.beginPath(); g.arc(cx + Math.cos(a) * rx * d * 0.9, cy - ry * 0.3 + Math.sin(a) * ry * 0.6 * d, 3 + R() * 6, 0, TAU); g.fill(); }
  };
  for (let x = -40; x < W + 60; x += 70) cluster(x, 350 + R() * 20, 70, 40, 18, ['#56737a', '#5e7c80', '#4f6b72'], null);
  [[120, 250, 170, 120], [430, 275, 180, 105], [860, 255, 190, 115], [1170, 262, 170, 120], [650, 190, 150, 80]].forEach(([cx, cy, rx, ry]) => cluster(cx, cy, rx, ry, 70, ['#3f5d60', '#4a6a6a', '#557673', '#3a5558'], '#1f2c33'));
  // central trunk
  g.beginPath(); g.moveTo(598, 0); g.bezierCurveTo(585, 150, 625, 260, 592, 440); g.lineTo(680, 440); g.bezierCurveTo(660, 300, 690, 140, 662, 0); g.closePath();
  const tg = g.createLinearGradient(590, 0, 680, 0); tg.addColorStop(0, '#2e3a5a'); tg.addColorStop(0.5, '#43537a'); tg.addColorStop(1, '#2a3452');
  g.fillStyle = tg; g.fill(); g.lineWidth = 4; g.strokeStyle = '#141a2a'; g.stroke();
  g.strokeStyle = 'rgba(20,26,42,0.6)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const y = R() * 420; g.beginPath(); g.moveTo(605 + R() * 20, y); g.quadraticCurveTo(630, y + 20, 640 + R() * 25, y + 40 + R() * 30); g.stroke(); }
  // poles
  [[200, 12], [1100, 12]].forEach(([x, w]) => {
    g.fillStyle = '#7d8a95'; g.fillRect(x - w / 2, 0, w, 470); g.fillStyle = '#5b6672'; g.fillRect(x + w / 2 - 4, 0, 4, 470);
    g.strokeStyle = '#2a323a'; g.lineWidth = 2.5; g.strokeRect(x - w / 2, -4, w, 474);
  });
  // near bushes in front of trunk base
  for (let x = -40; x < W + 60; x += 55) cluster(x, 410 + R() * 12, 55, 22, 12, ['#34504f', '#3c5a57', '#2f4847'], '#1c2a2d');
  // water
  const wg = g.createLinearGradient(0, 432, 0, H); wg.addColorStop(0, '#5b7682'); wg.addColorStop(0.25, '#3e5866'); wg.addColorStop(1, '#1f2d37');
  g.fillStyle = wg; g.fillRect(0, 432, W, H - 432);
  g.save(); g.globalAlpha = 0.3; g.translate(0, 864); g.scale(1, -1); g.drawImage(c, 0, 280, W, 152, 0, 280, W, 152); g.restore();
  const ov = g.createLinearGradient(0, 432, 0, H); ov.addColorStop(0, 'rgba(60,90,105,0.2)'); ov.addColorStop(1, 'rgba(15,25,32,0.75)'); g.fillStyle = ov; g.fillRect(0, 432, W, H - 432);
  for (let i = 0; i < 260; i++) { const y = 436 + Math.pow(R(), 1.4) * 164, x = R() * W, w = 10 + R() * 60 * (1 + (y - 436) / 120); g.strokeStyle = `rgba(200,225,235,${0.04 + R() * 0.12})`; g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  g.fillStyle = 'rgba(210,230,240,0.25)'; g.fillRect(0, 432, W, 2);
  const vg = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 820); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,10,20,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  return c;
}
function makeDojo() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const R = mulberry32(77);
  const rg = g.createRadialGradient(700, 250, 40, 640, 300, 760); rg.addColorStop(0, '#ffd27a'); rg.addColorStop(0.35, '#e09a34'); rg.addColorStop(0.75, '#9a5414'); rg.addColorStop(1, '#3a1a06');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // back lattice (right)
  g.save(); g.globalAlpha = 0.9;
  for (let x = 720; x < W; x += 64) for (let y = 40; y < 420; y += 54) {
    g.fillStyle = `rgba(255,${200 + R() * 40 | 0},120,${0.12 + R() * 0.12})`; g.fillRect(x + 6, y + 6, 52, 42);
    g.strokeStyle = '#6b3a10'; g.lineWidth = 6; g.strokeRect(x, y, 64, 54);
  }
  g.restore();
  // staircase (left)
  for (let i = 0; i < 16; i++) {
    const x = -20 + i * 32, y = 430 - i * 30;
    g.fillStyle = i % 2 ? '#7a3f0f' : '#8a4a14'; g.fillRect(x, y, 140, 16); g.fillStyle = '#b8701c'; g.fillRect(x, y, 140, 4);
    g.strokeStyle = '#3a1a06'; g.lineWidth = 2; g.strokeRect(x, y, 140, 16);
  }
  g.strokeStyle = '#4a240a'; g.lineWidth = 10; g.beginPath(); g.moveTo(-10, 380); g.lineTo(520, -40); g.stroke();
  // pillars and beams
  [[330, 36], [1010, 42]].forEach(([x, w]) => {
    const pg = g.createLinearGradient(x, 0, x + w, 0); pg.addColorStop(0, '#3e1f08'); pg.addColorStop(0.5, '#7a4216'); pg.addColorStop(1, '#3a1c06');
    g.fillStyle = pg; g.fillRect(x, 0, w, 440); g.strokeStyle = '#26120a'; g.lineWidth = 3; g.strokeRect(x, -5, w, 445);
  });
  g.fillStyle = '#4a240a'; g.fillRect(0, 0, W, 26); g.fillStyle = '#6b3a10'; g.fillRect(0, 26, W, 8);
  // floor
  const fg = g.createLinearGradient(0, 430, 0, H); fg.addColorStop(0, '#9a5a1c'); fg.addColorStop(1, '#3e1e08');
  g.fillStyle = fg; g.fillRect(0, 430, W, H - 430);
  g.strokeStyle = 'rgba(40,18,4,0.55)'; g.lineWidth = 2;
  for (let i = -24; i <= 24; i++) { g.beginPath(); g.moveTo(640 + i * 16, 430); g.lineTo(640 + i * 120, H); g.stroke(); }
  for (let y = 440, s = 8; y < H; y += s, s *= 1.35) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = '#2a1204'; g.fillRect(0, 428, W, 4);
  const vg = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 800); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,6,0,0.7)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  return c;
}

// ============================================================== shared UI drawing
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function text(c, s, x, y, size, color, o = {}) {
  c.font = `${size}px ${o.font || FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if (o.stroke !== false) { c.lineJoin = 'round'; c.lineWidth = o.lw || Math.max(3, size * 0.16); c.strokeStyle = o.strokeColor || INK; c.strokeText(s, x, y); }
  c.fillStyle = color; c.fillText(s, x, y);
}
function inkSplash(c, x, y, rx, ry, seed, color = INK) {
  const R = mulberry32(seed); c.beginPath();
  const n = 46;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU; let k = 0.82 + R() * 0.25; if (R() < 0.18) k += R() * 0.45;
    const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = color; c.fill();
  for (let i = 0; i < 14; i++) { const a = R() * TAU, d = 1.05 + R() * 0.5; c.beginPath(); c.arc(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 2 + R() * 9, 0, TAU); c.fill(); }
}
function brushBand(c, x, y, w, h, color, seed) {
  const R = mulberry32(seed), n = 26; c.beginPath(); c.moveTo(x, y + h * 0.55);
  for (let i = 0; i <= n; i++) c.lineTo(x + (w * i) / n, y + R() * h * 0.2 + (i === 0 || i === n ? h * 0.25 : 0));
  for (let i = n; i >= 0; i--) c.lineTo(x + (w * i) / n + (R() - 0.5) * 8, y + h - R() * h * 0.22);
  c.closePath(); c.fillStyle = color; c.fill();
  c.strokeStyle = rgba('#000000', 0.25); c.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { const yy = y + h * (0.2 + R() * 0.6); c.beginPath(); c.moveTo(x + R() * w * 0.2, yy); c.lineTo(x + w * (0.6 + R() * 0.4), yy + (R() - 0.5) * 4); c.stroke(); }
}
function shieldIcon(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.9, y - r * 0.75, x + r * 0.85, y - r * 0.55);
  c.quadraticCurveTo(x + r * 0.85, y + r * 0.45, x, y + r); c.quadraticCurveTo(x - r * 0.85, y + r * 0.45, x - r * 0.85, y - r * 0.55);
  c.quadraticCurveTo(x - r * 0.9, y - r * 0.75, x, y - r); c.closePath();
  c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(x, y - r * 0.7); c.lineTo(x, y + r * 0.7); c.lineWidth = 2; c.stroke();
}
function stickIcon(c, x, y, s, mode, col = INK) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 5;
  c.beginPath(); c.arc(mode === 'run' ? 4 : 0, -15, 6, 0, TAU); c.fill();
  c.beginPath();
  if (mode === 'run') { c.moveTo(2, -8); c.lineTo(-3, 6); c.lineTo(5, 13); c.lineTo(2, 20); c.moveTo(-3, 6); c.lineTo(-12, 14); c.moveTo(1, -5); c.lineTo(11, 0); c.lineTo(15, -6); c.moveTo(1, -5); c.lineTo(-9, -2); c.lineTo(-13, -9); }
  else { c.moveTo(0, -8); c.lineTo(0, 6); c.lineTo(9, 20); c.moveTo(0, 6); c.lineTo(-9, 20); c.moveTo(0, -5); c.lineTo(10, -8); c.lineTo(12, -18); c.moveTo(0, -5); c.lineTo(-10, -8); c.lineTo(-12, -18); }
  c.stroke(); c.restore();
}
function fistIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 3; c.strokeStyle = '#3a3f48'; c.fillStyle = '#e9ecef';
  rrect(c, -20, -6, 36, 30, 8); c.fill(); c.stroke();
  for (let i = 0; i < 4; i++) { rrect(c, -22 + i * 9.5, -22, 10, 22, 5); c.fill(); c.stroke(); }
  rrect(c, -26, -2, 22, 11, 5); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(16, 4); c.lineTo(24, 14); c.lineTo(16, 26); c.stroke();
  c.restore();
}
function skillGlyph(c, type, x, y, r) {
  c.save(); c.translate(x, y); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.fillStyle = 'rgba(255,255,255,0.95)'; c.lineCap = 'round'; c.lineJoin = 'round';
  const k = r / 42; c.scale(k, k);
  switch (type) {
    case 'rush': c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-24 + i * 4, -12 + i * 12); c.lineTo(4 + i * 4, -12 + i * 12); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(8, -16); c.lineTo(22, 0); c.lineTo(8, 16); c.stroke(); break;
    case 'wave': c.beginPath(); c.arc(-4, 0, 22, -1.2, 1.2); c.arc(-14, 0, 18, 1.0, -1.0, true); c.closePath(); c.fill(); break;
    case 'rise': c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, a = u * 9, rr = 16 * (1 - u * 0.6); c.lineTo(Math.cos(a) * rr, 18 - u * 38 + Math.sin(a) * 4); } c.stroke(); c.beginPath(); c.moveTo(-8, -12); c.lineTo(0, -22); c.lineTo(8, -12); c.stroke(); break;
    case 'burst': c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rr = i % 2 ? 9 : 24; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); break;
    case 'rain': c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 12, -20 + (i % 2) * 6); c.lineTo(-20 + i * 12, 4 + (i % 2) * 6); c.stroke(); c.beginPath(); c.arc(-21 + i * 12, 14 + (i % 2) * 6, 3.5, 0, TAU); c.fill(); } break;
  }
  c.restore();
}
function drawPortrait(c, f, cx, cy, r, facing) {
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
  if (f.def.sprite) {
    const g = c.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, shade(f.E.main, 0.45)); g.addColorStop(1, shade(f.E.dark, -0.35));
    c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (spriteReady(f.def)) {
      const [hx, hy, hr] = f.def.sprite.head, k = (r * 1.05) / hr;
      c.translate(cx, cy + r * 0.12); c.scale(facing * (f.def.sprite.faces || 1) * k, k); c.drawImage(SPRITES[f.def.id], -hx, -hy);
    }
    c.restore(); return;
  }
  const g = c.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, shade(f.E.main, 0.45)); g.addColorStop(1, shade(f.E.dark, -0.35));
  c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.beginPath(); c.ellipse(cx - facing * r * 0.05, cy + r * 1.05, r * 0.78, r * 0.52, 0, 0, TAU); c.fillStyle = f.L.coat || f.L.skin; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  const hr = r * 0.56, hy = cy + r * 0.12;
  drawHead(c, f.L, cx, hy, hr, facing, 0, f.anim || 0, 0, 'back', f.E);
  drawHead(c, f.L, cx, hy, hr, facing, 0, f.anim || 0, 0, 'front', f.E);
  c.restore();
}
function ringFrame(c, cx, cy, r, color = '#e8b23a', lw = 6) {
  c.beginPath(); c.arc(cx, cy, r + lw * 0.5, 0, TAU); c.lineWidth = lw + 5; c.strokeStyle = INK; c.stroke();
  c.lineWidth = lw; c.strokeStyle = color; c.stroke();
}
