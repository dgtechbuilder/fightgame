// Inkblade: Controllers and keyboard-only menus (needs pad.js).
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== button names
// Keyboard letter -> controller button, so every on-screen hint shows what the player is really holding.
const PAD_KEY = { J: 2, W: 0, S: 6, K: 3, L: 5, U: 7, I: 4, SHIFT: 1, Shift: 1, O: 11, T: 10 };
function kl(k) {
  if (!Pad.active) return k;
  if (k === 'Q') return '▲'; if (k === 'E') return '▼';
  return PAD_KEY[k] === undefined ? k : Pad.name(PAD_KEY[k]);
}
// ============================================================== menu cursor over the tap regions each screen registers
const PadUI = {
  on: false, x: 0, y: 0, key: '',
  inMenu() { return Game.scene !== 'battle' ? Game.scene !== 'loading' : Battle.paused || Battle.phase === 'end' || Battle.phase === 'story'; },
  // the regions on top: everything after the last full-screen blocker
  items() {
    let from = 0; const L = UI.list;
    L.forEach((r, i) => { if (!r.r && r.w >= W * 0.95 && r.h >= H * 0.95) from = i + 1; });
    return L.slice(from).map((r) => ({ r, x: r.r ? r.x : r.x + r.w / 2, y: r.r ? r.y : r.y + r.h / 2 }));
  },
  screen() { return [Game.scene, Lobby.modal || '', Battle.paused ? 'p' : '', Battle.help ? 'h' : '', Game.scene === 'battle' ? Battle.phase : ''].join('|'); },
  cur() {
    const it = this.items(); if (!it.length) return null;
    const key = this.screen();
    if (key !== this.key) {   // a new screen starts on its main button
      this.key = key;
      const at = Game.scene === 'lobby' && !Lobby.modal ? [787, 336] : Game.scene === 'battle' && Battle.paused && !Battle.help ? [437, Battle.stage ? 210 : 243] : Game.scene === 'battle' ? [0, 409 / K] : [437, 201];
      this.x = at[0] * K; this.y = at[1] * K + (Game.scene === 'battle' && !Battle.paused ? 0 : OY);
    }
    let best = it[0], bd = 1e9;
    for (const e of it) { const d = Math.hypot(e.x - this.x, e.y - this.y); if (d < bd) { bd = d; best = e; } }
    this.x = best.x; this.y = best.y; return best;
  },
  move(dir) {
    const was = this.on; this.on = true;
    const c = this.cur(); if (!c || !was) return;
    const v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
    let best = null, bs = 1e9;
    for (const e of this.items()) {
      const dx = e.x - c.x, dy = e.y - c.y, f = dx * v[0] + dy * v[1], s = Math.abs(dx * v[1]) + Math.abs(dy * v[0]);
      if (f < 6 || s > f * 2.5) continue;
      const k = f + s * 2; if (k < bs) { bs = k; best = e; }
    }
    if (best) { this.x = best.x; this.y = best.y; Sound.play('tick'); }
  },
  ok() {
    Sound.init();
    const form = document.querySelector('form'); if (form) { const box = form.querySelector('input'); if (box && Pad.active) Pad.type(box, () => { if (form.isConnected) form.requestSubmit(); }); else form.requestSubmit(); return; }
    const c = this.cur(); this.on = true;
    if (c) c.r.fn(); else if (UI.list.length) UI.list[UI.list.length - 1].fn();   // "tap anywhere" screens
  },
  back() {
    const form = document.querySelector('form'); if (form) { form.querySelector('button[type=button]').click(); return; }
    if (Game.scene === 'lobby') Lobby.modal = null;
    else if (['shop', 'heroes', 'roadmap'].includes(Game.scene)) { Sound.play('ui'); Game.go('lobby'); }
    else if (Game.scene === 'battle' && Battle.paused) { if (Battle.help) Battle.help = false; else Battle.togglePause(); }
  },
  // arrow keys and Enter, for keyboards without a mouse and for TV remotes; true if used
  key_(e) {
    if (!this.inMenu()) { this.on = false; return false; }
    const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
    if (dir) { this.move(dir); return true; }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && (this.on || Game.scene === 'battle' && Battle.phase !== 'story')) { this.ok(); return true; }
    return false;
  },
  draw(c) {
    if (!this.on || !this.inMenu()) return;
    const e = this.cur(); if (!e) return;
    const r = e.r, p = 4 + 2 * Math.sin(performance.now() / 160);
    c.save(); c.globalAlpha = 1;
    for (const [w, col] of [[9, '#120a04'], [5, '#ffd23a']]) {
      c.lineWidth = w; c.strokeStyle = col;
      if (r.r) { c.beginPath(); c.arc(r.x, r.y, r.r + p, 0, TAU); } else rrect(c, r.x - p, r.y - p, r.w + p * 2, r.h + p * 2, 12);
      c.stroke();
    }
    c.restore();
  },
};
// ============================================================== controller -> the same key table the keyboard uses
const padHeld = new Set();
function padHold(code, down) { if (down && !padHeld.has(code)) { padHeld.add(code); Keys.down[code] = true; } else if (!down && padHeld.delete(code)) Keys.down[code] = false; }
function padDrop() { for (const k of [...padHeld]) padHold(k, false); }
Pad.init({
  onmode(on) { if (on) { isTouch = false; Sound.init(); PadUI.on = true; } else { padDrop(); PadUI.on = false; } },
  onlost() { padDrop(); if (!Pad.list.length && matchMedia('(pointer: coarse)').matches) isTouch = true; if (Game.scene === 'battle' && !Battle.paused && !PadUI.inMenu()) Battle.togglePause(); },
  onpanel(open) { padDrop(); if (open && Game.scene === 'battle' && !PadUI.inMenu()) Battle.togglePause(); },
  rows: [['Move', 'Left stick, d-pad left / right', 'A / D'], ['Jump', '{0}', 'W or Space'], ['Attack (hold for a combo)', '{2}', 'J'], ['Dash', '{1}', 'Shift'], ['Guard, or parry just before a hit', '{6} or stick down', 'S'], ['Skills 1 to 4', '{3}  {5}  {7}  {4}', 'K  L  U  I'],
    ['Ultimate at 100 energy', '{11}', 'O'], ['Tag in a partner', 'D-pad up / down', 'Q / E'], ['Training dummy', '{10}', 'T'], ['Menus', 'Stick, {ok} choose, {back} back', 'Arrows and Enter, Esc back'], ['Pause', '{9}', 'P or Esc'], ['This list', '{8}', 'F2']],
  frame(list) {
    if (!list.length) return;
    const hit = (i) => list.some((p) => p.hit[i]), on = (i) => list.some((p) => p.held[i]);
    if (PadUI.inMenu()) {
      padDrop();
      if (Pad.active) PadUI.on = true;
      for (const p of list) if (p.nav) PadUI.move(p.nav);
      if (hit(9)) { if (Game.scene === 'battle' && Battle.paused) Battle.togglePause(); else if (Game.scene === 'lobby' && !Lobby.modal) Lobby.start(); else PadUI.ok(); }
      else if (list.some((p) => p.hit[Pad.ok(p)])) PadUI.ok();
      else if (list.some((p) => p.hit[Pad.back(p)])) PadUI.back();
      Keys.pressed = {};
      return;
    }
    if (Game.scene !== 'battle') return;
    if (hit(9)) { padDrop(); Battle.togglePause(); return; }
    let x = 0, y = 0; for (const p of list) { x += p.lx + (p.held[15] ? 1 : 0) - (p.held[14] ? 1 : 0); y += p.ly; }
    padHold('KeyA', x < -0.35); padHold('KeyD', x > 0.35);
    padHold('KeyS', on(6) || y > 0.7); padHold('KeyJ', on(2));
    const tap = { 0: 'KeyW', 2: 'KeyJ', 1: 'ShiftLeft', 3: 'KeyK', 5: 'KeyL', 7: 'KeyU', 4: 'KeyI', 11: 'KeyO', 12: 'KeyQ', 13: 'KeyE' };
    for (const i in tap) if (hit(+i)) Keys.pressed[tap[i]] = true;
    if (hit(10) && Battle.training) Battle.cycleDummy();
  },
});
