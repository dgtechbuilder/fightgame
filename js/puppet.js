// Inkblade: Paper characters: the illustrated roster drawn as flat 2D shapes on a bone rig (data in js/puppet-data.js).
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== the rig
// The art is drawn on a 1352 x 2000 board, feet at y 1850, facing left. A pose is one [x, y, turn, scaleX, scaleY, depth]
// per bone; turn is in degrees and swings a hanging limb forward when positive, the same way POSES angles do.
// Idle, walk, guard, hurt and win are baked moves. Everything else (attacks, skills, air, dash, knockdown) is worked out
// from POSES, so the paper fighters keep the exact timing and reach of the drawn rig.
const PUP = { K: 0.137, CX: 690, FOOT: 1850, B: PUPPETS.bones, N: PUPPETS.bones.length, ix: {}, cache: {}, face: {} };
PUP.B.forEach((b, i) => { PUP.ix[b[0]] = i; });
const PUP_REST = [0, 0, 0, 1, 1, 0];
const hasPuppet = (def) => !!def && def.puppet !== false && !!PUPPETS.chars[def.id];
function pupMove(name, f, loop = true) {
  const F = PUPPETS.moves[name], n = F.length - 1; f = loop ? ((f % n) + n) % n : clamp(f, 0, n);
  const i = Math.floor(f), t = f - i; return pupMix(F[i], F[Math.min(n, i + 1)], t);
}
function pupMix(a, b, t) {
  const o = new Array(PUP.N);
  for (let k = 0; k < PUP.N; k++) {
    const p = a[k] || PUP_REST, q = b[k] || PUP_REST;
    o[k] = p === q ? p : [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, p[3] + (q[3] - p[3]) * t, p[4] + (q[4] - p[4]) * t, p[5] + (q[5] - p[5]) * t];
  }
  return o;
}
// Turn a POSES entry (absolute limb angles) into a puppet pose.
function pupRetarget(P) {
  const ix = PUP.ix, B = PUP.B, D = 180 / Math.PI, o = PUP.B.map(() => [0, 0, 0, 1, 1, 0]), w = {};
  const rest = (n) => { const b = B[ix[n]]; return Math.atan2(-(b[4] - b[2]), b[5] - b[3]) * D; }; // angle of the bone as drawn
  const world = (n, par, a) => { w[n] = a; o[ix[n]][2] = a - (w[par] || 0); };
  world('hips', null, -P.lean * 0.3 * D); world('chest', 'hips', -P.lean * 0.75 * D); world('head', 'chest', -(P.lean * 0.3 + (P.head || 0) * 0.8) * D);
  const arm = (s, a) => { world(`arm${s}_u`, 'chest', a[0] * D - rest(`arm${s}_u`)); world(`arm${s}_l`, `arm${s}_u`, a[1] * D - rest(`arm${s}_l`)); };
  arm('F', P.aF); arm('B', P.aB); if (P.reach) o[ix.armB_u][4] = P.reach; if (P.reachF) o[ix.armF_u][4] = P.reachF; // a palm strike or stretched kick is drawn a little longer
  world('weap', 'armF_l', P.w * D - (360 + rest('weap')));
  o[ix.armF_u][5] = 40 * clamp((P.aF[0] - 0.45) / 0.35, 0, 1); // a raised near arm passes in front of the cloak
  // the art stands with its near leg back, so the pose's front leg drives the far leg
  const hip = B[ix.hips], legs = [['B', P.lF, P.kick || 1], ['F', P.lB, P.kickB || 1]].map(([s, l, long]) => {
    world(`thigh${s}`, 'hips', l[0] * D - rest(`thigh${s}`)); world(`shin${s}`, `thigh${s}`, l[1] * D - rest(`shin${s}`));
    const t = B[ix[`thigh${s}`]], k = B[ix[`shin${s}`]], f = B[ix[`foot${s}`]], r = w.hips / D, dx = t[2] - hip[2], dy = t[3] - hip[3];
    o[ix[`thigh${s}`]][4] = long;
    const l1 = Math.hypot(k[2] - t[2], k[3] - t[3]) * long, l2 = Math.hypot(f[2] - k[2], f[3] - k[3]) * long;
    return { i: ix[`foot${s}`], f, x: hip[2] + dx * Math.cos(r) - dy * Math.sin(r) - Math.sin(l[0]) * l1 - Math.sin(l[1]) * l2, y: hip[3] + dx * Math.sin(r) + dy * Math.cos(r) + Math.cos(l[0]) * l1 + Math.cos(l[1]) * l2, a: w[`shin${s}`] };
  });
  // stand the lower foot on the ground; the other one tips with its shin
  const drop = Math.min(...legs.map((l) => l.f[3] - l.y)), H = o[ix.hips]; H[1] = drop + (P.bob || 0) * 4;
  for (const l of legs) { const up = clamp((l.f[3] - l.y - drop) / 120, 0, 1), F = o[l.i]; F[0] = l.x - l.f[2]; F[1] = l.y + H[1] - l.f[3]; F[2] = clamp(l.a, -70, 140) * (0.25 + 0.75 * up); }
  return o;
}
const pupNamed = (n) => PUP.cache[n] || (PUP.cache[n] = pupRetarget(POSES[n]));
const pupEyes = (p, k) => { const o = p.slice(), e = PUP.ix.eyes, q = o[e] || PUP_REST; o[e] = [q[0], q[1], q[2], q[3], k, q[5]]; return o; };
// The pose for a fighter's state, mirroring fighterPose.
function pupStatePose(f) {
  const idle = pupMove('idle', f.anim * 24);
  switch (f.state) {
    case 'enter': return pupMix(pupNamed('crouch'), idle, clamp(f.t / 0.4, 0, 1));
    case 'walk': return pupMove('walk', (f.walkP / TAU) * 31);
    case 'air': return f.vy > 0 ? pupNamed('air') : pupMix(pupNamed('air'), pupNamed('fall'), clamp(-f.vy / 600, 0, 1));
    case 'hurt': return pupMove('hurt', 2 + f.t * 24, false);
    case 'launched': return pupMove('hurt', 5, false);
    case 'guard': { let g = pupMove('guard', f.anim * 24); if (f.duck > 0) g = pupMix(g, pupNamed('duck'), easeOut(f.duck)); return f.bstun > 0 ? pupMix(g, PUPPETS.moves.hurt[4], 0.25) : g; }
    case 'down': case 'ko': return pupEyes(pupNamed('down'), 0.12);
    case 'victory': return pupMix(idle, pupMove('win', f.t * 24), clamp(f.t / 0.2, 0, 1));
    case 'action': {
      const a = f.action, keys = ACTIONS[a.kind].keys, res = (n) => (n === 'idle' ? idle : pupNamed(n));
      let i = 0; while (i < keys.length - 1 && a.t > keys[i + 1][0]) i++;
      if (i >= keys.length - 1) return res(keys[keys.length - 1][1]);
      return pupMix(res(keys[i][1]), res(keys[i + 1][1]), easeOut(clamp((a.t - keys[i][0]) / (keys[i + 1][0] - keys[i][0] || 1), 0, 1)));
    }
  }
  return idle;
}
// Hair, hats and cloth trail behind with the fighter's sway.
const PUP_SWAY = [['hair1', 0.8], ['hair2', 1], ['cape', 0.35], ['star', 0.6], ['sash', 0.9], ['hat1', -0.5], ['hat2', -0.8], ['crest', -0.35]].map(([n, k]) => [PUP.ix[n], k]);
function puppetPose(f) {
  const p = pupStatePose(f), s = f.sway || 0;
  if (Math.abs(s) > 0.05) for (const [i, k] of PUP_SWAY) { const q = p[i] || PUP_REST; p[i] = [q[0], q[1], q[2] + s * k, q[3], q[4], q[5]]; }
  return p;
}
function pupMatrices(ps) {
  const M = new Array(PUP.N);
  for (let k = 0; k < PUP.N; k++) {
    const p = ps[k] || PUP_REST, b = PUP.B[k], r = p[2] * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), x = b[2], y = b[3];
    const A = cs * p[3], C = sn * p[3], E = -sn * p[4], F = cs * p[4], tx = x + p[0] - A * x - E * y, ty = y + p[1] - C * x - F * y, m = b[1] >= 0 ? M[b[1]] : null;
    M[k] = m ? [m[0] * A + m[2] * C, m[1] * A + m[3] * C, m[0] * E + m[2] * F, m[1] * E + m[3] * F, m[0] * tx + m[2] * ty + m[4], m[1] * tx + m[3] * ty + m[5]] : [A, C, E, F, tx, ty];
  }
  return M;
}
// Unpack a character once: rigid parts become ready-made paths, bending parts keep typed vertex lists.
function pupChar(id) {
  const C = PUPPETS.chars[id]; if (C.ready) return C;
  C.list = C.parts.map(([z, col, a, front, bone, rings]) => {
    const p = { z, col, a, front, bone }; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const st = bone >= 0 ? 2 : 3;
    for (const r of rings) for (let i = 0; i < r.length; i += st) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
    p.main = a === 1 && (x1 - x0) * (y1 - y0) > 9000; // big solid shapes: enough for reflections
    if (bone >= 0) { p.path = new Path2D(); for (const r of rings) { for (let i = 0; i < r.length; i += 2) i ? p.path.lineTo(r[i], r[i + 1]) : p.path.moveTo(r[i], r[i + 1]); p.path.closePath(); } }
    else p.rings = rings.map((r) => Int16Array.from(r));
    return p;
  });
  C.mix = new Float32Array(C.w.length * 6); C.parts = null; C.ready = true; return C;
}
// Draw the shapes in board units on the current transform.
function drawPuppetShapes(c, id, ps, lite) {
  const C = pupChar(id), M = pupMatrices(ps), W_ = C.w, X = C.mix, dz = (ps[PUP.ix.armF_u] || PUP_REST)[5];
  for (let i = 0; i < W_.length; i++) { // one blended matrix per weight set, shared by every vertex that uses it
    const w = W_[i], o = i * 6; let t = 0; for (let j = 1; j < w.length; j += 2) t += w[j];
    for (let n = 0; n < 6; n++) { let v = 0; for (let j = 0; j < w.length; j += 2) v += M[w[j]][n] * w[j + 1]; X[o + n] = v / t; }
  }
  const list = dz > 0.5 ? C.list.map((p) => [p.z + (p.front ? dz : 0), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) : C.list, alpha = c.globalAlpha;
  for (const p of list) {
    if (lite && !p.main) continue;
    c.globalAlpha = alpha * p.a; c.fillStyle = p.col;
    if (p.path) { const m = M[p.bone]; c.save(); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); c.fill(p.path, 'evenodd'); c.restore(); continue; }
    c.beginPath();
    for (const r of p.rings) {
      for (let i = 0; i < r.length; i += 3) { const x = r[i], y = r[i + 1], o = r[i + 2] * 6, u = X[o] * x + X[o + 2] * y + X[o + 4], v = X[o + 1] * x + X[o + 3] * y + X[o + 5]; if (i) c.lineTo(u, v); else c.moveTo(u, v); }
      c.closePath();
    }
    c.fill('evenodd');
  }
  c.globalAlpha = alpha; return M;
}
// Move the skeleton's hand and weapon to where the puppet's are, so slash trails start from the drawn blade.
function pupSkel(f, sk, gy) {
  const ps = (f._pp = puppetPose(f)), M = pupMatrices(ps), k = PUP.K * sk.S, m = M[PUP.ix.weap];
  const at = (x, y) => [f.x - f.facing * (m[0] * x + m[2] * y + m[4] - PUP.CX) * k, gy - f.y + (m[1] * x + m[3] * y + m[5] - PUP.FOOT) * k];
  sk.hF = at(860, 1168); const armed = f.L.weapon && f.L.weapon !== 'claws'; // bare hands and claws leave a short trail
  sk.blade = armed ? [at(925, 850), at(990, 560)] : [at(866, 1140), at(900, 990)];
  return sk;
}
// Moves that spin on the spot turn the paper figure like a card (turn: 1 to -1 and back); flips and rolls go head over heels.
function moveTurn(f) {
  const a = f.state === 'action' && f.action, A = a && ACTIONS[a.kind]; if (!A) return { turn: 1, spin: 0 };
  const q = A.turn ? clamp((a.t - A.turn[0]) / (A.turn[1] - A.turn[0]), 0, 1) : 0, cs = Math.cos(q * TAU);
  return { turn: Math.abs(cs) < 0.12 ? (cs < 0 ? -0.12 : 0.12) : cs, spin: A.spin ? easeOut(clamp(a.t / (A.dur * 0.85), 0, 1)) * TAU * (a.dir || f.facing) : 0 };
}
// Draw a paper fighter in the scene: same job as drawBody for the drawn rig.
function drawPuppet(c, f, sk, o = {}) {
  const S = sk.S, k = PUP.K * S, gy = o.gy ?? GROUND, fy = gy - f.y, ps = f._pp || puppetPose(f);
  c.save(); c.globalAlpha *= (o.alpha ?? 1) * f.fade;
  let rot = 0, lying = false;
  if ((f.state === 'down' || f.state === 'ko') && f.y <= 0.5) { rot = -Math.PI / 2 * f.facing; lying = true; }
  else if (f.state === 'launched' || f.state === 'ko') rot = -clamp(f.t * 3, 0, 1) * 0.9 * f.facing;
  c.translate(f.x, fy);
  const mv = moveTurn(f); if (mv.spin) { c.translate(0, -62 * S); c.rotate(mv.spin); c.translate(0, 62 * S); }
  if (f.squash > 0) { const q = f.squash * 0.16; c.scale(1 + q, 1 - q); }
  if (rot) { c.translate(0, lying ? -34 * S : -105 * S); c.rotate(rot); c.translate(0, 105 * S); }
  c.scale(-f.facing * k * mv.turn, k); c.translate(-PUP.CX, -PUP.FOOT);
  drawPuppetShapes(c, f.def.id, ps, (o.alpha ?? 1) < 0.3);
  c.restore();
}
// Dash afterimages: the pose is drawn once into a small picture, then only that picture is faded.
function drawPuppetGhost(c, p, alpha) {
  if (!p.img) {
    const q = 0.5, cv = document.createElement('canvas'); cv.width = 440 * q; cv.height = 350 * q; const g = cv.getContext('2d');
    g.scale(q, q); g.translate(220 - p.f.x, 330 - GROUND + p.f.y); drawPuppet(g, p.f, p.sk, {}); p.img = cv;
  }
  c.globalAlpha = alpha; c.drawImage(p.img, p.f.x - 220, GROUND - p.f.y - 330, 440, 350);
}
// Head and shoulders for the round portraits, drawn once per character.
function puppetFace(id) {
  if (PUP.face[id]) return PUP.face[id];
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.scale(-0.4, 0.4); g.translate(-860, -20); drawPuppetShapes(g, id, PUPPETS.moves.idle[0]); // turned to face right
  return (PUP.face[id] = cv);
}
