// Inkblade: Keyboard and touch input, on-screen control layout.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== input
const Keys = { down: {}, pressed: {} };
const Touch = { guardId: null, stickId: null, bx: 0, by: 0, mx: 0, my: 0, jumpArmed: true, jump: false, atkId: null, atkTap: false, kickId: null, kick: false, heavy: false, skill: [false, false, false, false], dash: false, ult: false, swap: -1 };
// touch controls, positioned from the Figma Game_play frame (874 x 402 units)
const CTRL = (() => {
  const k = W / 874, oy = (H - 402 * k) / 2, m = ([x, y, r]) => ({ x: x * k, y: y * k + oy, r: r * k });
  return { stick: m([70, 336, 42]), atk: m([808, 350, 34]), kick: m([736, 364, 25]), heavy: m([748, 302, 25]), dash: m([676, 366, 22]), guard: m([686, 308, 22]), ult: m([66, 236, 26]),
    s: [m([808, 284, 20]), m([844, 243, 20]), m([794, 230, 20]), m([742, 242, 20])] };
})();
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  Sound.init(); isTouch = false;
  if (PadUI.key_(e)) { e.preventDefault(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!Keys.down[e.code]) Keys.pressed[e.code] = true;
  Keys.down[e.code] = true;
  if ((e.code === 'KeyP' || e.code === 'Escape') && Game.scene === 'battle') Battle.togglePause();
  if (e.code === 'KeyT' && Game.scene === 'battle' && Battle.training) Battle.cycleDummy();
  if (['Enter', 'Space', 'KeyJ'].includes(e.code) && Game.scene === 'battle' && Battle.phase === 'story' && !Battle.paused) Battle.beginFight();
  if (e.code === 'Digit0') Quality.showFps = !Quality.showFps;
  else if (e.code === 'Escape') { if (Game.scene === 'lobby' && Lobby.modal) Lobby.modal = null; else if (['shop', 'heroes', 'roadmap'].includes(Game.scene)) Game.go('lobby'); }
  if ((e.code === 'Enter' || e.code === 'Space') && Game.scene === 'title') Game.go('lobby');
  else if (e.code === 'Enter' && Game.scene === 'lobby' && !Lobby.modal) Lobby.start();
  else if (e.code === 'KeyT' && Game.scene === 'lobby' && !Lobby.modal) Lobby.start('training');
});
window.addEventListener('keyup', (e) => { Keys.down[e.code] = false; });
function releaseAll() { Keys.down = {}; Touch.stickId = null; Touch.mx = 0; Touch.my = 0; Touch.atkId = null; Touch.kickId = null; Touch.guardId = null; }
window.addEventListener('blur', releaseAll);
// Short input buffer so a press during hitstun or recovery still comes out.
const Buf = { atk: 0, heavy: 0, kick: 0, jump: 0, dash: 0, ult: 0, skill: [0, 0, 0, 0], clear() { this.atk = this.heavy = this.kick = this.jump = this.dash = this.ult = 0; this.skill = [0, 0, 0, 0]; } };
function readPlayerInput(dt) {
  const k = Keys.down, p = Keys.pressed, B = 0.2;
  let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
  if (Touch.stickId !== null) mx = Touch.mx;
  const inp = {
    mx, jump: !!(p.KeyW || p.ArrowUp || p.Space || Touch.jump),
    atk: !!(k.KeyJ || p.KeyJ || Touch.atkId !== null || Touch.atkTap),
    heavy: !!(p.KeyH || Touch.heavy), kick: !!(p.KeyN || Touch.kick),
    // down ducks (and guards low); the guard button stands and guards high
    guard: !!(k.KeyF || Touch.guardId !== null), crouch: !!(k.KeyS || k.ArrowDown || (Touch.stickId !== null && Touch.my > 0.5)),
    skill: [p.KeyK || Touch.skill[0], p.KeyL || Touch.skill[1], p.KeyU || Touch.skill[2], p.KeyI || Touch.skill[3]].map(Boolean),
    dash: !!(p.ShiftLeft || p.ShiftRight || Touch.dash), ult: !!(p.KeyO || Touch.ult),
    swap: p.KeyQ ? 0 : p.KeyE ? 1 : Touch.swap,
  };
  const buf = (v, key) => { Buf[key] = v ? B : Math.max(0, Buf[key] - dt); return Buf[key] > 0; };
  inp.heavy = buf(inp.heavy, 'heavy'); inp.kick = buf(inp.kick, 'kick') || !!k.KeyN || Touch.kickId !== null;
  inp.jump = buf(inp.jump, 'jump'); inp.dash = buf(inp.dash, 'dash'); inp.ult = buf(inp.ult, 'ult');
  inp.skill = inp.skill.map((v, i) => { Buf.skill[i] = v ? B : Math.max(0, Buf.skill[i] - dt); return Buf.skill[i] > 0; });
  // buffer attack taps too, so a quick tap during stun, landing or another swing is not lost
  Buf.atk = p.KeyJ || Touch.atkTap ? B : Math.max(0, Buf.atk - dt); if (Buf.atk > 0) inp.atk = true;
  Keys.pressed = {}; Touch.jump = false; Touch.atkTap = false; Touch.kick = false; Touch.heavy = false; Touch.skill = [false, false, false, false]; Touch.dash = false; Touch.ult = false; Touch.swap = -1;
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
  if (Game.scene === 'battle' && Battle.phase === 'story' && !Battle.paused) { Battle.beginFight(); return; }
  if (Game.scene !== 'battle' || Battle.paused || Battle.phase === 'end') return;
  const near = (c, m = 1.18) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r * m;
  if (near(CTRL.atk)) { Touch.atkId = e.pointerId; Touch.atkTap = true; return; }
  if (near(CTRL.kick, 1.2)) { Touch.kickId = e.pointerId; Touch.kick = true; return; }
  if (near(CTRL.heavy, 1.2)) { Touch.heavy = true; return; }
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
  if (e.pointerId === Touch.kickId) Touch.kickId = null;
  if (e.pointerId === Touch.guardId) Touch.guardId = null;
}
canvas.addEventListener('pointerup', pointerEnd);
canvas.addEventListener('pointercancel', pointerEnd);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); if (document.hidden && Game.scene === 'battle' && !Battle.paused && Battle.phase !== 'end') Battle.togglePause(); });
