// Inkblade: Fighter state machine, guard, and the AI opponent.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== fighter
function blankInput() { return { mx: 0, jump: false, atk: false, heavy: false, kick: false, guard: false, crouch: false, skill: [false, false, false, false], dash: false, ult: false, swap: -1 }; }
// Guard tuning: chip damage taken through a block, guard-meter cost per point of damage, parry window.
const HURT_HW = 44, DUCK_H = 128; // DUCK_H: how tall a ducking fighter is. High kicks and backhands pass over.
// Attack shouts: which line each move uses and how often (light jabs rarely, finishers usually).
const VOICE_ATK = { atk1: ['light', 0.12], atk2: ['light', 0.18], air: ['light', 0.12], air2: ['light', 0.2], atk3: ['attack', 0.6], thrust: ['attack', 0.6], launch: ['attack', 0.65], slam: ['attack', 0.7], dashAtk: ['attack', 0.5],
  duckJab: ['light', 0.12], kickLow: ['light', 0.15], kickMid: ['light', 0.2], kickHigh: ['attack', 0.55], kickPush: ['attack', 0.5], kickSpin: ['attack', 0.7], sweep: ['light', 0.4], airKick: ['light', 0.4],
  smash: ['attack', 0.7], palm: ['attack', 0.45], backfist: ['attack', 0.6], uppercut: ['attack', 0.75], knee: ['attack', 0.55], slide: ['light', 0.4] };
const DODGE = { cd: 0.7, energy: 8 }; // seconds between dodges, energy for slipping a hit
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
    this.pow = 1; this.breath = 1; this.low = false; this.duck = 0; this.lifts = 0;
  }
  // Body box that attacks hit. Half-width 44 covers the shoulders and the guard arm, so blades land on the body at reach.
  hurtbox() { const lying = this.state === 'down' || this.state === 'ko', s = this.size || 1, hw = (lying ? 70 : HURT_HW) * s; return { x0: this.x - hw, x1: this.x + hw, y0: this.y, y1: this.y + (lying ? 50 : this.ducking() ? DUCK_H : 215) * s }; }
  ducking() { if (this.state === 'guard') return this.low; const a = this.state === 'action' && this.action; return !!a && a.t < (ACTIONS[a.kind].duck || 0); }
  start(kind, extra) {
    if (VOICE_ATK[kind]) Voice.say(this, VOICE_ATK[kind][0], VOICE_ATK[kind][1]);
    if (this.team === 0) Buf.clear(); this.action = Object.assign({ kind, t: 0, done: [], flags: {} }, extra || {}); this.state = 'action'; this.t = 0; this.trail.length = 0; }
  startSkill(i, B) {
    if (bossTell(this, i)) return; // bosses show the skill first (boons.js)
    const type = this.def.skills[i][0];
    this.cd[i] = this.cdMax[i]; this.start(type, { hover: this.y > 0 && (type === 'burst' || type === 'wave' || type === 'rain') });
    Sound.play('skill'); Voice.say(this, 'skill', 0.8);
    FX.add({ type: 'text', x: this.x, y: GROUND - this.y - 258, text: this.def.skills[i][1], size: 24, color: this.E.light, life: 0.9 });
    emit(this.el, this.x, GROUND - this.y - 100, 10, 260);
    if (type === 'burst') { this.vx = 0; }
  }
  startUlt(B) {
    this.energy = 0; this.inv = 2.3; this.start('ult', { hover: this.y > 0 });
    if (this.team === 0) Daily.bump('ult');
    B.cine = { f: this, t: 0, dur: 0.85 }; B.ultBanner = { text: this.def.ult, t: 0, team: this.team, f: this };
    Sound.play('ult'); Voice.say(this, 'ult');
  }
  tryCommands(inp, B) {
    if (inp.ult && this.energy >= 100) { this.startUlt(B); return true; }
    for (let i = 0; i < 4; i++) if (inp.skill[i] && this.cd[i] <= 0) { this.startSkill(i, B); return true; }
    if (inp.dash && this.dashCd <= 0) {
      // on the ground the dodge button reads the stick: toward dashes through, away flips back, down rolls under, still leans out
      const away = Math.abs(inp.mx) > 0.2 && Math.sign(inp.mx) !== this.facing, still = Math.abs(inp.mx) <= 0.2;
      if (this.y <= 0 && (inp.crouch || away || still)) {
        const kind = inp.crouch ? 'roll' : away ? 'flip' : 'dodge';
        this.start(kind, { dir: still ? this.facing : Math.sign(inp.mx) }); this.dashCd = this.team === 0 && Boons.has(B, 'cheetah') ? 0.5 : DODGE.cd; this.stepT = 1.2;
        this.inv = kind === 'dodge' ? 0.3 : 0.27; Sound.play('dash'); if (kind !== 'dodge') dust(this.x, 5);
        return true;
      }
      const dir = Math.abs(inp.mx) > 0.2 ? Math.sign(inp.mx) : this.facing;
      this.start('dash', { dir }); this.dashCd = this.team === 0 && Boons.has(B, 'cheetah') ? 0.55 : 0.85; this.stepT = 1.2; this.inv = 0.2; Sound.play('dash'); if (this.y <= 0) dust(this.x, 5);
      return true;
    }
    const btn = inp.heavy ? 'heavy' : inp.kick ? 'kick' : inp.atk ? 'atk' : null;
    if (btn) {
      if (this.y > 0) { if (this.airAtk < 1) { this.airAtk++; this.strike({ heavy: 'slam', kick: 'airKick', atk: 'air' }[btn], 1); return true; } }
      else { this.strike(this.pickMove(btn, inp, 1), 1); return true; }
    }
    return false;
  }
  // Which ground move a button gives. The stick picks it, Mortal Kombat style: down + strong hand is the uppercut,
  // down + kick the sweep. `n` is the place in the string: the third hit is always an ender.
  pickMove(btn, inp, n) {
    const rel = Math.abs(inp.mx) > 0.3 ? Math.sign(inp.mx) * this.facing : 0;
    if (inp.crouch) return btn === 'heavy' ? 'uppercut' : btn === 'kick' ? 'sweep' : n > 2 ? 'uppercut' : 'duckJab';
    if (btn === 'heavy') return rel > 0 ? 'palm' : rel < 0 ? (n > 1 ? 'uppercut' : 'backfist') : 'smash';
    if (btn === 'kick') return n > 1 ? (rel > 0 ? 'kickPush' : rel < 0 ? 'kickSpin' : n > 2 ? 'kickHigh' : 'kickMid') : rel > 0 ? 'kickPush' : rel < 0 ? 'kickSpin' : 'kickLow';
    // light hand: atk1 > atk2 > neutral atk3, toward lunge, away launcher
    return n === 1 ? 'atk1' : n === 2 ? 'atk2' : rel > 0 ? 'thrust' : rel < 0 ? 'launch' : 'atk3';
  }
  strike(kind, n) { this.start(kind, { n }); if (ACTIONS[kind].swing) Sound.play(ACTIONS[kind].swing); }
  update(dt, inp, opp, B) {
    bossTellTick(this, dt, B);
    this.anim += dt; this.t += dt;
    for (let i = 0; i < 4; i++) if (this.cd[i] > 0) this.cd[i] -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.inv > 0) this.inv -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.fade < 1) this.fade = Math.min(1, this.fade + dt * 3);
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 7);
    this.guardIdle += dt;
    this.duck = approach(this.duck, this.ducking() ? 1 : 0, dt * 11);
    if (this.state !== 'guard' && this.guardIdle > GUARD.regenDelay && this.guard < 100) this.guard = Math.min(100, this.guard + GUARD.regen * dt);
    if (this.state === 'idle' || this.state === 'walk') this.comboHits = this.lifts = 0;
    this.passThrough = false;
    const sp = 300 * (this.def.speed || 1) * puSpeed(this) * campSpeed(this);
    const faceOpp = () => { if (opp && opp.onField && opp.state !== 'ko') { const d = opp.x - this.x; if (Math.abs(d) > 4) this.facing = d > 0 ? 1 : -1; } };
    switch (this.state) {
      case 'enter': this.vx = 0; faceOpp(); if (this.t > 0.45) this.state = 'idle'; break;
      case 'idle': case 'walk': {
        faceOpp();
        if ((inp.guard || inp.crouch) && this.y <= 0) { this.state = 'guard'; this.low = !!inp.crouch; this.guardT = 0; this.bstun = 0; this.vx = 0; break; }
        if (this.tryCommands(inp, B)) break;
        if (inp.jump) { if (this.team === 0) Buf.clear(); this.vy = 880; this.state = 'air'; this.airAtk = 0; Sound.play('jump'); Voice.say(this, 'jump', 0.2); dust(this.x, 4); break; }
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
        if (!inp.guard && !inp.crouch) { this.state = 'idle'; break; }
        this.low = !!inp.crouch;
        if (inp.atk || inp.heavy || inp.kick || inp.dash || inp.ult || inp.skill.some(Boolean)) this.tryCommands(inp, B);
        break;
      case 'tell': faceOpp(); break;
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
        else if (this.state === 'launched') { this.state = 'down'; this.t = 0; this.vx *= 0.3; dust(this.x, 10); Sound.play('land'); Voice.say(this, 'knockdown', 0.85); if (B) B.shake = Math.max(B.shake, 6); }
        else if (this.state === 'ko') { dust(this.x, 12); Sound.play('land'); if (B) B.shake = Math.max(B.shake, 8); }
        else if (this.state === 'action' && ['air', 'air2', 'airKick', 'knee'].includes(this.action.kind)) { this.action = null; this.state = 'idle'; dust(this.x, 3); }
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
    if (hasPuppet(this.def)) proxy._pp = puppetPose(this);
    const pose = fighterPose(this), sk = skel(this.x, GROUND, this.y, pose, this.facing, 1);
    FX.add({ type: 'ghost', f: proxy, sk, pose, x: 0, y: 0, life: 0.25, layer: 'mid' });
  }
  updateAction(dt, inp, opp, B) {
    const a = this.action, A = ACTIONS[a.kind], f = this.facing;
    a.t += dt;
    if (this.y <= 0) this.vx = approach(this.vx, 0, 2200 * dt);
    const chain = !!A.cancel;
    // the next hit of a string can come from any button; a fresh kick or strong-hand press beats a held light attack
    if (chain && a.t > 0.07) { if (inp.heavy) a.queue = 'heavy'; else if (inp.kick) a.queue = 'kick'; else if (inp.atk && !a.queue) a.queue = 'atk'; }
    // cancel normals (including combo enders) into skills / ultimate
    if (A.hits && this.y <= 0 && !SKILLS[a.kind] && a.kind !== 'ult' && a.kind !== 'slam' && a.t > 0.15) {
      if (inp.ult && this.energy >= 100) { this.startUlt(B); return; }
      for (let i = 0; i < 4; i++) if (inp.skill[i] && this.cd[i] <= 0) { this.startSkill(i, B); return; }
    }
    // jump-cancel a landed launcher to chase the opponent into the air
    if (['launch', 'uppercut', 'knee'].includes(a.kind) && a.landed && inp.jump && a.t > 0.12) {
      if (this.team === 0) Buf.clear();
      this.action = null; this.state = 'air'; this.vy = 1060; this.vx = f * 160; this.airAtk = 0;
      Sound.play('jump'); dust(this.x, 6);
      FX.add({ type: 'ring', x: this.x, y: GROUND - 6, life: 0.35, size: 10, r1: 80, w: 6, flat: 0.3, color: this.E.light, layer: 'back' });
      this.ghost(0, dt);
      return;
    }
    // dash into attack
    if (a.kind === 'dash' && a.t > 0.05 && this.y <= 0 && (inp.atk || inp.heavy || inp.kick)) {
      this.strike(inp.heavy ? 'knee' : inp.kick ? 'slide' : 'dashAtk', 3); this.vx = f * 760; return;
    }
    switch (a.kind) {
      case 'atk1': case 'atk2': case 'atk3': if (a.t < 0.12 && this.y <= 0) this.vx = f * (a.kind === 'atk3' ? 220 : 160); break;
      case 'thrust': if (a.t > 0.12 && a.t < 0.32) { this.vx = f * 640; this.ghost(0.04, dt); } break;
      case 'launch': if (a.t < 0.1) this.vx = f * 90; break;
      case 'kickLow': case 'kickMid': if (a.t < 0.12) this.vx = f * 170; break;
      case 'kickHigh': case 'smash': if (a.t < 0.18) this.vx = f * 200; break;
      case 'kickPush': case 'palm': if (a.t < 0.15) this.vx = f * 260; break;
      case 'kickSpin': case 'backfist': if (a.t < 0.2) this.vx = f * 230; break;
      case 'sweep': if (a.t < 0.12) this.vx = f * 120; break;
      case 'uppercut': if (a.t < 0.12) this.vx = f * 140; break;
      case 'airKick': if (!a.flags.k && a.t > 0.06) { a.flags.k = 1; this.vx = f * 520; this.vy = Math.min(this.vy, 60); } if (a.t < 0.3) this.ghost(0.05, dt); break;
      case 'knee': if (!a.flags.k) { a.flags.k = 1; this.vy = 430; this.vx = f * 420; } this.ghost(0.05, dt); break;
      case 'slide': if (a.t < 0.3) { this.vx = f * 640; this.ghost(0.05, dt); } break;
      case 'dodge': this.vx = a.t < 0.1 ? -f * 120 : 0; if (a.t < 0.28) this.ghost(0.07, dt); break;
      case 'flip': this.vx = a.dir * (a.t < 0.28 ? 780 : 200); this.ghost(0.05, dt); break;
      case 'roll': this.vx = a.dir * (a.t < 0.3 ? 820 : 160); this.passThrough = a.t < 0.3; this.ghost(0.05, dt); break;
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
    const hits = moveHits(this, a.kind); // the weapon changes what its moves do (WEAPONS in data.js)
    if (hits) for (let i = 0; i < hits.length; i++) if (!a.done[i] && a.t >= hits[i].t) { a.done[i] = true; B.attackBox(this, hits[i]); }
    if (!this.action || this.action !== a) return;
    if (a.t >= A.dur || (a.queue && A.cancel && a.t >= A.cancel)) {
      // the direction held as the chain continues picks the ender: toward = lunge, away = launcher
      const n = (a.n || 1) + 1, q = a.queue;
      if (q && A.cancel && this.y > 0) this.strike(q === 'heavy' || n > 2 ? 'slam' : q === 'kick' ? 'airKick' : 'air2', n);
      else if (q && A.cancel && n <= 3) this.strike(this.pickMove(q, inp, n), n);
      else { this.action = null; this.state = this.y > 0 ? 'air' : 'idle'; }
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
  // One kick, strong hand or duck attack instead of the usual light chain. False means: use the light chain.
  mix(inp, f, o, dir) {
    const r = Math.random(), sees = Math.random() < 0.35 + this.diff * 0.2;
    if (f.y > 0) { if (r < 0.3) inp.kick = true; else if (r < 0.42) inp.heavy = true; return r < 0.42; }
    if (sees && o.y > 40) { inp.crouch = inp.heavy = true; return true; } // they are in the air: uppercut
    if (sees && o.state === 'guard') { // open the guard: low against a stander, overhead against a ducker
      if (o.low) { inp.heavy = true; inp.mx = 0; } else { inp.kick = true; inp.crouch = r < 0.4; inp.mx = 0; }
      return true;
    }
    if (r > 0.34 + this.diff * 0.09) return false;
    const k = Math.random(), m = Math.random();
    if (k < 0.55) { inp.kick = true; inp.crouch = m < 0.2; inp.mx = m < 0.5 ? 0 : m < 0.78 ? dir : -dir; } // low, sweep, push, spin
    else { inp.heavy = true; inp.crouch = m < 0.4; inp.mx = m < 0.55 ? 0 : m < 0.8 ? dir : -dir; } // uppercut, smash, palm, backhand
    return true;
  }
  // While guarding: duck or stand? Judged once per attack, right more often on harder levels.
  duckFor(o) {
    const a = o.action;
    if (a && a !== this.duckSeen) {
      this.duckSeen = a; const H = ACTIONS[a.kind].hits, g = H && H[0].hgt, right = Math.random() < [0.4, 0.6, 0.8][this.diff];
      this.duckLow = g === 'low' ? right : g === 'over' ? !right : Math.random() < 0.2;
    }
    return !!this.duckLow;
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
      if (['launch', 'uppercut', 'knee'].includes(a.kind) && a.landed && a.aiJc === undefined) a.aiJc = Math.random() < [0.25, 0.6, 0.9][this.diff];
      if (['kickLow', 'kickMid', 'duckJab'].includes(a.kind) && a.landed && a.aiGo === undefined) a.aiGo = Math.random() < [0.35, 0.6, 0.85][this.diff];
      if (a.aiGo) { if (a.kind === 'duckJab') inp.crouch = inp.heavy = true; else inp.kick = true; }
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
    if (o.state === 'action' && dist < 170 && Math.random() < 0.1 * (this.diff + 1)) { inp.dash = true; inp.mx = Math.random() < 0.4 ? 0 : -dir; this.mx = 0; return inp; }
    if (this.style && this.styleMove(inp, f, o, dist, dir, idx)) return inp;
    if (dist < 150) {
      this.mx = 0;
      if (o.state === 'guard' && r < 0.45) { // pressure a guard with multi-hit skills to break it
        let i = idx('burst'); if (i < 0) i = idx('rush');
        if (i >= 0) { inp.skill[i] = true; return inp; }
      }
      const q = Math.random();
      if (q < this.aggr * 0.72 && this.mix(inp, f, o, dir)) return inp;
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
  // Story enemies' fighting styles (campaign.js STYLES). Returns true when the style made this decision.
  styleMove(inp, f, o, dist, dir, idx) {
    const r = Math.random(), free = f.state === 'idle' || f.state === 'walk';
    switch (this.style) {
      case 'sniper': // keep a gap and shoot
        if (dist < 240 && free && r < 0.55) { this.mx = -dir; inp.mx = -dir; if (r < 0.2) { inp.dash = true; } return true; }
        if (dist >= 240) { const w = idx('wave'), rn = idx('rain'); if (r < 0.6 && (w >= 0 || rn >= 0)) { inp.skill[w >= 0 ? w : rn] = true; return true; } if (dist > 520) { this.mx = dir; inp.mx = dir; return true; } this.mx = 0; inp.mx = 0; return true; }
        return false;
      case 'rusher': // close the gap fast
        if (dist > 200 && free && r < 0.5) { inp.dash = true; inp.mx = dir; this.mx = dir; return true; }
        return false;
      case 'trickster': // jumps and dashes through
        if (free && r < 0.18) { inp.jump = true; inp.mx = dir; this.mx = dir; return true; }
        if (free && dist < 300 && r < 0.32) { inp.dash = true; inp.mx = r < 0.25 ? dir : -dir; this.mx = 0; return true; }
        return false;
      case 'turtle': // waits at mid range, then answers with heavy skills
        if (dist < 150 && free && r < 0.25) { const b = idx('burst'); if (b >= 0) { inp.skill[b] = true; return true; } }
        if (dist > 150 && dist < 360 && r < 0.3) { this.mx = 0; inp.mx = 0; return true; }
        return false;
      case 'brute': // walks in and swings big
        if (dist < 170 && free && r < 0.35) { let i = idx('burst'); if (i < 0) i = idx('rise'); if (i >= 0) { inp.skill[i] = true; return true; } }
        if (dist >= 170 && r < 0.5) { this.mx = dir; inp.mx = dir; return true; }
        return false;
      default: return false;
    }
  }
}
