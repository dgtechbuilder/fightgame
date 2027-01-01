// Inkblade: Character voices. Synthesised grunts, pain cries, kiai shouts, knockdown groans, KO screams and victory laughs.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
// Every line is built with WebAudio formant synthesis (a glottal source and breath noise shaped by vowel formants),
// so there are no audio files. Each fighter gets a voice profile (pitch, vocal tract size, breathiness, growl) from
// its id, and big bosses or small imps are scaled by their size.
'use strict';
// ============================================================== voice
// Vowel formants F1..F3 in Hz for an adult male vocal tract; profiles scale them (fs) for other voices.
const VOWELS = {
  a: [730, 1090, 2440], uh: [640, 1190, 2390], o: [570, 840, 2410], u: [300, 870, 2240], U: [440, 1020, 2240],
  e: [530, 1840, 2480], i: [270, 2290, 3010], ae: [660, 1720, 2410], er: [490, 1350, 1690], m: [280, 900, 2200],
};
// One utterance: h = breathy onset (s), d = length (s), v = vowel keyframes [frac, vowel], p = pitch keyframes
// [frac, x f0], s = strain (vocal fold distortion), b = extra breath, vib = vibrato depth, rev = reverb send,
// vol = loudness, cut = abrupt end (a clipped shout), c = consonant onset ('s' or 't').
const LINES = {
  hurt: [
    { h: 0.015, d: 0.14, v: [[0, 'uh']], p: [[0, 1.35], [1, 0.9]], s: 0.35 },
    { h: 0.01, d: 0.12, v: [[0, 'e'], [1, 'uh']], p: [[0, 1.45], [1, 1.0]], s: 0.3 },
    { h: 0, d: 0.16, v: [[0, 'm'], [0.45, 'uh'], [1, 'uh']], p: [[0, 1.2], [0.4, 1.32], [1, 0.95]], s: 0.5, b: 0.3 },
    { h: 0.02, d: 0.13, v: [[0, 'a']], p: [[0, 1.5], [1, 1.05]], s: 0.3 },
  ],
  hurtHeavy: [
    { h: 0.02, d: 0.32, v: [[0, 'a'], [0.75, 'a'], [1, 'uh']], p: [[0, 1.7], [0.25, 1.55], [1, 0.85]], s: 0.75, vib: 0.03 },
    { h: 0.01, d: 0.3, v: [[0, 'uh'], [0.6, 'er'], [1, 'er']], p: [[0, 1.4], [0.3, 1.5], [1, 0.8]], s: 0.8 },
    { h: 0, d: 0.26, v: [[0, 'U'], [0.12, 'a'], [1, 'a']], p: [[0, 1.3], [0.2, 1.65], [1, 0.9]], s: 0.7, c: 't' },
  ],
  launched: [
    { h: 0.01, d: 0.34, v: [[0, 'u'], [0.3, 'o'], [1, 'a']], p: [[0, 1.2], [0.6, 1.6], [1, 1.4]], s: 0.4 },
    { h: 0.03, d: 0.3, v: [[0, 'a'], [1, 'ae']], p: [[0, 1.3], [1, 1.75]], s: 0.4 },
  ],
  knockdown: [
    { h: 0.04, d: 0.17, v: [[0, 'o'], [1, 'u']], p: [[0, 1.05], [1, 0.75]], b: 0.6, s: 0.3, cut: true },
    { h: 0, d: 0.22, v: [[0, 'uh'], [0.6, 'm'], [1, 'm']], p: [[0, 1.1], [1, 0.7]], b: 0.3, s: 0.4 },
  ],
  ko: [
    { h: 0.03, d: 0.95, v: [[0, 'a'], [0.6, 'a'], [1, 'o']], p: [[0, 1.75], [0.12, 1.85], [0.5, 1.3], [1, 0.6]], s: 0.6, vib: 0.05, rev: 0.5, vol: 1.1 },
    { h: 0, d: 0.9, v: [[0, 'm'], [0.08, 'o'], [0.7, 'o'], [1, 'u']], p: [[0, 1.5], [0.15, 1.65], [1, 0.62]], s: 0.5, vib: 0.05, rev: 0.5, vol: 1.1 },
    { h: 0.02, d: 0.7, v: [[0, 'uh'], [0.5, 'er'], [1, 'uh']], p: [[0, 1.5], [0.2, 1.3], [1, 0.55]], s: 0.8, vib: 0.03, rev: 0.5, b: 0.3, vol: 1.1 },
  ],
  attack: [
    { h: 0.05, d: 0.15, v: [[0, 'a']], p: [[0, 1.15], [0.3, 1.25], [1, 1.0]], s: 0.4, cut: true },
    { h: 0.03, d: 0.22, v: [[0, 'i'], [0.25, 'a'], [1, 'a']], p: [[0, 1.1], [0.3, 1.35], [1, 1.05]], s: 0.5 },
    { h: 0.02, d: 0.16, v: [[0, 'ae']], p: [[0, 1.25], [1, 1.0]], s: 0.45, cut: true, c: 't' },
  ],
  light: [
    { h: 0.04, d: 0.09, v: [[0, 'uh']], p: [[0, 1.1], [1, 1.15]], cut: true, vol: 0.55 },
    { h: 0.04, d: 0.08, v: [[0, 'a']], p: [[0, 1.15], [1, 1.05]], cut: true, vol: 0.5 },
  ],
  skill: [
    { h: 0.05, d: 0.32, v: [[0, 'a']], p: [[0, 1.1], [0.25, 1.4], [1, 1.2]], s: 0.6 },
    { h: 0.02, d: 0.34, v: [[0, 'e'], [0.3, 'i'], [0.45, 'a'], [1, 'a']], p: [[0, 1.15], [0.35, 1.1], [0.5, 1.45], [1, 1.15]], s: 0.5, c: 's' },
    { h: 0.02, d: 0.26, v: [[0, 'i'], [0.15, 'a'], [0.75, 'a'], [1, 'i']], p: [[0, 1.3], [0.3, 1.5], [1, 1.2]], s: 0.55, c: 't' },
  ],
  ult: [
    { h: 0.06, d: 0.85, v: [[0, 'a'], [0.85, 'a'], [1, 'uh']], p: [[0, 1.0], [0.2, 1.45], [0.8, 1.55], [1, 1.3]], s: 0.85, vib: 0.035, rev: 0.45, vol: 1.25 },
    { h: 0, d: 0.75, v: [[0, 'er'], [0.15, 'a'], [1, 'a']], p: [[0, 1.05], [0.2, 1.5], [1, 1.2]], s: 0.9, vib: 0.03, rev: 0.45, vol: 1.25 },
  ],
  guardBreak: [
    { h: 0, d: 0.26, v: [[0, 'U'], [0.12, 'a'], [1, 'a']], p: [[0, 1.3], [0.2, 1.65], [1, 0.9]], s: 0.7, c: 't' },
    { h: 0.02, d: 0.24, v: [[0, 'uh'], [1, 'a']], p: [[0, 1.5], [1, 1.0]], s: 0.7 },
  ],
  parried: [
    { h: 0.01, d: 0.2, v: [[0, 'u'], [0.3, 'a'], [1, 'a']], p: [[0, 1.2], [1, 1.7]], s: 0.3 },
    { h: 0.01, d: 0.16, v: [[0, 'e']], p: [[0, 1.15], [1, 1.6]], s: 0.2 },
  ],
  block: [
    { h: 0.03, d: 0.13, v: [[0, 'm']], p: [[0, 1.05], [1, 0.9]], b: 0.5, vol: 0.5, cut: true },
    { h: 0.02, d: 0.12, v: [[0, 'uh'], [1, 'm']], p: [[0, 1.1], [1, 0.95]], vol: 0.5, cut: true },
  ],
  jump: [
    { h: 0.04, d: 0.08, v: [[0, 'uh']], p: [[0, 1.05], [1, 1.2]], cut: true, vol: 0.45 },
  ],
  cry: [
    { h: 0.04, d: 0.3, v: [[0, 'i'], [0.25, 'a'], [1, 'a']], p: [[0, 1.0], [0.3, 1.3], [1, 1.1]], s: 0.5, rev: 0.25 },
    { h: 0.05, d: 0.25, v: [[0, 'a']], p: [[0, 1.05], [0.3, 1.3], [1, 1.05]], s: 0.45, rev: 0.25 },
  ],
  // a laugh: four short "ha"s stepping down
  win: [
    { seq: [0, 1, 2, 3].map((i) => ({ at: i * 0.16, h: 0.05, d: 0.1, v: [[0, 'a']], p: [[0, 1.3 - i * 0.06], [1, 1.12 - i * 0.06]], cut: true, rev: 0.25 })) },
    { h: 0, d: 0.5, v: [[0, 'i'], [0.2, 'e'], [0.6, 'ae'], [1, 'a']], p: [[0, 1.2], [0.35, 1.55], [1, 1.0]], s: 0.55, rev: 0.35, vol: 1.1 },
  ],
};
// Who outranks whom when one fighter's lines overlap: a KO scream is never cut by a grunt.
const VOICE_PRI = { ko: 6, win: 6, ult: 5, hurtHeavy: 4, guardBreak: 4, launched: 3, knockdown: 3, hurt: 2, parried: 2, cry: 2, skill: 1, attack: 1, light: 0, block: 0, jump: 0 };
// Hand-cast voices for the playable roster. f0 = pitch (Hz), fs = formant scale (vocal tract), b = breath,
// g = growl (subharmonic rasp), r = extra roughness.
const VOICE_CAST = {
  mekatilili: { f0: 205, fs: 1.14, b: 0.25, g: 0.06, r: 0.05 },
  nzinga: { f0: 192, fs: 1.12, b: 0.18, g: 0.03, r: 0 },
  shaka: { f0: 108, fs: 0.98, b: 0.2, g: 0.14, r: 0.1 },
  sango: { f0: 90, fs: 0.93, b: 0.18, g: 0.3, r: 0.2 },
  mamiwata: { f0: 235, fs: 1.2, b: 0.4, g: 0, r: 0 },
  anansi: { f0: 148, fs: 1.07, b: 0.22, g: 0.05, r: 0.05 },
  // the two kids: bright, light child voices
  amani: { f0: 290, fs: 1.28, b: 0.25, g: 0, r: 0 },
  jabari: { f0: 270, fs: 1.26, b: 0.2, g: 0, r: 0 },
  nyota: { f0: 255, fs: 1.24, b: 0.3, g: 0, r: 0 },
};

const Voice = {
  on: Save.data.voices !== false, wave: null, curves: [], live: 0,
  ok() { return this.on && Sound.on && Sound.ac && Sound.master; },
  // The voice for a fighter: the cast entry, or a male voice picked from the name, then scaled by body size.
  profile(f) {
    if (f._voice) return f._voice;
    const id = f.def.id, name = f.def.name || id;
    let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    const base = VOICE_CAST[id] || { f0: 96 + (h % 44), fs: 0.94 + ((h >> 6) % 9) * 0.01, b: 0.18, g: 0.08 + ((h >> 10) % 10) * 0.012, r: 0.08 };
    const p = Object.assign({ slow: 1 }, base), s = f.size || 1;
    if (f.boss || s >= 1.15) { p.f0 *= 1 / (s * s); p.fs /= Math.pow(s, 0.8); p.g = Math.min(0.75, p.g + (s - 1) * 1.6 + 0.12); p.r += 0.2; p.slow = Math.pow(s, 0.8); }
    else if (s < 0.95) { p.f0 /= s * s; p.fs /= s; p.slow = s; }
    p.f0 *= rand(0.97, 1.03);
    return (f._voice = p);
  },
  // glottal pulse: harmonics falling at ~ -9 dB/octave, softer than a sawtooth
  glottal(ac) {
    if (this.wave && this.wave.ac === ac) return this.wave.w;
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = 1 / Math.pow(k, 1.5);
    this.wave = { ac, w: ac.createPeriodicWave(re, im) };
    return this.wave.w;
  },
  curve(k) {
    const q = Math.round(k * 4); if (this.curves[q]) return this.curves[q];
    const n = 1024, c = new Float32Array(n), d = 1 + q * 1.5;
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * d) / Math.tanh(d); }
    return (this.curves[q] = c);
  },
  // Speak a line for fighter f. kind is a LINES key; chance skips some so combos aren't wall-to-wall voice.
  say(f, kind, chance = 1, delay = 0) {
    if (!f || !this.ok() || Math.random() > chance) return;
    const ac = Sound.ac, now = ac.currentTime, pri = VOICE_PRI[kind] || 0, cur = f._vo;
    if (cur && now < cur.end) {
      if (cur.pri > pri) return;
      if (cur.kind === kind && kind === 'hurt' && now - cur.t0 < 0.22) return; // fast combos: one grunt per few hits
      try { cur.g.gain.cancelScheduledValues(now); cur.g.gain.setTargetAtTime(0, now, 0.012); } catch (e) { /* ignore */ }
    } else if (this.live >= 4 && pri < 4) return;
    const line = pick(LINES[kind]), prof = this.profile(f);
    const pan = typeof Battle !== 'undefined' && Battle.cam ? clamp((f.x - Battle.cam.x) / (W / 2), -1, 1) * 0.45 : 0;
    try {
      const out = ac.createGain(); out.gain.value = 1;
      let node = out;
      if (ac.createStereoPanner) { const sp = ac.createStereoPanner(); sp.pan.value = pan; out.connect(sp); node = sp; }
      node.connect(Sound.master);
      const parts = line.seq || [line];
      let end = 0;
      for (const u of parts) end = Math.max(end, this.utter(ac, out, u, prof, now + delay + (u.at || 0)));
      if (line.rev || parts.some((u) => u.rev)) { const s = ac.createGain(); s.gain.value = (line.rev || parts[0].rev) * 0.8; node.connect(s); s.connect(Sound.wet); }
      f._vo = { g: out, end, pri, kind, t0: now };
      this.live++; setTimeout(() => { this.live = Math.max(0, this.live - 1); }, (end - now) * 1000 + 50);
    } catch (e) { /* ignore audio errors */ }
  },
  // Build one utterance into dest, starting at t. Returns when it ends.
  utter(ac, dest, u, prof, t) {
    const d = u.d * prof.slow, h = u.h * prof.slow, T = t + h + d, f0 = prof.f0 * rand(0.97, 1.03), vol = (u.vol || 1) * 0.28;
    const at = (fr) => t + h + fr * d;
    // source: glottal oscillator with vibrato, plus a subharmonic growl that modulates its loudness
    const osc = ac.createOscillator(); osc.setPeriodicWave(this.glottal(ac));
    osc.frequency.setValueAtTime(f0 * u.p[0][1], t);
    u.p.forEach(([fr, m]) => osc.frequency.exponentialRampToValueAtTime(Math.max(30, f0 * m), at(fr) + 0.0001));
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = rand(5, 6.5); lg.gain.value = f0 * (u.vib || 0.012); lfo.connect(lg); lg.connect(osc.frequency);
    const am = ac.createGain(), g = Math.min(0.85, prof.g + (u.s || 0) * prof.g * 0.8);
    am.gain.value = 1 - g * 0.5;
    if (g > 0) {
      const sub = ac.createOscillator(), sg = ac.createGain(); sub.type = 'sine';
      sub.frequency.setValueAtTime(f0 * u.p[0][1] * 0.5, t);
      u.p.forEach(([fr, m]) => sub.frequency.exponentialRampToValueAtTime(Math.max(15, f0 * m * 0.5), at(fr) + 0.0001));
      sg.gain.value = g * 0.5; sub.connect(sg); sg.connect(am.gain); sub.start(t); sub.stop(T + 0.05);
    }
    const venv = ac.createGain(); venv.gain.setValueAtTime(0, t); venv.gain.setValueAtTime(0, t + h);
    venv.gain.linearRampToValueAtTime(1, t + h + Math.min(0.025, d * 0.12));
    venv.gain.linearRampToValueAtTime(u.cut ? 0.9 : 0.8, at(u.cut ? 0.85 : 0.55));
    venv.gain.linearRampToValueAtTime(0, T);
    // strain: the vocal folds pushed into distortion on shouts
    const sh = ac.createWaveShaper(); sh.curve = this.curve(Math.min(1, (u.s || 0) + prof.r));
    osc.connect(am); am.connect(venv); venv.connect(sh);
    // breath: noise for the "h" onset and air under the voice
    const nz = ac.createBufferSource(); nz.buffer = Sound.noise;
    const nenv = ac.createGain(), br = Math.min(1, prof.b + (u.b || 0));
    nenv.gain.setValueAtTime(0, t);
    if (h > 0) { nenv.gain.linearRampToValueAtTime(0.5 + br * 0.4, t + h * 0.6); nenv.gain.linearRampToValueAtTime(br * 0.3, t + h + 0.02); }
    else nenv.gain.linearRampToValueAtTime(br * 0.3, t + 0.02);
    nenv.gain.linearRampToValueAtTime(br * 0.22, at(0.7)); nenv.gain.linearRampToValueAtTime(0, T + 0.02);
    nz.connect(nenv);
    // vocal tract: three formant band-passes in parallel, gliding between the line's vowels
    const sum = ac.createGain(); sum.gain.value = 0;
    sum.gain.setValueAtTime(0, t); sum.gain.linearRampToValueAtTime(vol, t + 0.006); sum.gain.setValueAtTime(vol, T); sum.gain.linearRampToValueAtTime(0, T + 0.03);
    const amp = [1, 0.6, 0.45], bw = [90, 110, 160];
    for (let k = 0; k < 3; k++) {
      const bp = ac.createBiquadFilter(), bg = ac.createGain(); bp.type = 'bandpass';
      const fq = (vw) => VOWELS[vw][k] * prof.fs;
      bp.frequency.setValueAtTime(fq(u.v[0][1]), t);
      u.v.forEach(([fr, vw]) => bp.frequency.linearRampToValueAtTime(fq(vw), at(fr) + 0.0001));
      bp.Q.value = (VOWELS[u.v[0][1]][k] * prof.fs) / (bw[k] * (k === 0 ? Math.max(1, prof.f0 / 130) : 1));
      bg.gain.value = amp[k] * (k === 0 ? 2.2 : 3);
      sh.connect(bp); nenv.connect(bp); bp.connect(bg); bg.connect(sum);
    }
    // chest: a little of the raw source below F1 so low voices keep their body
    const lp = ac.createBiquadFilter(), lpg = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 320 * prof.fs; lpg.gain.value = 0.35;
    sh.connect(lp); lp.connect(lpg); lpg.connect(sum);
    // consonant onsets: "s" hiss or a "t/k" click
    if (u.c) {
      const cn = ac.createBufferSource(), cf = ac.createBiquadFilter(), cg = ac.createGain(); cn.buffer = Sound.noise;
      cf.type = u.c === 's' ? 'highpass' : 'bandpass'; cf.frequency.value = u.c === 's' ? 4800 : 2600; cf.Q.value = u.c === 's' ? 0.7 : 1.2;
      const cl = u.c === 's' ? 0.08 : 0.018;
      cg.gain.setValueAtTime(0, t); cg.gain.linearRampToValueAtTime(u.c === 's' ? 0.18 : 0.35, t + cl * 0.3); cg.gain.linearRampToValueAtTime(0, t + cl);
      cn.connect(cf); cf.connect(cg); cg.connect(sum); cn.start(t, Math.random() * 0.5); cn.stop(t + cl + 0.02);
    }
    sum.connect(dest);
    osc.start(t); lfo.start(t); nz.start(t, Math.random() * 0.4);
    osc.stop(T + 0.05); lfo.stop(T + 0.05); nz.stop(T + 0.05);
    return T + 0.03;
  },
};
