/* Inkblade: Night Hunters
 * A small 2D tag-team fighting game in a chibi stick-fighter / ink-brush style.
 * Plain canvas, no dependencies. Logical resolution 1280x600, scaled to fit.
 */
'use strict';
(() => {
// ============================================================== utils
const W = 1280, H = 600, GROUND = 478, LEFT = 70, RIGHT = 1210, GRAV = 2500;
const TAU = Math.PI * 2, INK = '#16121c';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shade(hex, amt) {
  const c = parseInt(hex.slice(1), 16);
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round(r + (f - r) * p); g = Math.round(g + (f - g) * p); b = Math.round(b + (f - b) * p);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function rgba(hex, a) {
  const c = parseInt(hex.slice(1), 16);
  return `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ============================================================== canvas
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { s: 1, x: 0, y: 0, dpr: 1, cw: 1, ch: 1 };
// Phone notches and home bars: read the CSS safe-area insets from a hidden probe and keep the game inside them.
// Testing hook: ?safe=L,R,B fakes insets in CSS px.
const safeProbe = document.createElement('div');
safeProbe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.body.appendChild(safeProbe);
function safeInsets() {
  const fake = /[?&]safe=([\d.]+),([\d.]+),([\d.]+)/.exec(location.search);
  if (fake) return { l: +fake[1], r: +fake[2], t: 0, b: +fake[3] };
  const cs = getComputedStyle(safeProbe), n = (v) => parseFloat(v) || 0;
  return { l: n(cs.paddingLeft), r: n(cs.paddingRight), t: n(cs.paddingTop), b: n(cs.paddingBottom) };
}
function resize() {
  const r = canvas.getBoundingClientRect();
  view.cw = Math.max(1, r.width); view.ch = Math.max(1, r.height);
  view.dpr = Math.min(window.devicePixelRatio || 1, Quality.low ? 1 : 2);
  canvas.width = Math.round(view.cw * view.dpr);
  canvas.height = Math.round(view.ch * view.dpr);
  // fit the 1280x600 stage into the safe rect, centred; the notch and home-bar strips stay dark
  const ins = safeInsets(), sw = Math.max(1, view.cw - ins.l - ins.r), sh = Math.max(1, view.ch - ins.t - ins.b);
  view.s = Math.min(sw / W, sh / H);
  view.x = ins.l + (sw - W * view.s) / 2;
  view.y = ins.t + (sh - H * view.s) / 2;
}
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
window.addEventListener('resize', resize);
function toWorld(cx, cy) {
  const r = canvas.getBoundingClientRect();
  return { x: (cx - r.left - view.x) / view.s, y: (cy - r.top - view.y) / view.s };
}
const FONT = '"Bangers", Impact, "Arial Black", sans-serif';
const BRUSH = '"Permanent Marker", "Bangers", Impact, sans-serif';
// Starts from the primary pointer, then follows whatever the player last used (touchscreen laptops, Bluetooth keyboards).
let isTouch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

// ============================================================== save
const Save = {
  data: { wins: 0, best: 0, diff: 1, sound: true, order: [0, 1, 2], quality: 'auto',
    coins: 100, gems: 100, owned: [0, 1, 2], levels: {}, player: 'Player123', names: {}, story: [], daily: null, offerEnd: 0, offerBought: false, adsRemoved: false },
  load() { try { const s = JSON.parse(localStorage.getItem('inkblade-save') || 'null'); if (s) Object.assign(this.data, s); } catch (e) { /* storage unavailable */ } },
  store() { try { localStorage.setItem('inkblade-save', JSON.stringify(this.data)); } catch (e) { /* storage unavailable */ } },
};
Save.load();

// ============================================================== quality / performance
// 'auto' starts on high and drops to low if the battle runs slowly; 'high' and 'low' are fixed.
// Low: 1x pixel ratio, no water reflections, no afterimages, fewer particles, no hit-flash filter.
const Quality = {
  low: Save.data.quality === 'low', ema: 16.7, slowFor: 0, notice: 0, showFps: /[?&]fps\b/.test(location.search), fps: 60, fpsAcc: 0, fpsN: 0,
  set(mode) { Save.data.quality = mode; Save.store(); this.low = mode === 'low'; this.slowFor = 0; resize(); },
  cycle() { const m = ['auto', 'high', 'low']; this.set(m[(m.indexOf(Save.data.quality) + 1) % m.length]); },
  label() { return Save.data.quality.toUpperCase() + (Save.data.quality === 'auto' ? (this.low ? ' (LOW)' : ' (HIGH)') : ''); },
  // called every frame with the real frame interval in ms
  sample(ms, inBattle) {
    if (ms > 100) return; // tab switch or hitch; not a sign of a slow device
    this.ema += (ms - this.ema) * 0.05;
    this.fpsAcc += ms; this.fpsN++;
    if (this.fpsAcc >= 500) { this.fps = Math.round(1000 * this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    if (this.notice > 0) this.notice -= ms / 1000;
    if (Save.data.quality !== 'auto' || this.low || !inBattle) { this.slowFor = 0; return; }
    this.slowFor = this.ema > 26 ? this.slowFor + ms / 1000 : 0;  // under ~38 fps for 2.5 s straight
    if (this.slowFor > 2.5) { this.low = true; this.notice = 3; resize(); }
  },
};

// ============================================================== audio (synthesised)
const Sound = {
  ac: null, master: null, wet: null, noise: null, on: Save.data.sound, pv: 1, send: 0,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ac = new AC();
      // master -> compressor (keeps stacked hits punchy without clipping)
      const comp = this.ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.18;
      comp.connect(this.ac.destination);
      this.master = this.ac.createGain(); this.master.gain.value = 0.5; this.master.connect(comp);
      const len = this.ac.sampleRate; const b = this.ac.createBuffer(1, len, this.ac.sampleRate); const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
      // small generated room reverb, used as a send for big impacts
      const rl = Math.floor(this.ac.sampleRate * 1.1), ir = this.ac.createBuffer(2, rl, this.ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const id = ir.getChannelData(ch); for (let i = 0; i < rl; i++) id[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
      const conv = this.ac.createConvolver(); conv.buffer = ir;
      this.wet = this.ac.createGain(); this.wet.gain.value = 0.55; this.wet.connect(conv); conv.connect(this.master);
    } catch (e) { this.ac = null; }
  },
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
  out(g) { g.connect(this.master); if (this.send > 0) { const s = this.ac.createGain(); s.gain.value = this.send; g.connect(s); s.connect(this.wet); } },
  tone(type, f0, f1, dur, vol, delay = 0) {
    const ac = this.ac, t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0 * this.pv, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * this.pv), t + dur);
    this.env(g, t, 0.004, vol, dur); o.connect(g); this.out(g); o.start(t); o.stop(t + dur + 0.05);
  },
  hiss(dur, vol, type, f0, f1, q = 1, delay = 0) {
    const ac = this.ac, t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0 * this.pv, t); f.frequency.exponentialRampToValueAtTime(f1 * this.pv, t + dur);
    this.env(g, t, 0.003, vol, dur); s.connect(f); f.connect(g); this.out(g); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  },
  // opt: { el: element layer, n: combo count, blade: true for edged weapons }
  play(n, opt = {}) {
    if (!this.on || !this.ac) return;
    const varied = !['ui', 'win', 'lose', 'rank', 'tick'].includes(n);
    this.pv = varied ? rand(0.93, 1.07) : 1; this.send = 0;
    try {
      switch (n) {
        case 'swing': this.hiss(0.12, 0.22, 'bandpass', 3200, 700, 2); this.hiss(0.08, 0.08, 'highpass', 5000, 2500, 1, 0.02); break;
        case 'swingHeavy': this.hiss(0.22, 0.32, 'bandpass', 2200, 260, 1.6); this.tone('sine', 220, 90, 0.18, 0.08); break;
        case 'hit':
          this.tone('sine', 200, 58, 0.13, 0.55);
          this.hiss(0.05, 0.34, 'highpass', 4200, 2200, 0.8);
          this.hiss(0.09, 0.26, 'lowpass', 2800, 350);
          this.tone('square', 900, 260, 0.03, 0.05);
          break;
        case 'heavy':
          this.send = 0.35;
          this.tone('sine', 150, 34, 0.34, 0.85);
          this.hiss(0.06, 0.4, 'highpass', 3600, 1800, 0.7);
          this.hiss(0.24, 0.5, 'lowpass', 2600, 140);
          this.tone('square', 85, 38, 0.16, 0.1);
          break;
        case 'finisher':
          this.send = 0.6;
          this.tone('sine', 120, 28, 0.6, 0.9);
          this.hiss(0.08, 0.45, 'highpass', 5000, 2000, 0.7);
          this.hiss(0.45, 0.5, 'lowpass', 3000, 90);
          this.tone('triangle', 2400, 1900, 0.45, 0.05, 0.02);
          this.tone('sawtooth', 300, 60, 0.35, 0.06);
          break;
        case 'slice': this.hiss(0.09, 0.24, 'bandpass', 6500, 2400, 3); this.tone('triangle', 1900, 1300, 0.07, 0.045); break;
        case 'el':
          switch (opt.el) {
            case 'water': this.hiss(0.2, 0.22, 'bandpass', 1800, 380, 2.2, 0.01); this.tone('sine', 520, 1300, 0.07, 0.07, 0.02); break;
            case 'blossom': this.tone('triangle', 1320, 1320, 0.22, 0.05, 0.01); this.tone('triangle', 1760, 1760, 0.26, 0.04, 0.04); break;
            case 'thunder': this.hiss(0.12, 0.24, 'highpass', 3000, 7500, 1, 0.005); this.tone('square', 1400, 180, 0.09, 0.045); break;
            case 'shadow': this.tone('sawtooth', 130, 55, 0.24, 0.07); this.hiss(0.22, 0.2, 'lowpass', 700, 90); break;
            case 'fire': this.hiss(0.28, 0.26, 'lowpass', 3400, 500, 1.2); this.hiss(0.15, 0.1, 'highpass', 6000, 3000, 1, 0.05); break;
            case 'frost': this.tone('sine', 2600, 2500, 0.13, 0.05, 0.01); this.tone('sine', 3500, 3400, 0.1, 0.04, 0.05); this.hiss(0.06, 0.12, 'highpass', 6000, 4000); break;
          }
          break;
        case 'tick': { const k = Math.min(opt.n || 0, 30); this.tone('triangle', 520 * Math.pow(2, k / 14), 520 * Math.pow(2, k / 14) * 1.02, 0.07, 0.05); break; }
        case 'rank':
          this.send = 0.5;
          [0, 4, 7, 12].forEach((s, i) => this.tone('triangle', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), 0.22, 0.09, i * 0.055));
          this.hiss(0.5, 0.12, 'highpass', 4000, 9000, 1, 0.1);
          break;
        case 'launch': this.tone('sine', 180, 760, 0.22, 0.12); this.hiss(0.22, 0.24, 'bandpass', 500, 3500, 1.2); break;
        case 'land': this.tone('sine', 95, 38, 0.18, 0.5); this.hiss(0.14, 0.25, 'lowpass', 1200, 120); break;
        case 'bounce': this.send = 0.3; this.tone('sine', 110, 30, 0.35, 0.8); this.hiss(0.3, 0.45, 'lowpass', 2200, 100); this.hiss(0.05, 0.3, 'highpass', 3000, 1500); break;
        case 'skill': this.tone('sawtooth', 260, 880, 0.2, 0.06); this.hiss(0.24, 0.16, 'bandpass', 800, 4000, 1.5); break;
        case 'proj': this.tone('triangle', 640, 200, 0.25, 0.12); this.hiss(0.2, 0.1, 'bandpass', 2000, 600, 1.5); break;
        case 'zap': this.hiss(0.2, 0.3, 'highpass', 2000, 6000); this.tone('square', 800, 100, 0.15, 0.05); break;
        case 'boom': this.send = 0.4; this.tone('sine', 90, 30, 0.5, 0.8); this.hiss(0.45, 0.45, 'lowpass', 1500, 100); break;
        case 'dash': this.hiss(0.15, 0.2, 'bandpass', 1200, 4000, 1); break;
        case 'block': this.tone('triangle', 1250, 900, 0.06, 0.12); this.hiss(0.05, 0.22, 'bandpass', 3800, 2200, 4); this.tone('sine', 180, 90, 0.08, 0.25); break;
        case 'parry': this.send = 0.5; this.tone('triangle', 1760, 1760, 0.35, 0.12); this.tone('triangle', 2637, 2637, 0.3, 0.07, 0.02); this.hiss(0.08, 0.3, 'highpass', 6000, 3000, 1); break;
        case 'guardBreak': this.send = 0.4; this.tone('square', 620, 120, 0.3, 0.12); this.hiss(0.3, 0.45, 'bandpass', 2400, 300, 1.4); this.tone('sine', 140, 40, 0.35, 0.6); break;
        case 'jump': this.tone('sine', 300, 520, 0.09, 0.08); break;
        case 'ult': this.send = 0.4; [220, 277, 330, 440].forEach((f, i) => this.tone('sawtooth', f, f * 1.5, 0.9, 0.045, i * 0.03)); this.hiss(1, 0.22, 'bandpass', 300, 5000, 1); break;
        case 'ko': this.send = 0.5; this.tone('sawtooth', 400, 60, 0.8, 0.1); this.tone('sine', 120, 30, 0.8, 0.5); this.hiss(0.6, 0.3, 'lowpass', 2000, 80); break;
        case 'ui': this.tone('triangle', 660, 990, 0.08, 0.12); break;
        case 'swap': this.tone('triangle', 400, 1200, 0.18, 0.1); this.hiss(0.3, 0.14, 'highpass', 1500, 5000); break;
        case 'fight': this.send = 0.4; this.tone('sine', 110, 40, 0.6, 0.8); this.hiss(0.5, 0.35, 'bandpass', 600, 2000, 0.8); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.3, 0.12, i * 0.12)); break;
        case 'lose': [392, 330, 262].forEach((f, i) => this.tone('triangle', f, f * 0.97, 0.4, 0.12, i * 0.18)); break;
      }
    } catch (e) { /* ignore audio errors */ }
    this.pv = 1; this.send = 0;
  },
};

// ============================================================== data
const ELEMENTS = {
  water:   { main: '#3fb6ff', light: '#c8f1ff', dark: '#0b4f9e', particle: 'bubble' },
  blossom: { main: '#ff5fa2', light: '#ffd6ea', dark: '#9c1f5c', particle: 'petal' },
  thunder: { main: '#ffd23a', light: '#fff7c2', dark: '#b86f00', particle: 'spark' },
  shadow:  { main: '#a46bff', light: '#e6d6ff', dark: '#3c1a7a', particle: 'smoke' },
  fire:    { main: '#ff6a2a', light: '#ffd8a0', dark: '#9a1f05', particle: 'ember' },
  frost:   { main: '#6fe8ff', light: '#eefeff', dark: '#1d6b8a', particle: 'shard' },
};
const SKILLS = { rush: { cd: 4.5 }, wave: { cd: 3.2 }, rise: { cd: 5.5 }, burst: { cd: 7 }, rain: { cd: 8 } };
const PROJ = {
  water: { speed: 780, r: 34, dmg: 62 }, blossom: { speed: 760, r: 26, dmg: 58 }, thunder: { speed: 980, r: 24, dmg: 60 },
  shadow: { speed: 640, r: 32, dmg: 66 }, fire: { speed: 620, r: 36, dmg: 70 }, frost: { speed: 920, r: 20, dmg: 56 },
};

const HEROES = [
  { id: 'sora', name: 'SORA', title: 'Tidecutter', el: 'water', hp: 1000, speed: 1,
    look: { skin: '#f7e6d6', hair: 'spiky', hairColor: '#1c2240', acc: 'headband', accColor: '#2b86ff', coat: '#1e3f7d', coatLen: 34,
      pattern: 'waves', patternColor: '#d9efff', inner: '#16161d', pants: '#262a3a', wraps: '#f2f2f2', sash: '#cf3a3a', weapon: 'katana', blade: '#dff5ff', hilt: '#20202a' },
    skills: [['rush', 'Riptide Rush'], ['wave', 'Crescent Wave'], ['rise', 'Whirlpool Rise'], ['burst', 'Tidal Vortex']], ult: 'Great Flood Slash' },
  { id: 'hana', name: 'HANA', title: 'Petalstep', el: 'blossom', hp: 920, speed: 1.12,
    look: { skin: '#f9e8de', hair: 'bob', hairColor: '#2a1424', acc: 'foxmask', accColor: '#ffffff', coat: '#8a58c6', coatLen: 26,
      pattern: 'sakura', patternColor: '#ffc2e0', inner: '#f6eaff', pants: '#2b2037', wraps: '#ffffff', sash: '#ff79b4', weapon: 'fan', blade: '#ff8cc0' },
    skills: [['rush', 'Petal Dash'], ['wave', 'Blossom Shuriken'], ['rise', 'Sakura Spiral'], ['rain', 'Thousand Petals']], ult: 'Spring Requiem' },
  { id: 'kenji', name: 'KENJI', title: 'Stormblade', el: 'thunder', hp: 950, speed: 1.05,
    look: { skin: '#f1d9c3', hair: 'wild', hairColor: '#e2592b', acc: 'bandage', accColor: '#f4f1e8', coat: '#1c1c24', coatLen: 40,
      pattern: 'zigzag', patternColor: '#ffcc33', inner: '#e6e6e6', pants: '#16161a', wraps: '#ffcc33', sash: '#ffcc33', weapon: 'odachi', blade: '#fff6c4', hilt: '#3a2a10' },
    skills: [['rush', 'Flash Step'], ['wave', 'Thunderclap Bolt'], ['rain', 'Storm Call'], ['burst', 'Static Field']], ult: 'Seven Heavens Thunder' },
];
const DEMONS = [
  { id: 'maw', name: 'HOLLOWMAW', title: 'Grinning Dark', el: 'shadow', hp: 1050, speed: 0.95,
    look: { skin: '#d9d0e8', hair: 'long', hairColor: '#eeeaf6', acc: 'grinmask', accColor: '#6d43b8', coat: null, marks: 'runes',
      pants: '#2d2540', wraps: null, sash: '#5b3c8f', weapon: 'claws', blade: '#e8dcff' },
    skills: [['rush', 'Night Lunge'], ['wave', 'Void Orb'], ['rain', 'Maw Pillars'], ['burst', 'Eclipse']], ult: 'Endless Hunger' },
  { id: 'cinder', name: 'CINDER ONI', title: 'Furnace Brute', el: 'fire', hp: 1150, speed: 0.88,
    look: { skin: '#c4473a', hair: 'wild', hairColor: '#1c1416', acc: 'horns', accColor: '#efe0bd', coat: null, marks: 'cracks',
      pants: '#3b2b20', wraps: '#5a463a', sash: '#d9a441', weapon: 'club', blade: '#3b3540' },
    skills: [['rush', 'Bull Charge'], ['wave', 'Hellfire Ball'], ['rise', 'Eruption'], ['burst', 'Inferno Ring']], ult: 'Furnace Heart' },
  { id: 'veil', name: 'VEIL WITCH', title: 'Silent Snow', el: 'frost', hp: 900, speed: 1.06,
    look: { skin: '#eef3f6', hair: 'long', hairColor: '#d6ecff', acc: 'ofuda', accColor: '#f5ecd2', coat: '#f3f6fb', coatLen: 76,
      pattern: 'snow', patternColor: '#8fcfe8', inner: '#33415e', pants: '#cfd9e6', wraps: '#ffffff', sash: '#4a6fa5', weapon: 'sickle', blade: '#bff4ff', hilt: '#5a4632' },
    skills: [['rush', 'Drift'], ['wave', 'Frost Needle'], ['rain', 'Icefall'], ['burst', 'Whiteout']], ult: 'Eternal Winter' },
];
const DIFFS = ['EASY', 'NORMAL', 'HARD'];
const MATCH_TIME = 180; // seconds; at time-out the team with more total health left wins
const DUMMY_MODES = ['STAND', 'GUARD', 'FIGHT'];

// ============================================================== poses
// Angles in radians: 0 = pointing straight down, positive = rotating toward facing direction.
const P = (lean, aF, aB, lF, lB, w, extra) => Object.assign({ lean, aF, aB, lF, lB, w, head: 0, bob: 0 }, extra || {});
const POSES = {
  idle: P(0.10, [0.55, 1.55], [-0.25, 0.55], [0.32, 0.02], [-0.30, 0.0], 2.25),
  idle2: P(0.15, [0.64, 1.45], [-0.18, 0.5], [0.42, -0.08], [-0.38, 0.08], 2.12, { bob: 4 }),
  thrw: P(-0.15, [-0.5, 0.9], [0.4, 0.9], [0.35, 0.05], [-0.5, 0.0], 1.4),
  thrs: P(0.55, [1.5, 1.6], [-1.0, -0.6], [1.05, 0.35], [-1.0, -0.4], 1.6),
  dashs: P(0.6, [1.2, 1.9], [-1.3, -0.9], [1.0, 0.3], [-1.0, -0.4], 2.4),
  slamw: P(-0.2, [3.0, 3.3], [-1.2, -0.6], [1.3, 0.2], [0.4, -0.7], 3.6),
  slams: P(0.45, [0.5, 0.3], [-1.2, -0.7], [1.2, 0.4], [0.3, -0.5], 0.2),
  air: P(0.05, [1.9, 2.5], [-1.4, -0.8], [1.2, 0.1], [0.2, -0.9], 2.6),
  fall: P(0.0, [1.2, 1.8], [-1.0, -0.4], [0.6, 0.2], [-0.2, -0.5], 2.0),
  hurt: P(-0.35, [-0.4, 0.2], [-0.9, -0.4], [0.2, 0.1], [-0.4, -0.1], 0.5, { head: -0.4 }),
  dash: P(0.55, [-0.9, -0.5], [-1.2, -0.8], [0.9, 0.3], [-0.9, -0.3], -0.6),
  castWind: P(-0.05, [-0.6, 0.2], [-0.8, -0.3], [0.3, 0.0], [-0.3, 0.0], 3.6),
  cast: P(0.15, [1.55, 1.6], [1.3, 1.7], [0.5, 0.0], [-0.4, 0.0], 1.6),
  a1w: P(-0.05, [2.7, 3.0], [-0.5, 0.2], [0.35, 0], [-0.35, 0], 3.9),
  a1s: P(0.35, [1.4, 1.5], [-0.7, -0.2], [0.6, 0.1], [-0.5, 0], 0.9),
  a2w: P(0.25, [0.3, -0.3], [-0.5, 0.1], [0.5, 0], [-0.45, 0], -0.7),
  a2s: P(0.0, [2.3, 2.6], [-0.8, -0.3], [0.4, 0.1], [-0.5, 0], 2.9),
  a3w: P(-0.25, [3.1, 3.5], [2.6, 3.0], [0.2, 0], [-0.5, 0], 4.0),
  a3s: P(0.5, [0.9, 1.0], [0.7, 0.9], [0.9, 0.2], [-0.6, 0], 0.4),
  airw: P(0.0, [2.6, 3.0], [-1, -0.5], [1.1, 0.1], [0.3, -0.8], 3.8),
  airs: P(0.3, [0.8, 0.9], [-1, -0.5], [1.0, 0.2], [0.1, -0.6], 0.3),
  rise: P(-0.1, [3.0, 3.1], [-0.6, -0.2], [0.9, 0.2], [-0.2, -0.6], 3.14),
  burst: P(0.0, [2.0, 2.2], [-2.0, -2.2], [0.6, 0.1], [-0.6, -0.1], 2.6),
  charge: P(-0.25, [1.9, 2.6], [-1.9, -2.6], [0.45, 0.05], [-0.45, -0.05], 3.14, { head: -0.3 }),
  victory: P(0.0, [2.9, 3.1], [-0.3, 0.3], [0.25, 0], [-0.25, 0], 3.1),
  down: P(0.0, [0.4, 0.6], [-0.4, -0.2], [0.15, 0.05], [-0.15, 0], 1.0),
  crouch: P(0.3, [0.8, 1.6], [-0.4, 0.4], [1.1, -0.2], [-0.6, 0.4], 2.0),
  guard: P(-0.08, [1.25, 2.65], [0.95, 2.35], [0.55, -0.05], [-0.5, 0.15], 2.85, { head: 0.12 }),
};
function lerpPose(a, b, k) {
  const L2 = (p, q) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  return { lean: lerp(a.lean, b.lean, k), head: lerp(a.head || 0, b.head || 0, k), bob: lerp(a.bob || 0, b.bob || 0, k),
    aF: L2(a.aF, b.aF), aB: L2(a.aB, b.aB), lF: L2(a.lF, b.lF), lB: L2(a.lB, b.lB), w: lerp(a.w, b.w, k) };
}
function walkPose(p) {
  const s = Math.sin(p), c = Math.cos(p);
  return { lean: 0.15, head: 0, bob: 0, aF: [0.35 - 0.45 * s, 1.35 - 0.3 * s], aB: [-0.1 + 0.45 * s, 0.4 + 0.4 * s],
    lF: [0.5 * s, 0.5 * s - 0.55 * Math.max(0, c)], lB: [-0.5 * s, -0.5 * s - 0.55 * Math.max(0, -c)], w: 2.1 };
}

// ============================================================== actions
function ultHits() {
  const hits = [];
  for (let i = 0; i < 7; i++) hits.push({ t: 0.92 + i * 0.065, box: [-280, 280, 0, 280], dmg: 13, kb: 0, stun: 0.55, hy: rand(60, 170), sfx: 'hit', arc: { r: rand(70, 110), y: rand(80, 150), a0: rand(-3, 0), dx: 0, span: 2.4, atTarget: true } });
  hits.push({ t: 1.45, box: [-560, 560, 0, 420], dmg: 85, kb: 320, pop: 760, heavy: true, stun: 0.6, blast: true, aoe: true });
  return hits;
}
const ACTIONS = {
  // ground chain: atk1 > atk2 > (neutral) atk3 | (toward) thrust | (away) launch
  // light hits: 0.09 s startup; a queued follow-up cancels the recovery at `cancel`
  atk1: { dur: 0.28, cancel: 0.2, trail: true, keys: [[0, 'idle'], [0.05, 'a1w'], [0.1, 'a1s'], [0.28, 'idle']],
    hits: [{ t: 0.09, box: [0, 120, 40, 200], dmg: 26, kb: 120, stun: 0.36, arc: { r: 88, y: 132, a0: -2.3, span: 2.9 } }] },
  atk2: { dur: 0.28, cancel: 0.2, trail: true, keys: [[0, 'idle'], [0.05, 'a2w'], [0.1, 'a2s'], [0.28, 'idle']],
    hits: [{ t: 0.09, box: [0, 120, 30, 215], dmg: 28, kb: 130, stun: 0.4, arc: { r: 88, y: 132, a0: 0.9, span: -2.9 } }] },
  atk3: { dur: 0.46, trail: true, name: 'TRIPLE CUT', swing: 'swingHeavy', keys: [[0, 'idle'], [0.12, 'a3w'], [0.2, 'a3s'], [0.46, 'idle']],
    hits: [{ t: 0.19, box: [0, 140, 0, 225], dmg: 44, kb: 430, pop: 380, stun: 0.5, heavy: true, fin: true, arc: { r: 108, y: 140, a0: -1.9, span: 2.8, w: 32 } }] },
  thrust: { dur: 0.5, trail: true, name: 'PIERCING LUNGE', swing: 'swingHeavy', keys: [[0, 'idle'], [0.1, 'thrw'], [0.18, 'thrs'], [0.38, 'thrs'], [0.5, 'idle']],
    hits: [{ t: 0.2, box: [0, 150, 60, 200], dmg: 20, kb: 60, stun: 0.45, arc: { r: 70, y: 128, a0: -0.25, span: 0.5, w: 18 } },
      { t: 0.3, box: [0, 160, 60, 200], dmg: 34, kb: 520, stun: 0.55, heavy: true, fin: true, arc: { r: 96, y: 128, a0: -0.35, span: 0.7, w: 26 } }] },
  launch: { dur: 0.5, trail: true, name: 'RISING SLASH', swing: 'launch', keys: [[0, 'crouch'], [0.08, 'a2w'], [0.16, 'rise'], [0.5, 'idle']],
    hits: [{ t: 0.14, box: [-10, 130, 0, 250], dmg: 30, kb: 40, pop: 980, stun: 0.6, heavy: true, launcher: true, arc: { r: 100, y: 150, a0: 1.2, span: -3.6, w: 30 } }] },
  // air chain: air > air2 > slam
  air: { dur: 0.3, cancel: 0.2, trail: true, keys: [[0, 'air'], [0.05, 'airw'], [0.1, 'airs'], [0.3, 'fall']],
    hits: [{ t: 0.09, box: [-10, 124, -50, 165], dmg: 28, kb: 140, airPop: 360, stun: 0.42, arc: { r: 86, y: 110, a0: -1.8, span: 2.6 } }] },
  air2: { dur: 0.3, cancel: 0.2, trail: true, keys: [[0, 'airs'], [0.05, 'a2w'], [0.1, 'a2s'], [0.3, 'fall']],
    hits: [{ t: 0.09, box: [-10, 124, -50, 175], dmg: 28, kb: 100, airPop: 380, stun: 0.42, arc: { r: 86, y: 112, a0: 0.9, span: -2.9 } }] },
  slam: { dur: 0.62, trail: true, name: 'METEOR DROP', swing: 'swingHeavy', keys: [[0, 'airs'], [0.1, 'slamw'], [0.18, 'slams'], [0.62, 'crouch']],
    hits: [{ t: 0.17, box: [-30, 140, -170, 170], dmg: 40, kb: 120, stun: 0.6, heavy: true, fin: true, spike: true, arc: { r: 104, y: 120, a0: -2.0, span: 2.6, w: 32 } }] },
  dashAtk: { dur: 0.4, trail: true, name: 'GALE SLASH', keys: [[0, 'dash'], [0.08, 'a1w'], [0.14, 'dashs'], [0.4, 'idle']],
    hits: [{ t: 0.13, box: [-20, 135, 20, 215], dmg: 34, kb: 260, stun: 0.55, arc: { r: 100, y: 128, a0: -2.5, span: 3.1, w: 26 } }] },
  dash: { dur: 0.24, keys: [[0, 'dash'], [0.24, 'dash']] },
  rush: { dur: 0.52, trail: true, keys: [[0, 'castWind'], [0.1, 'dash'], [0.36, 'a1s'], [0.52, 'idle']],
    hits: [{ t: 0.18, box: [-60, 90, 0, 200], dmg: 24, kb: 40, stun: 0.45, sfx: 'hit' },
      { t: 0.26, box: [-60, 90, 0, 200], dmg: 24, kb: 40, stun: 0.45 },
      { t: 0.34, box: [-60, 110, 0, 200], dmg: 30, kb: 330, stun: 0.5, heavy: true, arc: { r: 95, y: 120, a0: -2.2, span: 2.9, w: 28 } }] },
  wave: { dur: 0.45, keys: [[0, 'idle'], [0.1, 'a1w'], [0.18, 'a1s'], [0.45, 'idle']] },
  rise: { dur: 0.62, trail: true, keys: [[0, 'crouch'], [0.1, 'a2w'], [0.18, 'rise'], [0.62, 'fall']],
    hits: [{ t: 0.15, box: [-20, 120, 0, 240], dmg: 58, kb: 120, pop: 980, stun: 0.6, heavy: true, arc: { r: 96, y: 150, a0: 1.2, span: -3.6, w: 28 } },
      { t: 0.3, box: [-30, 120, 60, 320], dmg: 18, kb: 60, pop: 560, stun: 0.5 }] },
  burst: { dur: 0.86, keys: [[0, 'charge'], [0.2, 'burst'], [0.86, 'idle']],
    hits: [0.25, 0.4, 0.55].map((t) => ({ t, box: [-165, 165, -20, 220], dmg: 18, kb: 50, stun: 0.4, aoe: true, sfx: 'hit' }))
      .concat([{ t: 0.7, box: [-175, 175, -20, 230], dmg: 26, kb: 380, pop: 320, stun: 0.5, aoe: true, heavy: true }]) },
  rain: { dur: 0.56, keys: [[0, 'idle'], [0.16, 'charge'], [0.3, 'victory'], [0.56, 'idle']] },
  ult: { dur: 2.1, trail: true, keys: [[0, 'idle'], [0.2, 'charge'], [0.85, 'charge'], [0.9, 'dash'], [1.3, 'dash'], [1.36, 'a3w'], [1.45, 'a3s'], [2.1, 'idle']], hits: ultHits() },
};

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
  const kF = add(hipF, dv(pose.lF[0], DIM.th)), fF = add(kF, dv(pose.lF[1], DIM.sh));
  const kB = add(hipB, dv(pose.lB[0], DIM.th)), fB = add(kB, dv(pose.lB[1], DIM.sh));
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
    } else if (L.hair === 'bob') {
      c.beginPath(); c.moveTo(r * 0.3, -r * 0.95); c.quadraticCurveTo(-r * 1.45, -r * 1.2, -r * 1.2 + sw * 0.3, r * 0.95);
      c.lineTo(-r * 0.3 + sw * 0.3, r * 1.05); c.lineTo(r * 0.2, r * 0.3); c.closePath(); fillInk(L.hairColor);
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
function weaponPoints(sk, L) {
  const d = [Math.sin(sk.w) * sk.facing, Math.cos(sk.w)], h = sk.hF, S = sk.S;
  const len = L.weapon === 'odachi' ? 118 : L.weapon === 'katana' ? 92 : L.weapon === 'club' ? 82 : L.weapon === 'sickle' ? 62 : 30;
  return [[h[0] + d[0] * len * 0.35 * S, h[1] + d[1] * len * 0.35 * S], [h[0] + d[0] * len * S, h[1] + d[1] * len * S]];
}
function drawWeapon(c, sk, L, E, glow) {
  const S = sk.S, h = sk.hF, f = sk.facing;
  const d = [Math.sin(sk.w) * f, Math.cos(sk.w)], n = [-d[1], d[0]];
  const Pp = (k, side = 0) => [h[0] + d[0] * k * S + n[0] * side * S, h[1] + d[1] * k * S + n[1] * side * S];
  switch (L.weapon) {
    case 'katana': case 'odachi': {
      const len = L.weapon === 'odachi' ? 118 : 92;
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
    case 'guard': return f.bstun > 0 ? lerpPose(POSES.guard, POSES.hurt, 0.25) : POSES.guard;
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
  if (f.hitFlash > 0 && !o.noFlash && !Quality.low) c.filter = 'brightness(2.4) saturate(0.3)';
  const glow = f.state === 'action' && f.action && ['ult', 'rush', 'rise', 'thrust', 'launch', 'slam', 'atk3'].includes(f.action.kind);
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
  const sk = skel(f.x, o.gy ?? GROUND, f.y, pose, f.facing, o.S || 1);
  if (f.def.sprite) drawSprite(c, f, sk, pose, o); else drawBody(c, f, sk, o);
  return sk;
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
      case 'petal': Object.assign(p, { type: 'petal', size: rand(4, 7), rot: rand(0, TAU), vr: rand(-9, 9), g: 140, drag: 0.25, color: pick(['#ff9cc9', '#ffd1e6', '#ff5fa2']), life: rand(0.5, 1) }); break;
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

// ============================================================== fighter
function blankInput() { return { mx: 0, jump: false, atk: false, guard: false, skill: [false, false, false, false], dash: false, ult: false, swap: -1 }; }
// Guard tuning: chip damage taken through a block, guard-meter cost per point of damage, parry window.
const GUARD = { chip: 0.12, cost: 0.55, ultCost: 1.6, regen: 22, regenDelay: 0.9, parry: 0.14, breakStun: 0.95 };
class Fighter {
  constructor(def, team) {
    this.def = def; this.team = team; this.L = def.look; this.el = def.el; this.E = ELEMENTS[def.el];
    this.maxHp = def.hp; this.hp = def.hp; this.hpShow = def.hp; this.energy = 35;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.facing = team === 0 ? 1 : -1;
    this.state = 'idle'; this.t = 0; this.anim = Math.random() * 10; this.walkP = 0;
    this.action = null; this.cd = [0, 0, 0, 0]; this.cdMax = def.skills.map((s) => SKILLS[s[0]].cd); this.dashCd = 0;
    this.stun = 0; this.inv = 0; this.hitFlash = 0; this.onField = false; this.fade = 1; this.sway = 0;
    this.trail = []; this.passThrough = false; this.airAtk = 0; this.ghostT = 0;
    this.squash = 0; this.comboHits = 0; this.bounce = false;
    this.guard = 100; this.guardT = 0; this.guardIdle = 0; this.bstun = 0;
    this.pow = 1; this.breath = 1;
  }
  hurtbox() { const lying = this.state === 'down' || this.state === 'ko'; return { x0: this.x - 26, x1: this.x + 26, y0: this.y, y1: this.y + (lying ? 50 : 215) }; }
  start(kind, extra) { if (this.team === 0) Buf.clear(); this.action = Object.assign({ kind, t: 0, done: [], flags: {} }, extra || {}); this.state = 'action'; this.t = 0; this.trail.length = 0; }
  startSkill(i, B) {
    const type = this.def.skills[i][0];
    this.cd[i] = this.cdMax[i]; this.start(type, { hover: this.y > 0 && (type === 'burst' || type === 'wave' || type === 'rain') });
    Sound.play('skill');
    FX.add({ type: 'text', x: this.x, y: GROUND - this.y - 258, text: this.def.skills[i][1], size: 24, color: this.E.light, life: 0.9 });
    emit(this.el, this.x, GROUND - this.y - 100, 10, 260);
    if (type === 'burst') { this.vx = 0; }
  }
  startUlt(B) {
    this.energy = 0; this.inv = 2.3; this.start('ult', { hover: this.y > 0 });
    if (this.team === 0) Daily.bump('ult');
    B.cine = { f: this, t: 0, dur: 0.85 }; B.ultBanner = { text: this.def.ult, t: 0, team: this.team, f: this };
    Sound.play('ult');
  }
  tryCommands(inp, B) {
    if (inp.ult && this.energy >= 100) { this.startUlt(B); return true; }
    for (let i = 0; i < 4; i++) if (inp.skill[i] && this.cd[i] <= 0) { this.startSkill(i, B); return true; }
    if (inp.dash && this.dashCd <= 0) {
      const dir = Math.abs(inp.mx) > 0.2 ? Math.sign(inp.mx) : this.facing;
      this.start('dash', { dir }); this.dashCd = 0.85; this.inv = 0.2; Sound.play('dash'); if (this.y <= 0) dust(this.x, 5);
      return true;
    }
    if (inp.atk) {
      if (this.y > 0) { if (this.airAtk < 1) { this.airAtk++; this.start('air'); return true; } }
      else { this.start('atk1'); return true; }
    }
    return false;
  }
  update(dt, inp, opp, B) {
    this.anim += dt; this.t += dt;
    for (let i = 0; i < 4; i++) if (this.cd[i] > 0) this.cd[i] -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.inv > 0) this.inv -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.fade < 1) this.fade = Math.min(1, this.fade + dt * 3);
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 7);
    this.guardIdle += dt;
    if (this.state !== 'guard' && this.guardIdle > GUARD.regenDelay && this.guard < 100) this.guard = Math.min(100, this.guard + GUARD.regen * dt);
    if (this.state === 'idle' || this.state === 'walk') this.comboHits = 0;
    this.passThrough = false;
    const sp = 300 * (this.def.speed || 1);
    const faceOpp = () => { if (opp && opp.onField && opp.state !== 'ko') { const d = opp.x - this.x; if (Math.abs(d) > 4) this.facing = d > 0 ? 1 : -1; } };
    switch (this.state) {
      case 'enter': this.vx = 0; faceOpp(); if (this.t > 0.45) this.state = 'idle'; break;
      case 'idle': case 'walk': {
        faceOpp();
        if (inp.guard && this.y <= 0) { this.state = 'guard'; this.guardT = 0; this.bstun = 0; this.vx = 0; break; }
        if (this.tryCommands(inp, B)) break;
        if (inp.jump) { if (this.team === 0) Buf.clear(); this.vy = 880; this.state = 'air'; this.airAtk = 0; Sound.play('jump'); dust(this.x, 4); break; }
        const mx = Math.abs(inp.mx) > 0.15 ? inp.mx : 0;
        this.vx = mx * sp;
        this.state = mx ? 'walk' : 'idle';
        if (mx) this.walkP += dt * Math.abs(this.vx) / 24 * (Math.sign(mx) === this.facing ? 1 : -1);
        break;
      }
      case 'air': {
        faceOpp();
        const mx = Math.abs(inp.mx) > 0.15 ? inp.mx : 0;
        this.vx = lerp(this.vx, mx * sp * 0.95, Math.min(1, dt * 8));
        this.tryCommands(inp, B);
        break;
      }
      case 'action': this.updateAction(dt, inp, opp, B); break;
      case 'guard':
        // hold to guard; blockstun locks you in briefly, then attack, skill or dash out of it
        this.guardT += dt; this.vx = approach(this.vx, 0, 1600 * dt);
        if (this.bstun > 0) { this.bstun -= dt; break; }
        faceOpp();
        if (!inp.guard) { this.state = 'idle'; break; }
        if (inp.atk || inp.dash || inp.ult || inp.skill.some(Boolean)) this.tryCommands(inp, B);
        break;
      case 'hurt': this.stun -= dt; this.vx = approach(this.vx, 0, 1400 * dt); if (this.stun <= 0) this.state = this.y > 0 ? 'air' : 'idle'; break;
      case 'down': this.vx = approach(this.vx, 0, 1200 * dt); if (this.t > 0.6) { this.state = 'idle'; this.inv = 0.45; } break;
      case 'ko': if (this.y <= 0) this.vx = approach(this.vx, 0, 900 * dt); break;
      case 'victory': this.vx = 0; break;
    }
    // A move that started this frame plays its first frame now, so the pose answers the press on the very next draw.
    if (this.state === 'action' && this.action && this.action.t === 0) this.updateAction(dt, inp, opp, B);
    // physics
    const hover = this.state === 'action' && this.action && this.action.hover;
    if (hover) { this.vy = 0; }
    else if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAV * dt; this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0; this.vy = 0;
        if (this.state === 'air') { this.state = 'idle'; dust(this.x, 4); }
        else if (this.state === 'launched' && this.bounce) {
          // ground bounce from a spike: pops back up for a follow-up
          this.bounce = false; this.vy = 520; this.y = 0.5; this.vx *= 0.4; this.squash = 1;
          dust(this.x, 14); Sound.play('bounce');
          FX.add({ type: 'ring', x: this.x, y: GROUND + 4, life: 0.5, size: 20, r1: 170, w: 10, flat: 0.22, color: '#ffffff', layer: 'back' });
          for (let i = 0; i < 10; i++) FX.add({ type: 'ink', x: this.x + rand(-30, 30), y: GROUND - 6, vx: rand(-420, 420), vy: rand(-620, -200), g: 1800, life: rand(0.8, 1.3), size: rand(2.5, 5.5), color: INK });
          if (B) { B.shake = Math.max(B.shake, 14); B.hitstop = Math.max(B.hitstop, 0.06); }
        }
        else if (this.state === 'launched') { this.state = 'down'; this.t = 0; this.vx *= 0.3; dust(this.x, 10); Sound.play('land'); if (B) B.shake = Math.max(B.shake, 6); }
        else if (this.state === 'ko') { dust(this.x, 12); Sound.play('land'); if (B) B.shake = Math.max(B.shake, 8); }
        else if (this.state === 'action' && (this.action.kind === 'air' || this.action.kind === 'air2')) { this.action = null; this.state = 'idle'; dust(this.x, 3); }
        else if (this.state === 'action' && this.action.kind === 'slam' && !this.action.landed) {
          const a = this.action; a.landed = true; a.t = Math.max(a.t, 0.47); this.vx = 0;
          dust(this.x, 12); Sound.play('land');
          FX.add({ type: 'ring', x: this.x, y: GROUND + 4, life: 0.45, size: 20, r1: 150, w: 9, flat: 0.22, color: this.E.light, layer: 'back' });
          emit(this.el, this.x, GROUND - 10, 14, 420);
          if (B) B.shake = Math.max(B.shake, 9);
        }
      }
    }
    this.x = clamp(this.x + this.vx * dt, LEFT, RIGHT);
    if (this.hpShow > this.hp) this.hpShow = Math.max(this.hp, this.hpShow - dt * this.maxHp * 0.35);
    const target = clamp(-this.vx * this.facing * 0.04, -14, 14) + Math.sin(this.anim * 2.4) * 1.5 + clamp(this.vy * 0.008, -6, 6);
    this.sway = lerp(this.sway, target, Math.min(1, dt * 8));
    for (let i = this.trail.length - 1; i >= 0; i--) { this.trail[i].life -= dt; if (this.trail[i].life <= 0) this.trail.splice(i, 1); }
  }
  ghost(rate, dt) {
    if (Quality.low) return;
    this.ghostT -= dt;
    if (this.ghostT > 0) return;
    this.ghostT = rate;
    const proxy = { def: this.def, L: this.L, E: this.E, state: 'idle', x: this.x, y: this.y, t: 0, facing: this.facing, anim: this.anim, sway: this.sway, squash: 0, hitFlash: 0, fade: 1 };
    const pose = fighterPose(this), sk = skel(this.x, GROUND, this.y, pose, this.facing, 1);
    FX.add({ type: 'ghost', f: proxy, sk, pose, x: 0, y: 0, life: 0.25, layer: 'mid' });
  }
  updateAction(dt, inp, opp, B) {
    const a = this.action, A = ACTIONS[a.kind], f = this.facing;
    a.t += dt;
    if (this.y <= 0) this.vx = approach(this.vx, 0, 2200 * dt);
    const chain = ['atk1', 'atk2', 'air', 'air2'].includes(a.kind);
    if (chain && inp.atk && a.t > 0.07) a.queue = true;
    // cancel normals (including combo enders) into skills / ultimate
    if (['atk1', 'atk2', 'atk3', 'thrust', 'launch', 'dashAtk'].includes(a.kind) && a.t > 0.15) {
      if (inp.ult && this.energy >= 100) { this.startUlt(B); return; }
      for (let i = 0; i < 4; i++) if (inp.skill[i] && this.cd[i] <= 0) { this.startSkill(i, B); return; }
    }
    // jump-cancel a landed launcher to chase the opponent into the air
    if (a.kind === 'launch' && a.landed && inp.jump && a.t > 0.12) {
      if (this.team === 0) Buf.clear();
      this.action = null; this.state = 'air'; this.vy = 1060; this.vx = f * 160; this.airAtk = 0;
      Sound.play('jump'); dust(this.x, 6);
      FX.add({ type: 'ring', x: this.x, y: GROUND - 6, life: 0.35, size: 10, r1: 80, w: 6, flat: 0.3, color: this.E.light, layer: 'back' });
      this.ghost(0, dt);
      return;
    }
    // dash into attack
    if (a.kind === 'dash' && inp.atk && a.t > 0.05 && this.y <= 0) { this.start('dashAtk'); this.vx = f * 760; return; }
    switch (a.kind) {
      case 'atk1': case 'atk2': case 'atk3': if (a.t < 0.12 && this.y <= 0) this.vx = f * (a.kind === 'atk3' ? 220 : 160); break;
      case 'thrust': if (a.t > 0.12 && a.t < 0.32) { this.vx = f * 640; this.ghost(0.04, dt); } break;
      case 'launch': if (a.t < 0.1) this.vx = f * 90; break;
      case 'dashAtk': if (a.t < 0.18) { this.vx = f * 620; this.ghost(0.04, dt); } break;
      case 'air': case 'air2': if (a.t < 0.14 && this.vy < 120) this.vy = 120; break; // brief hang so air strings connect
      case 'slam':
        if (!a.landed) {
          if (a.t < 0.12) { this.vy = Math.max(this.vy, 60); this.vx = f * 60; }
          else { this.vy = -1500; this.vx = f * 160; this.ghost(0.03, dt); }
        }
        break;
      case 'dash': this.vx = a.dir * 980; this.passThrough = true; this.ghost(0.04, dt); if (a.t >= A.dur - dt) this.vx = a.dir * 150; break;
      case 'rush':
        if (a.t > 0.1 && a.t < 0.36) {
          this.vx = f * 1150; this.passThrough = true; this.ghost(0.035, dt);
          if (Math.random() < 0.7) emit(this.el, this.x - f * 20, GROUND - this.y - rand(40, 160), 1, 120);
        }
        break;
      case 'wave': if (!a.flags.s && a.t >= 0.16) { a.flags.s = 1; B.spawnProj(this); } break;
      case 'rise':
        if (!a.flags.j && a.t >= 0.1) { a.flags.j = 1; this.vy = 720; this.vx = f * 120; for (let i = 0; i < 3; i++) FX.add({ type: 'ring', x: this.x, y: GROUND - this.y - 40 - i * 50, vy: -300, life: 0.4, size: 20, r1: 70, flat: 0.3, w: 6, color: this.E.main }); }
        if (a.t < 0.4 && Math.random() < 0.6) emit(this.el, this.x + f * 30, GROUND - this.y - rand(60, 200), 1, 100);
        break;
      case 'burst':
        this.vx = 0;
        if (!a.flags.f && a.t >= 0.2) { a.flags.f = 1; B.burstFX(this); }
        if (a.t > 0.2 && a.t < 0.75 && Math.random() < 0.8) { const ang = rand(0, TAU), r = rand(60, 170); emit(this.el, this.x + Math.cos(ang) * r, GROUND - this.y - 100 + Math.sin(ang) * r * 0.6, 1, 60); }
        if (a.t > 0.75) a.hover = false;
        break;
      case 'rain': if (!a.flags.s && a.t >= 0.2) { a.flags.s = 1; B.spawnStrikes(this); } if (a.t > 0.4) a.hover = false; break;
      case 'ult': this.updateUlt(dt, opp, B); break;
    }
    if (A.hits) for (let i = 0; i < A.hits.length; i++) if (!a.done[i] && a.t >= A.hits[i].t) { a.done[i] = true; B.attackBox(this, A.hits[i]); }
    if (!this.action || this.action !== a) return;
    if (a.t >= A.dur || (a.queue && A.cancel && a.t >= A.cancel)) {
      // the direction held as the chain continues picks the ender: toward = lunge, away = launcher
      const rel = Math.abs(inp.mx) > 0.3 ? Math.sign(inp.mx) * this.facing : 0;
      if (a.queue && a.kind === 'atk1') this.start('atk2');
      else if (a.queue && a.kind === 'atk2') this.start(rel > 0 ? 'thrust' : rel < 0 ? 'launch' : 'atk3');
      else if (a.queue && a.kind === 'air' && this.y > 0) this.start('air2');
      else if (a.queue && a.kind === 'air2' && this.y > 0) this.start('slam');
      else { this.action = null; this.state = this.y > 0 ? 'air' : 'idle'; }
      if (this.action && this.action !== a && ACTIONS[this.action.kind].swing) Sound.play(ACTIONS[this.action.kind].swing);
    }
  }
  updateUlt(dt, opp, B) {
    const a = this.action, t = a.t;
    this.passThrough = true;
    if (t < 0.85) {
      this.vx = 0;
      if (Math.random() < 0.9) FX.add({ type: 'dot', x: this.x + rand(-50, 50), y: GROUND - this.y - rand(0, 40), vx: 0, vy: rand(-380, -160), life: rand(0.4, 0.8), size: rand(2, 5), color: pick([this.E.main, this.E.light]) });
      if (Math.random() < 0.3) FX.add({ type: 'streak', x: this.x + rand(-45, 45), y: GROUND - this.y + 4, life: 0.5, size: rand(2, 4), h: rand(140, 260), color: this.E.main });
    } else if (t < 1.35) {
      a.hover = false;
      if (!a.flags.d) { a.flags.d = 1; a.tx = opp && opp.onField ? clamp(opp.x + this.facing * 130, LEFT, RIGHT) : clamp(this.x + this.facing * 320, LEFT, RIGHT); Sound.play('dash'); }
      const dx = a.tx - this.x;
      this.vx = Math.abs(dx) > 14 ? Math.sign(dx) * 1700 : 0;
      this.ghost(0.03, dt);
    } else {
      if (!a.flags.turn) { a.flags.turn = 1; if (opp) this.facing = opp.x > this.x ? 1 : -1; }
      this.vx = 0;
    }
  }
}

// ============================================================== AI
class AI {
  constructor(diff) {
    this.diff = diff; this.t = 0.6; this.mx = 0; this.hold = 0; this.cdir = 0; this.react = [0.45, 0.27, 0.15][diff]; this.aggr = [0.45, 0.65, 0.85][diff];
    this.guardHold = 0; this.parryOK = false; this.seenAct = null; this.blockP = [0.12, 0.3, 0.55][diff];
  }
  // Decide whether to raise a guard against a new attack or an incoming projectile.
  guardCheck(dt, f, o, B) {
    if (this.guardHold > 0) {
      this.guardHold -= dt;
      if (this.guardHold <= 0 && this.diff === 2) this.t = 0; // hard foes punish right after blocking
      // the guard state resets guardT on entry; skipping the parry window unless this block was rolled as a parry
      if (f.state === 'guard' && !this.parryOK && f.guardT < GUARD.parry) f.guardT = GUARD.parry + 0.01;
      return this.guardHold > 0;
    }
    if (f.state !== 'idle' && f.state !== 'walk') return false;
    const dist = Math.abs(o.x - f.x);
    let threat = 0;
    if (o.state === 'action' && o.action && o.action !== this.seenAct) {
      this.seenAct = o.action;
      const A = ACTIONS[o.action.kind];
      if (A && A.hits && dist < 260) threat = Math.max(0.15, A.dur - o.action.t);
    }
    for (const p of B.proj) {
      if (p.team === f.team || p.aiSeen) continue;
      const ahead = (f.x - p.x) * Math.sign(p.vx);
      if (ahead > 0 && ahead < 340) { p.aiSeen = true; threat = Math.max(threat, ahead / Math.abs(p.vx) + 0.15); }
    }
    if (!threat || Math.random() >= this.blockP) return false;
    this.guardHold = threat + rand(0.05, 0.25); this.hold = 0; this.parryOK = this.diff === 2 && Math.random() < 0.2;
    return true;
  }
  think(dt, f, o, team, B) {
    const inp = blankInput();
    if (!f || !f.onField || !o || !o.onField) return inp;
    this.t -= dt;
    if (this.guardCheck(dt, f, o, B)) { inp.guard = true; this.mx = 0; return inp; }
    if (this.hold > 0) { this.hold -= dt; inp.atk = true; } else this.cdir = 0;
    inp.mx = this.mx;
    // mid-combo steering: hold a direction to pick the chain ender, chase launchers
    if (f.state === 'action' && f.action) {
      const a = f.action;
      if (this.cdir) inp.mx = this.cdir * f.facing;
      if (a.kind === 'launch' && a.landed && a.aiJc === undefined) a.aiJc = Math.random() < [0.25, 0.6, 0.9][this.diff];
      if (a.aiJc) { inp.jump = true; this.hold = 0.9; this.cdir = 0; }
    }
    if (this.t > 0) return inp;
    this.t = this.react * rand(0.6, 1.4);
    if (f.state === 'ko' || o.state === 'ko') { this.mx = 0; inp.mx = 0; return inp; }
    const dx = o.x - f.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1, r = Math.random();
    const idx = (type) => f.def.skills.findIndex((s, i) => s[0] === type && f.cd[i] <= 0);
    if (team.swapCd <= 0 && f.hp < f.maxHp * 0.3 && r < 0.4 && (f.state === 'idle' || f.state === 'walk')) {
      const res = B.reserves(1);
      for (let i = 0; i < res.length; i++) { const m = team.f[res[i]]; if (m.hp > f.hp * 1.6) { inp.swap = i; return inp; } }
    }
    if (f.energy >= 100 && dist < 480 && r < 0.45 + this.diff * 0.2) { inp.ult = true; return inp; }
    if (o.state === 'action' && dist < 170 && Math.random() < 0.1 * (this.diff + 1)) { inp.dash = true; inp.mx = -dir; this.mx = 0; return inp; }
    if (dist < 150) {
      this.mx = 0;
      if (o.state === 'guard' && r < 0.45) { // pressure a guard with multi-hit skills to break it
        let i = idx('burst'); if (i < 0) i = idx('rush');
        if (i >= 0) { inp.skill[i] = true; return inp; }
      }
      const q = Math.random();
      if (q < this.aggr * 0.72) {
        this.hold = rand(0.35, 0.9); inp.atk = true;
        const c = Math.random(); this.cdir = c < 0.25 + this.diff * 0.1 ? -1 : c < 0.5 + this.diff * 0.1 ? 1 : 0;
      }
      else if (q < this.aggr) { let i = idx('rise'); if (i < 0) i = idx('burst'); if (i < 0) i = idx('rush'); if (i >= 0) inp.skill[i] = true; else { this.hold = 0.3; inp.atk = true; } }
      else if (q < 0.9) this.mx = -dir * 0.8;
      else inp.jump = true;
    } else if (dist < 420) {
      const q = Math.random();
      let i = -1;
      if (q < 0.28) i = idx('wave'); else if (q < 0.46) i = idx('rush'); else if (q < 0.58) i = idx('rain');
      if (i >= 0) inp.skill[i] = true; else this.mx = dir;
      if (Math.random() < 0.06) inp.jump = true;
    } else {
      const w = idx('wave'), rn = idx('rain');
      if (Math.random() < 0.3 && (w >= 0 || rn >= 0)) inp.skill[w >= 0 ? w : rn] = true;
      this.mx = dir;
    }
    inp.mx = this.mx;
    return inp;
  }
}

// ============================================================== input
const Keys = { down: {}, pressed: {} };
const Touch = { guardId: null, stickId: null, bx: 0, by: 0, mx: 0, my: 0, jumpArmed: true, jump: false, atkId: null, atkTap: false, skill: [false, false, false, false], dash: false, ult: false, swap: -1 };
// touch controls, positioned from the Figma Game_play frame (874 x 402 units)
const CTRL = (() => {
  const k = W / 874, oy = (H - 402 * k) / 2, m = ([x, y, r]) => ({ x: x * k, y: y * k + oy, r: r * k });
  return { stick: m([70, 336, 42]), atk: m([800, 348, 36]), dash: m([663, 362, 22]), guard: m([663, 300, 22]), ult: m([66, 236, 26]),
    s: [m([722, 302, 22]), m([765, 264, 22]), m([822, 270, 22]), m([720, 362, 22])] };
})();
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  Sound.init(); isTouch = false;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!Keys.down[e.code]) Keys.pressed[e.code] = true;
  Keys.down[e.code] = true;
  if ((e.code === 'KeyP' || e.code === 'Escape') && Game.scene === 'battle') Battle.togglePause();
  if (e.code === 'KeyT' && Game.scene === 'battle' && Battle.training) Battle.cycleDummy();
  if (e.code === 'KeyF') Quality.showFps = !Quality.showFps;
  else if (e.code === 'Escape') { if (Game.scene === 'lobby' && Lobby.modal) Lobby.modal = null; else if (['shop', 'heroes', 'roadmap'].includes(Game.scene)) Game.go('lobby'); }
  if ((e.code === 'Enter' || e.code === 'Space') && Game.scene === 'title') Game.go('lobby');
  else if (e.code === 'Enter' && Game.scene === 'lobby' && !Lobby.modal) Lobby.start();
  else if (e.code === 'KeyT' && Game.scene === 'lobby' && !Lobby.modal) Lobby.start('training');
});
window.addEventListener('keyup', (e) => { Keys.down[e.code] = false; });
function releaseAll() { Keys.down = {}; Touch.stickId = null; Touch.mx = 0; Touch.my = 0; Touch.atkId = null; Touch.guardId = null; }
window.addEventListener('blur', releaseAll);
// Short input buffer so a press during hitstun or recovery still comes out.
const Buf = { atk: 0, jump: 0, dash: 0, ult: 0, skill: [0, 0, 0, 0], clear() { this.atk = this.jump = this.dash = this.ult = 0; this.skill = [0, 0, 0, 0]; } };
function readPlayerInput(dt) {
  const k = Keys.down, p = Keys.pressed, B = 0.2;
  let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
  if (Touch.stickId !== null) mx = Touch.mx;
  const inp = {
    mx, jump: !!(p.KeyW || p.ArrowUp || p.Space || Touch.jump),
    atk: !!(k.KeyJ || p.KeyJ || Touch.atkId !== null || Touch.atkTap),
    guard: !!(k.KeyS || k.ArrowDown || Touch.guardId !== null || (Touch.stickId !== null && Touch.my > 0.5)),
    skill: [p.KeyK || Touch.skill[0], p.KeyL || Touch.skill[1], p.KeyU || Touch.skill[2], p.KeyI || Touch.skill[3]].map(Boolean),
    dash: !!(p.ShiftLeft || p.ShiftRight || Touch.dash), ult: !!(p.KeyO || Touch.ult),
    swap: p.KeyQ ? 0 : p.KeyE ? 1 : Touch.swap,
  };
  const buf = (v, key) => { Buf[key] = v ? B : Math.max(0, Buf[key] - dt); return Buf[key] > 0; };
  inp.jump = buf(inp.jump, 'jump'); inp.dash = buf(inp.dash, 'dash'); inp.ult = buf(inp.ult, 'ult');
  inp.skill = inp.skill.map((v, i) => { Buf.skill[i] = v ? B : Math.max(0, Buf.skill[i] - dt); return Buf.skill[i] > 0; });
  // buffer attack taps too, so a quick tap during stun, landing or another swing is not lost
  Buf.atk = p.KeyJ || Touch.atkTap ? B : Math.max(0, Buf.atk - dt); if (Buf.atk > 0) inp.atk = true;
  Keys.pressed = {}; Touch.jump = false; Touch.atkTap = false; Touch.skill = [false, false, false, false]; Touch.dash = false; Touch.ult = false; Touch.swap = -1;
  return inp;
}

// UI hit regions rebuilt each frame
const UI = { list: [], add(r) { this.list.push(r); }, reset() { this.list = []; },
  hit(x, y) { for (let i = this.list.length - 1; i >= 0; i--) { const r = this.list[i]; const inside = r.r ? Math.hypot(x - r.x, y - r.y) <= r.r : x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; if (inside) return r; } return null; } };

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); Sound.init(); canvas.focus();
  if (e.pointerType === 'touch') isTouch = true; else if (e.pointerType === 'mouse') isTouch = false;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  const p = toWorld(e.clientX, e.clientY);
  const u = UI.hit(p.x, p.y);
  if (u) { u.fn(); return; }
  if (Game.scene !== 'battle' || Battle.paused || Battle.phase === 'end') return;
  const near = (c, m = 1.18) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r * m;
  if (near(CTRL.atk)) { Touch.atkId = e.pointerId; Touch.atkTap = true; return; }
  for (let i = 0; i < 4; i++) if (near(CTRL.s[i], 1.3)) { Touch.skill[i] = true; return; }
  if (near(CTRL.dash, 1.3)) { Touch.dash = true; return; }
  if (near(CTRL.guard, 1.3)) { Touch.guardId = e.pointerId; return; }
  if (near(CTRL.ult, 1.15)) { Touch.ult = true; return; }
  if (p.x < W * 0.5 && p.y > 200) {
    Touch.stickId = e.pointerId; Touch.bx = clamp(p.x, 90, 420); Touch.by = clamp(p.y, 330, 520); Touch.mx = 0; Touch.my = 0; Touch.jumpArmed = true;
    stickMove(p);
  }
});
function stickMove(p) {
  const dx = p.x - Touch.bx, dy = p.y - Touch.by, R = CTRL.stick.r;
  Touch.mx = clamp(dx / R, -1, 1); Touch.my = clamp(dy / R, -1, 1);
  if (Touch.my < -0.55 && Touch.jumpArmed) { Touch.jump = true; Touch.jumpArmed = false; }
  if (Touch.my > -0.3) Touch.jumpArmed = true;
}
canvas.addEventListener('pointermove', (e) => { if (e.pointerId === Touch.stickId) stickMove(toWorld(e.clientX, e.clientY)); });
function pointerEnd(e) {
  if (e.pointerId === Touch.stickId) { Touch.stickId = null; Touch.mx = 0; Touch.my = 0; }
  if (e.pointerId === Touch.atkId) Touch.atkId = null;
  if (e.pointerId === Touch.guardId) Touch.guardId = null;
}
canvas.addEventListener('pointerup', pointerEnd);
canvas.addEventListener('pointercancel', pointerEnd);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); if (document.hidden && Game.scene === 'battle' && !Battle.paused && Battle.phase !== 'end') Battle.togglePause(); });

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

// ============================================================== battle
const Battle = {
  init(order, diff, stage = null, mode = 'versus') {
    FX.clear(); Buf.clear();
    this.mode = stage ? 'versus' : mode; this.training = this.mode === 'training';
    this.clock = MATCH_TIME; this.timeBanner = null; this.dummy = this.dummy || 0; this.lastComboDmg = 0;
    this.order = order.slice(); this.stage = stage; this.help = false;
    // foes are the roster fighters not on the player's team; story levels force the map node's fighter to lead
    const pool = ROSTER.map((d, i) => i).filter((i) => !order.includes(i));
    let foes = shuffle(pool).slice(0, 3);
    if (stage) { const lead = Roadmap.foe(stage.ch, stage.lv); foes = [lead].concat(shuffle(pool.filter((i) => i !== lead))).slice(0, 3); }
    const mk = (idx, team) => ({ f: idx.map((i) => new Fighter(ROSTER[i], team)), active: 0, swapCd: 0 });
    this.teams = [mk(order, 0), mk(foes, 1)];
    this.teams[0].f.forEach((f, k) => { const st = heroStats(order[k]); f.pow = st.pow; f.breath = st.breathK; f.maxHp = f.hp = f.hpShow = st.hp; });
    if (stage) {
      const m = 0.8 + stage.ch * 0.12 + stage.lv * 0.02, hm = m * (isBoss(stage.lv) ? 1.3 : 1);
      this.teams[1].f.forEach((f) => { f.pow = m; f.maxHp = f.hp = f.hpShow = Math.round(f.def.hp * hm); });
    }
    this.diff = diff; this.dmgMul = [0.75, 1, 1.18][diff];
    this.ai = new AI(diff);
    this.proj = []; this.strikes = [];
    this.phase = 'intro'; this.pt = 0; this.time = 0; this.hitstop = 0; this.shake = 0; this.slow = 0; this.flash = 0;
    this.cine = null; this.ultBanner = null; this.koBanner = null; this.cam = { z: 1, x: W / 2, y: H / 2 };
    this.combo = { n: 0, t: 0, moves: [], rank: 0, dmg: 0 }; this.maxCombo = 0; this.paused = false; this.result = null;
    this.comboName = null; this.comboRank = null; this.punch = 0; this.punchX = W / 2; this.punchY = H / 2; this.hurtVig = 0;
    const p = this.teams[0].f[0], e = this.teams[1].f[0];
    p.x = 330; e.x = 950; p.facing = 1; e.facing = -1;
    [p, e].forEach((f) => { f.onField = true; f.state = 'enter'; f.t = 0; f.fade = 0; spawnFX(f.x); });
    Sound.play('swap');
  },
  active(t) { const T = this.teams[t]; return T.f[T.active]; },
  opp(f) { return this.active(1 - f.team); },
  reserves(t) { const T = this.teams[t]; return [0, 1, 2].filter((i) => i !== T.active); },
  togglePause() { if (this.phase === 'end') return; this.paused = !this.paused; this.help = false; Sound.play('ui'); },
  trySwap(t, ri) {
    const T = this.teams[t], cur = T.f[T.active], idx = this.reserves(t)[ri];
    if (idx === undefined || this.phase !== 'play' || T.swapCd > 0) return;
    const nx = T.f[idx];
    if (nx.hp <= 0) return;
    if (!['idle', 'walk', 'air', 'action', 'guard'].includes(cur.state) || (cur.action && cur.action.kind === 'ult')) return;
    this.swapIn(t, idx, false);
  },
  swapIn(t, idx, forced) {
    const T = this.teams[t], cur = T.f[T.active], nx = T.f[idx];
    for (let i = 0; i < 8; i++) FX.add({ type: 'smoke', x: cur.x + rand(-30, 30), y: GROUND - cur.y - rand(20, 180), vx: rand(-60, 60), vy: rand(-80, 0), life: rand(0.4, 0.7), size: rand(10, 18), color: '#cfd8e0' });
    cur.onField = false; cur.action = null; if (cur.hp > 0) cur.state = 'idle';
    T.active = idx;
    Object.assign(nx, { x: clamp(cur.x, LEFT, RIGHT), y: 0, vx: 0, vy: 0, state: 'enter', t: 0, inv: 0.7, onField: true, fade: 0, action: null, stun: 0 });
    nx.trail.length = 0;
    const o = this.opp(nx); if (o) nx.facing = o.x > nx.x ? 1 : -1;
    T.swapCd = forced ? 1.5 : 6;
    spawnFX(nx.x); Sound.play('swap');
    if (t === 0) this.resetCombo();
  },
  resetCombo() { if (this.combo.dmg > 0) this.lastComboDmg = this.combo.dmg; this.combo.n = 0; this.combo.t = 0; this.combo.moves = []; this.combo.rank = 0; this.combo.dmg = 0; },
  cycleDummy() { this.dummy = (this.dummy + 1) % DUMMY_MODES.length; Sound.play('ui'); },
  attackBox(f, h) {
    const o = this.opp(f);
    if (h.arc) {
      const at = h.arc.atTarget && o;
      FX.add({ type: 'arc', x: at ? o.x + rand(-30, 30) : f.x + f.facing * (h.arc.dx ?? 28), y: GROUND - (at ? o.y : f.y) - h.arc.y, r: h.arc.r, a0: h.arc.a0, span: h.arc.span, w: h.arc.w || 22, facing: at ? pick([1, -1]) : f.facing, color: f.E.main, life: 0.24 });
    }
    if (h.blast) this.ultBlast(f, o);
    if (!h.sfx) Sound.play('swing');
    if (!o || !o.onField) return;
    const x0 = f.facing > 0 ? f.x + h.box[0] : f.x - h.box[1], x1 = f.facing > 0 ? f.x + h.box[1] : f.x - h.box[0];
    const y0 = f.y + h.box[2], y1 = f.y + h.box[3], hb = o.hurtbox();
    if (x0 < hb.x1 && x1 > hb.x0 && y0 < hb.y1 && y1 > hb.y0 && this.applyHit(f, o, h) && f.action) f.action.landed = true;
  },
  hitFX(att, def, h, dmg, dir, hx, sy) {
    const heavy = !!h.heavy, fin = !!h.fin, E = att.E;
    const blade = ['katana', 'odachi', 'sickle', 'claws', 'fan'].includes(att.L.weapon) && !h.aoe && !h.proj;
    FX.add({ type: 'flare', x: hx, y: sy, size: heavy ? 150 : 90, color: E.main, life: heavy ? 0.28 : 0.18 });
    FX.add({ type: 'star', x: hx, y: sy, size: heavy ? 60 : 40, color: E.light, rot: rand(0, TAU), life: 0.16 });
    const rays = []; for (let i = 0, n = heavy ? 16 : 9; i < n; i++) rays.push([rand(0, TAU), rand(40, heavy ? 130 : 80), rand(3, heavy ? 8 : 5)]);
    FX.add({ type: 'impact', x: hx, y: sy, size: heavy ? 46 : 30, rays, color: pick(['#ffffff', E.light]), life: heavy ? 0.24 : 0.16 });
    if (blade) {
      const base = dir > 0 ? 0 : Math.PI;
      FX.add({ type: 'slash', x: hx, y: sy, rot: base + rand(-0.75, 0.75), size: heavy ? 170 : 115, w: heavy ? 12 : 8, color: E.main, life: heavy ? 0.26 : 0.18 });
      if (fin) FX.add({ type: 'slash', x: hx, y: sy, rot: base + rand(0.9, 1.5) * pick([1, -1]), size: 190, w: 13, color: E.light, life: 0.3 });
    }
    for (let i = 0; i < (heavy ? 18 : 9); i++) { const a = rand(-1, 1) + (dir > 0 ? 0 : Math.PI), s = rand(320, 900); FX.add({ type: 'spark', x: hx, y: sy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.12, 0.3), size: rand(1.5, 3.8), color: pick(['#ffffff', E.light, E.main]), drag: 0.02 }); }
    for (let i = 0; i < (heavy ? 9 : 4); i++) FX.add({ type: 'ink', x: hx, y: sy, vx: dir * rand(120, 520) + rand(-80, 80), vy: rand(-520, -60), g: 1700, life: rand(0.7, 1.2), size: rand(2.2, heavy ? 6 : 4.5), color: Math.random() < 0.7 ? INK : shade(E.dark, -0.3) });
    emit(att.el, hx, sy, heavy ? 12 : 6, 320);
    if (heavy) {
      FX.add({ type: 'ring', x: hx, y: sy, life: 0.32, size: 16, r1: fin ? 150 : 110, w: fin ? 10 : 7, color: E.light });
      if (def.y <= 0) dust(def.x, 6);
    }
    if (heavy || fin) {
      const word = h.spike ? pick(['CRASH!', 'SLAM!']) : blade ? pick(['SLASH!', 'SHING!', 'KRAK!']) : pick(['WHAM!', 'BAM!', 'POW!']);
      FX.add({ type: 'text', x: hx + dir * rand(30, 60), y: sy - rand(40, 70), text: word, size: fin ? 54 : 42, font: BRUSH, lw: 7, pop: 8, rise: 20, rot: rand(-0.25, 0.15), color: E.light, life: 0.6 });
    }
    FX.add({ type: 'text', x: def.x + rand(-16, 16), y: sy - 60, text: String(dmg), size: heavy ? 42 : 30, color: att.team === 0 ? '#ffe36b' : '#ff8a7a', life: 0.75 });
    // camera + time
    this.hitstop = Math.max(this.hitstop, fin ? 0.13 : heavy ? 0.09 : 0.05);
    this.shake = Math.max(this.shake, fin ? 14 : heavy ? 10 : 4);
    this.punch = Math.max(this.punch, fin ? 0.08 : heavy ? 0.05 : 0.018); this.punchX = hx; this.punchY = sy;
    if (fin) { this.flash = Math.max(this.flash, 0.1); this.flashColor = '#ffffff'; }
    if (def.team === 0 && heavy) this.hurtVig = 0.5;
    def.squash = heavy ? 1 : 0.6;
    // sound: body + edge + element layers
    Sound.play(fin ? 'finisher' : heavy ? 'heavy' : 'hit');
    if (blade) Sound.play('slice');
    Sound.play('el', { el: att.el });
  },
  comboEvent(att, h) {
    const C = this.combo, a = h.proj ? null : att.action, kind = a && a.kind;
    C.n++; C.t = 1.7; this.maxCombo = Math.max(this.maxCombo, C.n);
    if (kind && C.moves[C.moves.length - 1] !== kind) C.moves.push(kind);
    if (C.n >= 3) Sound.play('tick', { n: C.n });
    // named routes, shown once per move
    if (a && !a.named) {
      let name = null;
      if (kind === 'slam') name = C.moves.includes('launch') ? 'SKY RAVE' : 'METEOR DROP';
      else if (ACTIONS[kind] && ACTIONS[kind].name) name = ACTIONS[kind].name;
      else if (SKILLS[kind] && C.n >= 4 && C.moves.length > 1) name = 'SKILL CANCEL';
      else if (kind === 'ult' && C.n >= 3) name = 'FINAL INK';
      if (name) {
        a.named = true;
        this.comboName = { text: name, t: 0, color: att.E.light };
        if (C.n >= 3) att.energy = Math.min(100, att.energy + 6); // reward routes with meter
      }
    }
    const RANKS = [[5, 'NICE!', '#7dff9a'], [10, 'GREAT!', '#4fd2ff'], [16, 'AWESOME!', '#ffd23a'], [24, 'INKREDIBLE!', '#ff7ad9'], [36, 'LEGENDARY!', '#ff5a3a']];
    for (let i = RANKS.length - 1; i >= 0; i--) {
      if (C.n >= RANKS[i][0] && C.rank <= i) { C.rank = i + 1; this.comboRank = { text: RANKS[i][1], color: RANKS[i][2], t: 0 }; Sound.play('rank'); break; }
    }
  },
  applyHit(att, def, h) {
    if (!def.onField || def.inv > 0 || def.state === 'ko' || def.state === 'enter' || def.state === 'down') return false;
    if (def.state === 'guard') {
      const bdir = h.dir || (h.aoe ? Math.sign(def.x - att.x) || att.facing : att.facing);
      if (bdir === -def.facing) return this.blockHit(att, def, h, bdir);
    }
    // light damage scaling on long combos keeps juggles from running away
    const scale = Math.max(0.55, 1 - Math.max(0, def.comboHits - 5) * 0.04);
    const dmg = Math.max(1, Math.round(h.dmg * scale * att.pow * (att.team === 1 ? this.dmgMul : 1) * rand(0.92, 1.08)));
    def.hp = Math.max(this.training ? 1 : 0, def.hp - dmg); def.hitFlash = 0.1; def.comboHits++; def.lastHit = this.time;
    if (att.team === 0) this.combo.dmg += dmg;
    if (def.action && def.action.kind === 'ult') { /* super armor during ult */ } else { def.action = null; def.trail.length = 0; }
    const dir = h.dir || (h.aoe ? Math.sign(def.x - att.x) || att.facing : att.facing);
    att.energy = Math.min(100, att.energy + dmg * 0.22 * att.breath); def.energy = Math.min(100, def.energy + dmg * 0.12);
    const hy = h.hy || 125, hx = def.x - dir * 10, sy = GROUND - def.y - hy;
    this.hitFX(att, def, h, dmg, dir, hx, sy);
    if (att.team === 0) this.comboEvent(att, h);
    if (def.action && def.action.kind === 'ult') return true;
    def.facing = -dir;
    const pop = h.pop || (def.y > 0 ? (h.airPop || Math.max(def.vy, 300)) : 0);
    if (def.hp <= 0) {
      def.state = 'ko'; def.t = 0; def.vy = 520; def.vx = dir * 280; def.action = null;
      this.slow = 0.9; this.koBanner = { t: 0 }; Sound.play('ko'); this.shake = 16;
      FX.add({ type: 'ring', x: def.x, y: sy, life: 0.5, size: 20, r1: 180, w: 10, color: att.E.light });
    } else if (h.spike) {
      def.state = 'launched'; def.t = 0; def.vy = -1100; def.y = Math.max(def.y, 1); def.vx = dir * 60; def.bounce = true;
    } else if (def.y > 0 || pop) {
      def.state = 'launched'; def.t = 0; def.vy = pop; def.vx = dir * Math.max(h.kb * 0.6, 80); def.bounce = false;
      if (h.launcher) { Sound.play('launch'); for (let i = 0; i < 2; i++) FX.add({ type: 'ring', x: def.x, y: sy + 40 - i * 50, vy: -400, life: 0.35, size: 16, r1: 60, flat: 0.3, w: 5, color: att.E.light }); }
    } else {
      def.state = 'hurt'; def.stun = h.stun || 0.3; def.vx = dir * h.kb; def.t = 0;
    }
    return true;
  },
  // A hit that lands on a guard from the front: parry, block with chip damage, or guard break.
  blockHit(att, def, h, dir) {
    const isUlt = att.action && att.action.kind === 'ult' && !h.proj;
    const hy = h.hy || 125, hx = def.x + def.facing * 34, sy = GROUND - def.y - hy;
    def.guardIdle = 0; def.lastHit = this.time;
    // parry: guard pressed just before the hit. No damage, and a melee attacker is left open.
    if (def.guardT <= GUARD.parry && !isUlt) {
      def.bstun = 0; def.energy = Math.min(100, def.energy + 8); def.guard = Math.min(100, def.guard + 10);
      FX.add({ type: 'ring', x: hx, y: sy, life: 0.3, size: 14, r1: 120, w: 8, color: '#ffffff' });
      FX.add({ type: 'star', x: hx, y: sy, size: 80, color: def.E.light, rot: rand(0, TAU), life: 0.22 });
      FX.add({ type: 'text', x: def.x, y: sy - 70, text: 'PARRY!', size: 46, font: BRUSH, lw: 7, pop: 8, rise: 20, color: '#ffffff', life: 0.7 });
      this.hitstop = Math.max(this.hitstop, 0.12); this.flash = Math.max(this.flash, 0.06); this.flashColor = '#ffffff';
      Sound.play('parry');
      if (!h.proj && att.onField && !(att.action && att.action.kind === 'ult')) {
        att.action = null; att.trail.length = 0; att.state = 'hurt'; att.stun = 0.55; att.t = 0; att.vx = -att.facing * 140;
      }
      return true;
    }
    const chip = Math.max(1, Math.round(h.dmg * (isUlt ? GUARD.chip * 2.5 : GUARD.chip) * (att.team === 1 ? this.dmgMul : 1)));
    def.hp = Math.max(1, def.hp - chip);
    def.guard -= h.dmg * (isUlt ? GUARD.ultCost : GUARD.cost);
    att.energy = Math.min(100, att.energy + chip * 0.5); def.energy = Math.min(100, def.energy + h.dmg * 0.08);
    emit(att.el, hx, sy, 5, 260);
    for (let i = 0; i < 6; i++) { const a = rand(-0.8, 0.8) + (dir > 0 ? Math.PI : 0); FX.add({ type: 'spark', x: hx, y: sy, vx: -Math.cos(a) * rand(200, 600), vy: Math.sin(a) * rand(200, 600), life: rand(0.1, 0.22), size: rand(1.5, 3), color: '#ffffff', drag: 0.02 }); }
    if (def.guard <= 0) {
      def.guard = 0; def.guardIdle = -0.6; def.state = 'hurt'; def.stun = GUARD.breakStun; def.t = 0; def.vx = dir * 220;
      FX.add({ type: 'ring', x: hx, y: sy, life: 0.45, size: 20, r1: 160, w: 10, color: '#ff5a3a' });
      FX.add({ type: 'text', x: def.x, y: sy - 80, text: 'GUARD BREAK!', size: 44, font: BRUSH, lw: 7, pop: 8, rise: 20, color: '#ff8a5a', life: 0.9 });
      this.hitstop = Math.max(this.hitstop, 0.14); this.shake = Math.max(this.shake, 12);
      Sound.play('guardBreak');
      return true;
    }
    FX.add({ type: 'ring', x: hx, y: sy, life: 0.18, size: 10, r1: 70, w: 6, color: def.E.light });
    def.bstun = Math.min(0.32, 0.1 + (h.stun || 0.3) * 0.35); def.vx = dir * Math.min(420, 90 + (h.kb || 0) * 0.45);
    this.hitstop = Math.max(this.hitstop, h.heavy ? 0.06 : 0.035); this.shake = Math.max(this.shake, h.heavy ? 5 : 2);
    Sound.play('block');
    return true;
  },
  spawnProj(f) {
    const P = PROJ[f.el];
    this.proj.push({ owner: f, team: f.team, el: f.el, E: f.E, x: f.x + f.facing * 60, y: f.y + 122, vx: f.facing * P.speed, r: P.r, dmg: P.dmg, life: 1.7, t: 0, rot: 0 });
    Sound.play(f.el === 'thunder' ? 'zap' : 'proj');
  },
  spawnStrikes(f) { for (let k = 0; k < 3; k++) this.strikes.push({ owner: f, team: f.team, el: f.el, E: f.E, k, delay: k * 0.28, tele: 0.42, t: 0, phase: 0, x: 0 }); },
  burstFX(f) {
    const y = GROUND - f.y - 100;
    for (let i = 0; i < 4; i++) FX.add({ type: 'ring', x: f.x, y, life: 0.5 + i * 0.12, size: 20, r1: 175, w: 12, color: i % 2 ? f.E.light : f.E.main, flat: 0.75 });
    FX.add({ type: 'ring', x: f.x, y: GROUND - f.y + 4, life: 0.7, size: 30, r1: 200, w: 10, flat: 0.2, color: f.E.main, layer: 'back' });
    emit(f.el, f.x, y, 30, 520);
  },
  ultBlast(f, o) {
    const x = o && o.onField ? o.x : f.x + f.facing * 220;
    FX.add({ type: 'pillar', x, y: GROUND + 10, size: 110, h: 640, color: f.E.main, life: 0.7 });
    for (let i = 0; i < 3; i++) FX.add({ type: 'ring', x, y: GROUND - 120, life: 0.6 + i * 0.15, size: 30, r1: 260 + i * 60, w: 14, color: i ? f.E.light : f.E.main });
    FX.add({ type: 'ring', x, y: GROUND + 4, life: 0.8, size: 30, r1: 340, w: 12, flat: 0.18, color: f.E.main, layer: 'back' });
    if (f.el === 'thunder') for (let i = 0; i < 4; i++) this.bolt(x + rand(-80, 80), f.E.main);
    emit(f.el, x, GROUND - 120, 50, 700);
    this.flash = 0.35; this.flashColor = f.E.light; this.shake = 22;
    Sound.play('boom');
  },
  bolt(x, color) {
    const pts = []; let px = x + rand(-40, 40);
    for (let y = -20; y <= GROUND; y += 40) { pts.push([px, y]); px += rand(-28, 28); }
    pts.push([x, GROUND]);
    FX.add({ type: 'bolt', pts, color, life: 0.3, x: 0, y: 0 });
  },
  update(dt) {
    if (this.paused) return;
    this.time += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 60);
    if (this.ultBanner) { this.ultBanner.t += dt; if (this.ultBanner.t > 1.4) this.ultBanner = null; }
    if (this.koBanner) { this.koBanner.t += dt; if (this.koBanner.t > 1.2) this.koBanner = null; }
    if (this.timeBanner) { this.timeBanner.t += dt; if (this.timeBanner.t > 1.2) this.timeBanner = null; }
    if (this.comboName) { this.comboName.t += dt; if (this.comboName.t > 1.6) this.comboName = null; }
    if (this.comboRank) { this.comboRank.t += dt; if (this.comboRank.t > 1.1) this.comboRank = null; }
    if (this.hurtVig > 0) this.hurtVig -= dt;
    const C = this.cine;
    // impact "punch-in": a quick zoom toward the hit that eases back out
    const pz = this.punch, cz = C ? 1.16 : 1 + pz;
    const cx = C ? clamp(C.f.x, W / 2 / cz, W - W / 2 / cz) : clamp(lerp(W / 2, this.punchX, Math.min(1, pz * 6)), W / 2 / cz, W - W / 2 / cz);
    const cy = C ? clamp(GROUND - 140, H / 2 / cz, H - H / 2 / cz) : clamp(lerp(H / 2, this.punchY, Math.min(1, pz * 6)), H / 2 / cz, H - H / 2 / cz);
    const ck = Math.min(1, dt * (pz > 0.01 ? 18 : 7)); this.cam.z = lerp(this.cam.z, cz, ck); this.cam.x = lerp(this.cam.x, cx, ck); this.cam.y = lerp(this.cam.y, cy, ck);
    if (this.hitstop <= 0 && this.punch > 0) this.punch = Math.max(0, this.punch - dt * 0.35);
    if (this.hitstop > 0) { this.hitstop -= dt; FX.update(dt * 0.25); return; }
    if (this.slow > 0) { this.slow -= dt; dt *= 0.35; }
    this.pt += dt;
    if (this.phase === 'intro' && this.pt > 0.9) { this.phase = 'banner'; this.pt = 0; Sound.play('fight'); }
    else if (this.phase === 'banner' && this.pt > 1.1) { this.phase = 'play'; this.pt = 0; }
    const play = this.phase === 'play';
    const P = this.active(0), E = this.active(1);
    if (play && !this.cine) {
      if (this.training) {
        // full meter, and health refills once a fighter has been left alone for a moment
        if (!(P.action && P.action.kind === 'ult')) P.energy = 100;
        [P, E].forEach((f) => { if (f.hp < f.maxHp && this.time - (f.lastHit || 0) > 1.3 && !['hurt', 'launched', 'down'].includes(f.state)) { f.hp = f.maxHp; f.hpShow = f.maxHp; } });
      } else {
        this.clock -= dt;
        if (this.clock <= 0) { this.clock = 0; this.timeOver(); }
      }
    }
    if (C) { C.t += dt; if (C.t >= C.dur) this.cine = null; }
    const frozen = (f) => this.cine && this.cine.f !== f;
    const pin = play && !frozen(P) ? readPlayerInput(dt) : blankInput();
    let ein = blankInput();
    if (play && !frozen(E)) {
      if (!this.training || this.dummy === 2) ein = this.ai.think(dt, E, P, this.teams[1], this);
      else if (this.dummy === 1) ein.guard = true;
    }
    if (pin.swap >= 0) this.trySwap(0, pin.swap);
    if (ein.swap >= 0) this.trySwap(1, ein.swap);
    const A = [this.active(0), this.active(1)], I = [pin, ein];
    for (let t = 0; t < 2; t++) {
      const f = A[t];
      if (!f.onField || frozen(f)) continue;
      if (this.phase === 'end' && f.state !== 'ko') {
        const won = !this.result.draw && (t === 0) === this.result.win;
        if (won && f.state !== 'victory' && f.state !== 'action' && f.y <= 0 && f.hp > 0) { f.state = 'victory'; f.t = 0; }
        if (!won && f.state === 'guard') f.state = 'idle';
      }
      f.update(dt, this.phase === 'end' ? blankInput() : I[t], A[1 - t], this);
    }
    // body separation
    const [a, b] = A;
    if (a.onField && b.onField && a.state !== 'ko' && b.state !== 'ko' && !a.passThrough && !b.passThrough && Math.abs(a.y - b.y) < 140) {
      const dx = b.x - a.x, ad = Math.abs(dx), minD = 48;
      if (ad < minD) { const s = dx >= 0 ? 1 : -1, push = (minD - ad) / 2; a.x = clamp(a.x - push * s, LEFT, RIGHT); b.x = clamp(b.x + push * s, LEFT, RIGHT); }
    }
    if (!this.cine) { this.updateProj(dt); this.updateStrikes(dt); }
    for (const T of this.teams) {
      if (T.swapCd > 0) T.swapCd -= dt;
      T.f.forEach((f, i) => { if (i !== T.active && f.hp > 0) { f.hp = Math.min(f.maxHp, f.hp + 10 * dt); f.hpShow = Math.max(f.hpShow, f.hp); f.anim += dt; for (let k = 0; k < 4; k++) if (f.cd[k] > 0) f.cd[k] -= dt; } });
    }
    if (this.combo.t > 0) {
      this.combo.t -= dt;
      // a combo ends when its timer runs out or the opponent recovers
      const E1 = this.active(1);
      if (this.combo.t <= 0 || (this.combo.t < 1.4 && E1 && (E1.state === 'idle' || E1.state === 'walk' || E1.state === 'action' || E1.state === 'guard'))) this.resetCombo();
    }
    if (this.phase === 'play') {
      for (let t = 0; t < 2; t++) {
        const f = this.active(t), T = this.teams[t];
        if (f.state === 'ko' && f.t > 1.3 && f.y <= 0) {
          const next = T.f.findIndex((m) => m.hp > 0);
          if (next >= 0) this.swapIn(t, next, true); else { this.endMatch(1 - t); break; }
        }
      }
    }
    if (this.phase === 'end') {
      if (!this.result.shown && this.pt > 1.2) { this.result.shown = true; Sound.play(this.result.win || this.result.draw ? 'win' : 'lose'); }
    }
    FX.update(dt);
  },
  timeOver() {
    const share = (t) => { const f = this.teams[t].f; return f.reduce((a, m) => a + Math.max(0, m.hp), 0) / f.reduce((a, m) => a + m.maxHp, 0); };
    const a = share(0), b = share(1);
    this.timeBanner = { t: 0 }; Sound.play('ko');
    this.endMatch(Math.abs(a - b) < 0.005 ? -1 : a > b ? 0 : 1, true);
  },
  endMatch(winner, timeout) {
    this.phase = 'end'; this.pt = 0; this.cine = null;
    const win = winner === 0, st = this.stage;
    let coins = win ? 20 : 5, gems = 0;
    if (st && win) {
      if (Save.data.story[st.ch] === st.lv) { Save.data.story[st.ch] = st.lv + 1; coins = isBoss(st.lv) ? 60 : 25; gems = isBoss(st.lv) ? 10 : 0; } else coins = 10;
    }
    Save.data.coins += coins; Save.data.gems += gems;
    this.result = { win, draw: winner === -1, timeout: !!timeout, shown: false, time: this.time, combo: this.maxCombo, coins, gems };
    if (win) { Save.data.wins++; Daily.bump('win'); }
    Daily.bump('combo', this.maxCombo);
    Save.data.best = Math.max(Save.data.best, this.maxCombo); Save.store();
  },
  updateProj(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i]; p.t += dt; p.life -= dt; p.x += p.vx * dt; p.rot += dt * 14;
      const sy = GROUND - p.y;
      if (Math.random() < 0.8) emit(p.el, p.x - Math.sign(p.vx) * p.r * 0.6, sy + rand(-p.r, p.r) * 0.5, 1, 60, { life: 0.35 });
      let dead = p.life <= 0 || p.x < 0 || p.x > W;
      for (let j = 0; j < this.proj.length && !dead; j++) {
        const q = this.proj[j];
        if (q !== p && q.team !== p.team && Math.abs(q.x - p.x) < (q.r + p.r) * 0.8 && Math.abs(q.y - p.y) < 60) {
          dead = true; q.life = 0; FX.add({ type: 'star', x: (p.x + q.x) / 2, y: sy, size: 70, color: '#ffffff', rot: 0, life: 0.25 }); emit(p.el, p.x, sy, 12, 400); emit(q.el, q.x, sy, 12, 400); Sound.play('heavy');
        }
      }
      const o = this.active(1 - p.team);
      if (!dead && o.onField) {
        const hb = o.hurtbox();
        if (p.x + p.r * 0.7 > hb.x0 && p.x - p.r * 0.7 < hb.x1 && p.y + p.r * 0.6 > hb.y0 && p.y - p.r * 0.6 < hb.y1) {
          if (this.applyHit(p.owner, o, { dmg: p.dmg, kb: 260, stun: 0.45, dir: Math.sign(p.vx), hy: p.y - o.y, pop: o.y > 0 ? 300 : 0, proj: true })) dead = true;
        }
      }
      if (dead) { emit(p.el, p.x, sy, 8, 250); this.proj.splice(i, 1); }
    }
  },
  updateStrikes(dt) {
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i]; s.t += dt;
      const o = this.active(1 - s.team);
      if (s.phase === 0 && s.t >= s.delay) {
        s.phase = 1; s.x = clamp((o.onField ? o.x : s.owner.x + s.owner.facing * 200) + (s.k ? rand(-35, 35) : 0), LEFT, RIGHT);
        FX.add({ type: 'tele', x: s.x, y: GROUND + 2, color: s.E.main, life: s.tele, layer: 'back' });
      } else if (s.phase === 1 && s.t >= s.delay + s.tele) {
        s.phase = 2;
        if (s.el === 'thunder') { this.bolt(s.x, s.E.main); this.bolt(s.x, '#ffffff'); Sound.play('zap'); }
        else { FX.add({ type: 'pillar', x: s.x, y: GROUND + 8, size: 46, h: s.el === 'frost' ? 600 : 320, color: s.E.main, life: 0.45 }); Sound.play('boom'); }
        FX.add({ type: 'ring', x: s.x, y: GROUND + 4, life: 0.4, size: 10, r1: 90, w: 8, flat: 0.22, color: s.E.light, layer: 'back' });
        emit(s.el, s.x, GROUND - 40, 16, 420);
        this.shake = Math.max(this.shake, 6);
        if (o.onField && Math.abs(o.x - s.x) < 62 && o.y < 300) this.applyHit(s.owner, o, { dmg: 34, kb: 60, stun: 0.5, pop: s.k === 2 ? 520 : 0, dir: Math.sign(o.x - s.x) || 1, hy: 90, sfx: 'hit', proj: true });
        this.strikes.splice(i, 1);
      }
    }
  },

  // ---------------- drawing
  drawProj(c, p) {
    const x = p.x, y = GROUND - p.y, r = p.r, d = Math.sign(p.vx), E = p.E;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 2, x, y, r * 1.8); g.addColorStop(0, rgba(E.light, 0.7)); g.addColorStop(1, rgba(E.main, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.8, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.translate(x, y); c.scale(d, 1);
    switch (p.el) {
      case 'water':
        c.beginPath(); c.arc(-r * 0.4, 0, r * 1.15, -1.25, 1.25); c.arc(-r * 1.1, 0, r * 1.0, 1.05, -1.05, true); c.closePath();
        c.fillStyle = E.main; c.fill(); c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke(); break;
      case 'blossom':
        c.rotate(p.rot);
        for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(r * 0.55, 0, r * 0.55, r * 0.3, 0, 0, TAU); c.fillStyle = i % 2 ? '#ffd1e6' : E.main; c.fill(); c.lineWidth = 2; c.strokeStyle = '#7a1745'; c.stroke(); }
        c.beginPath(); c.arc(0, 0, r * 0.22, 0, TAU); c.fillStyle = '#ffe36b'; c.fill(); break;
      case 'thunder':
        c.beginPath(); c.arc(0, 0, r * 0.7, 0, TAU); c.fillStyle = '#fffbe0'; c.fill();
        c.strokeStyle = E.main; c.lineWidth = 3;
        for (let i = 0; i < 5; i++) { const a = rand(0, TAU); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.9 + rand(-6, 6), Math.sin(a) * r * 0.9 + rand(-6, 6)); c.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5); c.stroke(); }
        break;
      case 'shadow':
        c.beginPath(); c.arc(0, 0, r * 0.95, 0, TAU); c.fillStyle = '#1a0f2a'; c.fill(); c.lineWidth = 4; c.strokeStyle = E.main; c.stroke();
        c.rotate(p.rot * 0.5); c.strokeStyle = E.light; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 3); c.stroke(); break;
      case 'fire': {
        const fg = c.createRadialGradient(r * 0.2, 0, 2, 0, 0, r); fg.addColorStop(0, '#fff3c0'); fg.addColorStop(0.5, '#ffb13a'); fg.addColorStop(1, '#e8341a');
        c.beginPath(); c.moveTo(r, 0); c.quadraticCurveTo(r * 0.6, -r, -r * 0.4, -r * 0.8); c.quadraticCurveTo(-r * 1.8, -r * 0.2, -r * 2.2, 0); c.quadraticCurveTo(-r * 1.8, r * 0.3, -r * 0.4, r * 0.8); c.quadraticCurveTo(r * 0.6, r, r, 0);
        c.fillStyle = fg; c.fill(); break;
      }
      case 'frost':
        c.beginPath(); c.moveTo(r * 2.2, 0); c.lineTo(0, -r * 0.45); c.lineTo(-r * 1.6, 0); c.lineTo(0, r * 0.45); c.closePath();
        c.fillStyle = E.light; c.fill(); c.lineWidth = 2.5; c.strokeStyle = E.dark; c.stroke(); break;
    }
    c.restore();
  },
  drawTrail(c, f) {
    if (f.trail.length < 2) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 1; i < f.trail.length; i++) {
      const p = f.trail[i - 1], q = f.trail[i], al = Math.min(p.life, q.life) / 0.14;
      c.beginPath(); c.moveTo(p.a[0], p.a[1]); c.lineTo(p.b[0], p.b[1]); c.lineTo(q.b[0], q.b[1]); c.lineTo(q.a[0], q.a[1]); c.closePath();
      c.fillStyle = rgba(f.E.main, 0.55 * al); c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2.5; c.beginPath(); f.trail.forEach((p, i) => (i ? c.lineTo(p.b[0], p.b[1]) : c.moveTo(p.b[0], p.b[1]))); c.stroke();
    c.restore();
  },
  drawFighterFull(c, f) {
    // Hit flash: draw normally, then add a bright copy on top (below). Canvas filters cost 30x a normal frame and stalled every hit.
    if (!f.onField) return; const flash = f.hitFlash; f.hitFlash = 0;
    const sk = renderFighter(c, f);
    const a = f.action;
    if (f.state === 'action' && a && ACTIONS[a.kind].trail && a.t < ACTIONS[a.kind].dur * 0.7) {
      const [b, tip] = weaponPoints(sk, f.L); f.trail.push({ a: b, b: tip, life: 0.14 }); if (f.trail.length > 10) f.trail.shift();
    }
    this.drawTrail(c, f);
    this.drawGuard(c, f);
    if (f.inv > 0 && f.state === 'idle' && Math.floor(f.inv * 20) % 2) { c.save(); c.globalAlpha = 0.25; c.globalCompositeOperation = 'lighter'; renderFighter(c, f, { noFlash: true }); c.restore(); }
    f.hitFlash = flash;
    if (flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9; renderFighter(c, f, { noFlash: true }); c.restore(); }
  },
  // Guard shield in front of a guarding fighter, and a small guard meter under anyone whose guard is not full.
  drawGuard(c, f) {
    if (f.state === 'guard') {
      const k = f.guard / 100, cx = f.x + f.facing * 26, cy = GROUND - f.y - 112, base = f.facing > 0 ? 0 : Math.PI;
      const parry = f.guardT <= GUARD.parry && f.bstun <= 0;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      c.strokeStyle = rgba(parry ? '#ffffff' : f.E.light, 0.25 + 0.35 * k); c.lineWidth = 16;
      c.beginPath(); c.arc(cx, cy, 70, base - 1.05, base + 1.05); c.stroke();
      c.strokeStyle = rgba(f.E.main, 0.5 + 0.4 * k); c.lineWidth = 5;
      c.beginPath(); c.arc(cx, cy, 70, base - 1.05, base + 1.05); c.stroke();
      c.restore();
    }
    if (f.guard < 100 && f.state !== 'ko' && this.phase !== 'end') {
      const w = 64, x = f.x - w / 2, y = GROUND + 16, k = f.guard / 100;
      c.fillStyle = 'rgba(10,8,16,0.7)'; c.fillRect(x - 2, y - 2, w + 4, 8);
      c.fillStyle = k < 0.3 ? '#ff5a3a' : '#e8f4ff'; c.fillRect(x, y, w * k, 4);
    }
  },
  draw(c) {
    const sx = this.shake ? rand(-this.shake, this.shake) : 0, sy = this.shake ? rand(-this.shake, this.shake) * 0.6 : 0;
    c.save();
    c.translate(W / 2 + sx, H / 2 + sy); c.scale(this.cam.z, this.cam.z); c.translate(-this.cam.x, -this.cam.y);
    c.drawImage(BG.forest, 0, 0);
    this.drawAmbient(c);
    const fs = [this.active(0), this.active(1)].filter((f) => f.onField);
    // reflections
    if (!Quality.low) {
      c.save(); c.beginPath(); c.rect(0, GROUND, W, H - GROUND + 40); c.clip(); c.translate(0, GROUND * 2); c.scale(1, -1);
      fs.forEach((f) => renderFighter(c, f, { alpha: 0.2, noFlash: true }));
      c.restore();
    }
    // shadows
    fs.forEach((f) => { const k = 1 - Math.min(f.y / 300, 0.6); c.fillStyle = `rgba(5,10,20,${0.4 * k})`; c.beginPath(); c.ellipse(f.x, GROUND + 2, 40 * k, 8 * k, 0, 0, TAU); c.fill(); });
    drawFX(c, 'back');
    drawFX(c, 'mid');
    const order = fs.slice().sort((p, q) => (p.state === 'action') - (q.state === 'action'));
    if (this.cine) {
      order.filter((f) => f !== this.cine.f).forEach((f) => this.drawFighterFull(c, f));
      const k = clamp(this.cine.t / 0.15, 0, 1) * clamp((this.cine.dur - this.cine.t) / 0.15, 0, 1);
      c.fillStyle = `rgba(4,6,14,${0.62 * k})`; c.fillRect(-50, -50, W + 100, H + 100);
      const f = this.cine.f, g = c.createRadialGradient(f.x, GROUND - f.y - 100, 10, f.x, GROUND - f.y - 100, 220);
      g.addColorStop(0, rgba(f.E.main, 0.45 * k)); g.addColorStop(1, rgba(f.E.main, 0)); c.fillStyle = g; c.fillRect(f.x - 240, GROUND - f.y - 340, 480, 480);
      this.drawFighterFull(c, f);
    } else order.forEach((f) => this.drawFighterFull(c, f));
    this.proj.forEach((p) => this.drawProj(c, p));
    // player marker
    const P = this.active(0);
    if (P.onField && P.state !== 'ko' && this.phase !== 'end') {
      const mx = P.x, my = GROUND - P.y - 285 + Math.sin(this.time * 5) * 5;
      c.beginPath(); c.moveTo(mx - 20, my - 14); c.lineTo(mx, my - 4); c.lineTo(mx + 20, my - 14); c.lineTo(mx, my + 16); c.closePath();
      const mg = c.createLinearGradient(0, my - 14, 0, my + 16); mg.addColorStop(0, '#ffe36b'); mg.addColorStop(1, '#ff8a00');
      c.fillStyle = mg; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
    drawFX(c, 'front');
    c.restore();
    if (this.flash > 0) { c.fillStyle = rgba(this.flashColor || '#ffffff', clamp(this.flash, 0, 0.35) * 1.6); c.fillRect(0, 0, W, H); }
    if (this.hurtVig > 0) {
      const g = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 760); g.addColorStop(0, 'rgba(255,30,20,0)'); g.addColorStop(1, `rgba(255,30,20,${0.55 * this.hurtVig})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    this.drawHUD(c);
    this.drawClock(c);
    if (this.phase !== 'end') this.drawControls(c);
    this.drawBanners(c);
    if (this.paused) this.drawPause(c);
    if (this.phase === 'end' && this.result.shown) this.drawResult(c);
  },
  drawAmbient(c) {
    const t = this.time;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const y = 440 + ((i * 37) % 150), x = ((i * 211 + t * (12 + (i % 5) * 6)) % (W + 160)) - 80, w = 30 + (i % 4) * 22;
      c.strokeStyle = `rgba(200,230,245,${0.07 + 0.06 * Math.sin(t * 2 + i)})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const x = (i * 97 + Math.sin(t * 0.4 + i) * 60 + t * 8) % W, y = 200 + ((i * 53) % 220) + Math.sin(t * 0.9 + i * 2) * 20;
      const a = 0.35 + 0.35 * Math.sin(t * 3 + i * 1.3);
      c.fillStyle = `rgba(210,255,190,${a * 0.25})`; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill();
      c.fillStyle = `rgba(235,255,210,${a})`; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill();
    }
    c.restore();
    const mx = (t * 18) % (W * 2) - W * 0.5;
    const g = c.createRadialGradient(mx, 420, 20, mx, 420, 420); g.addColorStop(0, 'rgba(200,220,230,0.12)'); g.addColorStop(1, 'rgba(200,220,230,0)');
    c.fillStyle = g; c.fillRect(mx - 420, 300, 840, 240);
  },
  drawHUD(c) {
    UI.reset();
    fbegin(c);
    for (let side = 0; side < 2; side++) {
      const T = this.teams[side], f = T.f[T.active], L = side === 0, X = (x) => (L ? x : 874 - x), dir = L ? 1 : -1, al = L ? 'left' : 'right';
      label(c, dispName(f.def), X(95), 29, 18, { font: OJ, ls: 5, align: al });
      // health bar (220 x 9)
      const bx = 95, by = 41, bw = 220, bh = 9, x0 = Math.min(X(bx), X(bx + bw));
      rrect(c, x0 - 1, by - 1, bw + 2, bh + 2, 2); c.fillStyle = 'rgba(10,8,16,0.75)'; c.fill();
      const pShow = f.hpShow / f.maxHp, pct = f.hp / f.maxHp, fill = (p) => (L ? [X(bx), bw * p] : [X(bx) - bw * p, bw * p]);
      if (pShow > 0) { const [fx, fw] = fill(pShow); c.fillStyle = '#fff1c4'; c.fillRect(fx, by, fw, bh); }
      if (pct > 0) {
        const [fx, fw] = fill(pct), g = c.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#fcd47f'); g.addColorStop(0.5, '#f27a20'); g.addColorStop(1, '#ef5c00');
        c.fillStyle = pct < 0.25 ? (Math.floor(this.time * 6) % 2 ? '#ff4a2a' : '#f27a20') : g; c.fillRect(fx, by, fw, bh);
        c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(fx, by + 1.5, fw, 2);
      }
      // energy bar (150 x 7)
      const ex = 97, ey = 56, ew = 150, eh = 7, ep = f.energy / 100, full = f.energy >= 100;
      c.fillStyle = 'rgba(10,8,16,0.7)'; c.fillRect(Math.min(X(ex), X(ex + ew)), ey, ew, eh);
      c.fillStyle = full ? (Math.floor(this.time * 8) % 2 ? '#bfe8ff' : '#59bceb') : '#4da0df';
      c.fillRect(L ? X(ex) : X(ex) - ew * ep, ey, ew * ep, eh);
      label(c, String(Math.floor(f.energy)), X(ex + ew / 2), ey + 3.8, 6.5, { weight: 600 });
      // player tag
      const tag = side === 0 ? Save.data.player : this.stage ? `Chapter ${this.stage.ch + 1}-${this.stage.lv + 1}` : `CPU ${DIFFS[this.diff]}`;
      if (L) { kenyaFlag(c, 120, 78); label(c, tag, 143, 85, 12, { font: OJ, align: 'left', ls: 0.3 }); }
      else { kenyaFlag(c, 874 - 139, 78); label(c, tag, 874 - 143, 85, 12, { font: OJ, align: 'right', ls: 0.3 }); }
      // portrait + reserves
      const px = X(70), py = 54, pr = 22;
      c.beginPath(); c.arc(px, py, pr + 4, 0, TAU); c.fillStyle = '#111111'; c.fill();
      drawPortrait(c, f, px, py, pr, dir);
      c.beginPath(); c.arc(px, py, pr + 1.5, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#f2c200'; c.stroke();
      this.reserves(side).forEach((idx, ri) => {
        const m = T.f[idx], rx = X(ri ? 102 : 38), ry = 70, rr = 11.5;
        c.beginPath(); c.arc(rx, ry, rr + 3.5, 0, TAU); c.fillStyle = '#111111'; c.fill();
        drawPortrait(c, m, rx, ry, rr, dir);
        c.beginPath(); c.arc(rx, ry, rr + 1.5, 0, TAU); c.lineWidth = 2; c.strokeStyle = '#f2c200'; c.stroke();
        c.beginPath(); c.arc(rx, ry, rr + 1.5, Math.PI * 0.5, Math.PI * 0.5 + TAU * (m.hp / m.maxHp)); c.lineWidth = 2; c.strokeStyle = '#ff7a1a'; c.stroke();
        if (m.hp <= 0) {
          c.fillStyle = 'rgba(10,10,14,0.7)'; c.beginPath(); c.arc(rx, ry, rr, 0, TAU); c.fill();
          c.strokeStyle = '#e0352a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(rx - 6, ry - 6); c.lineTo(rx + 6, ry + 6); c.moveTo(rx + 6, ry - 6); c.lineTo(rx - 6, ry + 6); c.stroke();
        } else if (T.swapCd > 0) {
          c.fillStyle = 'rgba(10,10,14,0.6)'; c.beginPath(); c.moveTo(rx, ry); c.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + TAU * (T.swapCd / 6)); c.closePath(); c.fill();
          label(c, String(Math.ceil(T.swapCd)), rx, ry + 1, 10, { font: OJ });
        } else if (side === 0) {
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + 0.2 * Math.sin(this.time * 5); c.beginPath(); c.arc(rx, ry, rr, 0, TAU); c.fillStyle = m.E.main; c.fill(); c.restore();
        }
        if (side === 0) {
          fhitC(rx, ry, 18, () => this.trySwap(0, ri));
          if (!isTouch) label(c, ri ? 'E' : 'Q', rx + (ri ? 10 : -10), ry + 14, 9, { color: '#ffe36b', font: OJ });
        }
      });
    }
    // stage name + pause diamond
    label(c, this.stage ? STAGES[this.stage.ch] : STAGES[0], 437, 34, 18, { font: OJ, ls: 3 });
    const cx = 437, cy = 75;
    c.save(); c.translate(cx, cy); c.rotate(Math.PI / 4);
    c.fillStyle = 'rgba(10,8,16,0.55)'; c.fillRect(-13, -13, 26, 26); c.lineWidth = 2.6; c.strokeStyle = '#ffffff'; c.strokeRect(-13, -13, 26, 26);
    c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,0.25)'; c.strokeRect(-9, -9, 18, 18); c.restore();
    c.fillStyle = '#ffffff'; c.fillRect(cx - 5, cy - 6, 3.4, 12); c.fillRect(cx + 1.6, cy - 6, 3.4, 12);
    fhitC(cx, cy, 24, () => this.togglePause());
    fend(c);
    this.drawCombo(c);
  },
  // Match clock under the pause button, or the training panel; plus the TIME! banner at time-out.
  drawClock(c) {
    if (this.training) {
      brushBand(c, W / 2 - 150, 212, 300, 80, 'rgba(14,10,20,0.8)', 77);
      text(c, 'TRAINING', W / 2, 230, 22, '#ffe36b', { lw: 4 });
      text(c, `DUMMY: ${DUMMY_MODES[this.dummy]}${isTouch ? '' : '  (T)'}`, W / 2, 254, 20, '#ffffff', { lw: 3 });
      const dmg = this.combo.dmg || this.lastComboDmg;
      text(c, dmg ? `${this.combo.dmg ? 'COMBO' : 'LAST COMBO'}  ${dmg} DMG` : 'HIT THE DUMMY', W / 2, 277, 17, 'rgba(255,240,210,0.9)', { lw: 3 });
      UI.add({ x: W / 2 - 150, y: 212, w: 300, h: 80, fn: () => this.cycleDummy() });
    } else {
      const sec = Math.ceil(this.clock), low = sec <= 10 && this.phase === 'play';
      const pulse = low ? 1 + 0.12 * Math.max(0, Math.sin(this.time * 12)) : 1;
      c.save(); c.translate(W / 2, 226); c.scale(pulse, pulse);
      text(c, String(sec), 0, 0, 38, low ? '#ff5a3a' : '#ffffff', { lw: 6 });
      c.restore();
    }
    if (this.timeBanner) {
      const t = this.timeBanner.t, sc = lerp(2, 1, easeOut(clamp(t / 0.15, 0, 1))), al = t > 0.9 ? 1 - (t - 0.9) / 0.3 : 1;
      c.save(); c.globalAlpha = clamp(al, 0, 1); c.translate(W / 2, 200); c.scale(sc, sc);
      inkSplash(c, 0, 0, 170, 60, 22);
      c.font = `100px ${BRUSH}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#3a0805'; c.strokeText('TIME!', 0, 6);
      c.fillStyle = '#ffd23a'; c.fillText('TIME!', 0, 6); c.restore();
    }
  },
  drawCombo(c) {
    const C = this.combo;
    if (C.n > 1) {
      const n = C.n, pulse = 1 + Math.max(0, C.t - 1.5) * 2.2, jit = Math.max(0, C.t - 1.55) * 30;
      const col = n >= 24 ? '#ff7ad9' : n >= 16 ? '#ffd23a' : n >= 10 ? '#4fd2ff' : n >= 5 ? '#7dff9a' : '#ffe36b';
      const x = 46, y = 214;
      c.save(); c.translate(x + rand(-jit, jit), y + rand(-jit, jit)); c.rotate(-0.08); c.scale(pulse, pulse);
      c.font = `70px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const s = String(n), wN = c.measureText(s).width;
      c.lineWidth = 10; c.strokeStyle = INK; c.strokeText(s, 0, 0);
      const g = c.createLinearGradient(0, -30, 0, 30); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.35));
      c.fillStyle = g; c.fillText(s, 0, 0);
      text(c, 'HITS', wN + 8, 12, 30, '#ffffff', { align: 'left' });
      c.restore();
      // combo timer bar
      const bw = 150, k = clamp(C.t / 1.7, 0, 1);
      c.fillStyle = 'rgba(10,8,16,0.7)'; c.fillRect(x, y + 34, bw, 7);
      c.fillStyle = col; c.fillRect(x, y + 34, bw * k, 7);
      c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(x, y + 34, bw, 7);
    }
    if (this.comboName) {
      const t = this.comboName.t, k = easeOut(clamp(t / 0.18, 0, 1)), out = t > 1.3 ? (t - 1.3) / 0.3 : 0;
      c.save(); c.globalAlpha = clamp(1 - out, 0, 1);
      const x = lerp(-60, 226, k) + out * 40, y = 216;
      brushBand(c, x - 14, y - 22, 300, 44, 'rgba(14,10,20,0.82)', 71);
      text(c, this.comboName.text, x, y, 30, this.comboName.color, { align: 'left', lw: 5 });
      c.restore();
    }
    if (this.comboRank) {
      const t = this.comboRank.t, sc = lerp(2.4, 1, easeOut(clamp(t / 0.14, 0, 1))), al = t > 0.8 ? 1 - (t - 0.8) / 0.3 : 1;
      c.save(); c.globalAlpha = clamp(al, 0, 1); c.translate(W / 2, this.training ? 200 : 150); c.rotate(-0.06); c.scale(sc, sc);
      c.font = `72px ${BRUSH}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 12; c.strokeStyle = INK; c.strokeText(this.comboRank.text, 0, 0);
      c.fillStyle = this.comboRank.color; c.fillText(this.comboRank.text, 0, 0);
      c.restore();
    }
  },
  // How opaque a control should be: it fades when a fighter (as seen through the camera) is behind it.
  ctrlAlpha(ctl, pad = 0) {
    const z = this.cam.z, sx = (x) => (x - this.cam.x) * z + W / 2, sy = (y) => (y - this.cam.y) * z + H / 2;
    let hidden = false;
    for (let t = 0; t < 2 && !hidden; t++) {
      const f = this.active(t);
      if (!f.onField) continue;
      const x0 = sx(f.x - 50), x1 = sx(f.x + 50), y0 = sy(GROUND - f.y - 240), y1 = sy(GROUND - f.y + 8), r = ctl.r + pad;
      const nx = clamp(ctl.x, x0, x1), ny = clamp(ctl.y, y0, y1);
      hidden = Math.hypot(ctl.x - nx, ctl.y - ny) < r;
    }
    const target = hidden ? 0.32 : 1;
    ctl.alpha = ctl.alpha === undefined ? target : lerp(ctl.alpha, target, 0.25);
    return ctl.alpha;
  },
  drawControls(c) {
    const P = this.active(0);
    c.save();
    // joystick
    const active = Touch.stickId !== null, bx = active ? Touch.bx : CTRL.stick.x, by = active ? Touch.by : CTRL.stick.y, R = CTRL.stick.r;
    c.globalAlpha = active ? 1 : this.ctrlAlpha(CTRL.stick);
    c.beginPath(); c.arc(bx, by, R, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.stroke();
    const kx = bx + Touch.mx * R * (active ? 0.7 : 0), ky = by + Touch.my * R * (active ? 0.7 : 0);
    c.beginPath(); c.arc(kx, ky, R * 0.44, 0, TAU); c.fillStyle = 'rgba(70,70,80,0.55)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke();
    c.beginPath(); c.arc(kx, ky, R * 0.34, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
    if (!isTouch) text(c, 'A / D  move   W  jump   S  guard', bx, by + R + 16, 16, 'rgba(255,255,255,0.75)', { lw: 3 });
    // attack
    const A = CTRL.atk, pressed = Touch.atkId !== null || Keys.down.KeyJ;
    c.globalAlpha = pressed ? 1 : this.ctrlAlpha(A);
    c.beginPath(); c.arc(A.x, A.y, A.r, 0, TAU); c.fillStyle = pressed ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.14)'; c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke();
    fistIcon(c, A.x, A.y + 2, A.r / 54);
    if (!isTouch) text(c, 'J', A.x + A.r * 0.75, A.y + A.r * 0.75, 22, '#ffe36b');
    // skills
    const keys = ['K', 'L', 'U', 'I'];
    for (let i = 0; i < 4; i++) {
      const s = CTRL.s[i], type = P.def.skills[i][0], cd = Math.max(0, P.cd[i]);
      c.globalAlpha = this.ctrlAlpha(s);
      this.skillButton(c, s.x, s.y, s.r, P.E, () => skillGlyph(c, type, s.x, s.y, s.r * 0.9), cd, P.cdMax[i], isTouch ? null : keys[i]);
    }
    // dash
    const D = CTRL.dash;
    c.globalAlpha = this.ctrlAlpha(D);
    this.skillButton(c, D.x, D.y, D.r, { light: '#fff6c4', main: '#ffcc33', dark: '#d07a00' }, () => stickIcon(c, D.x, D.y + 2, D.r / 40, 'run'), Math.max(0, P.dashCd), 0.85, isTouch ? null : 'SHIFT');
    // guard (hold)
    const G = CTRL.guard, guarding = Touch.guardId !== null || P.state === 'guard';
    c.globalAlpha = guarding ? 1 : this.ctrlAlpha(G);
    this.skillButton(c, G.x, G.y, G.r, guarding ? { light: '#ffffff', main: '#cfe6ff', dark: '#5a7fae' } : { light: '#e8f1ff', main: '#8fb2dc', dark: '#34507a' }, () => shieldIcon(c, G.x, G.y, G.r * 0.62), 0, 1, isTouch ? null : 'S');
    // ultimate
    const U = CTRL.ult, ready = P.energy >= 100;
    c.globalAlpha = this.ctrlAlpha(U, 8);
    c.save();
    if (ready) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(P.E.main, 0.35 + 0.25 * Math.sin(this.time * 8)); c.beginPath(); c.arc(U.x, U.y, U.r + 16, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
    c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU - Math.PI / 2, rr = i % 2 ? U.r * 0.95 : U.r * 1.3; c.lineTo(U.x + Math.cos(a) * rr, U.y + Math.sin(a) * rr); } c.closePath();
    c.fillStyle = ready ? '#ffcf3a' : '#7a6a40'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(U.x, U.y, U.r * 0.82, 0, TAU); c.fillStyle = ready ? '#fff1b0' : '#9a8a64'; c.fill();
    stickIcon(c, U.x, U.y + 4, U.r / 36, 'power', ready ? '#1d2a6a' : '#3a3a44');
    c.beginPath(); c.arc(U.x, U.y, U.r * 0.95, -Math.PI / 2, -Math.PI / 2 + TAU * (P.energy / 100)); c.lineWidth = 6; c.strokeStyle = ready ? '#ffffff' : '#4fb0ff'; c.stroke();
    c.restore();
    if (!isTouch) text(c, 'O', U.x + U.r * 0.8, U.y + U.r * 0.85, 20, '#ffe36b');
    c.restore();
  },
  skillButton(c, x, y, r, E, glyph, cd, cdMax, key) {
    c.beginPath(); c.arc(x, y, r + 5, 0, TAU); c.fillStyle = INK; c.fill();
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, E.light); g.addColorStop(0.55, E.main); g.addColorStop(1, E.dark);
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill();
    glyph();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,0.6)'; c.stroke();
    if (cd > 0) {
      c.fillStyle = 'rgba(8,8,14,0.66)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(cd / cdMax, 0, 1)); c.closePath(); c.fill();
      text(c, cd < 1 ? cd.toFixed(1) : String(Math.ceil(cd)), x, y + 2, r * 0.6, '#ffffff');
    }
    if (key) text(c, key, x + r * 0.7, y + r * 0.8, key.length > 1 ? 13 : 18, '#ffe36b');
  },
  drawBanners(c) {
    if (this.phase === 'banner') {
      const t = this.pt, k = clamp(t / 0.18, 0, 1), sc = lerp(1.8, 1, easeOut(k)), al = t > 0.85 ? 1 - (t - 0.85) / 0.25 : 1;
      c.save(); c.globalAlpha = clamp(al, 0, 1); c.translate(W / 2, H / 2 - 20); c.scale(sc, sc);
      inkSplash(c, 0, 4, 290, 92, 11);
      c.transform(1, 0, -0.12, 1, 0, 0);
      c.font = `150px ${BRUSH}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const g = c.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, '#ffe066'); g.addColorStop(0.45, '#ff7a1a'); g.addColorStop(1, '#d4140f');
      c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#3a0805'; c.strokeText('FIGHT', 0, 6);
      c.fillStyle = g; c.fillText('FIGHT', 0, 6);
      c.restore();
    }
    if (this.ultBanner) {
      const b = this.ultBanner, t = b.t, inK = easeOut(clamp(t / 0.25, 0, 1)), outK = t > 1.1 ? (t - 1.1) / 0.3 : 0;
      const left = b.team === 0, w = 620, x = left ? lerp(-w, 0, inK) - outK * 200 : lerp(W, W - w, inK) + outK * 200;
      c.save(); c.globalAlpha = 1 - outK;
      brushBand(c, x, 175, w, 92, rgba(b.f.E.dark, 0.92), 5 + b.team);
      const pcx = left ? x + 80 : x + w - 80;
      drawPortrait(c, b.f, pcx, 221, 50, left ? 1 : -1); ringFrame(c, pcx, 221, 50, b.f.E.light, 5);
      text(c, 'ULTIMATE', left ? x + 150 : x + w - 150, 196, 22, b.f.E.light, { align: left ? 'left' : 'right' });
      text(c, b.text.toUpperCase(), left ? x + 150 : x + w - 150, 234, 46, '#ffffff', { align: left ? 'left' : 'right', lw: 7 });
      c.restore();
    }
    if (this.koBanner) {
      const t = this.koBanner.t, sc = lerp(2, 1, easeOut(clamp(t / 0.15, 0, 1))), al = t > 0.9 ? 1 - (t - 0.9) / 0.3 : 1;
      c.save(); c.globalAlpha = clamp(al, 0, 1); c.translate(W / 2, 200); c.scale(sc, sc);
      inkSplash(c, 0, 0, 150, 60, 21);
      c.font = `110px ${BRUSH}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#3a0805'; c.strokeText('K.O.', 0, 6);
      c.fillStyle = '#ff3b2a'; c.fillText('K.O.', 0, 6); c.restore();
    }
  },
  overlayButton(c, x, y, w, h, label, fn, primary) {
    brushBand(c, x, y, w, h, primary ? '#d6451c' : '#2a2f3d', label.length * 7 + (primary ? 1 : 2));
    text(c, label, x + w / 2, y + h / 2 + 2, 34, '#ffffff');
    UI.add({ x, y, w, h, fn });
  },
  drawPause(c) {
    UI.reset();
    UI.add({ x: 0, y: 0, w: W, h: H, fn: () => {} });
    fbegin(c);
    modalShade(c);
    if (this.help) { this.drawHelp(c); fend(c); return; }
    // Figma 1:167 (with "Your Display Name") in quick battle, compact 1:1677 in story mode
    const full = !this.stage, y0 = full ? 8 : 42, h = full ? 388 : 320;
    stonePanel(c, 274, y0, 328, h);
    label(c, 'PAUSE GAME', 438, y0 + 19, 20, { font: OJ, ls: 3 });
    const field = (y, val, fn) => {
      rrect(c, 311, y, 252, 24, 4); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fill();
      label(c, val, 323, y + 12.5, 10, { align: 'left', color: '#111111', weight: 600, shadow: false });
      pencilIcon(c, 542, y + 12); fhit(305, y - 2, 264, 28, fn);
    };
    const rename = (f) => () => askText('Character display name', dispName(f.def), 16, (v) => { Save.data.names[f.def.id] = v.toUpperCase(); Save.store(); });
    let y = y0 + 37;
    if (full) {
      creamBox(c, 289, y, 296, 61);
      label(c, 'Customize Your Display Name', 311, y + 17, 12, { align: 'left', color: '#2a1a0a', shadow: false });
      field(y + 30, Save.data.player, () => askText('Your display name', Save.data.player, 14, (v) => { Save.data.player = v; Save.store(); }));
      y += 67;
    }
    creamBox(c, 289, y, 296, 90);
    label(c, 'Customize Character Display Name', 311, y + 17, 12, { align: 'left', color: '#2a1a0a', shadow: false });
    field(y + 30, dispName(this.active(0).def), rename(this.active(0)));
    field(y + 58, dispName(this.active(1).def), rename(this.active(1)));
    y += 96;
    creamBox(c, 289, y, 296, 182, 0.8);
    fButton(c, 312, y + 9, 251, 50, 'RESUME', 'green', () => this.togglePause());
    fButton(c, 312, y + 67, 251, 50, 'QUIT', 'red', () => { Sound.play('ui'); this.quit(); });
    fButton(c, 312, y + 125, 251, 50, 'HELP', 'orange', () => { this.help = true; Sound.play('ui'); });
    if (!isTouch) label(c, 'P / Esc to resume', 438, y0 + h + 12, 9, { weight: 500, color: 'rgba(255,255,255,0.6)' });
    fend(c);
  },
  drawHelp(c) {
    stonePanel(c, 157, 14, 560, 378);
    label(c, 'HELP', 437, 34, 20, { font: OJ, ls: 3 });
    creamBox(c, 172, 52, 530, 282);
    const t = (s, x, y, o = {}) => label(c, s, x, y, o.size || 10, Object.assign({ align: 'left', color: '#1a1208', shadow: false, weight: 600 }, o));
    t('CONTROLS', 186, 66, { size: 12, weight: 700 });
    const rows = isTouch
      ? [['Move', 'left stick'], ['Jump', 'push stick up'], ['Guard', 'pull stick down'], ['Attack', 'fist (hold to combo)'], ['Skills', 'four round buttons'], ['Dash', 'runner'], ['Ultimate', 'star button (100 energy)'], ['Tag in', 'tap a small portrait']]
      : [['Move', 'A / D'], ['Jump', 'W'], ['Guard', 'S (just before a hit to parry)'], ['Attack', 'J (hold to combo)'], ['Skills', 'K  L  U  I'], ['Dash', 'Shift'], ['Ultimate', 'O (100 energy)'], ['Tag in', 'Q / E'], ['Pause', 'P or Esc']];
    rows.forEach(([a, b], k) => { t(a, 186, 86 + k * 15.5); t(b, 250, 86 + k * 15.5, { weight: 500 }); });
    const P = this.active(0);
    t(`${dispName(P.def)} SKILLS`, 186, 232, { size: 12, weight: 700 });
    P.def.skills.forEach((s, k) => t(`${s[1]}  ·  ${SKILLS[s[0]].cd}s`, 186, 252 + k * 16, { weight: 500 }));
    t(`Ultimate: ${P.def.ult}`, 186, 318, { weight: 600 });
    const atk = isTouch ? 'Fist' : 'J', fw = isTouch ? 'stick toward' : 'toward', bw = isTouch ? 'stick away' : 'away', jmp = isTouch ? 'stick up' : 'W', dsh = isTouch ? 'Runner' : 'Shift';
    t('COMBOS', 444, 66, { size: 12, weight: 700 });
    [['Triple Cut', `${atk} ${atk} ${atk}`], ['Piercing Lunge', `${atk} ${atk}, ${fw} + ${atk}`], ['Rising Slash', `${atk} ${atk}, ${bw} + ${atk}`], ['Sky Rave', `Rising Slash, ${jmp}, ${atk} x3`], ['Meteor Drop', `in the air: ${atk} x3`], ['Gale Slash', `${dsh} then ${atk}`], ['Skill Cancel', 'any hit into a skill'], ['Parry', isTouch ? 'shield (or stick down) just before a hit' : 'S just before a hit']]
      .forEach(([a, b], k) => { t(a, 444, 86 + k * 28); t(b, 444, 99 + k * 28, { weight: 500, color: '#6a4a2a' }); });
    fButton(c, 312, 342, 251, 42, 'BACK', 'orange', () => { this.help = false; Sound.play('ui'); });
  },
  quit() { this.paused = false; this.help = false; if (this.stage) Game.go('roadmap', this.stage.ch); else Game.toLobby(); },
  drawResult(c) {
    UI.reset();
    const r = this.result, t = this.pt - 1.2, k = easeOut(clamp(t / 0.35, 0, 1));
    c.fillStyle = `rgba(6,8,14,${0.6 * k})`; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, 170); c.scale(lerp(1.6, 1, k), lerp(1.6, 1, k)); c.globalAlpha = k;
    inkSplash(c, 0, 0, 330, 90, r.win ? 51 : 52);
    const title = r.draw ? 'DRAW' : r.win ? 'VICTORY' : 'DEFEAT';
    c.transform(1, 0, -0.1, 1, 0, 0);
    c.font = `120px ${BRUSH}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const g = c.createLinearGradient(0, -60, 0, 60);
    if (r.win) { g.addColorStop(0, '#fff3a6'); g.addColorStop(0.5, '#ffc52a'); g.addColorStop(1, '#d97a00'); } else { g.addColorStop(0, '#d8dce6'); g.addColorStop(0.6, '#8a90a2'); g.addColorStop(1, '#4a4f60'); }
    c.lineWidth = 11; c.strokeStyle = r.win ? '#3a1a02' : '#14161c'; c.strokeText(title, 0, 6); c.fillStyle = g; c.fillText(title, 0, 6);
    c.restore();
    c.globalAlpha = k;
    const m = Math.floor(r.time / 60), s = Math.floor(r.time % 60);
    text(c, `${r.timeout ? 'TIME OUT' : 'TIME'} ${m}:${String(s).padStart(2, '0')}     BEST COMBO ${r.combo}     WINS ${Save.data.wins}`, W / 2, 282, 28, '#ffffff');
    text(c, `+${r.coins} COINS${r.gems ? `    +${r.gems} GEMS` : ''}`, W / 2, 326, 26, '#ffd23a');
    const st = this.stage;
    if (st) {
      const next = r.win ? (st.lv < LEVELS - 1 ? { ch: st.ch, lv: st.lv + 1 } : st.ch < CHAPTERS - 1 ? { ch: st.ch + 1, lv: 0 } : null) : null;
      this.overlayButton(c, W / 2 - 340, 372, 310, 74, next ? 'NEXT' : 'RETRY', () => { Sound.play('ui'); if (next) Game.toBattle(next); else this.init(this.order, this.diff, st); }, true);
      this.overlayButton(c, W / 2 + 30, 372, 310, 74, 'ROADMAP', () => { Sound.play('ui'); Game.go('roadmap', next ? next.ch : st.ch); }, false);
    } else {
      this.overlayButton(c, W / 2 - 340, 372, 310, 74, 'REMATCH', () => { Sound.play('ui'); this.init(this.order, this.diff); }, true);
      this.overlayButton(c, W / 2 + 30, 372, 310, 74, 'LOBBY', () => { Sound.play('ui'); Game.toLobby(); }, false);
    }
    c.globalAlpha = 1;
  },
};

// ============================================================== profile + economy (local mock state, no real payments)
// Dean's illustrated characters (image sprites in assets/fighters). Names, elements and skills are placeholders.
const KIDS = [
  { id: 'amani', name: 'AMANI', title: 'Puff Power', el: 'fire', hp: 940, speed: 1.06, sprite: { src: 'assets/fighters/amani.png', head: [150, 120, 80] },
    look: { skin: '#a8603a', coat: '#f7a24a' }, skills: [['rush', 'Puff Dash'], ['wave', 'Sun Ball'], ['rise', 'Skip Up'], ['burst', 'Big Stomp']], ult: 'Sunshine Storm' },
  { id: 'jabari', name: 'JABARI', title: 'Swift Runner', el: 'water', hp: 900, speed: 1.16, sprite: { src: 'assets/fighters/jabari.png', head: [160, 112, 76] },
    look: { skin: '#8a4a2a', coat: '#2a6af0' }, skills: [['rush', 'Sprint'], ['wave', 'Splash Shot'], ['rain', 'Rain Run'], ['burst', 'Wave Spin']], ult: 'Marathon Rush' },
];
const ROSTER = HEROES.concat(DEMONS, KIDS);
KIDS.forEach((d) => { const im = new Image(); im.src = d.sprite.src; SPRITES[d.id] = im; });
const spritesReady = Promise.all(KIDS.map((d) => new Promise((r) => { const im = SPRITES[d.id]; if (im.complete) r(); else { im.onload = r; im.onerror = r; } })));
const META = {
  sora: { region: 'East Africa', price: 0, desc: 'A calm river guardian who reads a fight like a current. Sora strikes in long, sweeping arcs and punishes anyone who rushes in carelessly.' },
  hana: { region: 'Asian', price: 0, desc: 'Light on her feet and hard to pin down, Hana fights with a war fan and a storm of petals. She wins with speed, feints and relentless pressure.' },
  kenji: { region: 'West African', price: 0, desc: 'A wandering swordsman who carries the storm in his blade. Kenji trades caution for raw power and closes any distance in a single flash.' },
  maw: { region: 'South Africa', price: 72, desc: 'A grinning shadow that feeds on fear. Hollowmaw lurks at mid range and drags opponents into the dark with void orbs and pillars.' },
  cinder: { region: 'West African', price: 96, desc: 'A furnace-hearted brute who shrugs off blows. Cinder Oni is slow, but one swing of his club can turn a whole round around.' },
  amani: { region: 'East Africa', price: 0, desc: 'A fearless kid with puff pigtails and a grin. Amani skips into range, stomps the ground and lights up the sky with a sunshine storm.' },
  jabari: { region: 'East Africa', price: 0, desc: 'The fastest kid in the village. Jabari never stops running: he darts in, splashes foes from range and is gone before they can swing back.' },
  veil: { region: 'Asian', price: 120, desc: 'A silent witch of the high snows. Veil freezes the field with needles of ice and keeps enemies at the end of her sickle.' },
};
ROSTER.forEach((d) => Object.assign(d, META[d.id]));
const REGIONS = ['West African', 'South Africa', 'East Africa', 'Asian'];
const STAGES = ['KUSHABA', 'MAJI FALLS', 'PWANI COAST', 'MLIMA PASS', 'JANGWANI', 'MSITU', 'KILELE'];
const CHAPTERS = STAGES.length, LEVELS = 15;
const owns = (i) => ROSTER[i].price === 0 || Save.data.owned.includes(i);
(function fixSave() {
  const d = Save.data;
  if (!Array.isArray(d.owned)) d.owned = [0, 1, 2];
  if (!Array.isArray(d.story)) d.story = [];
  while (d.story.length < CHAPTERS) d.story.push(0);
  if (!d.levels || typeof d.levels !== 'object') d.levels = {};
  if (!d.names || typeof d.names !== 'object') d.names = {};
  const o = d.order;
  if (!(Array.isArray(o) && o.length === 3 && new Set(o).size === 3 && o.every((i) => i < ROSTER.length && owns(i)))) d.order = [0, 1, 2];
})();
const dispName = (def) => Save.data.names[def.id] || def.name;
const heroLvl = (i) => Save.data.levels[ROSTER[i].id] || 1;
const MAX_LVL = 10;
const upgradeCost = (i) => 150 * heroLvl(i);
function heroStats(i) {
  const d = ROSTER[i], l = heroLvl(i);
  return { lvl: l, pow: 1 + 0.08 * (l - 1), breathK: 1 + 0.05 * (l - 1), hpK: 1 + 0.06 * (l - 1),
    dmg: Math.round(PROJ[d.el].dmg * 7 * (1 + 0.08 * (l - 1))), hp: Math.round(d.hp * (1 + 0.06 * (l - 1))), speed: Math.round(d.speed * 230), breath: Math.round(150 * (1 + 0.05 * (l - 1))) };
}
const Toast = {
  list: [],
  show(msg, color = '#2ee6d6') { this.list.push({ msg, color, t: 0 }); if (this.list.length > 3) this.list.shift(); },
  update(dt) { this.list.forEach((t) => { t.t += dt; }); this.list = this.list.filter((t) => t.t < 2.8); },
  draw(c) {
    this.list.forEach((t, i) => {
      const a = clamp(Math.min(t.t / 0.15, (2.8 - t.t) / 0.4), 0, 1), y = H - 64 - (this.list.length - 1 - i) * 52;
      c.save(); c.globalAlpha = a; c.font = `600 20px ${UIF}`;
      const w = c.measureText(t.msg).width + 52;
      rrect(c, W / 2 - w / 2, y - 21, w, 42, 21); c.fillStyle = 'rgba(10,8,16,0.9)'; c.fill(); c.lineWidth = 3; c.strokeStyle = t.color; c.stroke();
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t.msg, W / 2, y + 1);
      c.restore();
    });
  },
};
const Wallet = {
  spend(kind, n) {
    if (Save.data[kind] < n) { Toast.show(`Not enough ${kind}`, '#ff4a3a'); Sound.play('ui'); return false; }
    Save.data[kind] -= n; Save.store(); return true;
  },
  add(kind, n) { Save.data[kind] += n; Save.store(); },
};
function unlockHero(i) { if (!owns(i)) Save.data.owned.push(i); Save.store(); }
const Daily = {
  QUESTS: [
    { key: 'win', text: 'Win 1 battle', goal: 1, reward: ['coins', 30] },
    { key: 'combo', text: 'Land a 10-hit combo', goal: 10, reward: ['coins', 40] },
    { key: 'ult', text: 'Use 3 ultimates', goal: 3, reward: ['gems', 10] },
  ],
  get() {
    const day = new Date().toDateString();
    let d = Save.data.daily;
    if (!d || d.day !== day) d = Save.data.daily = { day, win: 0, combo: 0, ult: 0, claimed: [] };
    return d;
  },
  bump(key, v = 1) { const d = this.get(); d[key] = key === 'combo' ? Math.max(d[key], v) : d[key] + v; Save.store(); },
  claimable() { const d = this.get(); return this.QUESTS.some((q, i) => d[q.key] >= q.goal && !d.claimed.includes(i)); },
  claim(i) {
    const d = this.get(), q = this.QUESTS[i];
    if (d[q.key] < q.goal || d.claimed.includes(i)) return;
    d.claimed.push(i); Wallet.add(q.reward[0], q.reward[1]); Sound.play('rank');
    Toast.show(`+${q.reward[1]} ${q.reward[0]}`);
  },
};
function storyDiff(st) { return st.ch === 0 ? (st.lv < 5 ? 0 : 1) : st.ch < 3 ? 1 : 2; }
const isBoss = (lv) => lv % 5 === 4;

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

// ============================================================== title (Figma "Game Load")
const Title = {
  t: 0, crowd: [],
  open() {
    this.t = 0;
    const L = [[3, 330, 300, 0.56, 1], [5, 544, 300, 0.56, -1], [2, 437, 292, 0.6, 1], [4, 245, 392, 0.7, 1], [1, 629, 392, 0.7, -1], [6, 140, 400, 0.72, 1], [7, 735, 400, 0.72, -1], [0, 437, 398, 0.78, 1]];
    this.crowd = L.map(([i, x, gy, S, facing]) => { const f = new Fighter(ROSTER[i], 0); Object.assign(f, { x, facing, onField: true, gy, S }); return f; });
  },
  update(dt) { this.t += dt; this.crowd.forEach((f) => { f.anim += dt; }); },
  draw(c) {
    UI.reset();
    c.drawImage(BG.savanna, 0, 0); fireflies(c, this.t, 24);
    fbegin(c);
    this.crowd.forEach((f) => { c.fillStyle = 'rgba(0,10,5,0.35)'; c.beginPath(); c.ellipse(f.x, f.gy, 40 * f.S, 7 * f.S, 0, 0, TAU); c.fill(); renderFighter(c, f, { gy: f.gy, S: f.S }); });
    const g = c.createLinearGradient(0, 300, 0, 402); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)'); c.fillStyle = g; c.fillRect(0, 300, 874, 102);
    c.save(); c.globalAlpha = 0.75 + 0.25 * Math.sin(this.t * 4);
    label(c, 'TAP TO PLAY', 437, 372, 22, { font: OJ, ls: 3, stroke: '#1a1a1a', lw: 4 });
    c.restore();
    fend(c);
    UI.add({ x: 0, y: 0, w: W, h: H, fn: () => { Sound.play('ui'); Game.go('lobby'); } });
  },
};

// ============================================================== shop (Figma "Store/Shop" 1:479)
const SHOP = {
  gems: [[100, '$0.99'], [550, '$4.99'], [1200, '$9.99'], [2500, '$19.99'], [6500, '$49.99'], [14000, '$99.99']],
  coins: [[100, 10], [300, 28], [600, 50], [1500, 110], [4000, 260], [10000, 600]],
  chests: [['WOODEN', 'coins', 60, '#8a5a2a', '#d9a441'], ['SILVER', 'gems', 40, '#6c7a8a', '#e8eef5'], ['GOLD', 'gems', 120, '#7a3a10', '#ffd23a']],
};
const Shop = {
  tab: 'packs', t: 0,
  open(tab) { this.tab = tab || 'packs'; },
  update(dt) { this.t += dt; },
  buyHero(i) {
    const d = ROSTER[i];
    if (owns(i)) { Toast.show(`${dispName(d)} is already in your roster`); return; }
    if (d.price > 0 && !Wallet.spend('coins', d.price)) return;
    unlockHero(i); Sound.play('win'); Toast.show(`${dispName(d)} joined your roster!`, '#68ff17');
  },
  openChest(k) {
    const [name, cur, cost] = SHOP.chests[k];
    if (!Wallet.spend(cur, cost)) return;
    const locked = ROSTER.map((d, i) => i).filter((i) => !owns(i));
    const heroChance = [0, 0.4, 1][k];
    Sound.play('rank');
    if (locked.length && Math.random() < heroChance) { const i = pick(locked); unlockHero(i); Toast.show(`${name} CHEST: ${dispName(ROSTER[i])} unlocked!`, '#68ff17'); return; }
    const coins = [30 + ((Math.random() * 120) | 0), 120 + ((Math.random() * 200) | 0), 600][k];
    const gems = k ? 5 + ((Math.random() * 15) | 0) : 0;
    Wallet.add('coins', coins); if (gems) Wallet.add('gems', gems);
    Toast.show(`${name} CHEST: +${coins} coins${gems ? ` +${gems} gems` : ''}`);
  },
  card(c, x, y, title, art, price, fn, dim) {
    c.fillStyle = '#1b130c'; rrect(c, x, y, 126, 133, 4); c.fill(); c.lineWidth = 1; c.strokeStyle = '#000000'; c.stroke();
    c.save(); rrect(c, x + 4, y + 4, 118, 94, 3); c.clip(); c.fillStyle = '#fbeccf'; c.fillRect(x + 4, y + 4, 118, 94);
    art(x + 63, y + 4); c.restore();
    label(c, title, x + 63, y + 16, 11, { font: OJ, ls: 1, color: '#2a1a0a', shadow: false, stroke: 'rgba(255,240,210,0.8)', lw: 2 });
    c.strokeStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + 6, y + 104 + i * 6); c.lineTo(x + 120, y + 104 + i * 6); c.stroke(); }
    price(x + 63, y + 117);
    if (dim) { c.fillStyle = 'rgba(0,0,0,0.35)'; rrect(c, x, y, 126, 133, 4); c.fill(); }
    fhit(x, y, 126, 133, fn);
  },
  draw(c) {
    UI.reset();
    c.drawImage(BG.savanna, 0, 0); fireflies(c, this.t);
    fbegin(c);
    backBtn(c, 41, 24, () => { Sound.play('ui'); Game.go('lobby'); }); screenTitle(c, 'SHOP', 80, 38);
    currencyBar(c, 540);
    [['packs', 'PACKS', 90], ['gems', 'GEMS', 178], ['coins', 'COINS', 265], ['chest', 'CHEST', 352]].forEach(([id, name, y]) => {
      const on = this.tab === id;
      c.save(); c.translate(90, y); c.rotate(Math.PI / 4);
      const g = c.createLinearGradient(-22, -22, 22, 22); g.addColorStop(0, on ? '#ffc94a' : '#c9963a'); g.addColorStop(1, on ? '#e07a10' : '#8a5a1a');
      c.fillStyle = g; c.fillRect(-22, -22, 44, 44); c.lineWidth = 2; c.strokeStyle = on ? '#fff3c4' : '#5a3a10'; c.strokeRect(-22, -22, 44, 44); c.restore();
      if (id === 'packs') circleImg(c, portraitThumb(Save.data.order[0]), 90, y - 2, 16);
      else if (id === 'gems') { c.save(); c.translate(90, y); c.scale(1.4, 1.4); c.beginPath(); c.moveTo(0, -11); c.lineTo(7, -2); c.lineTo(0, 11); c.lineTo(-7, -2); c.closePath(); c.fillStyle = '#8a3ad6'; c.fill(); c.strokeStyle = '#4a1a7a'; c.lineWidth = 1; c.stroke(); c.restore(); }
      else if (id === 'coins') coinIcon(c, 90, y, 1.4);
      else chestIcon(c, 90, y + 2, 0.8);
      if (!on) { c.save(); c.translate(90, y); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-22, -22, 44, 44); c.restore(); }
      label(c, name, 90, y + 35, 13, { color: on ? '#ffffff' : 'rgba(255,255,255,0.8)' });
      fhit(55, y - 30, 70, 76, () => { this.tab = id; Sound.play('ui'); });
    });
    const pos = (n) => [247 + (n % 3) * 149, 90 + Math.floor(n / 3) * 147];
    const coinPrice = (n, col = '#ffffff') => (cx, cy) => { coinIcon(c, cx - 14, cy, 0.75); label(c, String(n), cx + 6, cy + 1, 13, { font: OJ, ls: 1.5, color: col }); };
    if (this.tab === 'packs') {
      ROSTER.forEach((d, i) => {
        const x = 247 + (i % 4) * 146, y = 90 + Math.floor(i / 4) * 147, have = owns(i);
        const art = (cx, top) => c.drawImage(fighterThumb(i), cx - 72, top - 42, 143, 187);
        const price = have ? (cx, cy) => label(c, 'OWNED', cx, cy + 1, 13, { font: OJ, ls: 2, color: '#68ff17' })
          : d.price === 0 ? (cx, cy) => label(c, 'Free', cx, cy + 1, 13, { font: OJ, ls: 2 }) : coinPrice(d.price, Save.data.coins >= d.price ? '#ffffff' : '#ff8a7a');
        this.card(c, x, y, dispName(d), art, price, () => this.buyHero(i), false);
      });
    } else if (this.tab === 'gems') {
      SHOP.gems.forEach(([n, usd], k) => {
        const [x, y] = pos(k);
        const art = (cx, top) => { const m = Math.min(1 + k, 4); for (let j = 0; j < m * 2; j++) gemIcon(c, cx - 30 + ((j * 23) % 60) + (j % 2) * 6, top + 72 - Math.floor(j / 3) * 9, 1.3); label(c, `${n}`, cx, top + 30, 16, { font: OJ, ls: 1, color: '#1747c9', shadow: false }); };
        this.card(c, x, y, 'GEMS', art, (cx, cy) => label(c, usd, cx, cy + 1, 13, { ls: 1 }), () => { Wallet.add('gems', n); Sound.play('rank'); Toast.show(`Demo purchase: +${n} gems (no real payment)`); });
      });
    } else if (this.tab === 'coins') {
      SHOP.coins.forEach(([n, cost], k) => {
        const [x, y] = pos(k);
        const art = (cx, top) => { const m = Math.min(2 + k * 2, 12); for (let j = 0; j < m; j++) coinIcon(c, cx - 34 + ((j * 19) % 68), top + 76 - Math.floor(j / 4) * 10, 1.2); label(c, `${n}`, cx, top + 30, 16, { font: OJ, ls: 1, color: '#a8620a', shadow: false }); };
        const price = (cx, cy) => { gemIcon(c, cx - 14, cy, 0.75); label(c, String(cost), cx + 6, cy + 1, 13, { font: OJ, ls: 1.5, color: Save.data.gems >= cost ? '#ffffff' : '#ff8a7a' }); };
        this.card(c, x, y, 'COINS', art, price, () => { if (Wallet.spend('gems', cost)) { Wallet.add('coins', n); Sound.play('rank'); Toast.show(`+${n} coins`); } });
      });
    } else {
      SHOP.chests.forEach(([name, cur, cost, body, trim], k) => {
        const [x, y] = pos(k);
        const art = (cx, top) => { chestIcon(c, cx, top + 50, 2, body, trim); label(c, ['Coins', '40% hero', 'Hero!'][k], cx, top + 89, 10, { color: '#2a1a0a', shadow: false }); };
        const price = cur === 'coins' ? coinPrice(cost) : (cx, cy) => { gemIcon(c, cx - 14, cy, 0.75); label(c, String(cost), cx + 6, cy + 1, 13, { font: OJ, ls: 1.5 }); };
        this.card(c, x, y, `${name} CHEST`, art, price, () => this.openChest(k));
      });
      label(c, 'Chests roll a random reward. Heroes you already own are never repeated.', 470, 270, 11, { weight: 600 });
    }
    fend(c);
  },
};

// ============================================================== heroes (Figma "Store/Shop" 1:697, 1:871, 1:1033, 1:1207)
const Heroes = {
  slot: 0, sel: 0, region: null, t: 0, big: null,
  open() { this.slot = 0; this.region = null; this.pick(Save.data.order[0]); },
  pick(i) { this.sel = i; this.big = new Fighter(ROSTER[i], 0); this.big.onField = true; this.big.state = 'victory'; this.big.t = 0; },
  update(dt) { this.t += dt; const f = this.big; if (f) { f.anim += dt; f.t += dt; if (f.state === 'victory' && f.t > 0.9) { f.state = 'idle'; f.t = 0; } } },
  assign() {
    const o = Save.data.order, i = this.sel, j = o.indexOf(i);
    if (j === this.slot) return;
    if (j >= 0) [o[j], o[this.slot]] = [o[this.slot], o[j]]; else o[this.slot] = i;
    Save.store(); Sound.play('swap'); Toast.show(`${dispName(ROSTER[i])} is now hero ${this.slot + 1}`);
  },
  upgrade() {
    const i = this.sel;
    if (!owns(i)) { Toast.show('Unlock this hero first', '#ff4a3a'); return; }
    if (heroLvl(i) >= MAX_LVL) { Toast.show('Already at max level'); return; }
    if (!Wallet.spend('coins', upgradeCost(i))) return;
    Save.data.levels[ROSTER[i].id] = heroLvl(i) + 1; Save.store(); Sound.play('rank');
    Toast.show(`${dispName(ROSTER[i])} reached level ${heroLvl(i)}`, '#68ff17');
  },
  draw(c) {
    UI.reset();
    c.drawImage(BG.savanna, 0, 0); fireflies(c, this.t);
    const o = Save.data.order, i = this.sel, d = ROSTER[i], st = heroStats(i), have = owns(i);
    fbegin(c);
    backBtn(c, 21, 24, () => { Sound.play('ui'); Game.go('lobby'); });
    [0, 1, 2].forEach((s) => {
      const x = 62 + s * 46, on = s === this.slot;
      rrect(c, x, 10, 38, 28, 8); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fill(); if (on) { c.lineWidth = 1.5; c.strokeStyle = '#f2b51a'; c.stroke(); }
      label(c, String(s + 1), x + 19, 25, 13, { color: on ? '#f2b51a' : '#ffffff', weight: 600 });
      fhit(x, 6, 38, 36, () => { this.slot = s; this.pick(o[s]); Sound.play('ui'); });
    });
    label(c, dispName(d), 62, 53, 18, { font: OJ, ls: 3, align: 'left' });
    if (have) label(c, `LV ${st.lvl}`, 62, 72, 11, { color: '#f2b51a', align: 'left' });
    const f = this.big; f.x = 200; f.facing = 1;
    c.fillStyle = 'rgba(0,10,5,0.4)'; c.beginPath(); c.ellipse(200, 300, 60, 9, 0, 0, TAU); c.fill();
    renderFighter(c, f, { gy: 300, S: 0.82, alpha: have ? 1 : 0.85 });
    // region chooser + carousel
    c.fillStyle = 'rgba(0,0,0,0.38)'; c.fillRect(0, 238, 548, 164);
    label(c, 'Choose Hero Region', 24, 254, 12, { align: 'left' });
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(26, 274); c.lineTo(42, 274); c.lineTo(36, 282); c.lineTo(36, 290); c.lineTo(32, 288); c.lineTo(32, 282); c.closePath(); c.stroke();
    if (this.region !== null) { c.beginPath(); c.arc(42, 274, 3, 0, TAU); c.fillStyle = '#f2b51a'; c.fill(); }
    fhit(20, 266, 30, 30, () => { this.region = null; Sound.play('ui'); });
    let cx = 56;
    REGIONS.forEach((r, k) => {
      c.font = `500 12px ${UIF}`; const w = c.measureText(r).width + 16, on = this.region === k;
      rrect(c, cx, 269, w, 25, 4); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill(); if (on) { c.lineWidth = 1.2; c.strokeStyle = '#f2b51a'; c.stroke(); }
      label(c, r, cx + w / 2, 282, 12, { weight: 500 });
      fhit(cx, 265, w, 33, () => { this.region = on ? null : k; Sound.play('ui'); });
      cx += w + 12;
    });
    const list = ROSTER.map((dd, k) => k).filter((k) => this.region === null || ROSTER[k].region === REGIONS[this.region]);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(24, 348); c.lineTo(24 + Math.max(0, list.length - 1) * 64 + 52, 348); c.stroke();
    list.forEach((k, n) => {
      const x = 24 + n * 64, y = 315, mine = owns(k), afford = Save.data.coins >= ROSTER[k].price, on = k === this.sel;
      rrect(c, x, y, 52, 67, 3); c.fillStyle = mine ? '#1d3a2a' : '#152018'; c.fill();
      c.save(); rrect(c, x, y, 52, 67, 3); c.clip(); c.drawImage(fighterThumb(k, !mine && !afford), x - 21, y - 28, 94, 123); c.restore();
      rrect(c, x, y, 52, 67, 3); c.lineWidth = on ? 2 : 1.2; c.strokeStyle = on ? '#f2b51a' : 'rgba(255,255,255,0.6)'; c.stroke();
      if (o.includes(k)) label(c, String(o.indexOf(k) + 1), x + 9, y + 10, 11, { font: OJ, color: '#f2b51a' });
      if (!mine) {
        if (!afford) { c.fillStyle = 'rgba(0,0,0,0.35)'; rrect(c, x, y, 52, 67, 3); c.fill(); lockIcon(c, x + 26, y + 30, 1.1); }
        coinIcon(c, x + 12, y + 57, 0.62); label(c, String(ROSTER[k].price), x + 33, y + 58, 11, { font: OJ, ls: 0.5, color: afford ? '#ffffff' : 'rgba(255,255,255,0.55)' });
      }
      fhit(x, y, 52, 67, () => { this.pick(k); Sound.play('ui'); });
    });
    // details card
    stonePanel(c, 548, 60, 310, 342);
    creamBox(c, 557, 69, 292, 324);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.strokeRect(566, 78, 274, 306);
    label(c, `${dispName(d)} : ${d.region}`, 573, 97, 12, { font: OJ, ls: 1.5, align: 'left', color: '#ffffff', stroke: '#1a1208', lw: 3 });
    const statRow = (x, y, name, val, col, icon) => {
      c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fillStyle = '#111111'; c.fill(); icon(x, y);
      label(c, name, x + 21, y - 8, 11, { align: 'left', color: '#ffffff', stroke: '#1a1208', lw: 2.5, shadow: false });
      label(c, String(val), x + 21, y + 9, 12, { align: 'left', color: col, shadow: false, weight: 700 });
    };
    const up = st.lvl > 1 ? '#1fa51b' : '#8a8a8a';
    statRow(589, 134, 'Damage', st.dmg, up, (x, y) => { c.fillStyle = '#f3c9a0'; rrect(c, x - 7, y - 5, 14, 11, 4); c.fill(); });
    statRow(712, 134, 'HP', st.hp, '#1fa51b', (x, y) => { c.fillStyle = '#e0303a'; c.beginPath(); c.moveTo(x, y + 7); c.bezierCurveTo(x - 12, y - 2, x - 6, y - 11, x, y - 4); c.bezierCurveTo(x + 6, y - 11, x + 12, y - 2, x, y + 7); c.fill(); });
    statRow(589, 185, 'SPEED', st.speed, '#1fa51b', (x, y) => { c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x + 2, y - 10); c.lineTo(x - 6, y + 1); c.lineTo(x, y + 1); c.lineTo(x - 2, y + 10); c.lineTo(x + 6, y - 1); c.lineTo(x, y - 1); c.closePath(); c.fill(); });
    statRow(712, 185, 'BREATH', st.breath, up, (x, y) => { c.strokeStyle = '#f3b07a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 2, 7, Math.PI * 1.1, Math.PI * 1.95); c.stroke(); });
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(573, 217); c.lineTo(830, 217); c.stroke();
    label(c, 'DESCRIPTION', 573, 239, 11, { align: 'left', color: '#ffffff', stroke: '#1a1208', lw: 2.5, shadow: false });
    wrapText(c, d.desc, 573, 258, 258, 14.5, 9.5, { color: '#1a1208', shadow: false, weight: 500 });
    // action buttons
    const inSlot = o[this.slot] === i;
    if (!have) fButton(c, 573, 334, 121, 40, '', 'cyan', () => { Shop.buyHero(i); }, { draw: (bx, by) => { coinIcon(c, bx - 26, by, 0.8); label(c, d.price ? `BUY ${d.price}` : 'FREE', bx + 8, by + 1, 14); } });
    else fButton(c, 573, 334, 121, 40, inSlot ? 'SELECTED' : 'SELECT', inSlot ? 'cyan' : 'orange', inSlot ? null : () => this.assign());
    const maxed = st.lvl >= MAX_LVL;
    fButton(c, 709, 334, 121, 40, maxed ? 'MAX' : '', have && !maxed ? 'green' : 'grey', () => this.upgrade(), { draw: maxed ? null : (bx, by) => {
      coinIcon(c, bx - 24, by, 0.8); label(c, String(upgradeCost(i)), bx + 8, by + 1, 15);
      c.fillStyle = '#1b8a10'; c.beginPath(); c.moveTo(bx + 52, by - 18); c.lineTo(bx + 60, by - 9); c.lineTo(bx + 55, by - 9); c.lineTo(bx + 55, by - 3); c.lineTo(bx + 49, by - 3); c.lineTo(bx + 49, by - 9); c.lineTo(bx + 44, by - 9); c.closePath(); c.fill();
    } });
    currencyBar(c, 520);
    fend(c);
  },
};

// ============================================================== story roadmap (Figma "Roadmap" 1:329, 1:1381, 1:1530)
const MAPS = [
  [[247, 362], [311, 312], [388, 303], [462, 285], [536, 268], [508, 217], [433, 203], [364, 195], [295, 185], [228, 142], [300, 112], [370, 106], [441, 99], [518, 92], [592, 65]],
  [[346, 362], [399, 334], [459, 292], [525, 279], [597, 240], [586, 187], [533, 160], [478, 141], [429, 133], [376, 127], [313, 128], [254, 118], [298, 68], [353, 60], [412, 40]],
  [[385, 361], [325, 361], [263, 347], [207, 312], [267, 270], [340, 267], [402, 246], [455, 238], [516, 217], [571, 175], [527, 146], [455, 136], [393, 119], [439, 77], [495, 40]],
];
const Roadmap = {
  ch: 0, t: 0,
  open(ch) {
    const s = Save.data.story;
    this.ch = ch ?? Math.max(0, s.findIndex((n, k) => n < LEVELS && this.unlocked(k)));
  },
  unlocked(ch) { return ch === 0 || Save.data.story[ch - 1] >= LEVELS; },
  foe(ch, lv) { return (ch * 4 + lv * 5 + (isBoss(lv) ? 3 : 0)) % ROSTER.length; },
  update(dt) { this.t += dt; },
  draw(c) {
    UI.reset();
    const ch = this.ch, done = Save.data.story[ch], pts = MAPS[ch % 3];
    c.drawImage(chapterBG(ch), 0, 0);
    if (CH_TINT[ch]) { c.fillStyle = CH_TINT[ch]; c.fillRect(0, 0, W, H); }
    fbegin(c);
    // path
    c.lineCap = 'round'; c.lineJoin = 'round';
    [['rgba(70,45,20,0.55)', 16], ['rgba(214,170,100,0.55)', 9]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); });
    pts.forEach(([x, y], lv) => {
      const boss = isBoss(lv), state = lv < done ? 'done' : lv === done ? 'next' : 'locked', r = 20, foe = this.foe(ch, lv);
      if (state === 'next') { c.beginPath(); c.arc(x, y, r + 5 + Math.sin(this.t * 5) * 1.5, 0, TAU); c.fillStyle = 'rgba(255,200,60,0.45)'; c.fill(); }
      c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fillStyle = state === 'locked' ? '#2b2b2b' : '#e0a020'; c.fill();
      circleImg(c, portraitThumb(foe, state === 'locked'), x, y, r);
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = 1.2; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke();
      if (state === 'done') { c.beginPath(); c.arc(x + 14, y - 14, 6.5, 0, TAU); c.fillStyle = '#1fa51b'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x + 11, y - 14); c.lineTo(x + 13.5, y - 11.5); c.lineTo(x + 17.5, y - 17); c.stroke(); }
      if (boss) {
        giftIcon(c, x + 22, y - 4, 0.75);
        rrect(c, x - 27, y + 23, 54, 18, 2); c.fillStyle = '#2b2b2b'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#d8d8d8'; c.stroke();
        label(c, 'Boss', x, y + 33, 11, { font: OJ, ls: 1, shadow: false });
      } else label(c, `${ch + 1}-${lv + 1}`, x, y + 28, 11, { font: OJ, ls: 2, stroke: '#1a1a1a', lw: 3 });
      if (state !== 'locked') fhitC(x, y, 26, () => { Sound.play('ui'); Game.toBattle({ ch, lv }); });
      else fhitC(x, y, 22, () => Toast.show(`Clear ${ch + 1}-${done + 1} first`));
    });
    // chapter selector
    for (let k = 0; k < CHAPTERS; k++) {
      const x = 503 + k * 55, y = 352, open = this.unlocked(k), on = k === ch;
      c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fillStyle = open ? '#3a2410' : '#3c3c3c'; c.fill();
      if (open) circleImg(c, portraitThumb(this.foe(k, 14)), x, y, 19);
      else { c.beginPath(); c.arc(x, y, 19, 0, TAU); c.fillStyle = '#5a5a5a'; c.fill(); lockIcon(c, x, y + 1, 1.2); }
      c.beginPath(); c.arc(x, y, 21, 0, TAU); c.lineWidth = on ? 2.6 : 1.4; c.strokeStyle = on ? '#ffb02a' : open ? '#a86a20' : '#9a9a9a'; c.stroke();
      [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(x + s * 13, y - 15); c.lineTo(x + s * 20, y - 26); c.lineTo(x + s * 18, y - 12); c.closePath(); c.fillStyle = open ? '#d9c7a0' : '#8a8a8a'; c.fill(); });
      if (open) { rrect(c, x - 26, y + 15, 52, 21, 2); c.fillStyle = '#f08a10'; c.fill(); label(c, `${Save.data.story[k]}/${LEVELS}`, x, y + 26, 11, { font: OJ, ls: 1 }); }
      fhitC(x, y, 26, () => { if (open) { this.ch = k; Sound.play('ui'); } else Toast.show(`Finish chapter ${k} to unlock`); });
    }
    backBtn(c, 41, 24, () => { Sound.play('ui'); Game.go('lobby'); });
    screenTitle(c, 'STORY MODE', 80, 38);
    label(c, STAGES[ch], 80, 60, 10, { font: OJ, ls: 2, align: 'left', color: '#ffd36b' });
    currencyBar(c, 540);
    fend(c);
  },
};

// ============================================================== lobby (Figma "Lobby" 1:568, special offer 1:624)
const Lobby = {
  t: 0, modal: null, heroes: [], flourish: -1,
  slots: [{ x: 632, y: 452, s: 1.08, ring: '#e0a020' }, { x: 826, y: 430, s: 0.9, ring: '#3dd16a' }, { x: 438, y: 430, s: 0.9, ring: '#9a9aa0' }],
  open() { this.modal = null; this.init(); },
  init() {
    this.heroes = ROSTER.map((d) => { const f = new Fighter(d, 0); f.onField = true; return f; });
    FX.clear();
  },
  start(mode) { Sound.play('ui'); Game.toBattle(null, mode || 'versus'); },
  update(dt) {
    this.t += dt;
    this.heroes.forEach((f) => { f.anim += dt; f.t += dt; if (f.state === 'victory' && f.t > 0.9) { f.state = 'idle'; f.t = 0; } });
    FX.update(dt);
  },
  lead(slotIdx) {
    if (slotIdx === 0) return;
    const o = Save.data.order; [o[0], o[slotIdx]] = [o[slotIdx], o[0]]; Save.store();
    const f = this.heroes[o[0]]; f.state = 'victory'; f.t = 0;
    spawnFX(this.slots[0].x); FX.list.forEach((p) => { if (p.y > 440) p.y += 14; });
    Sound.play('swap');
  },
  show(m) { this.modal = m; Sound.play('ui'); if (m === 'offer') this.offerTimer(); },
  offerTimer() { const now = Date.now(); if (!Save.data.offerEnd || Save.data.offerEnd < now) { Save.data.offerEnd = now + 24 * 3600 * 1000; Save.store(); } return Save.data.offerEnd - now; },
  offerHero() { const locked = ROSTER.map((d, i) => i).filter((i) => !owns(i)); return locked.length ? locked[locked.length - 1] : -1; },
  menuItem(c, x, y, lines, icon, fn, dot) {
    badge(c, x, y); icon(x, y);
    if (dot) { c.beginPath(); c.arc(x + 14, y - 14, 5, 0, TAU); c.fillStyle = '#ff2a2a'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#ffffff'; c.stroke(); }
    lines.forEach((s, k) => label(c, s, x, y + 30 + k * 18, 14));
    fhit(x - 46, y - 24, 92, 46 + lines.length * 18, fn);
  },
  draw(c) {
    UI.reset();
    c.drawImage(BG.dojo, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) { const x = (i * 131 + this.t * (6 + (i % 4) * 4)) % W, y = 80 + ((i * 71 + this.t * 10) % 360); c.fillStyle = `rgba(255,220,150,${0.25 + 0.2 * Math.sin(this.t * 2 + i)})`; c.beginPath(); c.arc(x, y, 1.5 + (i % 3), 0, TAU); c.fill(); }
    c.restore();
    const order = Save.data.order;
    [2, 1, 0].forEach((si) => {
      const s = this.slots[si], f = this.heroes[order[si]];
      c.save(); c.translate(s.x, s.y); c.scale(1, 0.26);
      c.beginPath(); c.arc(0, 0, 92 * s.s, 0, TAU); c.fillStyle = rgba(s.ring, 0.25); c.fill();
      c.lineWidth = 8; c.strokeStyle = rgba(s.ring, 0.85); c.stroke();
      c.restore();
      f.x = s.x; f.y = 0; f.facing = si === 1 ? -1 : 1;
      renderFighter(c, f, { gy: s.y, S: s.s });
      UI.add({ x: s.x - 60 * s.s, y: s.y - 285 * s.s, w: 120 * s.s, h: 295 * s.s, fn: () => this.lead(si) });
    });
    drawFX(c, 'back'); drawFX(c, 'front');
    fbegin(c);
    const lead = ROSTER[order[0]];
    label(c, dispName(lead), 432, 324, 12, { font: OJ, ls: 2, color: '#ffe9b0' });
    // settings
    rrect(c, 41, 22, 28, 28, 4); c.fillStyle = '#22d8c8'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0b3f3a'; c.stroke();
    gearIcon(c, 55, 36, 10);
    fhit(33, 14, 44, 44, () => this.show('settings'));
    currencyBar(c, 553);
    this.menuItem(c, 57, 222, ['DAILY', 'QUEST'], (x, y) => questIcon(c, x, y), () => this.show('daily'), Daily.claimable());
    this.menuItem(c, 61, 325, ['SHOP'], (x, y) => giftIcon(c, x, y + 1, 0.9, '#ff5fa2'), () => { Sound.play('ui'); Game.go('shop'); });
    this.menuItem(c, 161, 320, ['SPECIAL', 'OFFER'], (x, y) => giftIcon(c, x, y + 1, 0.9), () => this.show('offer'), this.offerHero() >= 0 && !Save.data.offerBought);
    this.menuItem(c, 279, 317, ['REMOVE', 'ADS'], (x, y) => adsIcon(c, x, y), () => this.show('ads'));
    this.menuItem(c, 560, 327, ['HEROES'], (x, y) => circleImg(c, portraitThumb(order[0]), x, y, 12), () => { Sound.play('ui'); Game.go('heroes'); });
    this.menuItem(c, 667, 325, ['ROADMAP'], (x, y) => mapIcon(c, x, y), () => { Sound.play('ui'); Game.go('roadmap'); });
    const pulse = 1 + Math.sin(this.t * 4) * 0.03;
    c.save(); c.translate(787, 336); c.scale(pulse, pulse); c.translate(-787, -336);
    rrect(c, 745, 298, 85, 74, 12); c.fillStyle = 'rgba(70,45,20,0.6)'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,200,120,0.35)'; c.stroke();
    badge(c, 787, 320); crossedSwords(c, 787, 320, 0.85);
    label(c, 'START', 787, 356, 15);
    c.restore();
    fhit(740, 292, 95, 86, () => this.start());
    this.menuItem(c, 787, 232, ['TRAINING'], (x, y) => stickIcon(c, x, y + 1, 0.55, 'run', '#ffe58a'), () => this.start('training'));
    if (!isTouch) label(c, 'Enter to start  ·  T for training  ·  click a hero to make them lead', 437, 392, 9, { weight: 500, color: 'rgba(255,240,210,0.75)' });
    if (this.modal) { UI.reset(); UI.add({ x: 0, y: 0, w: W, h: H, fn: () => {} }); this[`draw_${this.modal}`](c); }
    fend(c);
  },
  frame(c, title, x, y, w, h) {
    modalShade(c); stonePanel(c, x, y, w, h); bannerTitle(c, title, x + w / 2, y - 16, Math.min(298, w - 40));
    closeBtn(c, x + w - 8, y + 12, () => { this.modal = null; Sound.play('ui'); });
  },
  draw_offer(c) {
    this.frame(c, 'SPECIAL OFFER', 200, 70, 473, 262);
    const i = this.offerHero(), left = this.offerTimer();
    const hh = Math.floor(left / 3600000), mm = Math.floor((left % 3600000) / 60000), ss = Math.floor((left % 60000) / 1000);
    if (i >= 0 && !Save.data.offerBought) {
      const f = this.heroes[i]; f.x = 330; f.facing = 1;
      c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(330, 200, 10, 330, 200, 110); g.addColorStop(0, rgba(f.E.main, 0.45)); g.addColorStop(1, rgba(f.E.main, 0)); c.fillStyle = g; c.fillRect(220, 90, 220, 220); c.restore();
      renderFighter(c, f, { gy: 285, S: 0.66 });
      label(c, `Time Left: ${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 586, 150, 13);
      c.save(); c.shadowColor = f.E.main; c.shadowBlur = 24 * shK(); rrect(c, 550, 173, 78, 94, 3); c.fillStyle = '#1d3a2a'; c.fill(); c.restore();
      c.save(); rrect(c, 550, 173, 78, 94, 3); c.clip(); c.drawImage(fighterThumb(i), 524, 134, 130, 170); c.restore();
      rrect(c, 550, 173, 78, 94, 3); c.lineWidth = 1.5; c.strokeStyle = '#d8d8d8'; c.stroke();
      label(c, `${dispName(ROSTER[i])} + 300 gems`, 589, 285, 10, { weight: 600 });
      fButton(c, 313, 302, 249, 48, '$10.99', 'orange', () => {
        unlockHero(i); Wallet.add('gems', 300); Save.data.offerBought = true; Save.store(); Sound.play('win');
        Toast.show(`Demo purchase: ${dispName(ROSTER[i])} + 300 gems (no real payment)`, '#68ff17'); this.modal = null;
      });
      label(c, '$20.99', 437, 372, 14);
      c.strokeStyle = '#e0141a'; c.lineWidth = 2; c.beginPath(); c.moveTo(400, 376); c.lineTo(474, 368); c.stroke();
    } else {
      label(c, 'You own every hero. A new offer arrives in', 437, 170, 14);
      label(c, `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 437, 200, 22, { font: OJ, ls: 2 });
    }
  },
  draw_daily(c) {
    this.frame(c, 'DAILY QUESTS', 200, 70, 474, 262);
    const d = Daily.get();
    Daily.QUESTS.forEach((q, k) => {
      const y = 100 + k * 74, have = Math.min(d[q.key], q.goal), done = have >= q.goal, claimed = d.claimed.includes(k);
      creamBox(c, 220, y, 434, 62);
      label(c, q.text, 236, y + 18, 13, { align: 'left', color: '#1a1208', shadow: false });
      rrect(c, 236, y + 34, 220, 12, 6); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fill();
      if (have > 0) { rrect(c, 236, y + 34, 220 * (have / q.goal), 12, 6); c.fillStyle = '#ff8b17'; c.fill(); }
      label(c, `${have}/${q.goal}`, 470, y + 40, 11, { align: 'left', color: '#1a1208', shadow: false });
      (q.reward[0] === 'gems' ? gemIcon : coinIcon)(c, 520, y + 31, 0.8); label(c, `${q.reward[1]}`, 532, y + 32, 12, { align: 'left', color: '#1a1208', shadow: false });
      fButton(c, 568, y + 13, 76, 36, claimed ? 'DONE' : 'CLAIM', claimed ? 'grey' : done ? 'green' : 'grey', !claimed && done ? () => Daily.claim(k) : null, { size: 13 });
    });
  },
  draw_ads(c) {
    this.frame(c, 'REMOVE ADS', 237, 110, 400, 200);
    creamBox(c, 257, 136, 360, 92);
    label(c, Save.data.adsRemoved ? 'Ads are removed. Thank you!' : 'Play with no ad breaks, forever.', 437, 162, 14, { color: '#1a1208', shadow: false });
    label(c, 'This build has no ads yet, so the purchase is a demo.', 437, 186, 11, { color: '#5a4a3a', shadow: false, weight: 500 });
    label(c, 'No real payment is taken.', 437, 204, 11, { color: '#5a4a3a', shadow: false, weight: 500 });
    if (Save.data.adsRemoved) fButton(c, 313, 244, 249, 46, 'ADS REMOVED', 'grey', null);
    else fButton(c, 313, 244, 249, 46, '$2.99', 'orange', () => { Save.data.adsRemoved = true; Save.store(); Sound.play('win'); Toast.show('Demo purchase: ads removed (no real payment)', '#68ff17'); });
  },
  draw_settings(c) {
    this.frame(c, 'SETTINGS', 237, 46, 400, 314);
    const row = (y, name, val, fn, pencil) => {
      creamBox(c, 257, y, 360, 42);
      label(c, name, 273, y + 21, 13, { align: 'left', color: '#1a1208', shadow: false });
      rrect(c, 447, y + 7, 154, 28, 4); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fill();
      label(c, val, 459, y + 21, 12, { align: 'left', color: '#111111', shadow: false, weight: 600 });
      if (pencil) pencilIcon(c, 586, y + 21); else { c.fillStyle = '#111111'; c.beginPath(); c.moveTo(583, y + 16); c.lineTo(591, y + 21); c.lineTo(583, y + 26); c.closePath(); c.fill(); }
      fhit(257, y, 360, 42, fn);
    };
    row(74, 'Display name', Save.data.player, () => askText('Your display name', Save.data.player, 14, (v) => { Save.data.player = v; Save.store(); }), true);
    row(122, 'Sound', Sound.on ? 'On' : 'Off', () => { Sound.on = !Sound.on; Save.data.sound = Sound.on; Save.store(); Sound.play('ui'); });
    row(170, 'Quick battle foes', DIFFS[Save.data.diff], () => { Save.data.diff = (Save.data.diff + 1) % 3; Save.store(); Sound.play('ui'); });
    row(218, 'Effects', Quality.label(), () => { Quality.cycle(); Sound.play('ui'); });
    creamBox(c, 257, 272, 360, 60, 0.8);
    label(c, `Wins ${Save.data.wins}   ·   Best combo ${Save.data.best} hits`, 437, 290, 12, { color: '#1a1208', shadow: false });
    label(c, `Story: ${Save.data.story.reduce((a, b) => a + b, 0)} of ${CHAPTERS * LEVELS} levels cleared`, 437, 312, 12, { color: '#1a1208', shadow: false });
  },
};

// ============================================================== game
const Scenes = { title: Title, lobby: Lobby, shop: Shop, heroes: Heroes, roadmap: Roadmap, battle: Battle };
const Game = {
  scene: 'loading',
  go(scene, arg) { this.scene = scene; UI.reset(); const S = Scenes[scene]; if (S.open) S.open(arg); },
  toLobby() { this.go('lobby'); },
  toBattle(stage, mode) { this.scene = 'battle'; UI.reset(); Battle.init(Save.data.order, stage ? storyDiff(stage) : Save.data.diff, stage || null, mode || 'versus'); },
};
// tiny test hook for automated checks
window.__inkblade = { Game, Battle, Lobby, Save, Title, Shop, Heroes, Roadmap, Daily, ROSTER, FX, Quality };
const loadStart = performance.now();
function drawLoading(c) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a2a1f'); g.addColorStop(1, '#07170f'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const p = Math.min(0.92, (performance.now() - loadStart) / 2500);
  rrect(c, W / 2 - 200, H / 2 + 20, 400, 14, 7); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill();
  rrect(c, W / 2 - 200, H / 2 + 20, Math.max(14, 400 * p), 14, 7); c.fillStyle = '#ff8b17'; c.fill();
  text(c, 'LOADING', W / 2, H / 2 - 20, 34, '#ffffff');
}

let last = performance.now();
function frame(now) {
  Quality.sample(now - last, Game.scene === 'battle' && !Battle.paused);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const S = Scenes[Game.scene];
  if (S) S.update(dt);
  Toast.update(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07080c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.dpr * view.s, 0, 0, view.dpr * view.s, view.dpr * view.x, view.dpr * view.y);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (S) S.draw(ctx); else drawLoading(ctx);
  Toast.draw(ctx);
  ctx.restore();
  if (Quality.showFps || Quality.notice > 0) {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.font = `14px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const msg = Quality.notice > 0 ? 'Effects lowered for smoother play (change in Settings)' : `${Quality.fps} FPS  ·  ${FX.list.length} FX  ·  ${Quality.low ? 'LOW' : 'HIGH'}  ·  ${view.dpr}x`;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(view.x + 4, view.y + 4, ctx.measureText(msg).width + 12, 22);
    ctx.fillStyle = Quality.fps < 40 && !Quality.notice ? '#ff8a5a' : '#bfffcf'; ctx.fillText(msg, view.x + 10, view.y + 8);
  }
  if (view.ch > view.cw * 1.1) {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.font = `20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe36b';
    ctx.fillText('Turn your phone sideways for the full arena', view.cw / 2, Math.max(30, view.y - 20));
  }
  requestAnimationFrame(frame);
}

function boot() {
  resize();
  BG.forest = makeForest(); BG.dojo = makeDojo(); BG.savanna = makeSavanna();
  Game.go('title');
}
resize();
requestAnimationFrame(frame);
const fontsReady = document.fonts && document.fonts.load
  ? Promise.race([Promise.all([document.fonts.load(`40px "Bangers"`), document.fonts.load(`40px "Permanent Marker"`), document.fonts.load(`700 20px "Ojuju"`), document.fonts.load(`700 20px "Poppins"`), document.fonts.load(`600 20px "Poppins"`), document.fonts.load(`500 20px "Poppins"`)]), new Promise((r) => setTimeout(r, 2500))])
  : Promise.resolve();
Promise.all([fontsReady.catch(() => {}), Promise.race([spritesReady, new Promise((r) => setTimeout(r, 3000))])]).then(boot);
})();
