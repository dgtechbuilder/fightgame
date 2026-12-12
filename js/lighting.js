// Inkblade: Lighting looks for the fights (Flat, Key light, Fill + rim, Glow + fog), picked in Settings and saved per device.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
// Everything here runs at draw time, so it may use names from later files (STAGE_LIGHT, HORIZON, PARALLAX, PU_BY...).
'use strict';
// ============================================================== looks
// Same ids, labels and order in every Kunta Content game. Parameter names follow the shared lighting spec:
//   ambient   0..1, how much even light there is (less ambient = darker feet and floor side)
//   key       { color, intensity, dir }: the stage's main light; colour and side come from the stage (STAGE_LIGHT)
//   fill      0..1, how much the side away from the key is lifted
//   rim       { color, intensity, width }: bright edge on the key side of each fighter, in the light's colour
//   glow      { strength }: bright things glow (hits, skills, ultimates, projectiles, power-ups, stage lights)
//   fog       { color, near, far, density }: haze laid between the parallax layers, thicker on far layers
// shadow (cast/contact strength) and vignette/stageKey are this renderer's own extras.
const LIGHTING_KEY = 'inkblade-lighting';
const LIGHTING_DEFAULT = 'rim'; // Fill + rim is the look the game already had (key shading plus a rim light)
const LIGHTING_LOOKS = [
  { id: 'flat', label: 'Flat', ambient: 1, key: null, fill: 1, rim: null, glow: { strength: 0 }, fog: null,
    shadow: null, vignette: false, stageKey: 0 },
  { id: 'key', label: 'Key light', ambient: 0.35, key: { intensity: 0.9 }, fill: 0.4, rim: null, glow: { strength: 0 }, fog: null,
    shadow: { cast: 0.5, len: 1.6, w: 1.3, contact: 0.6 }, vignette: true, stageKey: 1, terminator: true },
  { id: 'rim', label: 'Fill + rim', ambient: 0.6, key: { intensity: 0.6 }, fill: 0.5, rim: { intensity: 1, width: 1 }, glow: { strength: 0 }, fog: null,
    shadow: { cast: 0.34, len: 1, w: 1, contact: 0.5 }, vignette: true, stageKey: 0 },
  { id: 'glow', label: 'Glow + fog', ambient: 0.6, key: { intensity: 0.6 }, fill: 0.5, rim: { intensity: 1.1, width: 1.15 }, glow: { strength: 1 },
    fog: { near: 0.25, far: 1, density: 0.42 }, shadow: { cast: 0.34, len: 1, w: 1, contact: 0.5 }, vignette: true, stageKey: 0 },
];
const LIGHTING_IDS = LIGHTING_LOOKS.map((l) => l.id);
const Lighting = {
  looks: LIGHTING_LOOKS, id: LIGHTING_DEFAULT, cur: null, cache: {},
  valid(id) { return LIGHTING_IDS.includes(id); },
  load() { let v = null; try { v = localStorage.getItem(LIGHTING_KEY); } catch (e) { /* storage unavailable */ } this.id = this.valid(v) ? v : LIGHTING_DEFAULT; return this.id; },
  get() { return this.id; },
  set(id) {
    this.id = this.valid(id) ? id : LIGHTING_DEFAULT; this.cur = null;
    try { localStorage.setItem(LIGHTING_KEY, this.id); } catch (e) { /* storage unavailable */ }
    return this.id;
  },
  cycle() { return this.set(LIGHTING_IDS[(LIGHTING_IDS.indexOf(this.id) + 1) % LIGHTING_IDS.length]); },
  look(id = this.id) { return LIGHTING_LOOKS[Math.max(0, LIGHTING_IDS.indexOf(id))]; },
  label() { return this.look().label; },
};
Lighting.load();
function getLighting() { return Lighting.get(); }
function setLighting(id) { return Lighting.set(id); }
const r3 = (v) => Math.round(v * 1000) / 1000;
// The look resolved for one stage: the stage's light side and colour filled in, the shading numbers worked out, and
// every gradient made once (in unit space, stretched with transforms), so nothing is allocated while drawing.
function lightingFor(id, ch) {
  const k = ch % STAGE_LIGHT.length, ck = id + ':' + k;
  if (Lighting.cache[ck]) return Lighting.cache[ck];
  const look = Lighting.look(id), SL = STAGE_LIGHT[k], dir = SL.dir || 1, col = SL.rim;
  const R = {
    id: look.id, ambient: look.ambient, fill: look.fill, glow: look.glow, vignette: look.vignette, stageKey: look.stageKey,
    key: look.key ? { color: col, intensity: look.key.intensity, dir } : null,
    rim: look.rim ? { color: col, intensity: look.rim.intensity, width: look.rim.width } : null,
    fog: null, shadow: look.shadow, shade: null, grad: {}, ch: k,
  };
  const hz = stageLayers(k).haze || [200, 200, 210], haze = (a) => `rgba(${hz[0]},${hz[1]},${hz[2]},${a})`;
  if (look.fog) R.fog = Object.assign({ color: haze(1) }, look.fog);
  const lin = (vertical, stops) => { const g = ctx.createLinearGradient(0, 0, vertical ? 0 : 1, vertical ? 1 : 0); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; };
  if (R.key) {
    // numbers tuned so Fill + rim gives exactly the shading the game shipped with (top 0.07, feet 0.34, sides 0.3 / 0.14)
    const I = R.key.intensity, S = R.shade = { top: r3(0.07 * I / 0.6), feet: r3(0.34 * (1 - look.ambient) / 0.4), dark: r3(I * (1 - look.fill)), lit: r3(0.14 * I / 0.6) };
    R.grad.v = lin(true, [[0, `rgba(255,255,255,${S.top})`], [0.5, 'rgba(0,0,0,0)'], [1, `rgba(8,4,24,${S.feet})`]]);
    R.grad.h = lin(false, look.terminator // key light: a firmer line between the lit and the dark side
      ? [[0, `rgba(10,6,30,${S.dark})`], [0.4, `rgba(10,6,30,${r3(S.dark * 0.75)})`], [0.56, 'rgba(0,0,0,0)'], [1, rgba(col, S.lit)]]
      : [[0, `rgba(10,6,30,${S.dark})`], [0.5, 'rgba(0,0,0,0)'], [1, rgba(col, S.lit)]]);
  }
  if (R.rim) { const I = R.rim.intensity, w = R.rim.width; R.rim.passes = [[r3(0.3 * I), 6.5 * w, -4.5 * w], [r3(0.85 * I), 3 * w, -2.2 * w]]; }
  if (R.shadow) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(5,8,18,${R.shadow.cast})`); g.addColorStop(1, 'rgba(5,8,18,0)'); R.grad.cast = g; R.contact = `rgba(4,6,14,${R.shadow.contact})`; }
  if (R.stageKey) {
    // the stage under a hard key light: the side away from the light sinks, the near side takes a touch of its colour
    const away = 'rgba(4,6,16,0.42)', mid = 'rgba(4,6,16,0.08)', near = rgba(col, 0.07);
    R.grad.stage = lin(false, dir > 0 ? [[0, away], [0.62, mid], [1, near]] : [[0, near], [0.38, mid], [1, away]]);
  }
  if (R.fog) {
    const c0 = haze(0), c1 = haze(1);
    R.grad.fog = lin(true, [[0, c0], [0.8, c1], [1, c0]]);   // laid over a layer from y 40 to just below the horizon
    R.grad.mist = lin(true, [[0, c0], [0.4, c1], [1, c0]]);  // a low band where the floor meets the scenery
  }
  return (Lighting.cache[ck] = R);
}
// Apply hook: Battle.draw calls this once per frame with its stage; everything else reads Lighting.cur.
function applyLighting(ch) { return (Lighting.cur = lightingFor(Lighting.id, ch)); }

// ============================================================== stage
// Fill a unit-space gradient over a world rectangle (vertical gradients run y0 -> y1, horizontal ones x0 -> x1).
function fillUnit(c, g, x0, y0, x1, y1, vertical) {
  c.save();
  if (vertical) { c.translate(0, y0); c.scale(1, y1 - y0); c.fillStyle = g; c.fillRect(x0, 0, x1 - x0, 1); }
  else { c.translate(x0, 0); c.scale(x1 - x0, 1); c.fillStyle = g; c.fillRect(0, y0, 1, y1 - y0); }
  c.restore();
}
// Fog over one parallax layer (called by drawStageParallax right after the layer is drawn). Depth: far 1, mid 0.6, near 0.3.
const FOG_DEPTH = { far: 1, mid: 0.6, near: 0.3 };
function drawLayerFog(c, LT, layer, py, cx, z) {
  const F = LT.fog, d = FOG_DEPTH[layer], t = clamp((d - F.near) / Math.max(0.01, F.far - F.near), 0, 1);
  const a = F.density * (0.25 + 0.75 * t); if (a <= 0.005) return;
  const k = 1 - PARALLAX[layer], hw = W / 2 / z + 20;
  c.globalAlpha = a; fillUnit(c, LT.grad.fog, cx - hw, 40 + py * k, cx + hw, HORIZON + 40 + py * k, true); c.globalAlpha = 1;
}
function drawGroundMist(c, LT, cx, z) {
  const hw = W / 2 / z + 20;
  c.globalAlpha = LT.fog.density * 0.45; fillUnit(c, LT.grad.mist, cx - hw, HORIZON - 34, cx + hw, HORIZON + 46, true); c.globalAlpha = 1;
}
// Low effects quality: one fog band over the flat painting.
function drawFogLow(c, LT) { c.globalAlpha = LT.fog.density * 0.6; fillUnit(c, LT.grad.fog, 0, 120, W, HORIZON + 50, true); c.globalAlpha = 1; }
// Key light on the scenery (Key light look, high quality): darker on the side away from the light.
function drawStageKey(c, LT, cx, cy, z) {
  const hw = W / 2 / z + 4, hh = H / 2 / z + 4;
  fillUnit(c, LT.grad.stage, cx - hw, cy - hh, cx + hw, cy + hh, false);
}

// ============================================================== glow
// Glow sprites: one soft white radial picture, tinted once per colour and cached. Drawn with 'lighter' compositing,
// so a glow costs one drawImage (no shadowBlur, no per-frame gradients).
const GLOW = { base: null, tint: new Map() };
function glowSprite(col) {
  let s = GLOW.tint.get(col);
  if (s) return s;
  if (!GLOW.base) {
    const b = GLOW.base = document.createElement('canvas'); b.width = b.height = 128; const g = b.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.22, 'rgba(255,255,255,0.62)'); r.addColorStop(0.55, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }
  if (GLOW.tint.size > 64) GLOW.tint.clear(); // colours come from fixed tables; this only guards against surprises
  s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d');
  g.drawImage(GLOW.base, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 128, 128);
  GLOW.tint.set(col, s);
  return s;
}
// caller sets 'lighter'; sy squashes the glow vertically (floor glows)
function glowAt(c, col, x, y, r, a, sy = 1) {
  if (a <= 0.01 || r <= 1) return;
  c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - r, y - r * sy, r * 2, r * 2 * sy);
}
// Light sources painted into each stage (in the layer's own coordinates), so they bloom in Glow + fog.
const STAGE_GLOWS = [
  [['far', 900, 330, 300, '#ffb35a', 0.55]],                                           // KUSHABA: low sun
  [['mid', 645, 420, 240, '#c8f6ff', 0.32], ['near', 250, 300, 120, '#c8f6ff', 0.2], ['near', 1055, 320, 110, '#c8f6ff', 0.2]], // MAJI FALLS: spray
  [['far', 420, 320, 270, '#ffc890', 0.6]],                                            // PWANI COAST: sunset
  [['far', 1020, 90, 190, '#d8d0ff', 0.55]],                                           // MLIMA PASS: moon
  [['far', 640, 160, 330, '#ffe2a0', 0.5]],                                            // JANGWANI: sun
  [['far', 170, 20, 170, '#d8ffb0', 0.3], ['far', 610, 20, 170, '#d8ffb0', 0.3], ['far', 1050, 20, 170, '#d8ffb0', 0.3]], // MSITU: light shafts
  [['far', 885, 140, 230, '#d4e0ff', 0.22, 'storm'], ['near', 180, 210, 70, '#ff4a3a', 0.45], ['near', 1100, 210, 70, '#ff4a3a', 0.45]], // KILELE
];
function drawStageGlow(c, B, LT) {
  const list = STAGE_GLOWS[LT.ch]; if (!list) return;
  const t = B.time || 0, px = Quality.low ? 0 : B.cam.x - W / 2, py = Quality.low ? 0 : B.cam.y - H / 2, s = LT.glow.strength;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < list.length; i++) {
    const [layer, x, y, r, col, a, kind] = list[i], k = 1 - PARALLAX[layer];
    let al = a * s * (0.86 + 0.14 * Math.sin(t * 1.3 + i * 2));
    if (kind === 'storm') { const ph = t % 6.5; if (ph < 0.18) al += 0.7 * (1 - ph / 0.18); }
    glowAt(c, col, x + px * k, y + py * k, r, al);
  }
  c.restore();
}
const SKILL_GLOW = { rush: 0.8, wave: 0.9, rise: 0.8, burst: 1, rain: 0.9, ult: 1.3 };
// A fighter mid skill or ultimate gives off its element's light.
function drawFighterGlow(c, f, B, LT) {
  const a = f.action, g = a && f.state === 'action' ? SKILL_GLOW[a.kind] : 0;
  if (!g || !f.onField) return;
  const s = f.size || 1, cy = GROUND - f.y - 110 * s, pulse = 0.85 + 0.15 * Math.sin((B.time || 0) * 14);
  c.save(); c.globalCompositeOperation = 'lighter';
  glowAt(c, f.E.main, f.x, cy, 210 * s * (a.kind === 'ult' ? 1.25 : 1), 0.42 * g * pulse * LT.glow.strength);
  glowAt(c, f.E.main, f.x, GROUND + 2, 150 * s, 0.4 * g * LT.glow.strength, 0.22);
  c.restore();
}
// Under the fighters: power-up glows, power-up wearers' floor glow, and skill/ultimate auras.
function drawGlowUnder(c, B, LT) {
  const s = LT.glow.strength;
  c.save(); c.globalCompositeOperation = 'lighter';
  const P = B.pu, it = P && P.item;
  if (it && typeof PU_BY !== 'undefined') {
    const d = PU_BY[it.k], blink = it.landed && it.t > PU_LIFE - 2.5 && Math.floor(it.t * 8) % 2;
    if (d && !blink) {
      const bob = it.landed ? Math.sin(B.time * 4) * 5 : 0, y = GROUND - it.y - 34 + bob;
      glowAt(c, d.col, it.x, y, 120, 0.5 * s * (0.85 + 0.15 * Math.sin(B.time * 5)));
      if (it.landed) glowAt(c, d.col, it.x, GROUND + 3, 90, 0.45 * s, 0.2);
    }
  }
  for (const T of B.teams) for (const f of T.f) {
    if (!f.onField || !f.buff || typeof PU_BY === 'undefined') continue;
    const d = PU_BY[f.buff.k]; if (d) glowAt(c, d.col, f.x, GROUND + 2, 120 * (f.size || 1), 0.4 * s, 0.22);
  }
  c.restore();
  for (const T of B.teams) { const f = T.f[T.active]; if (f && (!B.cine || B.cine.f !== f)) drawFighterGlow(c, f, B, LT); }
}
// Over everything in the world: hits, slashes, bursts, bolts and projectiles bloom. Capped per frame.
function drawGlowOver(c, B, LT) {
  const s = LT.glow.strength; let budget = Quality.low ? 14 : 48;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const p of B.proj) { if (budget-- <= 0) break; glowAt(c, p.E.main, p.x, GROUND - p.y, p.r * 4.2, 0.55 * s); }
  const L = FX.list;
  for (let i = L.length - 1; i >= 0 && budget > 0; i--) {
    const p = L[i], k = p.t / p.life, a = 1 - k;
    switch (p.type) {
      case 'impact': glowAt(c, p.color, p.x, p.y, p.size * 2.4, 0.65 * a * s); break;
      case 'flare': glowAt(c, p.color, p.x, p.y, p.size * 1.8, 0.6 * a * s); break;
      case 'slash': glowAt(c, p.color, p.x, p.y, p.size * 1.1, 0.5 * a * s); break;
      case 'star': glowAt(c, p.color, p.x, p.y, p.size * 2.6, 0.55 * a * s); break;
      case 'arc': glowAt(c, p.color, p.x, p.y, p.r * 1.5, 0.35 * a * s); break;
      case 'pillar': { const h = p.h || 600; glowAt(c, p.color, p.x, p.y - h / 2, p.size * 3, 0.45 * a * s, h / (p.size * 6)); break; }
      case 'bolt': { const q = p.pts[p.pts.length >> 1]; if (q) glowAt(c, p.color, q[0], q[1], 260, 0.5 * a * s, 1.6); break; }
      case 'ring': { // upright rings only; the flat floor rings are already bright enough
        if (p.flat && p.flat <= 0.5) continue;
        glowAt(c, p.color, p.x, p.y, lerp(p.size, p.r1, easeOut(k)) * 1.25, 0.3 * a * s); break;
      }
      default: continue;
    }
    budget--;
  }
  c.restore();
}
