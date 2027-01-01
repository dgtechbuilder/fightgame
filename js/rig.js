// Inkblade: The procedural character rig: skeleton, body parts, heads, weapons.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== skeleton & drawing
// Block-avatar proportions: long limbs, slim torso, smaller rounded-square head.
const DIM = { th: 51, sh: 53, tor: 64, neck: 6, hr: 21, ua: 36, fa: 33 };
const legDrop = (l) => DIM.th * Math.cos(l[0]) + DIM.sh * Math.cos(l[1]);
function skel(x, gy, y, pose, facing, S) {
  const dv = (a, len) => [Math.sin(a) * facing * len * S, Math.cos(a) * len * S];
  const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
  const drop = Math.max(legDrop(pose.lF), legDrop(pose.lB));
  const hip = [x, gy - y - drop * S + (pose.bob || 0) * S];
  const lean = pose.lean;
  const U = [Math.sin(lean) * facing, -Math.cos(lean)], F = [Math.cos(lean) * facing, Math.sin(lean)];
  const chest = add(hip, U, DIM.tor * S);
  const neck = add(chest, U, DIM.neck * S);
  const ht = lean + (pose.head || 0);
  const head = add(neck, [Math.sin(ht) * facing, -Math.cos(ht)], DIM.hr * S * 0.95);
  const sh = add(chest, U, -1 * S);
  const shF = add(sh, F, 4 * S), shB = add(sh, F, -5 * S);
  const eF = add(shF, dv(pose.aF[0], DIM.ua)), hF = add(eF, dv(pose.aF[1], DIM.fa));
  const eB = add(shB, dv(pose.aB[0], DIM.ua)), hB = add(eB, dv(pose.aB[1], DIM.fa));
  const hipF = add(hip, F, 5 * S), hipB = add(hip, F, -5 * S);
  const q = pose.kick || 1, kF = add(hipF, dv(pose.lF[0], DIM.th * q)), fF = add(kF, dv(pose.lF[1], DIM.sh * q));
  const qB = pose.kickB || 1, kB = add(hipB, dv(pose.lB[0], DIM.th * qB)), fB = add(kB, dv(pose.lB[1], DIM.sh * qB));
  return { hip, chest, neck, head, U, F, shF, shB, eF, hF, eB, hB, hipF, hipB, kF, fF, kB, fB, w: pose.w, facing, S, lean, ht };
}
function stroke2(c, pts, w, col, S) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = w + 4.5 * S; c.strokeStyle = INK; c.stroke();
  c.lineWidth = w; c.strokeStyle = col; c.stroke();
}
function dot(c, p, r, col, S) { c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 2.2 * S; c.strokeStyle = INK; c.stroke(); }
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }

// Polygon with rounded corners (rounded "block" parts).
function rpoly(c, pts, rad) {
  const n = pts.length, s = mid(pts[n - 1], pts[0], 0.5);
  c.beginPath(); c.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.arcTo(p[0], p[1], q[0], q[1], rad); }
  c.closePath();
}
// A tapered, round-cornered limb block from joint a to joint b, with a soft top-light and ink outline.
function block(c, a, b, w0, w1, col, S, o = {}) {
  let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  let nx = -dy, ny = dx; if (nx * -0.55 + ny * -0.83 < 0) { nx = -nx; ny = -ny; } // n points toward the light
  const e0 = o.e0 ?? w0 * 0.32, e1 = o.e1 ?? w1 * 0.32, h0 = w0 / 2, h1 = w1 / 2;
  const A = [a[0] - dx * e0, a[1] - dy * e0], B = [b[0] + dx * e1, b[1] + dy * e1];
  const pts = [[A[0] + nx * h0, A[1] + ny * h0], [B[0] + nx * h1, B[1] + ny * h1], [B[0] - nx * h1, B[1] - ny * h1], [A[0] - nx * h0, A[1] - ny * h0]];
  const rad = Math.min(h0, h1) * (o.round ?? 0.8);
  rpoly(c, pts, rad); c.fillStyle = col; c.fill();
  // shadow side + highlight stripe sell the block volume
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = Math.min(h0, h1) * 0.7;
  c.beginPath(); c.moveTo(A[0] - nx * h0 * 0.55 + dx * rad * 0.6, A[1] - ny * h0 * 0.55 + dy * rad * 0.6); c.lineTo(B[0] - nx * h1 * 0.55 - dx * rad * 0.6, B[1] - ny * h1 * 0.55 - dy * rad * 0.6); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = Math.min(h0, h1) * 0.35;
  c.beginPath(); c.moveTo(A[0] + nx * h0 * 0.5 + dx * rad, A[1] + ny * h0 * 0.5 + dy * rad); c.lineTo(B[0] + nx * h1 * 0.5 - dx * rad, B[1] + ny * h1 * 0.5 - dy * rad); c.stroke();
  rpoly(c, pts, rad); c.lineWidth = (o.lw ?? 2.6) * S; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
}
// Rounded square centred on p (hands).
function nub(c, p, s, col, S, rot = 0) {
  c.save(); c.translate(p[0], p[1]); c.rotate(rot);
  rrect(c, -s / 2, -s / 2, s, s, s * 0.32); c.fillStyle = col; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(-s * 0.3, -s * 0.36, s * 0.5, s * 0.16);
  rrect(c, -s / 2, -s / 2, s, s, s * 0.32); c.lineWidth = 2.4 * S; c.strokeStyle = INK; c.stroke();
  c.restore();
}

function drawLeg(c, hp, k, f, L, back, sk) {
  const S = sk.S, pants = back ? shade(L.pants, -0.25) : L.pants, ank = mid(k, f, 0.66);
  block(c, hp, k, 17 * S, 14 * S, pants, S);
  block(c, k, f, 14 * S, 12 * S, pants, S, { e1: 0 });
  if (L.wraps) {
    const wc = back ? shade(L.wraps, -0.22) : L.wraps;
    block(c, ank, f, 13 * S, 12.5 * S, wc, S, { e0: 0, e1: 0, round: 0.5 });
    c.strokeStyle = rgba('#000000', 0.35); c.lineWidth = 1.3 * S;
    for (let i = 1; i < 3; i++) { const p = mid(ank, f, i / 3); c.beginPath(); c.moveTo(p[0] - 5 * S, p[1] - 1 * S); c.lineTo(p[0] + 5 * S, p[1] + 1 * S); c.stroke(); }
  } else block(c, ank, f, 11 * S, 11 * S, back ? shade(L.skin, -0.2) : L.skin, S, { e0: 0, e1: 0, round: 0.5 });
  // block shoe, angled a little with the shin so kicks and tucks read
  const fx = sk.facing, sa = Math.atan2(f[1] - k[1], f[0] - k[0]) - Math.PI / 2;
  const tilt = clamp(sa, -0.6, 0.6) * 0.5, ca = Math.cos(tilt), sn = Math.sin(tilt);
  const toe = [f[0] + 15 * S * fx * ca, f[1] + 3 * S + 15 * S * sn * fx], heel = [f[0] - 4 * S * fx, f[1] + 3 * S];
  block(c, heel, toe, 11 * S, 10 * S, back ? '#1f1a1c' : '#3a2e2a', S, { e0: 1 * S, e1: 1 * S, round: 0.7, lw: 2.2 });
}
function drawArm(c, sh, e, h, L, back, S) {
  const skin = back ? shade(L.skin, -0.18) : L.skin;
  if (L.coat) {
    const sleeve = back ? shade(L.coat, -0.3) : L.coat;
    block(c, e, h, 11 * S, 10 * S, skin, S, { e1: 0 });
    block(c, sh, e, 15 * S, 13.5 * S, sleeve, S);
    block(c, e, mid(e, h, 0.32), 14 * S, 13 * S, sleeve, S, { e0: 2 * S, e1: 1 * S, round: 0.5 }); // cuff
  } else {
    block(c, sh, e, 13.5 * S, 12 * S, skin, S);
    block(c, e, h, 12 * S, 11 * S, skin, S, { e1: 0 });
    if (L.marks === 'beads') { const p = mid(sh, e, 0.3); c.fillStyle = '#efe6d0'; c.beginPath(); c.arc(p[0], p[1], 3.5 * S, 0, TAU); c.fill(); }
    if (L.marks === 'runes' || L.marks === 'cracks') {
      c.fillStyle = L.marks === 'runes' ? '#c2364b' : '#ffb13a';
      for (let i = 1; i < 4; i++) { const p = mid(sh, e, i / 4); c.beginPath(); c.arc(p[0], p[1], 2 * S, 0, TAU); c.fill(); }
    }
  }
  nub(c, h, 12.5 * S, skin, S, Math.atan2(h[1] - e[1], h[0] - e[0]));
}
function drawPattern(c, type, col, ox, oy, S) {
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.8 * S;
  const x0 = ox - 70 * S, y0 = oy - 110 * S, x1 = ox + 70 * S, y1 = oy + 90 * S;
  if (type === 'waves') {
    let row = 0;
    for (let y = y0; y < y1; y += 9 * S, row++) for (let x = x0 + (row % 2) * 7 * S; x < x1; x += 14 * S) { c.beginPath(); c.arc(x, y, 7 * S, Math.PI, TAU); c.stroke(); }
  } else if (type === 'sakura') {
    let row = 0;
    for (let y = y0; y < y1; y += 15 * S, row++) for (let x = x0 + (row % 2) * 8 * S; x < x1; x += 16 * S) {
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.arc(x + Math.cos(a) * 3 * S, y + Math.sin(a) * 3 * S, 2.1 * S, 0, TAU); c.fill(); }
    }
  } else if (type === 'zigzag') {
    c.lineWidth = 3 * S;
    for (let y = y0; y < y1; y += 17 * S) { c.beginPath(); c.moveTo(x0, y); for (let x = x0; x < x1; x += 10 * S) c.lineTo(x + 5 * S, y + (((x - x0) / (10 * S)) % 2 ? -5 : 5) * S); c.stroke(); }
  } else if (type === 'stripes') { // shuka / kanga bands
    for (let y = y0; y < y1; y += 13 * S) c.fillRect(x0, y, x1 - x0, 4.5 * S);
  } else if (type === 'kitenge') { // wax-print rings
    let row = 0;
    for (let y = y0; y < y1; y += 18 * S, row++) for (let x = x0 + (row % 2) * 9 * S; x < x1; x += 18 * S) {
      c.beginPath(); c.arc(x, y, 6.5 * S, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, 2.2 * S, 0, TAU); c.fill();
    }
  } else if (type === 'kente') { // woven blocks
    let row = 0;
    for (let y = y0; y < y1; y += 16 * S, row++) for (let x = x0, i = 0; x < x1; x += 16 * S, i++) {
      if ((i + row) % 2) { c.fillRect(x, y + 3 * S, 16 * S, 3 * S); c.fillRect(x, y + 9 * S, 16 * S, 3 * S); }
      else { c.fillStyle = '#2f8a3e'; c.fillRect(x + 4 * S, y, 3 * S, 16 * S); c.fillStyle = '#f2c14e'; c.fillRect(x + 9 * S, y, 3 * S, 16 * S); c.fillStyle = col; }
    }
  } else if (type === 'scales') {
    let row = 0;
    for (let y = y0; y < y1; y += 8 * S, row++) for (let x = x0 + (row % 2) * 6 * S; x < x1; x += 12 * S) { c.beginPath(); c.arc(x, y, 6 * S, 0, Math.PI); c.stroke(); }
  } else if (type === 'web') {
    const cx = ox, cy = oy - 40 * S;
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 160 * S, cy + Math.sin(a) * 160 * S); c.stroke(); }
    for (let r = 14; r < 160; r += 16) { c.beginPath(); for (let i = 0; i <= 10; i++) { const a = i * TAU / 10; c.lineTo(cx + Math.cos(a) * r * S, cy + Math.sin(a) * r * S); } c.stroke(); }
  } else if (type === 'braid') { // officer's coat: gold frogging and buttons
    for (let y = oy - 95 * S; y < oy - 5 * S; y += 15 * S) { c.fillRect(ox - 20 * S, y, 40 * S, 3 * S); c.beginPath(); c.arc(ox - 24 * S, y + 1.5 * S, 3 * S, 0, TAU); c.arc(ox + 24 * S, y + 1.5 * S, 3 * S, 0, TAU); c.fill(); }
  } else if (type === 'snow') {
    let row = 0;
    for (let y = y0; y < y1; y += 14 * S, row++) for (let x = x0 + (row % 2) * 9 * S; x < x1; x += 18 * S) {
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(x - Math.cos(a) * 4 * S, y - Math.sin(a) * 4 * S); c.lineTo(x + Math.cos(a) * 4 * S, y + Math.sin(a) * 4 * S); c.stroke(); }
    }
  }
}
function drawTorso(c, sk, L, E) {
  const S = sk.S, { hip, chest, U, F } = sk;
  const Pt = (b, u, v) => [b[0] + U[0] * u * S + F[0] * v * S, b[1] + U[1] * u * S + F[1] * v * S];
  c.lineJoin = 'round';
  // pelvis block (pants)
  const pel = [Pt(hip, 8, -15), Pt(hip, 8, 15), Pt(hip, -13, 14), Pt(hip, -13, -14)];
  rpoly(c, pel, 6 * S); c.fillStyle = L.pants; c.fill(); c.lineWidth = 2.6 * S; c.strokeStyle = INK; c.stroke();
  if (L.coat) {
    const len = L.coatLen, fl = 3 + len * 0.12;
    // coat tails hang from the waist over the legs, split up the middle
    if (len > 28) {
      const tails = [Pt(hip, 6, -16), Pt(hip, 6, 16), Pt(hip, -len, 17 + fl), Pt(hip, -len, -17 - fl)];
      rpoly(c, tails, 6 * S); c.fillStyle = shade(L.coat, -0.06); c.fill();
      c.save(); rpoly(c, tails, 6 * S); c.clip();
      drawPattern(c, L.pattern, L.patternColor, hip[0], hip[1], S);
      c.fillStyle = 'rgba(0,0,0,0.2)'; poly(c, [Pt(hip, 6, -16), Pt(hip, 6, -4), Pt(hip, -len, -6), Pt(hip, -len, -30)]); c.fill();
      c.restore();
      rpoly(c, tails, 6 * S); c.lineWidth = 2.8 * S; c.strokeStyle = INK; c.stroke();
      const s0 = Pt(hip, -6, 1), s1 = Pt(hip, -len, 2); c.lineWidth = 2 * S; c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(s1[0], s1[1]); c.stroke();
    }
    // tapered torso block: broad shoulders, narrow waist
    const pts = [Pt(chest, 7, 17), Pt(chest, 7, -16), Pt(hip, 2, -12), Pt(hip, 2, 13)];
    rpoly(c, pts, 8 * S); c.fillStyle = L.coat; c.fill();
    c.save(); rpoly(c, pts, 8 * S); c.clip();
    drawPattern(c, L.pattern, L.patternColor, hip[0], hip[1], S);
    c.fillStyle = 'rgba(0,0,0,0.18)'; poly(c, [Pt(chest, 8, -18), Pt(chest, 8, -6), Pt(hip, 0, -3), Pt(hip, 0, -16)]); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.14)'; poly(c, [Pt(chest, 8, 4), Pt(chest, 8, 12), Pt(chest, -18, 10), Pt(chest, -18, 3)]); c.fill();
    poly(c, [Pt(chest, 8, 16), Pt(chest, 8, 6), Pt(hip, 2, 9), Pt(hip, 2, 14)]); c.fillStyle = L.inner; c.fill();
    c.restore();
    rpoly(c, pts, 8 * S); c.lineWidth = 3 * S; c.strokeStyle = INK; c.stroke();
  } else {
    const pts = [Pt(chest, 7, 15), Pt(chest, 7, -14), Pt(hip, 6, -11), Pt(hip, 6, 12)];
    rpoly(c, pts, 8 * S); c.fillStyle = L.skin; c.fill();
    c.save(); rpoly(c, pts, 8 * S); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.16)'; poly(c, [Pt(chest, 8, -16), Pt(chest, 8, -5), Pt(hip, 6, -3), Pt(hip, 6, -14)]); c.fill();
    c.lineWidth = 2.4 * S; c.lineCap = 'round';
    if (L.marks === 'runes') {
      c.strokeStyle = E.main;
      for (let i = 0; i < 4; i++) { const a = Pt(chest, -8 - i * 12, -9), b = Pt(chest, -12 - i * 12, 0), d = Pt(chest, -8 - i * 12, 9); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
      c.fillStyle = '#c2364b'; for (let i = 0; i < 3; i++) { const p = Pt(chest, -10 - i * 14, 6); c.beginPath(); c.arc(p[0], p[1], 2.4 * S, 0, TAU); c.fill(); }
    } else if (L.marks === 'beads') { // beaded collar
      const cols = ['#d9322a', '#efe6d0', '#2f6fb8', '#f2c14e'];
      for (let row = 0; row < 3; row++) for (let i = -5; i <= 5; i++) {
        const p = Pt(chest, 4 - row * 5 - Math.abs(i) * 0.9, i * 2.7);
        c.fillStyle = cols[(i + row + 8) % 4]; c.beginPath(); c.arc(p[0], p[1], 2.2 * S, 0, TAU); c.fill();
      }
    } else if (L.marks === 'cracks') {
      c.strokeStyle = '#ffb13a';
      const lines = [[[-6, 8], [-16, 2], [-22, 7], [-34, -2]], [[-28, -10], [-38, -4], [-46, -9]], [[-10, -6], [-20, -11]]];
      lines.forEach((ln) => { c.beginPath(); ln.forEach((q, i) => { const p = Pt(chest, q[0], q[1]); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); });
    }
    c.restore();
    rpoly(c, pts, 8 * S); c.lineWidth = 3 * S; c.strokeStyle = INK; c.stroke();
    const w = [Pt(hip, 10, -15), Pt(hip, 10, 15), Pt(hip, -24, 18), Pt(hip, -24, -17)];
    rpoly(c, w, 6 * S); c.fillStyle = L.pants; c.fill(); c.lineWidth = 3 * S; c.strokeStyle = INK; c.stroke();
  }
  const s = [Pt(hip, 9, -16), Pt(hip, 9, 16), Pt(hip, 2, 16), Pt(hip, 2, -16)];
  rpoly(c, s, 3 * S); c.fillStyle = L.sash; c.fill(); c.lineWidth = 2.5 * S; c.strokeStyle = INK; c.stroke();
  const k0 = Pt(hip, 6, -16), k1 = Pt(hip, -6, -24), k2 = Pt(hip, -2, -27);
  c.beginPath(); c.moveTo(k0[0], k0[1]); c.lineTo(k1[0], k1[1]); c.lineTo(k2[0], k2[1]); c.closePath(); c.fillStyle = L.sash; c.fill(); c.lineWidth = 2 * S; c.stroke();
}

// --- head, hair, accessories (local space: +x = forward, y down, head radius r)
function spikeHair(c, r, spikes, sw) {
  c.beginPath(); c.moveTo(r * 1.04, -r * 0.1); c.lineTo(r * 1.26, -r * 0.58);
  let prev = 30;
  for (const [deg, len] of spikes) {
    const ba = ((prev + deg) / 2) * Math.PI / 180;
    c.lineTo(Math.cos(ba) * r * 1.16, -Math.sin(ba) * r * 1.16);
    const a = deg * Math.PI / 180, L = r * len;
    c.lineTo(Math.cos(a) * L + sw * (len - 0.9) * 0.6, -Math.sin(a) * L);
    prev = deg;
  }
  c.lineTo(-r * 0.9, r * 0.45); c.lineTo(-r * 0.45, -r * 0.05); c.lineTo(r * 0.2, -r * 0.42); c.lineTo(r * 0.55, -r * 0.18); c.lineTo(r * 0.7, -r * 0.42);
  c.closePath();
}
const SPIKY = [[60, 1.45], [88, 1.62], [116, 1.66], [146, 1.6], [176, 1.5], [206, 1.35]];
const WILD = [[45, 1.5], [70, 1.78], [94, 1.92], [120, 1.85], [146, 1.9], [172, 1.66], [198, 1.55], [226, 1.35]];
// Block-avatar face: oval eyes + smile; mood 'fight' adds brows, 'hurt' squints.
function drawFace(c, r, k, mood) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const eyes = [[r * 0.72, r * 0.16, 1], [r * 0.24, r * 0.12, 0.85]];
  if (mood === 'hurt') {
    c.strokeStyle = INK; c.lineWidth = 2.6 * k;
    eyes.forEach(([x, w, s]) => { c.beginPath(); c.moveTo(x - w * 0.6, -r * 0.28); c.lineTo(x + w * 0.5, -r * 0.12); c.lineTo(x - w * 0.6, r * 0.02); c.stroke(); });
    c.beginPath(); c.ellipse(r * 0.5, r * 0.42, r * 0.13, r * 0.17, 0, 0, TAU); c.fillStyle = INK; c.fill();
  } else {
    eyes.forEach(([x, w, s]) => {
      c.fillStyle = INK; c.beginPath(); c.ellipse(x, -r * 0.1, r * 0.1 * s, r * 0.19 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + r * 0.03, -r * 0.18, r * 0.045 * s, 0, TAU); c.fill();
    });
    c.strokeStyle = INK; c.lineWidth = 2.4 * k;
    if (mood === 'fight') {
      c.beginPath(); c.moveTo(r * 0.55, -r * 0.42); c.lineTo(r * 0.9, -r * 0.32); c.moveTo(r * 0.08, -r * 0.4); c.lineTo(r * 0.36, -r * 0.33); c.stroke();
      c.beginPath(); c.moveTo(r * 0.3, r * 0.4); c.quadraticCurveTo(r * 0.5, r * 0.5, r * 0.72, r * 0.36); c.stroke();
    } else { c.beginPath(); c.arc(r * 0.48, r * 0.2, r * 0.26, 0.35, Math.PI - 0.5); c.stroke(); }
  }
  c.restore();
}
function drawHead(c, L, hx, hy, r, facing, tilt, t, sw, part, E, mood) {
  const k = r / 23;
  c.save(); c.translate(hx, hy); c.scale(facing, 1); c.rotate(tilt);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const fillInk = (col, lw = 3) => { c.fillStyle = col; c.fill(); c.lineWidth = lw * k; c.strokeStyle = INK; c.stroke(); };
  if (part === 'back') {
    if (L.hair === 'long') {
      c.beginPath(); c.moveTo(r * 0.6, -r * 0.85);
      c.bezierCurveTo(-r * 1.4, -r * 1.35, -r * 1.65 + sw, r * 1.5, -r * 1.35 + sw * 1.6, r * 4.2);
      c.lineTo(-r * 0.75 + sw * 1.6, r * 3.7); c.lineTo(-r * 0.35 + sw * 1.4, r * 4.05);
      c.bezierCurveTo(-r * 0.35 + sw, r * 2.0, r * 0.2, r * 1.2, r * 0.5, r * 0.6);
      c.closePath(); fillInk(L.hairColor);
      c.strokeStyle = shade(L.hairColor, -0.25); c.lineWidth = 1.5 * k;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r * (0.5 + i * 0.25), r * 0.4); c.quadraticCurveTo(-r * (1.0 + i * 0.15) + sw, r * 2.2, -r * (0.8 + i * 0.2) + sw * 1.5, r * 3.6); c.stroke(); }
    } else if (L.hair === 'afro') {
      c.beginPath(); c.arc(-r * 0.2, -r * 0.45, r * 1.4, 0, TAU); fillInk(L.hairColor);
      c.fillStyle = shade(L.hairColor, 0.25); for (let i = 0; i < 7; i++) { const a = i * 0.9; c.beginPath(); c.arc(-r * 0.2 + Math.cos(a) * r * 0.9, -r * 0.45 + Math.sin(a) * r * 0.9, r * 0.12, 0, TAU); c.fill(); }
    } else if (L.hair === 'braids' || L.hair === 'locs') {
      const n = L.hair === 'locs' ? 6 : 5, w = (L.hair === 'locs' ? 6 : 4.5) * k;
      for (let i = 0; i < n; i++) {
        const x0 = -r * (0.2 + i * 0.16), len = r * (L.hair === 'locs' ? 2.3 : 2.9) + (i % 2) * r * 0.3;
        c.beginPath(); c.moveTo(x0, -r * 0.6); c.quadraticCurveTo(x0 - r * 0.5 + sw * 0.5, len * 0.5, x0 - r * 0.3 + sw * 1.3, len);
        c.lineWidth = w + 3 * k; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = L.hairColor; c.stroke();
        const e = [x0 - r * 0.3 + sw * 1.3, len]; c.fillStyle = i % 2 ? '#f2c14e' : '#efe6d0'; c.beginPath(); c.arc(e[0], e[1], 2.6 * k, 0, TAU); c.fill();
      }
    } else if (L.hair === 'bob') {
      c.beginPath(); c.moveTo(r * 0.3, -r * 0.95); c.quadraticCurveTo(-r * 1.45, -r * 1.2, -r * 1.2 + sw * 0.3, r * 0.95);
      c.lineTo(-r * 0.3 + sw * 0.3, r * 1.05); c.lineTo(r * 0.2, r * 0.3); c.closePath(); fillInk(L.hairColor);
    }
    if (L.acc === 'gele') { c.beginPath(); c.ellipse(-r * 0.95, -r * 1.15, r * 0.55, r * 0.75, -0.6, 0, TAU); fillInk(shade(L.accColor, -0.12)); }
    if (L.acc === 'feathers') {
      for (let i = 0; i < 3; i++) {
        const a = -1.9 + i * 0.35 + Math.sin(t * 3 + i) * 0.05, bx = -r * 0.4, by = -r * 0.8, L2 = r * (1.6 + i * 0.25);
        const tip = [bx + Math.cos(a) * L2 + sw * 0.4, by + Math.sin(a) * L2];
        c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + Math.cos(a) * L2 * 0.5 + r * 0.25, by + Math.sin(a) * L2 * 0.5, tip[0], tip[1]);
        c.quadraticCurveTo(bx + Math.cos(a) * L2 * 0.5 - r * 0.25, by + Math.sin(a) * L2 * 0.5, bx, by); c.closePath(); fillInk(i === 1 ? '#efe6d0' : L.accColor, 2);
      }
    }
    if (L.acc === 'headband') {
      const wv = Math.sin(t * 9) * 3 * k;
      c.strokeStyle = INK; c.lineWidth = 8 * k;
      c.beginPath(); c.moveTo(-r * 0.9, -r * 0.25); c.quadraticCurveTo(-r * 1.6 + sw, -r * 0.4 + wv, -r * 2.3 + sw * 1.6, -r * 0.05 - wv); c.stroke();
      c.beginPath(); c.moveTo(-r * 0.9, -r * 0.2); c.quadraticCurveTo(-r * 1.5 + sw, r * 0.1 - wv, -r * 2.0 + sw * 1.5, r * 0.4 + wv); c.stroke();
      c.strokeStyle = L.accColor; c.lineWidth = 4.5 * k;
      c.beginPath(); c.moveTo(-r * 0.9, -r * 0.25); c.quadraticCurveTo(-r * 1.6 + sw, -r * 0.4 + wv, -r * 2.3 + sw * 1.6, -r * 0.05 - wv); c.stroke();
      c.beginPath(); c.moveTo(-r * 0.9, -r * 0.2); c.quadraticCurveTo(-r * 1.5 + sw, r * 0.1 - wv, -r * 2.0 + sw * 1.5, r * 0.4 + wv); c.stroke();
    }
    c.restore(); return;
  }
  // head: rounded-square block with a little top light
  rrect(c, -r, -r * 1.04, r * 2, r * 2.08, r * 0.72); fillInk(L.skin);
  c.fillStyle = 'rgba(0,0,0,0.1)'; rrect(c, -r * 0.92, r * 0.35, r * 1.84, r * 0.6, r * 0.3); c.fill();
  if (L.acc !== 'grinmask' && L.acc !== 'horns') drawFace(c, r, k, mood);
  // demon faces
  if (L.acc === 'horns') {
    c.fillStyle = '#ffe14a'; c.beginPath(); c.ellipse(r * 0.6, -r * 0.15, r * 0.2, r * 0.09, -0.2, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(r * 0.55, r * 0.45); c.lineTo(r * 0.68, r * 0.75); c.lineTo(r * 0.78, r * 0.42); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(r * 0.35, r * 0.45); c.lineTo(r * 0.95, r * 0.38); c.stroke();
  }
  // hair front
  if (L.hair === 'spiky' || L.hair === 'wild') { spikeHair(c, r, L.hair === 'wild' ? WILD : SPIKY, sw); fillInk(L.hairColor); }
  else if (L.hair === 'afro' || L.hair === 'braids' || L.hair === 'locs') {
    c.beginPath(); c.arc(0, -r * 0.1, r * 1.12, Math.PI * 0.95, Math.PI * 2.04); c.quadraticCurveTo(r * 0.2, -r * 0.6, -r * 1.08, r * 0.1); c.closePath(); fillInk(L.hairColor);
    if (L.hair !== 'afro') { c.strokeStyle = shade(L.hairColor, 0.3); c.lineWidth = 1.4 * k; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(r * (0.7 - i * 0.4), -r * 0.6); c.lineTo(r * (0.5 - i * 0.45), -r * 1.15); c.stroke(); } }
  }
  else if (L.hair === 'shaved') { c.beginPath(); c.arc(0, -r * 0.05, r * 1.02, Math.PI * 1.03, Math.PI * 1.97); c.quadraticCurveTo(0, -r * 0.62, -r * 1.0, -r * 0.15); c.closePath(); c.fillStyle = rgba(L.hairColor, 0.75); c.fill(); }
  else if (L.hair === 'bob' || L.hair === 'long') {
    c.beginPath(); c.moveTo(-r * 1.02, r * 0.25);
    c.arc(0, -r * 0.08, r * 1.17, Math.PI * 0.93, Math.PI * 2.02);
    c.lineTo(r * 0.98, r * 0.12); c.lineTo(r * 0.78, -r * 0.18); c.lineTo(r * 0.6, r * 0.05); c.lineTo(r * 0.38, -r * 0.3);
    c.lineTo(-r * 0.1, -r * 0.42); c.lineTo(-r * 0.55, -r * 0.15); c.closePath(); fillInk(L.hairColor);
    if (L.hair === 'long') { c.beginPath(); c.moveTo(r * 0.75, -r * 0.2); c.quadraticCurveTo(r * 1.15 + sw * 0.3, r * 0.8, r * 0.85 + sw * 0.5, r * 1.7); c.lineWidth = 7 * k; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4 * k; c.strokeStyle = L.hairColor; c.stroke(); }
  }
  // accessories
  switch (L.acc) {
    case 'headband':
      c.beginPath(); c.moveTo(r * 1.0, -r * 0.3); c.quadraticCurveTo(0, -r * 0.42, -r * 1.0, -r * 0.2);
      c.lineWidth = 8 * k; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5 * k; c.strokeStyle = L.accColor; c.stroke();
      break;
    case 'foxmask':
      c.save(); c.translate(-r * 0.35, -r * 0.82); c.rotate(-0.45);
      c.beginPath(); c.moveTo(-r * 0.45, -r * 0.25); c.lineTo(-r * 0.38, -r * 0.7); c.lineTo(-r * 0.12, -r * 0.35); c.lineTo(r * 0.12, -r * 0.35); c.lineTo(r * 0.38, -r * 0.7); c.lineTo(r * 0.45, -r * 0.25);
      c.quadraticCurveTo(r * 0.6, r * 0.25, 0, r * 0.5); c.quadraticCurveTo(-r * 0.6, r * 0.25, -r * 0.45, -r * 0.25); c.closePath(); fillInk(L.accColor, 2.5);
      c.strokeStyle = '#e0245e'; c.lineWidth = 2.2 * k;
      c.beginPath(); c.moveTo(-r * 0.3, -r * 0.05); c.lineTo(-r * 0.1, r * 0.02); c.moveTo(r * 0.3, -r * 0.05); c.lineTo(r * 0.1, r * 0.02); c.moveTo(-r * 0.05, r * 0.3); c.lineTo(r * 0.05, r * 0.3); c.stroke();
      c.restore();
      break;
    case 'bandage':
      c.save(); c.translate(-r * 0.2, r * 0.5); c.rotate(-0.5); c.scale(0.8, 0.8);
      c.beginPath(); c.rect(-r * 0.42, -r * 0.1, r * 0.82, r * 0.22); fillInk(L.accColor, 2);
      c.strokeStyle = '#c9a77a'; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(-r * 0.1, -r * 0.08); c.lineTo(-r * 0.1, r * 0.1); c.moveTo(r * 0.1, -r * 0.08); c.lineTo(r * 0.1, r * 0.1); c.stroke();
      c.restore();
      break;
    case 'grinmask':
      c.beginPath(); c.moveTo(r * 0.85, -r * 1.0); c.lineTo(r * 0.55, -r * 1.55); c.lineTo(r * 0.35, -r * 0.95); fillInk(L.accColor, 2.5);
      c.beginPath(); c.ellipse(r * 0.22, r * 0.02, r * 0.92, r * 1.02, 0, 0, TAU); fillInk(L.accColor);
      c.beginPath(); c.ellipse(r * 0.38, r * 0.38, r * 0.55, r * 0.3, 0, 0, TAU); c.fillStyle = '#1a0f22'; c.fill();
      c.beginPath(); c.moveTo(-r * 0.15, r * 0.28);
      for (let i = 0; i <= 8; i++) c.lineTo(-r * 0.15 + i * r * 0.13, r * (i % 2 ? 0.52 : 0.2));
      c.lineTo(r * 0.9, r * 0.3); c.lineTo(r * 0.85, r * 0.55);
      for (let i = 8; i >= 0; i--) c.lineTo(-r * 0.15 + i * r * 0.13, r * (i % 2 ? 0.36 : 0.62));
      c.closePath(); c.fillStyle = '#f4f0ff'; c.fill();
      c.globalCompositeOperation = 'lighter';
      [[r * 0.62, -r * 0.3], [r * 0.18, -r * 0.32], [r * 0.4, -r * 0.62]].forEach(([x, y], i) => {
        c.fillStyle = rgba(E.main, 0.5); c.beginPath(); c.arc(x, y, r * (i === 2 ? 0.14 : 0.2), 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * (i === 2 ? 0.06 : 0.09), 0, TAU); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
      break;
    case 'horns':
      c.beginPath(); c.moveTo(r * 0.45, -r * 0.85); c.quadraticCurveTo(r * 0.75, -r * 1.5, r * 0.4, -r * 1.95); c.quadraticCurveTo(r * 0.45, -r * 1.35, r * 0.1, -r * 0.98); c.closePath(); fillInk(L.accColor, 2.5);
      c.beginPath(); c.moveTo(-r * 0.25, -r * 0.95); c.quadraticCurveTo(-r * 0.1, -r * 1.6, -r * 0.5, -r * 1.95); c.quadraticCurveTo(-r * 0.4, -r * 1.4, -r * 0.6, -r * 0.82); c.closePath(); fillInk(shade(L.accColor, -0.15), 2.5);
      break;
    case 'gele': {
      c.beginPath(); c.ellipse(-r * 0.05, -r * 1.0, r * 1.25, r * 0.62, -0.12, Math.PI * 0.92, Math.PI * 2.1); c.quadraticCurveTo(0, -r * 0.45, -r * 1.2, -r * 0.6); c.closePath(); fillInk(L.accColor);
      c.strokeStyle = shade(L.accColor, -0.3); c.lineWidth = 1.6 * k;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r * 0.9 + i * r * 0.15, -r * (0.75 + i * 0.22)); c.quadraticCurveTo(0, -r * (1.05 + i * 0.2), r * 0.95, -r * (0.75 + i * 0.18)); c.stroke(); }
      break;
    }
    case 'crown': {
      c.beginPath(); c.moveTo(-r * 0.85, -r * 0.82); c.lineTo(-r * 0.9, -r * 1.55); c.lineTo(-r * 0.45, -r * 1.2); c.lineTo(0, -r * 1.75); c.lineTo(r * 0.45, -r * 1.2); c.lineTo(r * 0.9, -r * 1.55); c.lineTo(r * 0.85, -r * 0.82); c.closePath(); fillInk(L.accColor, 2.5);
      [['#d9322a', -r * 0.45], ['#2f8a3e', 0], ['#d9322a', r * 0.45]].forEach(([col, x]) => { c.fillStyle = col; c.beginPath(); c.arc(x, -r * 1.0, r * 0.1, 0, TAU); c.fill(); });
      break;
    }
    case 'feathers':
      c.beginPath(); c.moveTo(r * 1.0, -r * 0.35); c.quadraticCurveTo(0, -r * 0.5, -r * 1.0, -r * 0.25);
      c.lineWidth = 10 * k; c.strokeStyle = INK; c.stroke(); c.lineWidth = 7 * k; c.strokeStyle = '#6a4a2a'; c.stroke();
      break;
    case 'beads': case 'cowrie': {
      c.beginPath(); c.moveTo(r * 1.0, -r * 0.32); c.quadraticCurveTo(0, -r * 0.45, -r * 1.0, -r * 0.22); c.lineWidth = 3 * k; c.strokeStyle = INK; c.stroke();
      for (let i = 0; i < 7; i++) {
        const x = r * (0.85 - i * 0.28), y = -r * (0.34 + 0.08 * Math.sin((i / 6) * Math.PI));
        if (L.acc === 'cowrie') { c.beginPath(); c.ellipse(x, y, r * 0.13, r * 0.09, 0, 0, TAU); fillInk(L.accColor, 1.4); c.strokeStyle = '#8a7a60'; c.lineWidth = 1 * k; c.beginPath(); c.moveTo(x - r * 0.08, y); c.lineTo(x + r * 0.08, y); c.stroke(); }
        else { c.beginPath(); c.arc(x, y, r * 0.1, 0, TAU); c.fillStyle = i % 2 ? L.accColor : '#efe6d0'; c.fill(); }
      }
      break;
    }
    case 'eyes': {
      c.globalCompositeOperation = 'lighter';
      [[r * 0.2, -r * 0.55], [r * 0.5, -r * 0.6], [r * 0.05, -r * 0.75], [r * 0.38, -r * 0.82]].forEach(([x, y]) => {
        c.fillStyle = rgba(L.accColor, 0.55); c.beginPath(); c.arc(x, y, r * 0.12, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 0.05, 0, TAU); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
      break;
    }
    case 'pith': { // colonial pith helmet
      c.beginPath(); c.ellipse(0, -r * 0.48, r * 1.42, r * 0.22, 0, 0, TAU); fillInk(shade(L.accColor, -0.08), 2.5);
      c.beginPath(); c.ellipse(0, -r * 0.55, r * 1.02, r * 0.88, 0, Math.PI, TAU); c.closePath(); fillInk(L.accColor, 2.5);
      c.strokeStyle = shade(L.accColor, -0.35); c.lineWidth = 3 * k; c.beginPath(); c.moveTo(-r * 0.98, -r * 0.7); c.lineTo(r * 0.98, -r * 0.7); c.stroke();
      break;
    }
    case 'tricorn': {
      c.beginPath(); c.moveTo(-r * 1.35, -r * 0.5); c.lineTo(-r * 0.95, -r * 1.3); c.quadraticCurveTo(-r * 0.4, -r * 0.95, 0, -r * 1.12); c.quadraticCurveTo(r * 0.5, -r * 1.0, r * 1.05, -r * 1.35);
      c.lineTo(r * 1.4, -r * 0.48); c.quadraticCurveTo(0, -r * 0.82, -r * 1.35, -r * 0.5); c.closePath(); fillInk(L.accColor, 2.5);
      c.strokeStyle = '#d4a640'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(-r * 1.25, -r * 0.56); c.quadraticCurveTo(0, -r * 0.86, r * 1.3, -r * 0.54); c.stroke();
      break;
    }
    case 'morion': { // crested steel helmet
      c.beginPath(); c.ellipse(0, -r * 0.6, r * 0.98, r * 0.8, 0, Math.PI, TAU); c.closePath(); fillInk(L.accColor, 2.5);
      c.beginPath(); c.moveTo(-r * 0.7, -r * 0.95); c.quadraticCurveTo(0, -r * 2.05, r * 0.7, -r * 0.95); c.closePath(); fillInk(shade(L.accColor, -0.1), 2.5);
      c.beginPath(); c.moveTo(-r * 1.55, -r * 1.0); c.quadraticCurveTo(0, -r * 0.2, r * 1.55, -r * 1.0); c.quadraticCurveTo(0, -r * 0.5, -r * 1.55, -r * 1.0); c.closePath(); fillInk(L.accColor, 2.5);
      break;
    }
    case 'kepi': { // military cap with a visor
      c.beginPath(); c.moveTo(-r * 0.98, -r * 0.42); c.lineTo(-r * 0.86, -r * 1.42); c.lineTo(r * 0.72, -r * 1.32); c.lineTo(r * 0.98, -r * 0.42); c.closePath(); fillInk(L.accColor, 2.5);
      c.beginPath(); c.moveTo(r * 0.9, -r * 0.48); c.lineTo(r * 1.55, -r * 0.3); c.lineTo(r * 0.85, -r * 0.3); c.closePath(); fillInk('#1a1a1a', 2);
      c.strokeStyle = '#d4a640'; c.lineWidth = 2.5 * k; c.beginPath(); c.moveTo(-r * 0.95, -r * 0.6); c.lineTo(r * 0.95, -r * 0.6); c.stroke();
      break;
    }
    case 'tophat': {
      c.beginPath(); c.ellipse(0, -r * 0.6, r * 1.3, r * 0.2, 0, 0, TAU); fillInk(L.accColor, 2.5);
      c.beginPath(); c.rect(-r * 0.75, -r * 2.05, r * 1.5, r * 1.45); fillInk(L.accColor, 2.5);
      c.fillStyle = '#7a1a1a'; c.fillRect(-r * 0.72, -r * 0.95, r * 1.44, r * 0.22);
      break;
    }
    case 'ofuda': {
      const sway = Math.sin(t * 2.2) * 0.08 + sw * 0.01;
      c.save(); c.translate(r * 0.62, -r * 0.62); c.rotate(-sway);
      c.beginPath(); c.rect(-r * 0.24, 0, r * 0.5, r * 1.45); fillInk(L.accColor, 2);
      c.strokeStyle = '#c0283a'; c.lineWidth = 2 * k;
      c.beginPath(); c.arc(r * 0.01, r * 0.35, r * 0.13, 0, TAU); c.moveTo(r * 0.01, r * 0.55); c.lineTo(r * 0.01, r * 1.25); c.moveTo(-r * 0.12, r * 0.8); c.lineTo(r * 0.14, r * 0.8); c.moveTo(-r * 0.1, r * 1.02); c.lineTo(r * 0.12, r * 1.02); c.stroke();
      c.restore();
      c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(E.main, 0.6); c.beginPath(); c.arc(r * 0.35, r * 0.15, r * 0.15, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
      break;
    }
  }
  c.restore();
}
const WEAPON_LEN = { odachi: 118, katana: 92, saber: 88, club: 82, sickle: 62, staff: 112, spear: 112, axe: 74, oshe: 70, musket: 110, whip: 96 };
function weaponPoints(sk, L) {
  if (sk.blade) return sk.blade; // paper characters (js/puppet.js) know where their blade is
  const d = [Math.sin(sk.w) * sk.facing, Math.cos(sk.w)], h = sk.hF, S = sk.S;
  const len = WEAPON_LEN[L.weapon] || 30;
  return [[h[0] + d[0] * len * 0.35 * S, h[1] + d[1] * len * 0.35 * S], [h[0] + d[0] * len * S, h[1] + d[1] * len * S]];
}
function drawWeapon(c, sk, L, E, glow) {
  const S = sk.S, h = sk.hF, f = sk.facing;
  const d = [Math.sin(sk.w) * f, Math.cos(sk.w)], n = [-d[1], d[0]];
  const Pp = (k, side = 0) => [h[0] + d[0] * k * S + n[0] * side * S, h[1] + d[1] * k * S + n[1] * side * S];
  switch (L.weapon) {
    case 'katana': case 'odachi': case 'saber': {
      const len = WEAPON_LEN[L.weapon];
      if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(E.main, 0.45); c.lineWidth = 12 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(...Pp(10)); c.lineTo(...Pp(len)); c.stroke(); c.restore(); }
      stroke2(c, [Pp(-14), Pp(6)], 5 * S, L.hilt || '#222', S);
      c.beginPath(); c.moveTo(...Pp(8, -3)); c.lineTo(...Pp(len - 10, -2.2)); c.lineTo(...Pp(len, 0)); c.lineTo(...Pp(len - 4, 2.2)); c.lineTo(...Pp(8, 2.6)); c.closePath();
      c.fillStyle = L.blade; c.fill(); c.lineWidth = 2 * S; c.strokeStyle = INK; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1 * S; c.beginPath(); c.moveTo(...Pp(12, -1)); c.lineTo(...Pp(len - 8, -0.8)); c.stroke();
      c.beginPath(); c.ellipse(...Pp(7), 6 * S, 3 * S, Math.atan2(d[1], d[0]) + Math.PI / 2, 0, TAU); c.fillStyle = '#d4a640'; c.fill(); c.lineWidth = 1.6 * S; c.strokeStyle = INK; c.stroke();
      break;
    }
    case 'fan': {
      const a = Math.atan2(d[1], d[0]), R = 30 * S;
      c.beginPath(); c.moveTo(h[0], h[1]); c.arc(h[0], h[1], R, a - 0.95, a + 0.95); c.closePath();
      c.fillStyle = L.blade; c.fill(); c.lineWidth = 2.4 * S; c.strokeStyle = INK; c.stroke();
      c.strokeStyle = rgba('#7a1745', 0.7); c.lineWidth = 1.2 * S;
      for (let i = -3; i <= 3; i++) { const b = a + i * 0.27; c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(h[0] + Math.cos(b) * R, h[1] + Math.sin(b) * R); c.stroke(); }
      c.beginPath(); c.arc(h[0], h[1], R * 0.82, a - 0.95, a + 0.95); c.strokeStyle = '#fff'; c.lineWidth = 1.5 * S; c.stroke();
      break;
    }
    case 'claws': {
      for (let i = -1; i <= 1; i++) {
        const b = Math.atan2(d[1], d[0]) + i * 0.28, e = [h[0] + Math.cos(b) * 24 * S, h[1] + Math.sin(b) * 24 * S];
        stroke2(c, [h, e], 3 * S, L.blade, S);
      }
      break;
    }
    case 'club': {
      c.beginPath(); c.moveTo(...Pp(-10, -3.5)); c.lineTo(...Pp(82, -7.5)); c.lineTo(...Pp(86, 0)); c.lineTo(...Pp(82, 7.5)); c.lineTo(...Pp(-10, 3.5)); c.closePath();
      c.fillStyle = L.blade; c.fill(); c.lineWidth = 2.5 * S; c.strokeStyle = INK; c.stroke();
      c.fillStyle = '#c9b48a'; for (let i = 0; i < 5; i++) { const p = Pp(30 + i * 12, (i % 2 ? 3.5 : -3.5)); c.beginPath(); c.arc(p[0], p[1], 2.2 * S, 0, TAU); c.fill(); }
      break;
    }
    case 'staff': {
      if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(E.main, 0.45); c.lineWidth = 12 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(...Pp(40)); c.lineTo(...Pp(112)); c.stroke(); c.restore(); }
      stroke2(c, [Pp(-38), Pp(108)], 5 * S, L.hilt || '#7a5230', S);
      [20, 60].forEach((k) => stroke2(c, [Pp(k), Pp(k + 6)], 7 * S, '#efe6d0', S));
      dot(c, Pp(112), 7 * S, L.blade, S);
      break;
    }
    case 'spear': {
      if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(E.main, 0.45); c.lineWidth = 12 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(...Pp(70)); c.lineTo(...Pp(114)); c.stroke(); c.restore(); }
      stroke2(c, [Pp(-34), Pp(82)], 4.5 * S, L.hilt || '#6a4422', S);
      c.beginPath(); c.moveTo(...Pp(78, 0)); c.quadraticCurveTo(...Pp(92, -7), ...Pp(116, 0)); c.quadraticCurveTo(...Pp(92, 7), ...Pp(78, 0)); c.closePath();
      c.fillStyle = L.blade; c.fill(); c.lineWidth = 2 * S; c.strokeStyle = INK; c.stroke();
      break;
    }
    case 'axe': case 'oshe': {
      const top = L.weapon === 'oshe' ? 62 : 70;
      stroke2(c, [Pp(-10), Pp(top + 4)], 5 * S, L.hilt || '#5a3a1a', S);
      const sides = L.weapon === 'oshe' ? [-1, 1] : [-1];
      sides.forEach((sd) => {
        c.beginPath(); c.moveTo(...Pp(top - 14, 2 * sd)); c.lineTo(...Pp(top - 20, 20 * sd)); c.quadraticCurveTo(...Pp(top - 2, 26 * sd), ...Pp(top + 12, 18 * sd)); c.lineTo(...Pp(top + 2, 2 * sd)); c.closePath();
        c.fillStyle = L.blade; c.fill(); c.lineWidth = 2.2 * S; c.strokeStyle = INK; c.stroke();
      });
      if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(E.main, 0.4); c.beginPath(); c.arc(...Pp(top - 4), 22 * S, 0, TAU); c.fill(); c.restore(); }
      break;
    }
    case 'musket': {
      if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(E.main, 0.5); c.beginPath(); c.arc(...Pp(100), 14 * S, 0, TAU); c.fill(); c.restore(); }
      stroke2(c, [Pp(-34), Pp(14)], 9 * S, L.hilt || '#5a3a1a', S);
      stroke2(c, [Pp(8), Pp(100)], 4 * S, L.blade || '#6a6e76', S);
      stroke2(c, [Pp(98, 2), Pp(114, 2)], 2 * S, '#d0d4d8', S);
      break;
    }
    case 'whip': {
      stroke2(c, [Pp(-8), Pp(20)], 5 * S, L.hilt || '#3a2a1a', S);
      c.beginPath(); c.moveTo(...Pp(20)); c.quadraticCurveTo(...Pp(58, 20), ...Pp(96, -6));
      c.lineCap = 'round'; c.lineWidth = 4.5 * S; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.4 * S; c.strokeStyle = L.blade || '#3a2a1a'; c.stroke();
      if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(E.main, 0.45); c.lineWidth = 9 * S; c.stroke(); c.restore(); }
      break;
    }
    case 'sickle': {
      stroke2(c, [Pp(-10), Pp(52)], 4.5 * S, L.hilt || '#5a4632', S);
      c.beginPath(); c.moveTo(...Pp(50, 0)); c.quadraticCurveTo(...Pp(70, -18), ...Pp(48, -34)); c.quadraticCurveTo(...Pp(60, -16), ...Pp(44, -2)); c.closePath();
      c.fillStyle = L.blade; c.fill(); c.lineWidth = 2 * S; c.strokeStyle = INK; c.stroke();
      break;
    }
  }
}

function fighterPose(f) {
  const idle = lerpPose(POSES.idle, POSES.idle2, (Math.sin(f.anim * 3.2) + 1) / 2);
  switch (f.state) {
    case 'enter': return lerpPose(POSES.crouch, idle, clamp(f.t / 0.4, 0, 1));
    case 'walk': return walkPose(f.walkP);
    case 'air': return f.vy > 0 ? POSES.air : lerpPose(POSES.air, POSES.fall, clamp(-f.vy / 600, 0, 1));
    case 'hurt': case 'launched': return POSES.hurt;
    case 'tell': return lerpPose(idle, POSES.castWind, clamp(f.t / 0.16, 0, 1));
    case 'guard': { const g = f.duck > 0 ? lerpPose(POSES.guard, POSES.duck, easeOut(f.duck)) : POSES.guard; return f.bstun > 0 ? lerpPose(g, POSES.hurt, 0.25) : g; }
    case 'down': case 'ko': return POSES.down;
    case 'victory': return lerpPose(idle, POSES.victory, clamp(f.t / 0.3, 0, 1));
    case 'action': {
      const a = f.action, keys = ACTIONS[a.kind].keys, res = (n) => (n === 'idle' ? idle : POSES[n]);
      let i = 0; while (i < keys.length - 1 && a.t > keys[i + 1][0]) i++;
      if (i >= keys.length - 1) return res(keys[keys.length - 1][1]);
      const k = clamp((a.t - keys[i][0]) / (keys[i + 1][0] - keys[i][0] || 1), 0, 1);
      return lerpPose(res(keys[i][1]), res(keys[i + 1][1]), easeOut(k));
    }
  }
  return idle;
}
function drawBody(c, f, sk, o = {}) {
  const L = f.L, S = sk.S, gy = o.gy ?? GROUND;
  c.save();
  c.globalAlpha *= (o.alpha ?? 1) * f.fade;
  let rot = 0, lying = false;
  if ((f.state === 'down' || f.state === 'ko') && f.y <= 0.5) { rot = -Math.PI / 2 * f.facing; lying = true; }
  else if (f.state === 'launched' || f.state === 'ko') rot = -clamp(f.t * 3, 0, 1) * 0.9 * f.facing;
  if (f.squash > 0) { const q = f.squash * 0.16, fy = gy - f.y; c.translate(f.x, fy); c.scale(1 + q, 1 - q); c.translate(-f.x, -fy); }
  if (rot) { c.translate(sk.hip[0], lying ? gy - f.y - 13 * S : sk.hip[1]); c.rotate(rot); c.translate(-sk.hip[0], -sk.hip[1]); }
  const mv = moveTurn(f), fy0 = gy - f.y; // spins and flips (js/puppet.js)
  if (mv.spin) { c.translate(f.x, fy0 - 62 * S); c.rotate(mv.spin); c.translate(-f.x, 62 * S - fy0); }
  if (mv.turn !== 1) { c.translate(f.x, 0); c.scale(mv.turn, 1); c.translate(-f.x, 0); }
  if (f.hitFlash > 0 && !o.noFlash && !Quality.low) c.filter = 'brightness(2.4) saturate(0.3)';
  const glow = f.state === 'action' && f.action && ['ult', 'rush', 'rise', 'thrust', 'launch', 'slam', 'atk3', 'smash', 'uppercut', 'backfist'].includes(f.action.kind);
  const mood = ['hurt', 'launched', 'down', 'ko'].includes(f.state) ? 'hurt' : f.state === 'action' ? 'fight' : '';
  drawHead(c, L, sk.head[0], sk.head[1], DIM.hr * S, sk.facing, sk.ht, f.anim, f.sway, 'back', f.E, mood);
  drawArm(c, sk.shB, sk.eB, sk.hB, L, true, S);
  drawLeg(c, sk.hipB, sk.kB, sk.fB, L, true, sk);
  drawLeg(c, sk.hipF, sk.kF, sk.fF, L, false, sk);
  drawTorso(c, sk, L, f.E);
  drawHead(c, L, sk.head[0], sk.head[1], DIM.hr * S, sk.facing, sk.ht, f.anim, f.sway, 'front', f.E, mood);
  drawWeapon(c, sk, L, f.E, glow);
  drawArm(c, sk.shF, sk.eF, sk.hF, L, false, S);
  c.restore();
}
function renderFighter(c, f, o = {}) {
  const pose = fighterPose(f);
  const sk = skel(f.x, o.gy ?? GROUND, f.y, pose, f.facing, (o.S || 1) * (f.size || 1));
  if (hasPuppet(f.def)) drawPuppet(c, f, pupSkel(f, sk, o.gy ?? GROUND), o);
  else if (f.def.sprite) drawSprite(c, f, sk, pose, o); else drawBody(c, f, sk, o);
  return sk;
}
// Lit fighter: the 2D rig drawn with a sense of volume. The fighter is drawn once into an offscreen picture, then
//  1. shaded: darker toward the feet and on the side away from the stage's key light, a warm/cool tint on the lit side;
//  2. rim-lit: a flat copy in the light's colour is laid just behind it, offset toward the light, so a bright edge
//     wraps the silhouette on that side (two copies, a sharp one and a soft one).
// No ctx.filter (too slow per frame). Low effects quality draws the plain rig.
// LT is the lighting look resolved for the stage (applyLighting in js/lighting.js): its key light sets the shading,
// its rim the edge light; Flat (no key) draws the plain rig. The gradients come ready-made from LT, in unit space.
const LIT = { off: null, sil: null };
function litBuf(name, w, h) {
  let b = LIT[name];
  if (!b || b.width < w || b.height < h) { b = LIT[name] = document.createElement('canvas'); b.width = Math.max(w, b ? b.width : 0); b.height = Math.max(h, b ? b.height : 0); }
  return b;
}
function renderFighterLit(c, f, LT, res) {
  if (Quality.low || !LT || !LT.shade || f.fade <= 0) return { sk: renderFighter(c, f), img: null };
  const s = f.size || 1, pose = fighterPose(f), sk = skel(f.x, GROUND, f.y, pose, f.facing, s);
  // the picture only needs to cover the fighter: the joints (and weapon) plus room for hair, hats and squash
  const paper = hasPuppet(f.def); if (paper) pupSkel(f, sk, GROUND);
  let x0, y0, bw, bh;
  const act = f.state === 'action' && f.action && ACTIONS[f.action.kind], turned = f.state === 'down' || f.state === 'ko' || f.state === 'launched' || !!(act && (act.spin || act.turn));
  if (paper) { bw = (turned ? 540 : 430) * s; bh = (turned ? 480 : 360) * s; x0 = f.x - bw / 2; y0 = GROUND - f.y - (turned ? 380 : 330) * s; }
  else if (turned) { bw = 560 * s; bh = 470 * s; x0 = f.x - bw / 2; y0 = GROUND - f.y - 360 * s; }
  else if (f.def.sprite) { bw = 330 * s; bh = 340 * s; x0 = f.x - bw / 2; y0 = GROUND - f.y - 300 * s; }
  else {
    const pts = [sk.hip, sk.chest, sk.head, sk.eF, sk.hF, sk.eB, sk.hB, sk.kF, sk.fF, sk.kB, sk.fB].concat(weaponPoints(sk, f.L));
    { const wl = (WEAPON_LEN[f.L.weapon] || 30) * 0.6 * s, wd = [Math.sin(sk.w) * sk.facing, Math.cos(sk.w)]; pts.push([sk.hF[0] - wd[0] * wl, sk.hF[1] - wd[1] * wl]); } // butt of a staff or spear
    let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
    for (const q of pts) { if (q[0] < a) a = q[0]; if (q[0] > cc) cc = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; }
    const m = 70 * s; x0 = a - m; y0 = b - m; bw = cc - a + m * 2; bh = d - b + m * 2;
  }
  const k = clamp(res || 1, 0.5, 2.2), pw = Math.ceil(bw * k), ph = Math.ceil(bh * k);
  const off = litBuf('off', pw, ph), o = off.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, pw + 2, ph + 2);
  o.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  if (paper) drawPuppet(o, f, sk, {}); else if (f.def.sprite) drawSprite(o, f, sk, pose, {}); else drawBody(o, f, sk, {});
  const dir = LT.key.dir || 1, cy = GROUND - f.y;
  o.globalCompositeOperation = 'source-atop';
  // top to bottom: a touch of light on the head and shoulders, shadow pooling toward the feet
  const ya = cy - 250 * s, vs = 250 * s + 10;
  o.save(); o.translate(0, ya); o.scale(1, vs); o.fillStyle = LT.grad.v; o.fillRect(x0, (y0 - ya) / vs, bw, bh / vs); o.restore();
  // across the body: shade on the far side from the light, the light's colour on the near side
  const xa = f.x - dir * 60 * s, hs = dir * 120 * s;
  o.save(); o.translate(xa, 0); o.scale(hs, 1); o.fillStyle = LT.grad.h; o.fillRect((x0 - xa) / hs, y0, bw / hs, bh); o.restore();
  o.globalCompositeOperation = 'source-over';
  // flat silhouette in the rim colour (only looks with a rim light)
  const sil = LT.rim ? litBuf('sil', pw, ph) : null;
  if (sil) {
    const q = sil.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(off, 0, 0, pw, ph, 0, 0, pw, ph);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = LT.rim.color; q.fillRect(0, 0, pw, ph); q.globalCompositeOperation = 'source-over';
  }
  const blit = (img, dx, dy) => c.drawImage(img, 0, 0, pw, ph, x0 + dx, y0 + dy, pw / k, ph / k);
  const a = c.globalAlpha;
  if (sil) for (const [ra, dx, dy] of LT.rim.passes) { c.globalAlpha = a * ra; blit(sil, dir * dx * s, dy * s); } // soft wide pass, then a sharp one
  c.globalAlpha = a; blit(off, 0, 0);
  return { sk, img: () => blit(off, 0, 0) };
}
// image fighters (Dean's illustrated characters): one picture, animated with lean, bob, squash and tilt
const SPRITES = {};
function spriteReady(def) { const im = SPRITES[def.id]; return !!(im && im.complete && im.naturalWidth); }
function drawSprite(c, f, sk, pose, o) {
  if (!spriteReady(f.def)) return;
  const img = SPRITES[f.def.id], S = sk.S, gy = o.gy ?? GROUND, h = 252 * S, w = (h * img.naturalWidth) / img.naturalHeight;
  c.save();
  c.globalAlpha *= (o.alpha ?? 1) * f.fade;
  c.translate(f.x, gy - f.y);
  const lying = (f.state === 'down' || f.state === 'ko') && f.y <= 0.5;
  let rot = clamp(pose.lean, -0.6, 0.6) * 0.45 * f.facing, dx = 0, dy = 0, sy = 1;
  if (lying) rot = -Math.PI / 2 * f.facing;
  else if (f.state === 'launched' || f.state === 'ko') rot = -clamp(f.t * 3, 0, 1) * 0.9 * f.facing;
  else if (f.state === 'hurt') rot = -0.18 * f.facing;
  else if (f.state === 'walk') { dy = -Math.abs(Math.sin(f.walkP * 0.5)) * 7 * S; rot += Math.sin(f.walkP * 0.5) * 0.05; }
  else if (f.state === 'victory') dy = -Math.abs(Math.sin(f.t * 7)) * 22 * S;
  else if (f.state === 'action') { dx = (sk.hF[0] - f.x) * 0.25; rot += 0.12 * f.facing; }
  else if (f.state === 'idle' || f.state === 'enter') sy = 1 + Math.sin(f.anim * 3.2) * 0.012;
  if (f.squash > 0) { const q = f.squash * 0.16; c.scale(1 + q, 1 - q); }
  c.translate(dx, dy);
  if (lying) { c.translate(0, -w * 0.45); c.rotate(rot); c.translate(0, h * 0.5 - w * 0.1); }
  else c.rotate(rot);
  c.scale(f.facing * (f.def.sprite.faces || 1), sy);
  if (f.hitFlash > 0 && !o.noFlash) c.filter = 'brightness(2.2) saturate(0.4)';
  c.drawImage(img, -w / 2, -h, w, h);
  c.restore();
}
