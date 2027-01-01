// Inkblade: Scene switching, the main loop and boot.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== game
const Scenes = { title: Title, lobby: Lobby, shop: Shop, heroes: Heroes, roadmap: Roadmap, battle: Battle };
const Game = {
  scene: 'loading',
  go(scene, arg) { this.scene = scene; UI.reset(); const S = Scenes[scene]; if (S.open) S.open(arg); },
  toLobby() { this.go('lobby'); },
  toBattle(stage, mode) { this.scene = 'battle'; UI.reset(); Battle.init(Save.data.order, stage ? storyDiff(stage) : Save.data.diff, stage || null, mode || 'versus'); },
};
// tiny test hook for automated checks
window.__inkblade = { Game, Battle, Lobby, Save, Title, Shop, Heroes, Roadmap, Daily, ROSTER, FX, Quality, view, CTRL, ACTIONS, WEAPONS, moveHits, Fighter, Keys, blankInput, BOSSES, stageBG, Arena, ARENAS, LEVEL, POWERUPS, spawnPowerup, grantPowerup, ENEMIES, CAMPAIGN, STYLES, makeEnemy, campaignTick, TIMED_POWERS, Lighting, LIGHTING_LOOKS, getLighting, setLighting };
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
  PadUI.draw(ctx);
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
  BG.savanna = makeSavanna(); BG.dojo = stageBG(0); // lobby sits on the Kushaba savanna stage
  Arena.next = Math.floor(Math.random() * ARENAS.length); Arena.prefetch(Arena.next);
  Game.go('title');
}
resize();
requestAnimationFrame(frame);
const fontsReady = document.fonts && document.fonts.load
  ? Promise.race([Promise.all([document.fonts.load(`40px "Bangers"`), document.fonts.load(`40px "Permanent Marker"`), document.fonts.load(`700 20px "Ojuju"`), document.fonts.load(`700 20px "Poppins"`), document.fonts.load(`600 20px "Poppins"`), document.fonts.load(`500 20px "Poppins"`)]), new Promise((r) => setTimeout(r, 2500))])
  : Promise.resolve();
Promise.all([fontsReady.catch(() => {}), Promise.race([spritesReady, new Promise((r) => setTimeout(r, 3000))])]).then(boot);
