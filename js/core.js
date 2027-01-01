// Inkblade: Utilities, canvas sizing and safe areas, save data, effects quality, synthesised audio.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== utils
const W = 1280, H = 600, GROUND = 478, GRAV = 2500;
// The level is three screens wide: the view starts on the middle one. LEFT and RIGHT are where the fighters have to stop.
const LEVEL = { x0: -W, x1: W * 2 }, LEFT = LEVEL.x0 + 70, RIGHT = LEVEL.x1 - 70;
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
  data: { wins: 0, best: 0, diff: 1, sound: true, voices: true, order: [0, 1, 2], quality: 'auto',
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
      this.ac = new AC(); this.graph();
    } catch (e) { this.ac = null; }
  },
  // master bus, noise buffer and reverb send on this.ac (split out so tests can render offline)
  graph() {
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
