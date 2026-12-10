// Inkblade: Elements, skills, projectiles, poses and attack timings.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== data
const ELEMENTS = {
  water:   { main: '#3fb6ff', light: '#c8f1ff', dark: '#0b4f9e', particle: 'bubble' },
  blossom: { main: '#ffb627', light: '#fff0b8', dark: '#9a5a00', particle: 'petal' }, // sun gold (Nzinga)
  thunder: { main: '#ffd23a', light: '#fff7c2', dark: '#b86f00', particle: 'spark' },
  shadow:  { main: '#a46bff', light: '#e6d6ff', dark: '#3c1a7a', particle: 'smoke' },
  fire:    { main: '#ff6a2a', light: '#ffd8a0', dark: '#9a1f05', particle: 'ember' },
  frost:   { main: '#5fd69a', light: '#e2fff0', dark: '#1f6a4a', particle: 'shard' }, // wind (Mekatilili)
};
const SKILLS = { rush: { cd: 4.5 }, wave: { cd: 3.2 }, rise: { cd: 5.5 }, burst: { cd: 7 }, rain: { cd: 8 } };
const PROJ = {
  water: { speed: 780, r: 34, dmg: 62 }, blossom: { speed: 760, r: 26, dmg: 58 }, thunder: { speed: 980, r: 24, dmg: 60 },
  shadow: { speed: 640, r: 32, dmg: 66 }, fire: { speed: 620, r: 36, dmg: 70 }, frost: { speed: 920, r: 20, dmg: 56 },
};

// Historical African heroes (free from the start).
const HEROES = [
  { id: 'mekatilili', name: 'MEKATILILI', title: 'Lioness of Giriama', el: 'frost', hp: 940, speed: 1.08,
    look: { skin: '#6b3f26', hair: 'shaved', hairColor: '#1a1210', acc: 'gele', accColor: '#d9322a', coat: '#1c1c1c', coatLen: 70,
      pattern: 'stripes', patternColor: '#efe6d0', inner: '#d9322a', pants: '#2a1e16', wraps: '#efe6d0', sash: '#2f6fb8', weapon: 'staff', blade: '#8a5a2a' },
    skills: [['rush', 'Kifudu Dance'], ['wave', 'Freedom Call'], ['rise', 'Giriama Rising'], ['burst', 'Kaya Whirlwind']], ult: 'Lioness Unbowed' },
  { id: 'nzinga', name: 'NZINGA', title: 'Queen of Ndongo', el: 'blossom', hp: 960, speed: 1.04,
    look: { skin: '#5a3220', hair: 'braids', hairColor: '#141010', acc: 'crown', accColor: '#f2c14e', coat: '#7a1f3a', coatLen: 60,
      pattern: 'kitenge', patternColor: '#f2c14e', inner: '#f6e2b0', pants: '#2a1a14', wraps: '#f6e2b0', sash: '#f2c14e', weapon: 'axe', blade: '#dcdcd2', hilt: '#4a2a10' },
    skills: [['rush', 'Royal Charge'], ['wave', 'Sun Disc'], ['rain', 'Matamba Rain'], ['burst', 'Golden Court']], ult: 'The Undefeated Queen' },
  { id: 'shaka', name: 'SHAKA', title: 'King of the Zulu', el: 'fire', hp: 1080, speed: 1.0,
    look: { skin: '#4a2a1a', hair: 'shaved', hairColor: '#120c0a', acc: 'feathers', accColor: '#1a1414', coat: null, marks: 'beads',
      pants: '#7a5a3a', wraps: '#efe6d0', sash: '#efe6d0', weapon: 'spear', blade: '#d0d4d8', hilt: '#6a4422' },
    skills: [['rush', 'Buffalo Horns'], ['wave', 'Iklwa Throw'], ['rise', 'Impi Rise'], ['burst', 'Kraal Fire']], ult: 'Heaven Is Above' },
];
// African mythology (unlocked in the shop).
const DEMONS = [
  { id: 'sango', name: 'SANGO', title: 'Thunder King of Oyo', el: 'thunder', hp: 1040, speed: 0.98,
    look: { skin: '#3e2418', hair: 'locs', hairColor: '#120d0a', acc: 'beads', accColor: '#d9322a', coat: '#b8261c', coatLen: 44,
      pattern: 'kente', patternColor: '#f4ead8', inner: '#f4ead8', pants: '#2a1410', wraps: '#f4ead8', sash: '#f4ead8', weapon: 'oshe', blade: '#e8d8a8', hilt: '#5a2a10' },
    skills: [['rush', 'Storm Stride'], ['wave', 'Thunderstone'], ['rain', 'Oyo Storm'], ['burst', 'Oshe Spin']], ult: 'Wrath of Oyo' },
  { id: 'mamiwata', name: 'MAMI WATA', title: 'Spirit of the Waters', el: 'water', hp: 920, speed: 1.1,
    look: { skin: '#3a2a22', hair: 'long', hairColor: '#0e1418', acc: 'cowrie', accColor: '#f4ead8', coat: '#0f5a6a', coatLen: 76,
      pattern: 'scales', patternColor: '#7fe0e8', inner: '#e8f6f4', pants: '#0a2a30', wraps: '#f4ead8', sash: '#f2c14e', weapon: 'staff', blade: '#2fbfa0' },
    skills: [['rush', 'Tidal Glide'], ['wave', 'River Mirror'], ['rise', 'Whirlpool'], ['burst', 'Serpent Coil']], ult: 'The Great Flood' },
  { id: 'anansi', name: 'ANANSI', title: 'The Spider Trickster', el: 'shadow', hp: 960, speed: 1.06,
    look: { skin: '#2e1e1a', hair: 'afro', hairColor: '#120c10', acc: 'eyes', accColor: '#c8a0ff', coat: '#3a2a5a', coatLen: 30,
      pattern: 'web', patternColor: '#c8b8f0', inner: '#141018', pants: '#1e1428', wraps: '#c8b8f0', sash: '#f2c14e', weapon: 'claws', blade: '#e8dcff' },
    skills: [['rush', 'Silk Lunge'], ['wave', 'Web Shot'], ['rain', 'Story Rain'], ['burst', 'Eight-Leg Spin']], ult: 'Every Story Is Mine' },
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
