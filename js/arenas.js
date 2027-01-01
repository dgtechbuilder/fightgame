// Inkblade: the seven arenas: loading, sizing and drawing the picture layers painted in Blender.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== arenas
// Each arena is three layers (sky, landmark, ground), three screens wide, cut into tiles (arena-data.js, assets/arenas).
// Built for cheap phones: tiles are resized once to the screen's own pixels, then copied without scaling at whole-pixel
// positions, and tiles outside the view are skipped. That is about nine plain image copies a frame.
const HORIZON = 440;
// One per stage (STAGES in economy.js). amb: moving weather; reflect: the floor mirrors the fighters; dir and rim: side and
// colour of the key light; haze: fog colour; sky and floor: plain colours shown until the pictures have loaded.
const ARENAS = [
  { amb: 'embers', reflect: false, dir: 1, rim: '#ffb35a', haze: [253, 222, 158], sky: ['#d8584a', '#f9b965', '#fde0a0'], floor: '#d4804a' }, // KUSHABA: dusk sun on the right
  { amb: 'mist', reflect: true, dir: -1, rim: '#a8f2ff', haze: [236, 249, 231], sky: ['#3aa6a8', '#cdeedd', '#eefae8'], floor: '#67b6b2' },   // MAJI FALLS
  { amb: 'spray', reflect: true, dir: -1, rim: '#ffc890', haze: [255, 200, 154], sky: ['#5a4a92', '#f08a84', '#ffc89a'], floor: '#ecb78b' },  // PWANI COAST: sunset on the left
  { amb: 'snow', reflect: false, dir: 1, rim: '#bcc8ff', haze: [205, 218, 235], sky: ['#1f2f6b', '#6f8cc0', '#cfdcec'], floor: '#94a9c9' },   // MLIMA PASS: moon on the right
  { amb: 'dust', reflect: false, dir: -1, rim: '#ffe2a0', haze: [251, 208, 140], sky: ['#48a3b5', '#f3dfab', '#fbd08c'], floor: '#e6a362' },  // JANGWANI: sun on the left
  { amb: 'leaves', reflect: false, dir: 1, rim: '#d8ffb0', haze: [241, 245, 192], sky: ['#5fa86a', '#dcefa4', '#f3f6c4'], floor: '#9dbb72' }, // MSITU
  { amb: 'storm', reflect: true, dir: 1, rim: '#ffd9bd', haze: [238, 194, 175], sky: ['#4a4668', '#c596a0', '#f0c4b0'], floor: '#bf9391' },   // KILELE
];
const arenaOf = (ch) => ARENAS[ch % ARENAS.length];
const Arena = {
  k: -1, layers: null, px: 0, want: '', next: -1, warm: [],
  // Image scale (pixels per unit) for this device. The light set is enough for small or low-quality screens.
  scale() { return Math.min(1.5, Math.max(0.4, view.s * view.dpr)); },
  set(px) { return Quality.low || px <= 0.85 ? 'lite' : 'full'; },
  image(set, f) {
    return new Promise((done) => {
      const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = `assets/arenas/${set}/${f}.webp`;
    });
  },
  // Load an arena at a scale: every tile becomes a canvas whose edges sit on whole pixels, so neighbours meet exactly.
  build(k, set, px) {
    return Promise.all(ARENA_TILES[k].map(([name, speed, tiles]) => Promise.all(tiles.map(([f, x, y, w, h, opaque]) => this.image(set, f).then((im) => {
      if (!im) return null;
      const x0 = Math.round(x * px), y0 = Math.round(y * px), x1 = Math.round((x + w) * px), y1 = Math.round((y + h) * px);
      const cv = document.createElement('canvas'); cv.width = x1 - x0; cv.height = y1 - y0;
      const g = cv.getContext('2d', { alpha: !opaque }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height);
      return { cv, x: x0, y: y0, w: cv.width, h: cv.height };
    }))).then((t) => ({ name, speed, tiles: t.filter(Boolean) }))));
  },
  // Make stage ch the current arena, or refit it after the screen or the quality setting changed. Only one is kept in memory.
  use(ch) {
    const k = ch % ARENAS.length, px = this.scale(), set = this.set(px), want = `${k} ${set} ${px.toFixed(3)}`;
    if (want === this.want) return this.loading;
    this.want = want; if (k !== this.k) { this.k = k; this.layers = null; }
    return (this.loading = this.build(k, set, px).then((L) => { if (this.want === want) { this.layers = L; this.px = px; } }));
  },
  // Random stage for quick battle and training. The one after it is fetched ahead, so its fight opens with the art in place.
  pick() {
    const n = ARENAS.length, roll = () => Math.floor(Math.random() * n), k = this.next >= 0 ? this.next : roll();
    this.next = roll(); this.prefetch(this.next);
    return k;
  },
  prefetch(k) { const set = this.set(this.scale()); this.warm = ARENA_TILES[k].flatMap((L) => L[2]).map(([f]) => { const im = new Image(); im.src = `assets/arenas/${set}/${f}.webp`; return im; }); },
};
// Plain sky and floor, under the pictures until they arrive.
function arenaPlain(c, A, x, y, w, h) {
  const g = c.createLinearGradient(0, 0, 0, HORIZON); A.sky.forEach((s, i) => g.addColorStop(i / (A.sky.length - 1), s));
  c.fillStyle = g; c.fillRect(x, y, w, HORIZON - y); c.fillStyle = A.floor; c.fillRect(x, HORIZON, w, y + h - HORIZON);
}
// A still picture of a stage's middle screen (menu backdrop). The plain colours show first; .ready resolves once painted.
function stageBG(ch) {
  const k = ch % ARENAS.length; BG.stage = BG.stage || [];
  if (BG.stage[k]) return BG.stage[k];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  arenaPlain(g, ARENAS[k], 0, 0, W, H);
  cv.ready = Arena.build(k, 'lite', 1).then((L) => { L.forEach((l) => l.tiles.forEach((t) => g.drawImage(t.cv, t.x, t.y))); return L.every((l) => l.tiles.length); });
  return (BG.stage[k] = cv);
}
// Draw stage ch under the battle's camera transform; the camera looks at (cx, cy) with zoom z. Each layer follows the camera
// by its own speed. At rest (no zoom) tiles are copied pixel for pixel; during a punch-in or an ultimate they are scaled.
function drawArena(c, ch, cx, cy, z) {
  Arena.use(ch);
  const hw = W / 2 / z, hh = H / 2 / z, pan = cx - W / 2, LT = Lighting.cur, L = Arena.layers;
  if (!L) { arenaPlain(c, arenaOf(ch), cx - hw - 30, cy - hh - 30, hw * 2 + 60, hh * 2 + 60); return; }
  const m = c.getTransform(), px = Arena.px, k = m.a / px, exact = Math.abs(k - 1) < 0.0015, cw = c.canvas.width;
  for (const l of L) {
    const ox = m.a * pan * (1 - l.speed) + m.e, oy = m.f;
    c.save();
    if (exact) c.setTransform(1, 0, 0, 1, Math.round(ox), Math.round(oy)); else c.setTransform(k, 0, 0, k, ox, oy);
    for (const t of l.tiles) {
      const a = ox + t.x * k; if (a > cw || a + t.w * k < 0) continue;
      if (exact) c.drawImage(t.cv, t.x, t.y); else c.drawImage(t.cv, t.x, t.y, t.w + 0.7, t.h); // a hair wider, so no seam shows
    }
    c.restore();
    if (LT && LT.fog && l.name !== 'ground') drawLayerFog(c, LT, l.name, cx, z); // haze thickest over the sky layer
  }
  if (LT && LT.fog && !Quality.low) drawGroundMist(c, LT, cx, z);
  if (LT && LT.stageKey && !Quality.low) drawStageKey(c, LT, cx, cy, z);
}
