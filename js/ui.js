// Inkblade: Stage backgrounds and shared UI drawing helpers.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== backgrounds
const BG = {};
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
// strong hand: a raised hammer fist over impact lines; kick: a boot
function hammerIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 3; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#3a3f48'; c.fillStyle = '#ffd98a';
  c.rotate(0.5); rrect(c, -5, -6, 10, 32, 4); c.fill(); c.stroke(); rrect(c, -19, -24, 38, 20, 6); c.fillStyle = '#e9ecef'; c.fill(); c.stroke(); c.restore();
}
function bootIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.35); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#3a3f48'; c.fillStyle = '#e9ecef';
  c.beginPath(); c.moveTo(-14, -24); c.lineTo(4, -24); c.lineTo(5, -4); c.quadraticCurveTo(22, 0, 23, 14); c.lineTo(-14, 14); c.closePath(); c.fill(); c.stroke();
  rrect(c, -15, 13, 39, 8, 3); c.fillStyle = '#b8703a'; c.fill(); c.stroke(); c.restore();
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
  if (hasPuppet(f.def)) {
    const g = c.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, shade(f.E.main, 0.45)); g.addColorStop(1, shade(f.E.dark, -0.35));
    c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.translate(cx, cy); c.scale(facing, 1); c.drawImage(puppetFace(f.def.id), -r, -r, r * 2, r * 2); c.restore(); return;
  }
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
