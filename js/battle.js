// Inkblade: Battle: hits, guard, projectiles, camera, HUD, touch controls, pause and results.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== battle
// Battle camera: it follows the pair across the level at the screen's own scale and only zooms for big hits and ultimates.
// spread: the furthest apart two fighters can get, so both always stay in view. edge: how near the screen's side they may go.
const CAM = { spread: 1120, edge: 60, follow: 7 };
// Body spacing between the two fighters on the field (see Battle.separate).
const BODY = { gap: 128, overY: 150, snap: 22, ease: 22 };
const Battle = {
  init(order, diff, stage = null, mode = 'versus') {
    FX.clear(); Buf.clear();
    this.mode = stage ? 'versus' : mode; this.training = this.mode === 'training';
    this.clock = MATCH_TIME; this.timeBanner = null; this.dummy = this.dummy || 0; this.lastComboDmg = 0;
    this.order = order.slice(); this.stage = stage; this.help = false;
    // foes are the roster fighters not on the player's team; story levels force the map node's fighter to lead
    const pool = ROSTER.map((d, i) => i).filter((i) => !order.includes(i));
    const foes = shuffle(pool).slice(0, 3);
    const mk = (idx, team) => ({ f: idx.map((i) => new Fighter(ROSTER[i], team)), active: 0, swapCd: 0 });
    this.teams = [mk(order, 0), mk(foes, 1)];
    // versus and training happen on a random one of the seven African stages
    this.bgCh = Arena.pick(); Arena.use(this.bgCh);
    this.pu = null; this.bossBanner = null; this.introLen = 0.9; this.campN = -1;
    this.teams[0].f.forEach((f, k) => { const st = heroStats(order[k]); f.pow = st.pow; f.breath = st.breathK; f.maxHp = f.hp = f.hpShow = st.hp; });
    this.diff = diff; this.dmgMul = [0.75, 1, 1.18][diff];
    this.ai = stage ? new AI(diff) : new RivalAI(diff, this.rematch); // named AI rivals in quick battle and training (rivals.js)
    this.rematch = null;
    // story: one enemy from the campaign, with its own stage, powers and style (campaign.js)
    if (stage) setupCampaignFight(this, stage);
    this.boonQ = []; this.boonN = 0; Boons.begin(this, stage); // story boons (boons.js)
    this.proj = []; this.strikes = [];
    this.phase = stage ? 'story' : 'intro'; this.pt = 0; this.time = 0; this.hitstop = 0; this.shake = 0; this.slow = 0; this.flash = 0;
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
  reserves(t) { const T = this.teams[t]; return [0, 1, 2].filter((i) => i !== T.active && i < T.f.length); },
  // story scene -> fight: the intro and FIGHT banner play as usual
  beginFight() { if (this.phase !== 'story' || this.boonOffer) return; this.phase = 'intro'; this.pt = 0; Sound.play('ui'); },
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
    T.swapCd = forced ? 1.5 : t === 0 && Boons.has(this, 'tag') ? 3 : 6; if (t === 0) nx.freshT = 4;
    spawnFX(nx.x); Sound.play('swap'); Voice.say(nx, 'cry', 0.85, 0.12);
    if (t === 0) this.resetCombo();
  },
  resetCombo() { if (this.combo.dmg > 0) this.lastComboDmg = this.combo.dmg; this.combo.n = 0; this.combo.t = 0; this.combo.moves = []; this.combo.rank = 0; this.combo.dmg = 0; },
  cycleDummy() { this.dummy = (this.dummy + 1) % DUMMY_MODES.length; Sound.play('ui'); },
  // Body spacing: fighters keep a natural gap (BODY.gap, scaled for big bosses) so weapons land at reach and nobody
  // stands inside or on top of the other. Dashes, rushes and ultimates may pass through; once they end, the
  // overlap is pushed out over a few frames rather than snapped. Against a wall the free fighter takes the whole push.
  separate(a, b, dt) {
    if (!a.onField || !b.onField || a.state === 'ko' || b.state === 'ko' || a.passThrough || b.passThrough) return;
    if (Math.abs(a.y - b.y) >= BODY.overY) return; // high enough to jump over
    const minD = BODY.gap * ((a.size || 1) + (b.size || 1)) / 2, dx = b.x - a.x, ad = Math.abs(dx);
    if (ad >= minD) return;
    const s = dx > 0 ? 1 : dx < 0 ? -1 : (a.facing > 0 ? 1 : -1), over = minD - ad;
    const push = over <= BODY.snap ? over : Math.max(BODY.snap, over * Math.min(1, dt * BODY.ease));
    const ax = clamp(a.x - push / 2 * s, LEFT, RIGHT), bx = clamp(b.x + push / 2 * s, LEFT, RIGHT);
    const lostA = push / 2 - Math.abs(a.x - ax), lostB = push / 2 - Math.abs(b.x - bx); // what a wall swallowed
    a.x = ax; b.x = bx;
    if (lostA > 0.01) b.x = clamp(b.x + lostA * s, LEFT, RIGHT);
    if (lostB > 0.01) a.x = clamp(a.x - lostB * s, LEFT, RIGHT);
  },
  // Two fighters can't get further apart than the screen is wide: whoever is moving away stops, as if at a wall.
  leash(a, b, ax, bx) {
    if (!a.onField || !b.onField) return;
    const s = b.x >= a.x ? 1 : -1, over = (b.x - a.x) * s - CAM.spread;
    if (over <= 0) return;
    const ma = Math.max(0, (ax - a.x) * s), mb = Math.max(0, (b.x - bx) * s), k = ma + mb > 0 ? ma / (ma + mb) : 0.5; // who moved away, and how much
    a.x += over * k * s; b.x -= over * (1 - k) * s;
  },
  // A dash or a rush can outrun the camera: carry it along so neither fighter leaves the view.
  frame(A) {
    const xs = A.filter((f) => f.onField).map((f) => f.x), hw = W / 2 / this.cam.z - CAM.edge; if (!xs.length) return;
    const lo = Math.max(...xs) - hw, hi = Math.min(...xs) + hw;
    if (lo <= hi) this.cam.x = this.camX(clamp(this.cam.x, lo, hi), this.cam.z);
  },
  // Nearest world x to x that is at least pad inside the view.
  inView(x, pad) { const hw = W / 2 / this.cam.z - pad; return clamp(x, this.cam.x - hw, this.cam.x + hw); },
  // Camera centre kept inside the level at zoom z.
  camX(x, z) { return clamp(x, LEVEL.x0 + W / 2 / z, LEVEL.x1 - W / 2 / z); },
  // Where the camera wants to be with no hit punch-in or ultimate: centred on the fighters.
  camFrame() {
    const fs = [this.active(0), this.active(1)].filter((f) => f && f.onField);
    if (!fs.length) return { x: this.cam.x, y: H / 2, z: 1 };
    const xs = fs.map((f) => f.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const top = Math.max(...fs.map((f) => f.y));
    return { x: mid, y: H / 2 - Math.min(top, 320) * 0.22, z: 1 };
  },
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
    const act = att.action && ACTIONS[att.action.kind], body = !!(act && act.free) && !h.proj;
    const blade = EDGED.includes(att.L.weapon) && !h.aoe && !h.proj && !body;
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
      const word = h.spike ? pick(['CRASH!', 'SLAM!']) : body && act.foot ? pick(['THWACK!', 'BOOT!', 'WHACK!']) : h.launcher ? pick(['WHOOSH!', 'UP!']) : blade ? pick(['SLASH!', 'SHING!', 'KRAK!']) : pick(['WHAM!', 'BAM!', 'POW!']);
      FX.add({ type: 'text', x: hx + dir * rand(30, 60), y: sy - rand(40, 70), text: word, size: fin ? 54 : 42, font: BRUSH, lw: 7, pop: 8, rise: 20, rot: rand(-0.25, 0.15), color: E.light, life: 0.6 });
    }
    FX.add({ type: 'text', x: def.x + rand(-16, 16), y: sy - 60, text: String(dmg), size: heavy ? 42 : 30, color: att.team === 0 ? '#ffe36b' : '#ff8a7a', life: 0.75 });
    // camera + time
    this.hitstop = Math.max(this.hitstop, fin ? 0.13 : heavy ? 0.09 : 0.05);
    this.shake = Math.max(this.shake, fin ? 14 : heavy ? 10 : 4);
    this.punch = Math.max(this.punch, fin ? 0.08 : heavy ? 0.05 : 0.018); this.punchX = hx; this.punchY = sy;
    if (fin) { this.flash = Math.max(this.flash, 0.1); this.flashColor = '#ffffff'; }
    if (heavy) Feel.kick(dir, 0, fin ? 16 : 9); // the view goes the way the blow went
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
    // slipped it: the hit would have landed, but the dodge was on
    const ev = def.onField && def.inv > 0 && def.state === 'action' && def.action && ACTIONS[def.action.kind].evade && def.action;
    if (ev && !ev.slip) {
      ev.slip = true; def.energy = Math.min(100, def.energy + DODGE.energy); def.dashCd = Math.min(def.dashCd, 0.15);
      FX.add({ type: 'text', x: def.x, y: GROUND - def.y - 250, text: 'DODGED!', size: 40, font: BRUSH, lw: 7, pop: 8, rise: 24, color: def.E.light, life: 0.7 });
      Sound.play('rank');
    }
    if (!def.onField || def.inv > 0 || def.state === 'ko' || def.state === 'enter' || def.state === 'down') return false;
    if (def.state === 'guard') {
      const bdir = h.dir || (h.aoe ? Math.sign(def.x - att.x) || att.facing : att.facing);
      // stand to stop overheads and jump attacks, duck to stop lows; everything else either guard stops
      const open = def.low ? h.hgt === 'over' : h.hgt === 'low';
      if (bdir === -def.facing) {
        if (!open) return this.blockHit(att, def, h, bdir);
        FX.add({ type: 'text', x: def.x, y: GROUND - def.y - 262, text: def.low ? 'OVERHEAD!' : 'LOW!', size: 34, font: BRUSH, lw: 6, pop: 8, rise: 20, color: '#ffffff', life: 0.7 });
      }
    }
    // light damage scaling on long combos keeps juggles from running away
    const scale = Math.max(0.55, 1 - Math.max(0, def.comboHits - 5) * 0.04);
    const dmg = Math.max(1, Math.round(h.dmg * scale * att.pow * (att.team === 1 ? this.dmgMul : 1) * puDamage(att, def) * campDamage(att, def) * Boons.damage(this, att, def, h) * rand(0.92, 1.08)));
    def.hp = Math.max(this.training ? 1 : 0, def.hp - dmg); def.hitFlash = 0.1; def.comboHits++; def.lastHit = this.time;
    campaignOnHit(this, att, def, dmg, h); Boons.onHit(this, att, def, dmg, h);
    if (att.team === 0) this.combo.dmg += dmg;
    if (def.action && def.action.kind === 'ult') { /* super armor during ult */ } else { def.action = null; def.trail.length = 0; }
    const dir = h.dir || (h.aoe ? Math.sign(def.x - att.x) || att.facing : att.facing);
    att.energy = Math.min(100, att.energy + dmg * 0.22 * att.breath); def.energy = Math.min(100, def.energy + dmg * 0.12);
    const hy = h.hy || 125, hx = def.x - dir * 10, sy = GROUND - def.y - hy;
    this.hitFX(att, def, h, dmg, dir, hx, sy);
    if (att.team === 0) this.comboEvent(att, h);
    if (def.action && def.action.kind === 'ult') { Voice.say(def, 'hurt', 0.5); return true; }
    def.facing = -dir;
    // voice: pain cries scale with the hit (js/voice.js)
    const big = h.heavy || h.fin;
    let pop = h.pop || (def.y > 0 ? (h.airPop || Math.max(def.vy, 300)) : 0);
    // every extra lift in the same combo goes less high, so nobody is kept in the air for ever
    if (pop > 700) { pop *= [1, 0.72, 0.5][Math.min(2, def.lifts)]; def.lifts++; }
    if (def.hp <= 0) {
      def.state = 'ko'; def.t = 0; def.vy = 520; def.vx = dir * 280; def.action = null;
      this.slow = 0.9; this.koBanner = { t: 0 }; Sound.play('ko'); Voice.say(def, 'ko'); this.shake = 16;
      FX.add({ type: 'ring', x: def.x, y: sy, life: 0.5, size: 20, r1: 180, w: 10, color: att.E.light });
    } else if (h.spike) {
      def.state = 'launched'; def.t = 0; def.vy = -1100; def.y = Math.max(def.y, 1); def.vx = dir * 60; def.bounce = true;
      Voice.say(def, 'hurtHeavy');
    } else if (this.ai.p && def.y <= 0 && !pop && def.comboHits > 9) {
      // quick battle: a string that never leaves the ground ends in a knock-down, so holding forward and
      // mashing against a wall can't lock either fighter for a whole health bar
      def.state = 'launched'; def.t = 0; def.vy = 420; def.vx = dir * 420; def.bounce = false;
      Voice.say(def, 'launched', 0.8);
    } else if (def.y > 0 || pop) {
      def.state = 'launched'; def.t = 0; def.vy = pop; def.vx = dir * (h.kb < 0 ? h.kb * 0.6 : Math.max(h.kb * 0.6, 80)); def.bounce = false;
      Voice.say(def, big ? 'hurtHeavy' : 'launched', big || h.launcher ? 1 : 0.6);
      if (h.launcher) { Sound.play('launch'); for (let i = 0; i < 2; i++) FX.add({ type: 'ring', x: def.x, y: sy + 40 - i * 50, vy: -400, life: 0.35, size: 16, r1: 60, flat: 0.3, w: 5, color: att.E.light }); }
    } else {
      def.state = 'hurt'; def.stun = h.stun || 0.3; def.vx = dir * h.kb; def.t = 0;
      if (h.push) dust(def.x, 8);
      Voice.say(def, big ? 'hurtHeavy' : 'hurt', big ? 1 : 0.75);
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
      Sound.play('parry'); Boons.onParry(this, def);
      if (!h.proj && att.onField && !(att.action && att.action.kind === 'ult')) {
        att.action = null; att.trail.length = 0; att.state = 'hurt'; att.stun = 0.55; att.t = 0; att.vx = -att.facing * 140;
        Voice.say(att, 'parried', 0.8, 0.05);
      }
      return true;
    }
    const chip = Math.max(1, Math.round(h.dmg * (isUlt ? GUARD.chip * 2.5 : GUARD.chip) * (att.team === 1 ? this.dmgMul : 1)));
    if (!(def.team === 0 && Boons.has(this, 'parry'))) def.hp = Math.max(1, def.hp - chip);
    def.guard -= h.dmg * (isUlt ? GUARD.ultCost : GUARD.cost) * (h.guard || 1);
    att.energy = Math.min(100, att.energy + chip * 0.5); def.energy = Math.min(100, def.energy + h.dmg * 0.08);
    emit(att.el, hx, sy, 5, 260);
    for (let i = 0; i < 6; i++) { const a = rand(-0.8, 0.8) + (dir > 0 ? Math.PI : 0); FX.add({ type: 'spark', x: hx, y: sy, vx: -Math.cos(a) * rand(200, 600), vy: Math.sin(a) * rand(200, 600), life: rand(0.1, 0.22), size: rand(1.5, 3), color: '#ffffff', drag: 0.02 }); }
    if (def.guard <= 0) {
      def.guard = 0; def.guardIdle = -0.6; def.state = 'hurt'; def.stun = GUARD.breakStun; def.t = 0; def.vx = dir * 220;
      FX.add({ type: 'ring', x: hx, y: sy, life: 0.45, size: 20, r1: 160, w: 10, color: '#ff5a3a' });
      FX.add({ type: 'text', x: def.x, y: sy - 80, text: 'GUARD BREAK!', size: 44, font: BRUSH, lw: 7, pop: 8, rise: 20, color: '#ff8a5a', life: 0.9 });
      this.hitstop = Math.max(this.hitstop, 0.14); this.shake = Math.max(this.shake, 12);
      Sound.play('guardBreak'); Voice.say(def, 'guardBreak');
      return true;
    }
    FX.add({ type: 'ring', x: hx, y: sy, life: 0.18, size: 10, r1: 70, w: 6, color: def.E.light });
    def.bstun = Math.min(0.32, 0.1 + (h.stun || 0.3) * 0.35); def.vx = dir * Math.min(420, 90 + Math.max(0, h.kb || 0) * 0.45);
    this.hitstop = Math.max(this.hitstop, h.heavy ? 0.06 : 0.035); this.shake = Math.max(this.shake, h.heavy ? 5 : 2);
    Sound.play('block'); Voice.say(def, 'block', 0.3);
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
    Feel.update(dt);
    if (this.ai.tick) this.ai.tick(dt, this);
    this.time += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 60);
    if (this.ultBanner) { this.ultBanner.t += dt; if (this.ultBanner.t > 1.4) this.ultBanner = null; }
    if (this.bossBanner) { this.bossBanner.t += dt; if (this.bossBanner.t > 1.6) this.bossBanner = null; }
    if (this.koBanner) { this.koBanner.t += dt; if (this.koBanner.t > 1.2) this.koBanner = null; }
    if (this.timeBanner) { this.timeBanner.t += dt; if (this.timeBanner.t > 1.2) this.timeBanner = null; }
    if (this.comboName) { this.comboName.t += dt; if (this.comboName.t > 1.6) this.comboName = null; }
    if (this.comboRank) { this.comboRank.t += dt; if (this.comboRank.t > 1.1) this.comboRank = null; }
    if (this.hurtVig > 0) this.hurtVig -= dt;
    const C = this.cine;
    // impact "punch-in": a quick zoom toward the hit that eases back out
    // the camera follows the fighters across the level, which is what slides the stage layers past each other (parallax)
    const pz = Quality.low ? 0 : this.punch, fr = this.camFrame(), cz = C ? Math.max(1.16, fr.z) : fr.z + pz;
    const cx = this.camX(C ? C.f.x : lerp(fr.x, this.punchX, Math.min(1, pz * 6)), cz);
    const cy = C ? clamp(GROUND - 140, H / 2 / cz, H - H / 2 / cz) : clamp(lerp(fr.y, this.punchY, Math.min(1, pz * 6)), H / 2 / cz, H - H / 2 / cz);
    const ck = Math.min(1, dt * (pz > 0.01 ? 18 : C ? 7 : CAM.follow)); this.cam.z = lerp(this.cam.z, cz, ck);
    if (Math.abs(this.cam.z - 1) < 0.002 && cz === 1) this.cam.z = 1; // settle, so the arena is drawn pixel for pixel again
    // keep the view inside the stage even while the zoom is still catching up
    this.cam.x = this.camX(lerp(this.cam.x, cx, ck), this.cam.z); this.cam.y = clamp(lerp(this.cam.y, cy, ck), H / 2 / this.cam.z, H - H / 2 / this.cam.z);
    if (this.hitstop <= 0 && this.punch > 0) this.punch = Math.max(0, this.punch - dt * 0.35);
    if (this.hitstop > 0) { this.hitstop -= dt; FX.update(dt * 0.25); return; }
    if (this.slow > 0) { this.slow -= dt; dt *= 0.35; }
    this.pt += dt;
    if (this.phase === 'intro' && this.pt > (this.introLen || 0.9)) { this.phase = 'banner'; this.pt = 0; Sound.play('fight'); Voice.say(this.active(0), 'cry', 1, 0.15); Voice.say(this.active(1), 'cry', 1, 0.55); }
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
      else if (this.dummy === 3) ein.crouch = true;
      if (ein.guard && !(this.training && this.dummy === 1)) ein.crouch = this.ai.duckFor(P);
      // a dummy left far behind walks after the player, so training can move across the whole level
      if (this.training && this.dummy !== 2 && Math.abs(P.x - E.x) > 700) { ein.guard = false; ein.crouch = false; ein.mx = Math.sign(P.x - E.x); }
    }
    if (pin.swap >= 0) this.trySwap(0, pin.swap);
    if (ein.swap >= 0) this.trySwap(1, ein.swap);
    const A = [this.active(0), this.active(1)], I = [pin, ein], X0 = A.map((f) => f.x);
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
    // body separation, and both stay on screen
    this.separate(A[0], A[1], dt);
    this.leash(A[0], A[1], X0[0], X0[1]);
    if (!this.cine) this.frame(A);
    if (!this.cine) { this.updateProj(dt); this.updateStrikes(dt); }
    for (const T of this.teams) {
      if (T.swapCd > 0) T.swapCd -= dt;
      T.f.forEach((f, i) => { if (i !== T.active && f.hp > 0) { f.hp = Math.min(f.maxHp, f.hp + 10 * dt); f.hpShow = Math.max(f.hpShow, f.hp); f.anim += dt; for (let k = 0; k < 4; k++) if (f.cd[k] > 0) f.cd[k] -= dt; } });
    }
    if (play) { updateBosses(this, dt); campaignTick(this, dt); Boons.tick(this, dt); }
    updatePowerups(this, dt);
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
    if (winner >= 0) Voice.say(this.active(winner), 'win', 1, 0.9);
    Daily.bump('combo', this.maxCombo);
    Save.data.best = Math.max(Save.data.best, this.maxCombo); Save.store();
  },
  updateProj(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i]; p.t += dt; p.life -= dt; p.x += p.vx * dt; p.rot += dt * 14;
      const sy = GROUND - p.y;
      if (Math.random() < 0.8) emit(p.el, p.x - Math.sign(p.vx) * p.r * 0.6, sy + rand(-p.r, p.r) * 0.5, 1, 60, { life: 0.35 });
      let dead = p.life <= 0 || Math.abs(p.x - this.cam.x) > W / 2 + 80; // gone once it leaves the view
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
        for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(r * 0.55, 0, r * 0.55, r * 0.3, 0, 0, TAU); c.fillStyle = i % 2 ? E.light : E.main; c.fill(); c.lineWidth = 2; c.strokeStyle = E.dark; c.stroke(); }
        c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.fillStyle = '#fff6d8'; c.fill(); c.lineWidth = 2; c.strokeStyle = E.dark; c.stroke(); break;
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
  // Ground shadow: a dark contact patch under the feet plus a longer soft shadow cast away from the stage's key light.
  // Strength and length come from the lighting look (Key light casts a longer, darker shadow; Flat has none).
  drawShadow(c, f, LT) {
    const S = LT.shadow; if (!S) return;
    const k = 1 - Math.min(f.y / 300, 0.6), s = f.size || 1, dir = LT.key ? LT.key.dir : 1, lying = (f.state === 'down' || f.state === 'ko') && f.y <= 0.5;
    c.save(); c.globalAlpha = k; c.translate(f.x - dir * 34 * S.len * s * k, GROUND + 3); c.scale((lying ? 150 : 96) * S.w * s * k, 13 * s * k); c.fillStyle = LT.grad.cast; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
    c.save(); c.globalAlpha = k; c.fillStyle = LT.contact; c.beginPath(); c.ellipse(f.x, GROUND + 2, (lying ? 90 : 38) * s * k, 7 * s * k, 0, 0, TAU); c.fill(); c.restore();
  },
  drawFighterFull(c, f) {
    // Hit flash: draw normally, then add a bright copy on top (below). Canvas filters cost 30x a normal frame and stalled every hit.
    if (!f.onField) return; const flash = f.hitFlash; f.hitFlash = 0;
    drawBossAura(c, f, this.time);
    const lit = renderFighterLit(c, f, Lighting.cur, view.dpr * view.s * this.cam.z), sk = lit.sk;
    const a = f.action;
    if (f.state === 'action' && a && ACTIONS[a.kind].trail && a.t < ACTIONS[a.kind].dur * 0.7) {
      const [b, tip] = weaponPoints(sk, f.L); f.trail.push({ a: b, b: tip, life: 0.14 }); if (f.trail.length > 10) f.trail.shift();
    }
    this.drawTrail(c, f);
    this.drawGuard(c, f);
    // bright additive copies (invulnerability blink, hit flash) reuse the lit picture instead of drawing the rig again
    const glowCopy = (a) => { c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; if (lit.img) lit.img(c); else renderFighter(c, f, { noFlash: true }); c.restore(); };
    if (f.inv > 0 && f.state === 'idle' && Math.floor(f.inv * 20) % 2) glowCopy(0.25);
    f.hitFlash = flash;
    drawBuff(c, f, this.time); drawCampMarks(c, f, this.time); drawTell(c, f);
    if (flash > 0) glowCopy(0.9);
  },
  // Guard shield in front of a guarding fighter, and a small guard meter under anyone whose guard is not full.
  drawGuard(c, f) {
    if (f.state === 'guard') {
      const k = f.guard / 100, cx = f.x + f.facing * 26, cy = GROUND - f.y - lerp(112, 70, f.duck || 0), base = f.facing > 0 ? 0 : Math.PI;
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
    const sk = Feel.shake(this.shake), sx = (sk ? rand(-sk, sk) : 0) - Feel.kx, sy = sk ? rand(-sk, sk) * 0.6 : 0;
    // a shake never shows past the edge of the painting
    const z = this.cam.z, mx = 7 * z, sxl = clamp(sx, (this.cam.x + W / 2 / z - LEVEL.x1) * z - mx, (this.cam.x - W / 2 / z - LEVEL.x0) * z + mx), syl = clamp(sy, (this.cam.y + H / 2 / z - H) * z - mx, (this.cam.y - H / 2 / z) * z + mx);
    c.save();
    c.translate(W / 2 + sxl, H / 2 + syl); c.scale(this.cam.z, this.cam.z); c.translate(-this.cam.x, -this.cam.y);
    const LT = applyLighting(this.bgCh), glow = LT.glow.strength > 0; // the lighting look for this frame (js/lighting.js)
    drawArena(c, this.bgCh, this.cam.x, this.cam.y, this.cam.z);
    if (glow) drawStageGlow(c, this, LT);
    this.drawAmbient(c);
    const fs = [this.active(0), this.active(1)].filter((f) => f.onField);
    // reflections
    if (!Quality.low && arenaOf(this.bgCh).reflect) {
      c.save(); c.beginPath(); c.rect(this.cam.x - W / 2 - 30, GROUND, W + 60, H - GROUND + 40); c.clip(); c.translate(0, GROUND * 2); c.scale(1, -1);
      fs.forEach((f) => renderFighter(c, f, { alpha: 0.2, noFlash: true }));
      c.restore();
    }
    // shadows
    fs.forEach((f) => this.drawShadow(c, f, LT));
    drawFX(c, 'back');
    drawFX(c, 'mid');
    if (glow) drawGlowUnder(c, this, LT);
    drawPowerups(c, this);
    const order = fs.slice().sort((p, q) => (p.state === 'action') - (q.state === 'action'));
    if (this.cine) {
      order.filter((f) => f !== this.cine.f).forEach((f) => this.drawFighterFull(c, f));
      const k = clamp(this.cine.t / 0.15, 0, 1) * clamp((this.cine.dur - this.cine.t) / 0.15, 0, 1);
      c.fillStyle = `rgba(4,6,14,${0.62 * k})`; c.fillRect(this.cam.x - W / 2 - 50, -50, W + 100, H + 100);
      const f = this.cine.f, g = c.createRadialGradient(f.x, GROUND - f.y - 100, 10, f.x, GROUND - f.y - 100, 220);
      g.addColorStop(0, rgba(f.E.main, 0.45 * k)); g.addColorStop(1, rgba(f.E.main, 0)); c.fillStyle = g; c.fillRect(f.x - 240, GROUND - f.y - 340, 480, 480);
      if (glow) drawFighterGlow(c, f, this, LT);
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
    if (glow) drawGlowOver(c, this, LT);
    c.restore();
    if (this.flash > 0 && Feel.level) { c.fillStyle = rgba(this.flashColor || '#ffffff', Feel.flash(clamp(this.flash, 0, 0.35) * 1.6)); c.fillRect(0, 0, W, H); }
    if (this.hurtVig > 0) {
      const g = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 760); g.addColorStop(0, 'rgba(255,30,20,0)'); g.addColorStop(1, `rgba(255,30,20,${0.55 * this.hurtVig})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    drawCampaignOverlay(c, this);
    this.drawHUD(c);
    this.drawClock(c);
    if (this.phase !== 'end' && this.phase !== 'story') this.drawControls(c);
    if (this.ai.draw && !this.training) this.ai.draw(c, this.active(1));
    this.drawBanners(c);
    drawBoonRow(c, this);
    if (this.phase === 'story' && !this.paused) drawStoryCard(c, this);
    if (this.paused) this.drawPause(c);
    if (this.phase === 'end' && this.result.shown) this.drawResult(c);
  },
  drawAmbient(c) {
    stageAmbient(c, arenaOf(this.bgCh).amb, this.time, this.cam.x - W / 2);
  },
  drawHUD(c) {
    UI.reset();
    fbegin(c);
    for (let side = 0; side < 2; side++) {
      const T = this.teams[side], f = T.f[T.active], L = side === 0, X = (x) => (L ? x : 874 - x), dir = L ? 1 : -1, al = L ? 'left' : 'right';
      label(c, f.boss ? f.boss.name : dispName(f.def), X(95), 29, 18, { font: OJ, ls: f.boss ? 3 : 5, align: al, color: f.boss ? (f.boss.enraged ? '#ff5a3a' : '#ffd36b') : undefined });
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
      const tag = side === 0 ? Save.data.player : this.stage ? `${f.boss ? 'BOSS  ' : ''}Chapter ${this.stage.ch + 1}-${this.stage.lv + 1}` : `${this.ai.p.name} · AI`;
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
          if (!isTouch) label(c, kl(ri ? 'E' : 'Q'), rx + (ri ? 10 : -10), ry + 14, 9, { color: '#ffe36b', font: OJ });
        }
      });
    }
    // stage name + pause diamond
    label(c, STAGES[this.bgCh], 437, 34, 18, { font: OJ, ls: 3 });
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
      text(c, `DUMMY: ${DUMMY_MODES[this.dummy]}${isTouch ? '' : `  (${kl('T')})`}`, W / 2, 254, 20, '#ffffff', { lw: 3 });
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
    if (!isTouch) text(c, Pad.active ? `Stick  move, up jumps, down ducks   ${kl('F')}  guard` : 'A / D  move   W  jump   S  duck   F  guard', 14, by + R + 16, 16, 'rgba(255,255,255,0.75)', { lw: 3, align: 'left' });
    // attack
    const A = CTRL.atk, pressed = Touch.atkId !== null || Keys.down.KeyJ;
    c.globalAlpha = pressed ? 1 : this.ctrlAlpha(A);
    c.beginPath(); c.arc(A.x, A.y, A.r, 0, TAU); c.fillStyle = pressed ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.14)'; c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke();
    fistIcon(c, A.x, A.y + 2, A.r / 54);
    if (!isTouch) text(c, kl('J'), A.x + A.r * 0.75, A.y + A.r * 0.75, 22, '#ffe36b');
    // strong hand and kick
    for (const [b, on, icon, key] of [[CTRL.heavy, Keys.down.KeyH, hammerIcon, 'H'], [CTRL.kick, Touch.kickId !== null || Keys.down.KeyN, bootIcon, 'N']]) {
      c.globalAlpha = on ? 1 : this.ctrlAlpha(b);
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fillStyle = on ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.14)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke();
      icon(c, b.x, b.y, b.r / 40); if (!isTouch) text(c, kl(key), b.x + b.r * 0.75, b.y + b.r * 0.75, 20, '#ffe36b');
    }
    // skills
    const keys = ['K', 'L', 'U', 'I'].map(kl);
    for (let i = 0; i < 4; i++) {
      const s = CTRL.s[i], type = P.def.skills[i][0], cd = Math.max(0, P.cd[i]);
      c.globalAlpha = this.ctrlAlpha(s);
      this.skillButton(c, s.x, s.y, s.r, P.E, () => skillGlyph(c, type, s.x, s.y, s.r * 0.9), cd, P.cdMax[i], isTouch ? null : keys[i]);
    }
    // dash
    const D = CTRL.dash;
    c.globalAlpha = this.ctrlAlpha(D);
    this.skillButton(c, D.x, D.y, D.r, { light: '#fff6c4', main: '#ffcc33', dark: '#d07a00' }, () => stickIcon(c, D.x, D.y + 2, D.r / 40, 'run'), Math.max(0, P.dashCd), DODGE.cd, isTouch ? null : kl('SHIFT'));
    // guard (hold)
    const G = CTRL.guard, guarding = Touch.guardId !== null || P.state === 'guard';
    c.globalAlpha = guarding ? 1 : this.ctrlAlpha(G);
    this.skillButton(c, G.x, G.y, G.r, guarding ? { light: '#ffffff', main: '#cfe6ff', dark: '#5a7fae' } : { light: '#e8f1ff', main: '#8fb2dc', dark: '#34507a' }, () => shieldIcon(c, G.x, G.y, G.r * 0.62), 0, 1, isTouch ? null : kl('F'));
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
    if (!isTouch) text(c, kl('O'), U.x + U.r * 0.8, U.y + U.r * 0.85, 20, '#ffe36b');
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
    drawBossCards(c, this);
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
    if (!isTouch) label(c, Pad.active ? `${Pad.name(9)} to resume` : 'P / Esc to resume', 438, y0 + h + 12, 9, { weight: 500, color: 'rgba(255,255,255,0.6)' });
    fend(c);
  },
  drawHelp(c) {
    stonePanel(c, 157, 14, 560, 378);
    label(c, 'HELP', 437, 34, 20, { font: OJ, ls: 3 });
    creamBox(c, 172, 52, 530, 282);
    const t = (s, x, y, o = {}) => label(c, s, x, y, o.size || 10, Object.assign({ align: 'left', color: '#1a1208', shadow: false, weight: 600 }, o));
    t('CONTROLS', 186, 66, { size: 12, weight: 700 });
    const J = isTouch ? 'fist' : kl('J'), H_ = isTouch ? 'hammer' : kl('H'), N = isTouch ? 'boot' : kl('N'), D = isTouch ? 'runner' : kl('Shift'), down = isTouch || Pad.active ? 'down' : 'S';
    const rows = [['Move', isTouch || Pad.active ? 'left stick' : 'A / D'], ['Jump', isTouch ? 'push stick up' : Pad.active ? `${kl('W')} or stick up` : 'W'], ['Hands', `${J} (hold to combo)`], ['Strong', `${H_} (slow, heavy hits)`], ['Kick', N],
      ['Dodge', `${D}, plus a direction`], ['Guard', isTouch ? 'shield (stops high hits)' : `${kl('F')} (stops high hits)`], ['Duck', `${down} (stops low hits)`],
      ['Skills', isTouch ? 'four small buttons' : Pad.active ? `hold ${Pad.name(7)}, then ${[2, 3, 0, 1].map((b) => Pad.name(b)).join(' ')}` : 'K  L  U  I'], ['Ultimate', `${isTouch ? 'star' : kl('O')} (100 energy)`], ['Tag in', isTouch ? 'tap a small portrait' : Pad.active ? `${Pad.name(7)} + d-pad up / down` : 'Q / E']];
    rows.forEach(([a, b], k) => { t(a, 186, 84 + k * 14); t(b, 240, 84 + k * 14, { weight: 500 }); });
    const P = this.active(0), wp = WEAPONS[P.L.weapon];
    t(`${dispName(P.def)}`, 186, 246, { size: 12, weight: 700 });
    P.def.skills.forEach((s, k) => t(`${s[1]}  ·  ${SKILLS[s[0]].cd}s`, 186, 262 + k * 13.5, { weight: 500 }));
    t(wp ? `Weapon: ${P.L.weapon}, ${wp.says}` : 'Weapon: bare hands', 186, 318, { weight: 600 });
    t('MOVES', 414, 66, { size: 12, weight: 700 });
    const fwd = 'toward', back = 'away', M = [['Uppercut (launches)', `${down} + ${H_}`], ['Hammer Down (overhead)', H_], ['Palm Strike (shoves)', `${fwd} + ${H_}`], ['Spinning Backhand', `${back} + ${H_}`], ['Low, middle, high kick', `${N} ${N} ${N}`], ['Push Kick', `${fwd} + ${N}`], ['Spinning Heel', `${back} + ${N}`], ['Leg Sweep', `${down} + ${N}`], ['Flying Kick', `in the air: ${N}`],
      ['Triple hit', `${J} ${J} ${J}`], ['Lunge / Rising Slash', `${J} ${J}, ${fwd} / ${back} + ${J}`], ['Meteor Drop', `in the air: ${J} ${J} ${J}, or ${H_}`], ['Dash: slash, knee, slide', `${fwd} + ${D}, then ${J} / ${H_} / ${N}`], ['Flip back, roll under', `${back} / ${down} + ${D}`], ['Chase a launch', isTouch ? 'stick up after the launcher' : `${kl('W')} after the launcher`], ['Parry', 'guard just before a hit']];
    M.forEach(([a, b], k) => { t(a, 414, 84 + k * 15.6, { size: 9.5 }); t(b, 548, 84 + k * 15.6, { size: 9.5, weight: 500, color: '#6a4a2a' }); });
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
    text(c, `${r.timeout ? 'TIME OUT' : 'TIME'} ${m}:${String(s).padStart(2, '0')}     BEST COMBO ${r.combo}     ${r.win || r.draw || this.training ? `WINS ${Save.data.wins}` : `+${r.coins} COINS`}`, W / 2, 282, 28, '#ffffff');
    if (!drawCloseBar(c, this)) text(c, `+${r.coins} COINS${r.gems ? `    +${r.gems} GEMS` : ''}`, W / 2, 326, 26, '#ffd23a');
    if (this.campN >= 0) text(c, campaignResultLine(this), W / 2, 238, 24, '#ffe9b0');
    if (this.ai.record && !this.training) text(c, this.ai.record, W / 2, 238, 24, '#ffe9b0');
    const st = this.stage;
    if (st) {
      const next = r.win ? (st.lv < LEVELS - 1 ? { ch: st.ch, lv: st.lv + 1 } : st.ch < CHAPTERS - 1 ? { ch: st.ch + 1, lv: 0 } : null) : null;
      this.overlayButton(c, W / 2 - 340, 372, 310, 74, next ? 'NEXT' : 'RETRY', () => { Sound.play('ui'); if (next) Game.toBattle(next); else this.init(this.order, this.diff, st); }, true);
      this.overlayButton(c, W / 2 + 30, 372, 310, 74, 'ROADMAP', () => { Sound.play('ui'); Game.go('roadmap', next ? next.ch : st.ch); }, false);
    } else {
      this.overlayButton(c, W / 2 - 340, 372, 310, 74, 'REMATCH', () => { Sound.play('ui'); this.rematch = this.ai.p.id; this.init(this.order, this.diff); }, true);
      this.overlayButton(c, W / 2 + 30, 372, 310, 74, 'LOBBY', () => { Sound.play('ui'); Game.toLobby(); }, false);
    }
    c.globalAlpha = 1;
  },
};
