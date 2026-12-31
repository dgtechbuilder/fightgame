// Inkblade: AI players. Named rivals who fight you in Quick battle and in Training (dummy on FIGHT).
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
//
// RivalAI presses the same buttons a player has (see blankInput). What makes it read as a person:
//  - it sees you late: decisions use where you were a fifth of a second ago, not where you are
//  - it cannot react to a fast swing, so it guesses, from what YOU usually do in that situation
//  - it learns during the set and keeps what it learned (Save), so the same trick stops working
//  - it spaces, baits, punishes whiffs, confirms hits into combos, drops some of them, and gets rattled or confident
'use strict';
const RIVALS = [
  // read: how fast it learns. exec: how rarely it drops a combo. space: distance it likes. heat: how aggressive it is
  { id: 'baraka', name: 'babaBaraka', tier: 0, read: 0.3, exec: 0.35, space: 190, heat: 0.5, guard: 0.25, jump: 0.2, zone: 0.25, chat: 0.9 },
  { id: 'ochi', name: 'ochi_ng', tier: 0, read: 0.4, exec: 0.45, space: 260, heat: 0.4, guard: 0.35, jump: 0.12, zone: 0.5, chat: 0.6 },
  { id: 'wambo', name: 'WamboRush', tier: 1, read: 0.5, exec: 0.65, space: 130, heat: 0.95, guard: 0.25, jump: 0.15, zone: 0.12, chat: 0.8 },
  { id: 'tendai', name: 'tendai_tricks', tier: 1, read: 0.6, exec: 0.7, space: 230, heat: 0.6, guard: 0.4, jump: 0.4, zone: 0.3, chat: 1 },
  { id: 'zuri', name: 'zuri.plays', tier: 1, read: 0.75, exec: 0.75, space: 280, heat: 0.45, guard: 0.65, jump: 0.08, zone: 0.45, chat: 0.4 },
  { id: 'kofi', name: 'KofiClutch', tier: 2, read: 0.8, exec: 0.88, space: 220, heat: 0.65, guard: 0.6, jump: 0.14, zone: 0.35, chat: 0.6 },
  { id: 'naledi', name: 'nal3di', tier: 2, read: 1, exec: 0.96, space: 200, heat: 0.75, guard: 0.7, jump: 0.1, zone: 0.25, chat: 0.15 },
];
const RIVAL_LINES = {
  hello: ['gl hf', 'ready when you are', 'first to blink loses'], again: ['you again! good', 'I practised', 'ok, new plan this time'],
  combo: ['too easy', 'free combo', 'count it'], hurt: ['ok ok ok', 'that was clean', 'eish'], read: ['saw that coming', 'you always do that', 'nope'],
  clutch: ['not yet', 'I can still win this', 'focus'], ko: ['one down', 'next'], lost: ['good one', 'my other fighter will handle it'],
  win: ['gg', 'gg, run it back?', 'gg wp'], lose: ['gg wp', 'ok you got me. again?', 'I want a rematch'],
};
// What the rival remembers about the player, 0 to 1, kept between fights.
const HABIT0 = { swing: 0.5, jump: 0.2, zone: 0.25, guard: 0.25, wake: 0.45, dash: 0.25 };

class RivalAI extends AI {
  constructor(diff, keep) {
    super(diff);
    if (!Save.data.rival) Save.data.rival = { habit: Object.assign({}, HABIT0), rec: {}, last: '' };
    this.mem = Save.data.rival; this.h = Object.assign({}, HABIT0, this.mem.habit);
    const pool = RIVALS.filter((r) => r.tier === diff && r.id !== this.mem.last);
    this.p = RIVALS.find((r) => r.id === keep) || pick(pool); this.mem.last = this.p.id;
    this.rec = this.mem.rec[this.p.id] || [0, 0]; // [you won, they won]
    this.lag = [0.36, 0.25, 0.17][diff]; this.past = []; this.clk = 0;
    this.plan = null; this.planT = 0; this.busy = 0; this.conf = 0; this.guardFor = 0; this.seen = null; this.acts = new Set();
    this.talkT = 2; this.bubble = null; this.said = false; this.oSwing = 0; this.wasDown = false; this.near = 0;
  }
  say(key, force) {
    if (!force && (this.talkT > 0 || Math.random() > this.p.chat * 0.7)) return;
    this.talkT = rand(6, 11); this.bubble = { text: pick(RIVAL_LINES[key]), t: 2 };
  }
  tick(dt, B) { // runs every frame, also outside play, for the speech bubble
    this.talkT -= dt;
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    if (!this.said && B.phase === 'banner') { this.said = true; this.say(this.rec[0] + this.rec[1] ? 'again' : 'hello', true); }
    if (B.phase === 'end' && !this.ended) {
      this.ended = true; this.say(B.result.win ? 'lose' : 'win', true);
      if (!B.training && !B.result.draw) { this.rec[B.result.win ? 0 : 1]++; this.mem.rec[this.p.id] = this.rec; }
      this.mem.habit = this.h; Save.store();
    }
  }
  learn(k, v) { const r = 0.06 + 0.14 * this.p.read; this.h[k] += (v - this.h[k]) * r; }
  // Watch the player: every new action updates the habit for that situation.
  watch(dt, f, o, dist) {
    this.near = dist < 210 && f.state !== 'hurt' ? this.near + dt : 0;
    if (o.action && o.action !== this.seen) {
      this.seen = o.action; const k = o.action.kind, sk = k in SKILLS;
      if (['atk2', 'atk3', 'thrust', 'launch', 'air2', 'slam'].includes(k) || (o.action.n || 1) > 1) return; // the rest of a string says nothing new
      const swing = !!ACTIONS[k].hits && !['wave', 'rain', 'ult'].includes(k);
      if (dist < 230) this.learn('swing', swing ? 1 : 0);
      if (dist > 280) { this.learn('zone', k === 'wave' || k === 'rain' ? 1 : 0); this.learn('dash', k === 'dash' || k === 'rush' ? 1 : 0); }
      if (this.wakeT > 0 && (swing || sk)) { this.learn('wake', 1); this.wakeT = 0; }
      if (o.y > 0 && (k === 'air' || k === 'airKick')) this.learn('jump', 1);
    } else if (this.near > 0.8) { this.near = 0; this.learn('guard', o.state === 'guard' ? 1 : 0); if (o.y <= 0) this.learn('jump', 0); }
    if (o.state === 'down') this.wasDown = true;
    else if (this.wasDown) { this.wasDown = false; this.wakeT = 0.6; }
    if (this.wakeT > 0) { this.wakeT -= dt; if (this.wakeT <= 0) this.learn('wake', 0); }
  }
  // The player as this rival sees them: a moment ago.
  view(dt, o) {
    this.clk += dt;
    this.past.push({ t: this.clk, x: o.x, y: o.y, vx: o.vx, vy: o.vy, state: o.state, low: o.low, act: o.action, at: o.action ? o.action.t : 0, hit: o.action && o.action.landed, inv: o.inv });
    while (this.past.length > 2 && this.past[1].t <= this.clk - this.lag) this.past.shift();
    return this.past[0];
  }
  think(dt, f, o, team, B) {
    const inp = blankInput();
    if (!f || !f.onField || !o || !o.onField) { this.past.length = 0; return inp; }
    if (this.foe !== o) { this.foe = o; this.past.length = 0; this.plan = null; }
    const v = this.view(dt, o), dx = v.x - f.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;
    this.watch(dt, f, o, Math.abs(o.x - f.x));
    // confidence swings with the health lead: ahead plays loose, behind plays tight, badly behind gambles
    this.conf = lerp(this.conf, clamp((f.hp / f.maxHp - o.hp / o.maxHp) * 1.4, -1, 1), dt * 0.8);
    if (f.state === 'hurt' || f.state === 'launched' || f.state === 'down') { this.gotHit = true; this.plan = null; this.hold = 0; if (f.comboHits >= 6) this.say('hurt'); }
    if (f.hp < f.maxHp * 0.2) this.say('clutch');
    if (f.state === 'ko' || o.state === 'ko') { if (o.state === 'ko') this.say('ko'); this.plan = null; return inp; }

    if (f.state === 'action' && f.action) return this.follow(inp, f, o, B); // mid-swing: confirm, route, cancel
    const idx = (k) => f.def.skills.findIndex((s, i) => s[0] === k && f.cd[i] <= 0);
    const free = f.state === 'idle' || f.state === 'walk' || f.state === 'guard';

    // 1. just recovered from being hit: the player usually keeps swinging, or usually blocks. Guess.
    if (this.gotHit && free) {
      this.gotHit = false;
      const r = Math.random();
      // getting up is briefly untouchable: a good player swings first and beats whoever is mashing on top of them
      if (f.inv > 0.15 && dist < 160 && Math.random() < 0.35 + this.diff * 0.2 + this.h.wake * 0.25 * this.p.read) { this.swing(inp); this.say('read'); return inp; }
      if (r < Math.max(this.h.swing, this.h.wake) * (0.45 + this.p.guard * 0.5) * (0.65 + this.diff * 0.25)) this.guardFor = rand(0.4, 0.8);
      else if (r < 0.55 + this.diff * 0.1 && f.dashCd <= 0) { this.set('back', 0.3); inp.dash = true; inp.mx = -dir; return inp; }
      else if (idx('burst') >= 0 && r < 0.85) { inp.skill[idx('burst')] = true; return inp; }
    }
    // 2. projectiles are slow enough to react to
    for (const p of B.proj) {
      if (p.team === f.team || p.t < this.lag) continue;
      const ahead = (f.x - p.x) * Math.sign(p.vx), eta = ahead / Math.abs(p.vx);
      if (ahead <= 0 || eta > 0.45 || p.judged) continue;
      p.judged = true;
      const r = Math.random();
      if (r > 0.45 + this.diff * 0.22) continue; // did not see it in time
      if (r < this.p.jump && dist > 260) inp.jump = true;
      else if (r < 0.35 && idx('wave') >= 0) inp.skill[idx('wave')] = true;
      else { this.guardFor = eta + 0.12; }
      if (inp.jump || inp.skill.some(Boolean)) return inp;
    }
    // 3. guard: held for a reason and for a time, not flickered
    if (this.guardFor > 0) {
      this.guardFor -= dt; inp.guard = true;
      if (f.state === 'guard' && f.bstun <= 0) {
        // parried: they are wide open for half a second
        if (o.state === 'hurt' && v.state === 'hurt') { this.guardFor = 0; inp.guard = false; if (dist < 150) this.swing(inp); else if (f.dashCd <= 0) { inp.dash = true; inp.mx = dir; this.set('dashin', 0.4); } this.say('read'); return inp; }
        if (this.blocked) { // just blocked one: tap again for a parry, roll out behind them, or keep holding
          this.blocked = false; const r = Math.random();
          if (r < this.p.exec * (0.1 + this.diff * 0.17)) { inp.guard = false; this.guardFor = Math.max(this.guardFor, 0.25); return inp; }
          if ((f.guard < 40 || r > 0.8) && f.dashCd <= 0) { this.guardFor = 0; inp.guard = false; inp.dash = true; inp.mx = dir; return inp; }
          if (f.guard > 45 && v.state === 'action') this.guardFor = Math.max(this.guardFor, 0.25);
        }
      } else if (f.bstun > 0) this.blocked = true;
      const over = v.act && ACTIONS[v.act.kind].hits && v.at > ACTIONS[v.act.kind].dur * 0.75;
      if (f.bstun <= 0 && (this.guardFor <= 0 || over)) { // their string is over: my turn
        this.guardFor = 0; inp.guard = false;
        if (dist < 150 && Math.random() < 0.45 + this.diff * 0.2) { this.swing(inp); this.say('read'); }
      }
      return inp;
    }
    // 4. punish: they whiffed something big and I noticed
    if (free && v.act && v.act !== this.punished && ACTIONS[v.act.kind].hits && !v.hit && v.state === 'action') {
      const A = ACTIONS[v.act.kind], last = A.hits[A.hits.length - 1].t;
      if (v.at > last && A.dur - v.at > 0.05) {
        this.punished = v.act;
        if (Math.random() < 0.3 + this.diff * 0.28) {
          if (dist < 140) this.swing(inp);
          else if (dist < 330 && idx('rush') >= 0) inp.skill[idx('rush')] = true;
          else if (dist < 340 && f.dashCd <= 0) { inp.dash = true; inp.mx = dir; this.set('dashin', 0.4); }
          return inp;
        }
      }
    }
    // 5. anti-air: a jump is slow too
    if (free && v.y > 60 && v.vy < 250 && dist < 190 && v !== this.aired && !this.airT) {
      this.airT = 0.7;
      if (Math.random() < 0.25 + this.diff * 0.22 + this.h.jump * 0.3 * this.p.read) {
        if (dist < 135 && Math.random() < 0.6) { inp.crouch = inp.heavy = true; this.say('read'); return inp; } // the classic answer to a jump
        const i = idx('rise'); if (i >= 0) { inp.skill[i] = true; this.say('read'); return inp; }
        if (Math.random() < 0.5) { this.guardFor = 0.35; inp.guard = true; } else { inp.mx = -dir; inp.dash = f.dashCd <= 0; }
        return inp;
      }
    }
    this.airT = Math.max(0, (this.airT || 0) - dt);

    // 6. tag out when hurt, if a team mate is in better shape
    if (free && team.swapCd <= 0 && f.hp < f.maxHp * 0.3 && dist > 220 && Math.random() < dt * 1.6) {
      const res = B.reserves(1); let bi = -1, bh = f.hp * 1.5;
      res.forEach((i, k) => { if (team.f[i].hp > bh) { bh = team.f[i].hp; bi = k; } });
      if (bi >= 0) { inp.swap = bi; return inp; }
    }
    if (f.state === 'air') { inp.mx = this.plan && this.plan.k === 'back' ? -dir : dir * 0.8; if (dist < 150 && f.vy < 300 && !this.mix(inp, f, o, dir)) inp.atk = dist < 130; return inp; }

    // 7. footsies: pick an intention, hold it for a moment like a person does, then pick again
    this.planT -= dt;
    // somebody just stepped into range: that is the moment to decide, not when the last idea runs out
    const zone = dist < 165 ? 0 : dist < 420 ? 1 : 2;
    if (zone !== this.zone) { if (zone < this.zone && this.plan && !['swing', 'dashin', 'back'].includes(this.plan.k)) this.planT = Math.min(this.planT, 0.02); this.zone = zone; }
    if (!this.plan || this.planT <= 0) this.choose(f, o, v, dist, idx);
    this.act(inp, f, v, dist, dir, idx);
    return inp;
  }
  set(k, t) { this.plan = { k, t0: this.clk }; this.planT = t; }
  choose(f, o, v, dist, idx) {
    const P = this.p, h = this.h, R = P.read * (0.5 + this.diff * 0.25), ev = [];
    const heat = clamp(P.heat + this.conf * 0.15 + (this.conf < -0.55 ? 0.35 : 0) + (f.energy >= 100 ? 0.1 : 0), 0.15, 1);
    const add = (k, w, t) => { if (w > 0) ev.push([k, w, t]); };
    if (v.state === 'down' || v.inv > 0.2) { // they are getting up: meet a masher with a guard, a blocker with pressure
      add('bait', 0.5 + h.wake * R * 1.6, rand(0.35, 0.6)); add('near', 0.8 * heat, 0.4); add('back', 0.2, 0.3);
    } else if (dist < 165) {
      add('swing', 2.4 * heat * (1 - 0.45 * h.guard * R), 0.3);
      add('break', v.state === 'guard' ? 1 + h.guard * R * 2 : 0, 0.3);
      add('bait', P.guard * (0.4 + h.swing * R * 1.5) * (1.2 - heat * 0.5), rand(0.3, 0.55));
      add('back', 0.35 * (1.1 - heat) + h.swing * R * 0.15, rand(0.15, 0.3));
      add('rush', idx('burst') >= 0 || idx('rise') >= 0 ? 0.35 * heat : 0, 0.2);
      add('hop', P.jump * 0.7, 0.4);
    } else if (dist < 420) {
      add('near', heat * 1.1, rand(0.25, 0.55)); add('dashin', heat * 0.6 + h.guard * R * 0.2, 0.4);
      add('feint', 0.35 + h.swing * R * 0.8, rand(0.35, 0.6)); // step in, step out, make them miss
      add('shoot', idx('wave') >= 0 || idx('rain') >= 0 ? P.zone * (1.1 - h.jump * R * 0.7) : 0, 0.3);
      add('rush', idx('rush') >= 0 ? heat * 0.35 * (1 - h.guard * R * 0.6) : 0, 0.3);
      add('hop', P.jump * 0.8 + h.zone * R * 0.5, 0.5); add('wait', 0.25, rand(0.15, 0.4));
    } else {
      add('near', 1 + heat, rand(0.3, 0.7)); add('shoot', idx('wave') >= 0 || idx('rain') >= 0 ? P.zone * 1.3 : 0, 0.3);
      add('dashin', 0.4 + h.zone * R * 0.6, 0.35); add('wait', 0.25, rand(0.2, 0.5));
    }
    let r = Math.random() * ev.reduce((a, e) => a + e[1], 0);
    const e = ev.find((q) => (r -= q[1]) <= 0) || ev[ev.length - 1];
    this.set(e[0], e[2]);
  }
  act(inp, f, v, dist, dir, idx) {
    const k = this.plan.k, t = this.clk - this.plan.t0, skill = (n) => { const i = idx(n); if (i >= 0) inp.skill[i] = true; return i >= 0; };
    switch (k) {
      case 'near': inp.mx = dist > 105 ? dir : 0; if (dist < 125) this.planT = 0; break;
      case 'wait': break;
      case 'back': inp.mx = -dir; break;
      case 'feint': inp.mx = t < (this.planT + t) * 0.45 ? dir : -dir; break;
      case 'dashin':
        if (f.dashCd <= 0 && dist > 170) { inp.dash = true; inp.mx = dir; } else if (dist < 170) { this.swing(inp); this.planT = 0; } else inp.mx = dir;
        break;
      case 'hop': if (!this.plan.did) { this.plan.did = true; inp.jump = true; inp.mx = dir; } else inp.mx = dir; break;
      case 'shoot': if (!this.plan.did) { this.plan.did = true; if (!(dist > 300 && Math.random() < 0.35 && skill('rain'))) skill('wave') || skill('rain'); } break;
      case 'rush': if (!this.plan.did) { this.plan.did = true; if (dist < 165) skill('burst') || skill('rise') || this.swing(inp); else skill('rush'); } break;
      case 'break': if (dist < 150 && Math.random() < 0.55) { if (v.state === 'guard' && f.state !== 'guard') { if (v.low) inp.heavy = true; else { inp.kick = true; inp.crouch = Math.random() < 0.4; } } else this.swing(inp); } else if (!skill('burst') && !skill('rush')) this.swing(inp); this.planT = 0; break;
      case 'bait': this.guardFor = this.planT; inp.guard = true; this.planT = 0; break;
      case 'swing': if (dist > 150) { this.planT = 0; break; } if (!this.mix(inp, f, v, dir)) this.swing(inp); this.drop = Math.random() > this.p.exec; this.planT = 0; break;
    }
  }
  swing(inp) {
    inp.atk = true; this.route = Math.random() < 0.45 ? 'launch' : Math.random() < 0.5 ? 'atk3' : 'thrust'; this.drop = Math.random() > this.p.exec;
  }
  // While one of my own moves is out: did it land? Then continue. If not, stop, so I am not a sitting duck.
  follow(inp, f, o, B) {
    const a = f.action, hit = a.landed, blocked = o.state === 'guard', dir = f.facing;
    if (a.judge === undefined && a.t > 0.12) a.judge = Math.random() < 0.72 + this.diff * 0.12; // hit-confirming takes skill
    const go = hit && !blocked ? a.judge !== false : Math.random() < 0.02 * (3 - this.diff);
    const ready = (k) => { const i = f.def.skills.findIndex((s, n) => s[0] === k && f.cd[n] <= 0); return i; };
    switch (a.kind) {
      case 'dash': if (this.plan && this.plan.k === 'dashin' && a.t > 0.08 && Math.abs(o.x - f.x) < 230) { const r = Math.random(); if (r < 0.2) inp.kick = true; else if (r < 0.4) inp.heavy = true; else this.swing(inp); } break;
      case 'atk1': if (a.t > 0.1 && (go || (blocked && this.h.guard < 0.5 && a.judge))) inp.atk = true; break;
      case 'atk2': if (a.t > 0.1 && go) { inp.atk = true; inp.mx = this.route === 'launch' ? -dir : this.route === 'thrust' ? dir : 0; } break;
      case 'kickLow': case 'kickMid': if (a.t > 0.1 && go && !this.drop) { inp.kick = true; if (a.kind === 'kickMid' && this.route === 'thrust') inp.mx = dir; } break;
      case 'duckJab': if (a.t > 0.1 && go) inp.crouch = inp.heavy = true; break;
      case 'launch': case 'uppercut': case 'knee': if (hit && a.t > 0.14 && !this.drop) inp.jump = true; break;
      case 'air': case 'air2': if (a.t > 0.1 && (hit || Math.random() < 0.05) && !this.drop) inp.atk = true; inp.mx = Math.sign(o.x - f.x) * 0.6; break;
      case 'atk3': case 'thrust': case 'dashAtk':
        if (!hit || blocked || this.drop || a.t < 0.24) break;
        // spend the big meter on a confirmed hit, not on hope
        if (f.energy >= 100 && (o.hp < o.maxHp * 0.6 || this.conf < 0)) { inp.ult = true; this.say('combo'); break; }
        for (const k of a.kind === 'atk3' ? ['rise', 'rush', 'burst'] : ['rush', 'wave']) { const i = ready(k); if (i >= 0) { if (this.diff || Math.random() < 0.4) { inp.skill[i] = true; this.say('combo'); } break; } }
        this.drop = this.drop || Math.random() < 0.02;
        break;
    }
    return inp;
  }
  draw(c, f) { // name is in the HUD; this is only the speech bubble over the active fighter
    if (!this.bubble || !f || !f.onField) return;
    c.save(); c.globalAlpha = Math.min(1, this.bubble.t * 3); c.font = `600 19px ${FONT}`;
    const w = c.measureText(this.bubble.text).width + 26, x = clamp(f.x, w / 2 + 10, W - w / 2 - 10), y = Math.max(150, GROUND - f.y - 285 * (f.size || 1));
    rrect(c, x - w / 2, y - 18, w, 36, 14); c.fillStyle = '#fffdf4'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.bubble.text, x, y + 1); c.restore();
  }
  get record() { return this.rec[0] + this.rec[1] ? `You ${this.rec[0]} : ${this.rec[1]} ${this.p.name}` : ''; }
}
