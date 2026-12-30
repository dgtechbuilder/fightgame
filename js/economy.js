// Inkblade: Profile and mock economy (local state, no real payments).
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== profile + economy (local mock state, no real payments)
// Dean's illustrated characters, drawn as paper puppets (js/puppet.js). Names, elements and skills are placeholders.
const KIDS = [
  { id: 'amani', name: 'AMANI', title: 'Puff Power', el: 'fire', hp: 940, speed: 1.06,
    look: { skin: '#a8603a', coat: '#f7a24a' }, skills: [['rush', 'Puff Dash'], ['wave', 'Sun Ball'], ['rise', 'Skip Up'], ['burst', 'Big Stomp']], ult: 'Sunshine Storm' },
  { id: 'jabari', name: 'JABARI', title: 'Swift Runner', el: 'water', hp: 900, speed: 1.16,
    look: { skin: '#8a4a2a', coat: '#2a6af0' }, skills: [['rush', 'Sprint'], ['wave', 'Splash Shot'], ['rain', 'Rain Run'], ['burst', 'Wave Spin']], ult: 'Marathon Rush' },
  { id: 'nyota', name: 'NYOTA', title: 'The Star Hood', el: 'blossom', hp: 950, speed: 1.08,
    look: { skin: '#e8b691', coat: '#b14a34' }, skills: [['rush', 'Comet Dash'], ['wave', 'Shooting Star'], ['rain', 'Star Rain'], ['burst', 'Supernova']], ult: 'The Night Sky Falls' },
];
const ROSTER = HEROES.concat(DEMONS, KIDS);
const PICTURED = ROSTER.filter((d) => d.sprite); // any fighter given a single picture instead of a rig (none now)
PICTURED.forEach((d) => { const im = new Image(); im.src = d.sprite.src; SPRITES[d.id] = im; });
const spritesReady = Promise.all(PICTURED.map((d) => new Promise((r) => { const im = SPRITES[d.id]; if (im.complete) r(); else { im.onload = r; im.onerror = r; } })));
const META = {
  mekatilili: { region: 'East Africa', price: 0, desc: 'Mekatilili wa Menza rallied the Giriama of Kenya against colonial rule with a dance and a staff. She fights like the wind off the coast: quick, sweeping and impossible to silence.' },
  nzinga: { region: 'Central Africa', price: 0, desc: 'Queen Nzinga of Ndongo and Matamba held off an empire for forty years. She fights with a royal axe and the light of the sun, and never gives up ground.' },
  shaka: { region: 'Southern Africa', price: 0, desc: 'Shaka kaSenzangakhona built the Zulu kingdom. He fights up close with the short iklwa spear and the buffalo-horn charge, and hits harder than anyone.' },
  sango: { region: 'West Africa', price: 72, desc: 'Sango, the Yoruba orisha of thunder and the old king of Oyo. He swings the double axe oshe and calls thunderstones down from the sky.' },
  mamiwata: { region: 'West Africa', price: 96, desc: 'Mami Wata, the water spirit of the coasts and rivers. She glides across the field, pulls foes into whirlpools and drowns the stage in a flood.' },
  anansi: { region: 'West Africa', price: 120, desc: 'Kwaku Anansi, the Akan spider who owns every story. He traps foes in silk, strikes from the shadows and always has one more trick.' },
  amani: { region: 'East Africa', price: 0, desc: 'A fearless kid with puff pigtails and a grin. Amani skips into range, stomps the ground and lights up the sky with a sunshine storm.' },
  jabari: { region: 'East Africa', price: 0, desc: 'The fastest kid in the village. Jabari never stops running: he darts in, splashes foes from range and is gone before they can swing back.' },
  nyota: { region: 'East Africa', price: 0, desc: 'Nobody knows where Nyota came from, only that a star fell the same night. The star on that grey hood still glows, and it hits like a comet.' },
};
ROSTER.forEach((d) => Object.assign(d, META[d.id]));
const REGIONS = ['West Africa', 'East Africa', 'Central Africa', 'Southern Africa'];
const STAGES = ['KUSHABA', 'MAJI FALLS', 'PWANI COAST', 'MLIMA PASS', 'JANGWANI', 'MSITU', 'KILELE'];
const CHAPTERS = 6, LEVELS = 5; // the story campaign: 6 chapters of 5 fights (campaign.js)
const owns = (i) => ROSTER[i].price === 0 || Save.data.owned.includes(i);
(function fixSave() {
  const d = Save.data;
  if (!Array.isArray(d.owned)) d.owned = [0, 1, 2];
  if (!Array.isArray(d.story)) d.story = [];
  // version 2 is the 30-fight campaign; older saves had 7 chapters of 15 levels, so keep roughly the same share done
  if (d.storyV !== 2) { d.story = d.story.slice(0, CHAPTERS).map((n) => Math.min(LEVELS, Math.floor((n || 0) / 3))); d.storyV = 2; }
  while (d.story.length < CHAPTERS) d.story.push(0);
  d.story = d.story.slice(0, CHAPTERS).map((n) => clamp(n | 0, 0, LEVELS));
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
function storyDiff(st) { const n = st.ch * LEVELS + st.lv; return n < 3 ? 0 : n < 15 ? 1 : 2; }
const isBoss = (lv) => lv === LEVELS - 1;
