// Inkblade: Figma-unit drawing helpers and menu backgrounds.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== Figma-unit drawing (screens are laid out on the 874 x 402 phone-landscape frames)
const K = W / 874, OY = (H - 402 * K) / 2;
const OJ = '"Ojuju", "Bangers", Impact, sans-serif', UIF = '"Poppins", "Arial", sans-serif';
function fbegin(c) { c.save(); c.translate(0, OY); c.scale(K, K); }
function fend(c) { c.restore(); }
function fhit(x, y, w, h, fn) { UI.add({ x: x * K, y: y * K + OY, w: w * K, h: h * K, fn }); }
function fhitC(x, y, r, fn) { UI.add({ x: x * K, y: y * K + OY, r: r * K, fn }); }
const shK = () => view.s * view.dpr * K;
function label(c, s, x, y, size, o = {}) {
  c.save();
  c.font = `${o.weight ?? 700} ${size}px ${o.font || UIF}`; c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if ('letterSpacing' in c) c.letterSpacing = `${o.ls || 0}px`;
  const dx = o.ls && (o.align || 'center') === 'center' ? o.ls / 2 : 0;
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.lw || 3; c.strokeStyle = o.stroke; c.strokeText(s, x + dx, y); }
  if (o.shadow !== false) { c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowOffsetY = 2 * shK(); c.shadowBlur = 4 * shK(); }
  c.fillStyle = o.color || '#ffffff'; c.fillText(s, x + dx, y);
  c.restore();
}
function wrapText(c, s, x, y, maxW, lh, size, o = {}) {
  c.font = `${o.weight ?? 500} ${size}px ${UIF}`;
  const words = s.split(' '); let line = '', yy = y;
  words.forEach((w) => { const t = line ? `${line} ${w}` : w; if (c.measureText(t).width > maxW && line) { label(c, line, x, yy, size, Object.assign({ align: 'left' }, o)); line = w; yy += lh; } else line = t; });
  if (line) label(c, line, x, yy, size, Object.assign({ align: 'left' }, o));
}
function gemIcon(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, -12); c.lineTo(8.5, -3); c.lineTo(0, 12); c.lineTo(-8.5, -3); c.closePath();
  const g = c.createLinearGradient(-8, -12, 8, 12); g.addColorStop(0, '#9fe2ff'); g.addColorStop(0.5, '#3a8dff'); g.addColorStop(1, '#1747c9');
  c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = '#0b2a7a'; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-8.5, -3); c.lineTo(8.5, -3); c.moveTo(0, -12); c.lineTo(-3, -3); c.lineTo(0, 12); c.moveTo(0, -12); c.lineTo(3, -3); c.lineTo(0, 12); c.stroke();
  c.restore();
}
function coinIcon(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(0.25);
  c.beginPath(); c.ellipse(1.5, 0, 9, 12, 0, 0, TAU); c.fillStyle = '#c47a10'; c.fill();
  c.beginPath(); c.ellipse(0, 0, 9, 12, 0, 0, TAU); const g = c.createLinearGradient(-8, -10, 8, 10); g.addColorStop(0, '#ffe680'); g.addColorStop(1, '#f2a21c'); c.fillStyle = g; c.fill();
  c.lineWidth = 1.2; c.strokeStyle = '#a8620a'; c.stroke();
  c.beginPath(); c.ellipse(0, 0, 5.5, 8, 0, 0, TAU); c.strokeStyle = 'rgba(168,98,10,0.75)'; c.stroke();
  c.restore();
}
function plusBtn(c, x, y, fn) {
  c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fillStyle = '#35e8d8'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#0a6d66'; c.stroke();
  c.strokeStyle = '#0b2b2a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke();
  if (fn) fhitC(x, y, 17, fn);
}
function currencyBar(c, x0, y = 37) {
  rrect(c, x0, y - 14, 132, 28, 14); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill();
  gemIcon(c, x0 + 11, y, 1.05);
  label(c, String(Save.data.gems), x0 + 62, y + 1, 13, { font: OJ, ls: 1.5 });
  plusBtn(c, x0 + 118, y, () => { Sound.play('ui'); Game.go('shop', 'gems'); });
  rrect(c, x0 + 152, y - 14, 132, 28, 14); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill();
  coinIcon(c, x0 + 166, y, 1.05);
  label(c, String(Save.data.coins), x0 + 218, y + 1, 13, { font: OJ, ls: 1.5 });
  plusBtn(c, x0 + 270, y, () => { Sound.play('ui'); Game.go('shop', 'coins'); });
}
function backBtn(c, x, y, fn) {
  rrect(c, x, y, 26, 26, 4); c.fillStyle = '#22d8c8'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0b3f3a'; c.stroke();
  c.fillStyle = '#0b2b2a';
  [0, 8].forEach((o) => { c.beginPath(); c.moveTo(x + 6 + o, y + 13); c.lineTo(x + 13 + o, y + 7.5); c.lineTo(x + 13 + o, y + 18.5); c.closePath(); c.fill(); });
  fhit(x - 8, y - 8, 42, 42, fn);
}
function screenTitle(c, s, x, y) { label(c, s, x, y, 18, { font: OJ, ls: 3, align: 'left' }); }
function stonePanel(c, x, y, w, h) {
  c.save(); rrect(c, x, y, w, h, 8);
  const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#4b4833'); g.addColorStop(1, '#2a281c'); c.fillStyle = g; c.fill();
  c.clip();
  c.lineWidth = 1;
  for (let r = 0, yy = y; yy < y + h; r++, yy += 24) {
    for (let xx = x - (r % 2) * 22; xx < x + w; xx += 44) {
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.strokeRect(xx + 1, yy + 1, 42, 22);
      c.strokeStyle = 'rgba(255,240,190,0.06)'; c.beginPath(); c.moveTo(xx + 2, yy + 2.5); c.lineTo(xx + 41, yy + 2.5); c.stroke();
    }
  }
  c.restore();
  rrect(c, x, y, w, h, 8); c.lineWidth = 1.5; c.strokeStyle = '#000000'; c.stroke();
}
function creamBox(c, x, y, w, h, a = 1) { rrect(c, x, y, w, h, 4); c.fillStyle = `rgba(255,238,212,${a})`; c.fill(); }
const BTN = { green: ['#68ff17', '#00b828'], red: ['#ff171b', '#b80003'], orange: ['#ff8b17', '#b86200'], cyan: ['#36f6e4', '#0aa596'], grey: ['#9aa0a6', '#4d5257'] };
function fButton(c, x, y, w, h, text_, col, fn, o = {}) {
  const C = BTN[col];
  rrect(c, x, y, w, h, 4); c.fillStyle = C[1]; c.fill(); c.lineWidth = 1; c.strokeStyle = '#000000'; c.stroke();
  rrect(c, x + 1, y, w - 2, h * 0.9, 4); c.fillStyle = C[0]; c.fill();
  c.beginPath(); c.moveTo(x + 1, y + 1); c.lineTo(x + 12, y + 1); c.lineTo(x + 1, y + 12); c.closePath(); c.fillStyle = 'rgba(255,255,255,0.92)'; c.fill();
  if (o.draw) o.draw(x + w / 2, y + h * 0.45);
  else label(c, text_, x + w / 2, y + h * 0.45 + 1, o.size || 16, { color: o.color || '#ffffff' });
  if (fn) fhit(x, y, w, h, fn);
}
function modalShade(c) { c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(-20, -20, 914, 442); }
function bannerTitle(c, s, cx, y, w = 298) {
  c.beginPath(); c.moveTo(cx - w / 2, y); c.lineTo(cx + w / 2, y); c.lineTo(cx + w / 2 - 12, y + 36); c.lineTo(cx - w / 2 + 12, y + 36); c.closePath();
  const g = c.createLinearGradient(0, y, 0, y + 36); g.addColorStop(0, '#4a4a2a'); g.addColorStop(1, '#2c2c18'); c.fillStyle = g; c.fill();
  c.lineWidth = 2.5; c.strokeStyle = '#ff8b17'; c.stroke();
  label(c, s, cx, y + 19, 18, { font: OJ, ls: 3 });
}
function closeBtn(c, x, y, fn) {
  c.beginPath(); c.arc(x, y, 21, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
  c.beginPath(); c.arc(x, y, 18, 0, TAU); const g = c.createRadialGradient(x - 6, y - 7, 2, x, y, 18); g.addColorStop(0, '#ff6a5a'); g.addColorStop(1, '#c40012'); c.fillStyle = g; c.fill();
  c.strokeStyle = '#ffffff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke();
  fhitC(x, y, 26, fn);
}
function lockIcon(c, x, y, s = 1, col = '#ffffff') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.arc(0, -4, 5.5, Math.PI, 0); c.lineTo(5.5, 0); c.moveTo(-5.5, 0); c.lineTo(-5.5, -4); c.stroke();
  rrect(c, -8, -1, 16, 12, 2); c.fillStyle = col; c.fill();
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(-1, 3, 2, 4);
  c.restore();
}
function pencilIcon(c, x, y) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.strokeStyle = '#111111'; c.lineWidth = 1.6; c.lineJoin = 'round';
  c.strokeRect(-7, -2.5, 12, 5); c.beginPath(); c.moveTo(5, -2.5); c.lineTo(9, 0); c.lineTo(5, 2.5); c.stroke(); c.beginPath(); c.moveTo(-4, -2.5); c.lineTo(-4, 2.5); c.stroke();
  c.restore();
}
function kenyaFlag(c, x, y, w = 19, h = 14) {
  const s = h / 5;
  c.fillStyle = '#111111'; c.fillRect(x, y, w, s * 1.6);
  c.fillStyle = '#ffffff'; c.fillRect(x, y + s * 1.6, w, s * 1.8);
  c.fillStyle = '#bb0000'; c.fillRect(x, y + s * 1.85, w, s * 1.3);
  c.fillStyle = '#006600'; c.fillRect(x, y + s * 3.4, w, s * 1.6);
  c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * 0.13, h * 0.38, 0, 0, TAU); c.fillStyle = '#bb0000'; c.fill(); c.lineWidth = 0.6; c.strokeStyle = '#111111'; c.stroke();
}
function gearIcon(c, x, y, r) {
  c.save(); c.translate(x, y); c.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rr = i % 2 ? r : r * 0.74; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = '#0b2b2a'; c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.34, 0, TAU); c.fillStyle = '#22d8c8'; c.fill(); c.restore();
}
function crossedSwords(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  [-0.75, 0.75].forEach((a) => { c.save(); c.rotate(a); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 13); c.lineTo(0, -15); c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#e8f6ff'; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -14); c.stroke(); c.strokeStyle = '#7a4a10'; c.beginPath(); c.moveTo(0, 13); c.lineTo(0, 8); c.stroke(); c.fillStyle = '#ffb02a'; c.fillRect(-5, 5, 10, 3); c.restore(); });
  c.restore();
}
function badge(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.scale(s, s);
  const g = c.createLinearGradient(-13, -13, 13, 13); g.addColorStop(0, '#5b8cff'); g.addColorStop(1, '#1b2f7a');
  c.fillStyle = g; c.fillRect(-13, -13, 26, 26); c.lineWidth = 1.6; c.strokeStyle = '#ffd36b'; c.strokeRect(-13, -13, 26, 26);
  c.restore();
}
function giftIcon(c, x, y, s = 1, col = '#e0352a') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = col; c.fillRect(-9, -3, 18, 13); c.fillStyle = shade(col, 0.15); c.fillRect(-10.5, -7, 21, 5);
  c.fillStyle = '#ffd23a'; c.fillRect(-1.6, -7, 3.2, 17);
  c.beginPath(); c.ellipse(-4, -9, 4, 2.6, -0.5, 0, TAU); c.ellipse(4, -9, 4, 2.6, 0.5, 0, TAU); c.fill();
  c.lineWidth = 0.8; c.strokeStyle = INK; c.strokeRect(-9, -3, 18, 13); c.strokeRect(-10.5, -7, 21, 5);
  c.restore();
}
function chestIcon(c, x, y, s = 1, body = '#8a5a2a', trim = '#ffd23a') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = body; rrect(c, -16, -2, 32, 18, 2); c.fill();
  c.beginPath(); c.moveTo(-16, -2); c.lineTo(-16, -8); c.quadraticCurveTo(0, -20, 16, -8); c.lineTo(16, -2); c.closePath(); c.fillStyle = shade(body, 0.12); c.fill();
  c.fillStyle = trim; c.fillRect(-16, -3, 32, 3); c.fillRect(-12, -14, 3, 30); c.fillRect(9, -14, 3, 30); rrect(c, -3.5, -4, 7, 9, 1.5); c.fill();
  c.lineWidth = 1; c.strokeStyle = INK; rrect(c, -16, -2, 32, 18, 2); c.stroke();
  c.restore();
}
function mapIcon(c, x, y) {
  const cols = ['#a8db6a', '#f1dc86', '#a8db6a'];
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 13 + i * 9, y - 9 + (i % 2) * 3); c.lineTo(x - 4 + i * 9, y - 9 + ((i + 1) % 2) * 3); c.lineTo(x - 4 + i * 9, y + 10 + ((i + 1) % 2) * 3); c.lineTo(x - 13 + i * 9, y + 10 + (i % 2) * 3); c.closePath(); c.fillStyle = cols[i]; c.fill(); c.lineWidth = 0.8; c.strokeStyle = '#3a4a20'; c.stroke(); }
  c.strokeStyle = '#c0392b'; c.lineWidth = 1.4; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(x - 9, y + 6); c.quadraticCurveTo(x, y - 6, x + 8, y + 1); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.arc(x + 8, y - 2, 3, 0, TAU); c.fillStyle = '#e0352a'; c.fill();
}
function questIcon(c, x, y) {
  c.save(); c.translate(x, y); c.rotate(-0.25);
  c.fillStyle = '#f6dc9c'; c.fillRect(-10, -8, 20, 16); c.fillStyle = '#d9b265'; c.fillRect(-12, -9, 4, 18); c.fillRect(8, -9, 4, 18);
  c.strokeStyle = '#8a6a30'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-6, -4 + i * 4); c.lineTo(5, -4 + i * 4); c.stroke(); }
  c.beginPath(); c.arc(5, 6, 3.5, 0, TAU); c.fillStyle = '#d6301f'; c.fill();
  c.restore();
}
function adsIcon(c, x, y) {
  rrect(c, x - 11, y - 8, 22, 16, 3); c.fillStyle = '#ffffff'; c.fill();
  label(c, 'AD', x, y + 1, 9, { color: '#1b2f7a', weight: 800, shadow: false });
  c.beginPath(); c.arc(x, y, 12, 0, TAU); c.lineWidth = 2.6; c.strokeStyle = '#e0352a'; c.stroke();
  c.beginPath(); c.moveTo(x - 8.5, y - 8.5); c.lineTo(x + 8.5, y + 8.5); c.stroke();
}

// cached fighter renders (thumbnails for cards, carousels and map nodes)
const Thumbs = {};
function grayify(cv) {
  const g = cv.getContext('2d'), im = g.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let k = 0; k < d.length; k += 4) { const v = d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11; d[k] = d[k + 1] = d[k + 2] = v * 0.9 + 18; }
  g.putImageData(im, 0, 0);
}
function grayifySafe(cv) { try { grayify(cv); } catch (e) { const g = cv.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(90,90,90,0.75)'; g.fillRect(0, 0, cv.width, cv.height); } }
function fighterThumb(i, gray) {
  const key = `f${i}${gray ? 'g' : ''}`;
  if (Thumbs[key]) return Thumbs[key];
  const cv = document.createElement('canvas'); cv.width = 260; cv.height = 340;
  const f = new Fighter(ROSTER[i], 0); f.anim = 0.6; f.x = 130; f.facing = 1; f.onField = true;
  renderFighter(cv.getContext('2d'), f, { gy: 330, S: 1 });
  if (gray) grayifySafe(cv);
  if (ROSTER[i].sprite && !spriteReady(ROSTER[i])) return cv;
  return (Thumbs[key] = cv);
}
function portraitThumb(i, gray) {
  const key = `p${i}${gray ? 'g' : ''}`;
  if (Thumbs[key]) return Thumbs[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const f = new Fighter(ROSTER[i], 0); f.anim = 0.6;
  drawPortrait(cv.getContext('2d'), f, 48, 48, 46, 1);
  if (gray) grayifySafe(cv);
  if (ROSTER[i].sprite && !spriteReady(ROSTER[i])) return cv;
  return (Thumbs[key] = cv);
}
function circleImg(c, img, x, y, r) { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.drawImage(img, x - r, y - r, r * 2, r * 2); c.restore(); }

// DOM text field for renaming (canvas has no text input)
function askText(title, value, max, cb) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:10;user-select:text;-webkit-user-select:text;touch-action:auto';
  wrap.innerHTML = '<form style="background:#ffeed4;border:2px solid #000;border-radius:8px;padding:16px;display:flex;flex-direction:column;gap:10px;width:min(300px,80vw);font-family:Poppins,Arial,sans-serif">'
    + '<label style="font-weight:700;font-size:15px;color:#2a1a0a"></label>'
    + '<input style="font:600 16px Poppins,Arial,sans-serif;padding:8px 10px;border:1px solid rgba(0,0,0,.3);border-radius:4px;background:rgba(0,0,0,.06);color:#111">'
    + '<div style="display:flex;gap:8px;justify-content:flex-end">'
    + '<button type="button" style="font:700 14px Poppins,Arial,sans-serif;padding:8px 14px;border:1px solid #000;border-radius:4px;background:#ddd">Cancel</button>'
    + '<button type="submit" style="font:700 14px Poppins,Arial,sans-serif;padding:8px 14px;border:1px solid #000;border-radius:4px;background:#68ff17;color:#fff;text-shadow:0 1px 2px #0008">Save</button></div></form>';
  const form = wrap.querySelector('form'), input = wrap.querySelector('input');
  wrap.querySelector('label').textContent = title; input.value = value; input.maxLength = max;
  const close = () => { wrap.remove(); canvas.focus(); };
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value.trim().slice(0, max); if (v) cb(v); close(); });
  wrap.querySelector('button[type=button]').addEventListener('click', close);
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
  document.body.appendChild(wrap); input.focus(); input.select();
}

// ============================================================== menu backgrounds
function hills(g, y, amp, col, seed) {
  const R = mulberry32(seed); const ph = R() * 10;
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, y - Math.sin(x * 0.004 + ph) * amp * 0.6 - Math.sin(x * 0.013 + ph * 2) * amp * 0.3);
  g.lineTo(W, H); g.closePath(); g.fillStyle = col; g.fill();
}
function acacia(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  g.lineWidth = 13; g.beginPath(); g.moveTo(0, 260); g.quadraticCurveTo(-8, 130, 8, 40); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(3, 120); g.quadraticCurveTo(-50, 70, -95, 26); g.moveTo(6, 96); g.quadraticCurveTo(60, 60, 104, 16); g.stroke();
  [[0, 22, 150, 26], [-95, 14, 85, 20], [104, 6, 85, 20], [6, -6, 105, 22], [-48, 2, 70, 16], [56, -2, 70, 16]].forEach(([cx, cy, rx, ry]) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill(); });
  g.restore();
}
function grassLine(g, y, col, seed, h = 40) {
  const R = mulberry32(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H); g.lineTo(0, y);
  for (let x = 0; x <= W; x += 6) g.lineTo(x, y - R() * h * (0.3 + 0.7 * Math.abs(Math.sin(x * 0.02))));
  g.lineTo(W, H); g.closePath(); g.fill();
}
function makeSavanna() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a2a1f'); gr.addColorStop(0.5, '#1f5c41'); gr.addColorStop(0.78, '#174a33'); gr.addColorStop(1, '#07170f');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(190,255,225,0.06)'; g.lineWidth = 2;
  for (let row = 0; row < 2; row++) { g.beginPath(); for (let x = 0; x <= W; x += 18) g.lineTo(x, 18 + row * 22 + ((x / 18) % 2) * 10); g.stroke(); }
  hills(g, 330, 70, '#1d553c', 5); hills(g, 390, 46, '#164531', 9);
  acacia(g, 120, 300, 1.35, '#09201a'); acacia(g, 1170, 250, 1.6, '#09201a'); acacia(g, 960, 360, 0.8, '#0e2b1f'); acacia(g, 360, 380, 0.65, '#0e2b1f');
  grassLine(g, 540, '#0a2117', 3, 60); grassLine(g, 575, '#06140d', 4, 40);
  return c;
}
function hut(g, x, y, s, lit = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#6a4426'; g.fillRect(-32, -30, 64, 34);
  if (lit) { g.fillStyle = '#ffb340'; g.fillRect(-6, -20, 12, 24); g.fillStyle = 'rgba(255,180,60,0.25)'; g.beginPath(); g.arc(0, -8, 26, 0, TAU); g.fill(); }
  g.beginPath(); g.moveTo(-50, -26); g.quadraticCurveTo(0, -84, 50, -26); g.closePath(); g.fillStyle = '#a07a40'; g.fill();
  g.strokeStyle = 'rgba(60,40,15,0.5)'; g.lineWidth = 2; for (let i = -40; i <= 40; i += 10) { g.beginPath(); g.moveTo(i, -27); g.lineTo(i * 0.15, -70); g.stroke(); }
  g.restore();
}
function palm(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#5a3a1a'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, -60, -4, -120); g.stroke();
  g.fillStyle = '#2e6a2a';
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; g.beginPath(); g.ellipse(-4 + Math.cos(a) * 34, -120 + Math.sin(a) * 18 + 10, 40, 9, a, 0, TAU); g.fill(); }
  g.restore();
}
function waterfall(g, x, y, w, h, R) {
  const wf = g.createLinearGradient(0, y, 0, y + h); wf.addColorStop(0, 'rgba(225,242,255,0.95)'); wf.addColorStop(1, 'rgba(150,200,230,0.35)');
  g.fillStyle = wf; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 1.15, y + h); g.lineTo(x - w * 0.15, y + h); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(120,170,210,0.45)'; g.lineWidth = 2;
  for (let i = 0; i < w / 6; i++) { const xx = x + R() * w, yy = y + R() * h * 0.3; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (xx - x - w / 2) * 0.1, yy + h * (0.4 + R() * 0.5)); g.stroke(); }
  g.fillStyle = 'rgba(235,248,255,0.55)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x + w / 2 + (R() - 0.5) * w * 1.6, y + h + (R() - 0.5) * 12, w * 0.35, 9, 0, 0, TAU); g.fill(); }
}
function makeChapterBG(k) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = mulberry32(400 + k);
  if (k === 0) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1c3418'); gr.addColorStop(0.5, '#33522a'); gr.addColorStop(1, '#1a2c14'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${40 + R() * 30},${60 + R() * 30},${25 + R() * 20},0.6)`; g.beginPath(); g.ellipse(R() * W, R() * H, 120 + R() * 160, 60 + R() * 80, R(), 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(780 + i * 22, 250); g.lineTo(840 + i * 22, 330); g.stroke(); }
    [[210, 165, 1.1], [355, 115, 1], [1060, 200, 0.95], [1170, 225, 1.25], [140, 520, 0.9]].forEach(([x, y, s]) => hut(g, x, y, s));
    for (let i = 0; i < 16; i++) acacia(g, R() * W, -30 + R() * 40, 0.35 + R() * 0.2, 'rgba(15,35,15,0.8)');
    for (let i = 0; i < 10; i++) acacia(g, (i % 2 ? W - 60 : 40) + R() * 60, 420 + R() * 120, 0.4 + R() * 0.2, 'rgba(10,26,10,0.85)');
  } else if (k === 1) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f2b867'); gr.addColorStop(0.22, '#b8743a'); gr.addColorStop(0.55, '#6a4a24'); gr.addColorStop(1, '#3a2a14'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    hills(g, 120, 40, '#8a5a30', 11);
    g.fillStyle = '#6e4420'; g.beginPath(); g.moveTo(0, 260); g.lineTo(520, 230); g.lineTo(560, 600); g.lineTo(0, 600); g.closePath(); g.fill();
    waterfall(g, 60, 250, 90, 220, R); waterfall(g, 330, 250, 40, 160, R);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${50 + R() * 40},${80 + R() * 40},${20 + R() * 20},0.85)`; g.beginPath(); g.ellipse(560 + R() * 720, 180 + R() * 420, 70 + R() * 90, 30 + R() * 40, R(), 0, TAU); g.fill(); }
    [[820, 110, 1.15], [950, 130, 1.2], [230, 175, 0.6]].forEach(([x, y, s]) => hut(g, x, y, s));
    acacia(g, 80, -20, 0.9, 'rgba(50,40,20,0.9)'); acacia(g, 700, -40, 0.8, 'rgba(50,40,20,0.9)'); acacia(g, 1180, -10, 1.1, 'rgba(50,40,20,0.9)');
  } else {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2fb7bf'); gr.addColorStop(0.35, '#1f8a92'); gr.addColorStop(0.36, '#b8954a'); gr.addColorStop(1, '#6a5024'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#c9a458'; g.beginPath(); g.moveTo(420, 0); g.quadraticCurveTo(300, 220, 0, 360); g.lineTo(0, 600); g.lineTo(W, 600); g.lineTo(W, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(150 + i * 40, 60 + i * 25, 60, 0.2, 1.0); g.stroke(); }
    waterfall(g, 70, 250, 40, 110, R); waterfall(g, 140, 240, 30, 100, R);
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(${110 + R() * 40},${70 + R() * 30},${30 + R() * 20},0.75)`; g.beginPath(); g.ellipse(200 + R() * 1000, 200 + R() * 400, 50 + R() * 70, 25 + R() * 30, R(), 0, TAU); g.fill(); }
    [[880, 150, 1.2], [1010, 130, 1.4]].forEach(([x, y, s]) => hut(g, x, y, s));
    [[640, 140, 0.9], [1220, 240, 1.2], [740, 420, 0.8], [60, 560, 1.1], [1180, 600, 1.2]].forEach(([x, y, s]) => palm(g, x, y, s));
  }
  const v = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 760); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
const CH_TINT = [null, null, null, 'rgba(60,20,90,0.35)', 'rgba(140,80,0,0.3)', 'rgba(0,40,20,0.4)', 'rgba(20,40,110,0.35)'];
function chapterBG(ch) { const k = ch % 3; BG.ch = BG.ch || []; if (!BG.ch[k]) BG.ch[k] = makeChapterBG(k); return BG.ch[k]; }
function fireflies(c, t, n = 18) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = (i * 173 + Math.sin(t * 0.3 + i) * 70 + t * 6) % W, y = 60 + ((i * 89) % 460) + Math.sin(t * 0.8 + i * 2) * 18, a = 0.35 + 0.35 * Math.sin(t * 3 + i * 1.7);
    c.fillStyle = `rgba(200,255,150,${a * 0.25})`; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill();
    c.fillStyle = `rgba(230,255,190,${a})`; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill();
  }
  c.restore();
}
