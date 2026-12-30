// Inkblade: Title, shop, heroes, story roadmap and lobby screens.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== title (Figma "Game Load")
const Title = {
  t: 0, crowd: [],
  open() {
    this.t = 0;
    const L = [[3, 300, 300, 0.56, 1], [5, 574, 300, 0.56, -1], [2, 437, 292, 0.6, 1], [4, 240, 392, 0.7, 1], [1, 636, 392, 0.7, -1], [6, 140, 400, 0.72, 1], [7, 735, 400, 0.72, -1], [8, 505, 400, 0.74, -1], [0, 370, 398, 0.78, 1]];
    this.crowd = L.map(([i, x, gy, S, facing]) => { const f = new Fighter(ROSTER[i], 0); Object.assign(f, { x, facing, onField: true, gy, S }); return f; });
  },
  update(dt) { this.t += dt; this.crowd.forEach((f) => { f.anim += dt; }); },
  draw(c) {
    UI.reset();
    c.drawImage(BG.savanna, 0, 0); fireflies(c, this.t, 24);
    fbegin(c);
    this.crowd.forEach((f) => { c.fillStyle = 'rgba(0,10,5,0.35)'; c.beginPath(); c.ellipse(f.x, f.gy, 40 * f.S, 7 * f.S, 0, 0, TAU); c.fill(); renderFighter(c, f, { gy: f.gy, S: f.S }); });
    const g = c.createLinearGradient(0, 300, 0, 402); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)'); c.fillStyle = g; c.fillRect(0, 300, 874, 102);
    c.save(); c.globalAlpha = 0.75 + 0.25 * Math.sin(this.t * 4);
    label(c, isTouch ? 'TAP TO PLAY' : Pad.active ? `PRESS ${Pad.okName()}` : 'PRESS ENTER OR CLICK', 437, 372, 22, { font: OJ, ls: 3, stroke: '#1a1a1a', lw: 4 });
    c.restore();
    fend(c);
    UI.add({ x: 0, y: 0, w: W, h: H, fn: () => { Sound.play('ui'); Game.go('lobby'); } });
  },
};

// ============================================================== shop (Figma "Store/Shop" 1:479)
const SHOP = {
  gems: [[100, '$0.99'], [550, '$4.99'], [1200, '$9.99'], [2500, '$19.99'], [6500, '$49.99'], [14000, '$99.99']],
  coins: [[100, 10], [300, 28], [600, 50], [1500, 110], [4000, 260], [10000, 600]],
  chests: [['WOODEN', 'coins', 60, '#8a5a2a', '#d9a441'], ['SILVER', 'gems', 40, '#6c7a8a', '#e8eef5'], ['GOLD', 'gems', 120, '#7a3a10', '#ffd23a']],
};
const Shop = {
  tab: 'packs', t: 0,
  open(tab) { this.tab = tab || 'packs'; },
  update(dt) { this.t += dt; },
  buyHero(i) {
    const d = ROSTER[i];
    if (owns(i)) { Toast.show(`${dispName(d)} is already in your roster`); return; }
    if (d.price > 0 && !Wallet.spend('coins', d.price)) return;
    unlockHero(i); Sound.play('win'); Toast.show(`${dispName(d)} joined your roster!`, '#68ff17');
  },
  openChest(k) {
    const [name, cur, cost] = SHOP.chests[k];
    if (!Wallet.spend(cur, cost)) return;
    const locked = ROSTER.map((d, i) => i).filter((i) => !owns(i));
    const heroChance = [0, 0.4, 1][k];
    Sound.play('rank');
    if (locked.length && Math.random() < heroChance) { const i = pick(locked); unlockHero(i); Toast.show(`${name} CHEST: ${dispName(ROSTER[i])} unlocked!`, '#68ff17'); return; }
    const coins = [30 + ((Math.random() * 120) | 0), 120 + ((Math.random() * 200) | 0), 600][k];
    const gems = k ? 5 + ((Math.random() * 15) | 0) : 0;
    Wallet.add('coins', coins); if (gems) Wallet.add('gems', gems);
    Toast.show(`${name} CHEST: +${coins} coins${gems ? ` +${gems} gems` : ''}`);
  },
  card(c, x0, y0, title, art, price, fn, dim, k = 1) { // k shrinks the card so longer rows fit
    const x = 0, y = 0;
    c.save(); c.translate(x0, y0); c.scale(k, k);
    c.fillStyle = '#1b130c'; rrect(c, x, y, 126, 133, 4); c.fill(); c.lineWidth = 1; c.strokeStyle = '#000000'; c.stroke();
    c.save(); rrect(c, x + 4, y + 4, 118, 94, 3); c.clip(); c.fillStyle = '#fbeccf'; c.fillRect(x + 4, y + 4, 118, 94);
    art(x + 63, y + 4); c.restore();
    label(c, title, x + 63, y + 16, 11, { font: OJ, ls: 1, color: '#2a1a0a', shadow: false, stroke: 'rgba(255,240,210,0.8)', lw: 2 });
    c.strokeStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + 6, y + 104 + i * 6); c.lineTo(x + 120, y + 104 + i * 6); c.stroke(); }
    price(x + 63, y + 117);
    if (dim) { c.fillStyle = 'rgba(0,0,0,0.35)'; rrect(c, x, y, 126, 133, 4); c.fill(); }
    c.restore();
    fhit(x0, y0, 126 * k, 133 * k, fn);
  },
  draw(c) {
    UI.reset();
    c.drawImage(BG.savanna, 0, 0); fireflies(c, this.t);
    fbegin(c);
    backBtn(c, 41, 24, () => { Sound.play('ui'); Game.go('lobby'); }); screenTitle(c, 'SHOP', 80, 38);
    currencyBar(c, 540);
    [['packs', 'PACKS', 90], ['gems', 'GEMS', 178], ['coins', 'COINS', 265], ['chest', 'CHEST', 352]].forEach(([id, name, y]) => {
      const on = this.tab === id;
      c.save(); c.translate(90, y); c.rotate(Math.PI / 4);
      const g = c.createLinearGradient(-22, -22, 22, 22); g.addColorStop(0, on ? '#ffc94a' : '#c9963a'); g.addColorStop(1, on ? '#e07a10' : '#8a5a1a');
      c.fillStyle = g; c.fillRect(-22, -22, 44, 44); c.lineWidth = 2; c.strokeStyle = on ? '#fff3c4' : '#5a3a10'; c.strokeRect(-22, -22, 44, 44); c.restore();
      if (id === 'packs') circleImg(c, portraitThumb(Save.data.order[0]), 90, y - 2, 16);
      else if (id === 'gems') { c.save(); c.translate(90, y); c.scale(1.4, 1.4); c.beginPath(); c.moveTo(0, -11); c.lineTo(7, -2); c.lineTo(0, 11); c.lineTo(-7, -2); c.closePath(); c.fillStyle = '#8a3ad6'; c.fill(); c.strokeStyle = '#4a1a7a'; c.lineWidth = 1; c.stroke(); c.restore(); }
      else if (id === 'coins') coinIcon(c, 90, y, 1.4);
      else chestIcon(c, 90, y + 2, 0.8);
      if (!on) { c.save(); c.translate(90, y); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-22, -22, 44, 44); c.restore(); }
      label(c, name, 90, y + 35, 13, { color: on ? '#ffffff' : 'rgba(255,255,255,0.8)' });
      fhit(55, y - 30, 70, 76, () => { this.tab = id; Sound.play('ui'); });
    });
    const pos = (n) => [247 + (n % 3) * 149, 90 + Math.floor(n / 3) * 147];
    const coinPrice = (n, col = '#ffffff') => (cx, cy) => { coinIcon(c, cx - 14, cy, 0.75); label(c, String(n), cx + 6, cy + 1, 13, { font: OJ, ls: 1.5, color: col }); };
    if (this.tab === 'packs') {
      ROSTER.forEach((d, i) => {
        const wide = ROSTER.length > 8, x = wide ? 242 + (i % 5) * 122 : 247 + (i % 4) * 146, y = 90 + Math.floor(i / (wide ? 5 : 4)) * 147, have = owns(i);
        const art = (cx, top) => c.drawImage(fighterThumb(i), cx - 72, top - 42, 143, 187);
        const price = have ? (cx, cy) => label(c, 'OWNED', cx, cy + 1, 13, { font: OJ, ls: 2, color: '#68ff17' })
          : d.price === 0 ? (cx, cy) => label(c, 'Free', cx, cy + 1, 13, { font: OJ, ls: 2 }) : coinPrice(d.price, Save.data.coins >= d.price ? '#ffffff' : '#ff8a7a');
        this.card(c, x, y, dispName(d), art, price, () => this.buyHero(i), false, wide ? 0.9 : 1);
      });
    } else if (this.tab === 'gems') {
      SHOP.gems.forEach(([n, usd], k) => {
        const [x, y] = pos(k);
        const art = (cx, top) => { const m = Math.min(1 + k, 4); for (let j = 0; j < m * 2; j++) gemIcon(c, cx - 30 + ((j * 23) % 60) + (j % 2) * 6, top + 72 - Math.floor(j / 3) * 9, 1.3); label(c, `${n}`, cx, top + 30, 16, { font: OJ, ls: 1, color: '#1747c9', shadow: false }); };
        this.card(c, x, y, 'GEMS', art, (cx, cy) => label(c, usd, cx, cy + 1, 13, { ls: 1 }), () => { Wallet.add('gems', n); Sound.play('rank'); Toast.show(`Demo purchase: +${n} gems (no real payment)`); });
      });
    } else if (this.tab === 'coins') {
      SHOP.coins.forEach(([n, cost], k) => {
        const [x, y] = pos(k);
        const art = (cx, top) => { const m = Math.min(2 + k * 2, 12); for (let j = 0; j < m; j++) coinIcon(c, cx - 34 + ((j * 19) % 68), top + 76 - Math.floor(j / 4) * 10, 1.2); label(c, `${n}`, cx, top + 30, 16, { font: OJ, ls: 1, color: '#a8620a', shadow: false }); };
        const price = (cx, cy) => { gemIcon(c, cx - 14, cy, 0.75); label(c, String(cost), cx + 6, cy + 1, 13, { font: OJ, ls: 1.5, color: Save.data.gems >= cost ? '#ffffff' : '#ff8a7a' }); };
        this.card(c, x, y, 'COINS', art, price, () => { if (Wallet.spend('gems', cost)) { Wallet.add('coins', n); Sound.play('rank'); Toast.show(`+${n} coins`); } });
      });
    } else {
      SHOP.chests.forEach(([name, cur, cost, body, trim], k) => {
        const [x, y] = pos(k);
        const art = (cx, top) => { chestIcon(c, cx, top + 50, 2, body, trim); label(c, ['Coins', '40% hero', 'Hero!'][k], cx, top + 89, 10, { color: '#2a1a0a', shadow: false }); };
        const price = cur === 'coins' ? coinPrice(cost) : (cx, cy) => { gemIcon(c, cx - 14, cy, 0.75); label(c, String(cost), cx + 6, cy + 1, 13, { font: OJ, ls: 1.5 }); };
        this.card(c, x, y, `${name} CHEST`, art, price, () => this.openChest(k));
      });
      label(c, 'Chests roll a random reward. Heroes you already own are never repeated.', 470, 270, 11, { weight: 600 });
    }
    fend(c);
  },
};

// ============================================================== heroes (Figma "Store/Shop" 1:697, 1:871, 1:1033, 1:1207)
const Heroes = {
  slot: 0, sel: 0, region: null, t: 0, big: null,
  open() { this.slot = 0; this.region = null; this.pick(Save.data.order[0]); },
  pick(i) { this.sel = i; this.big = new Fighter(ROSTER[i], 0); this.big.onField = true; this.big.state = 'victory'; this.big.t = 0; },
  update(dt) { this.t += dt; const f = this.big; if (f) { f.anim += dt; f.t += dt; if (f.state === 'victory' && f.t > 0.9) { f.state = 'idle'; f.t = 0; } } },
  assign() {
    const o = Save.data.order, i = this.sel, j = o.indexOf(i);
    if (j === this.slot) return;
    if (j >= 0) [o[j], o[this.slot]] = [o[this.slot], o[j]]; else o[this.slot] = i;
    Save.store(); Sound.play('swap'); Toast.show(`${dispName(ROSTER[i])} is now hero ${this.slot + 1}`);
  },
  upgrade() {
    const i = this.sel;
    if (!owns(i)) { Toast.show('Unlock this hero first', '#ff4a3a'); return; }
    if (heroLvl(i) >= MAX_LVL) { Toast.show('Already at max level'); return; }
    if (!Wallet.spend('coins', upgradeCost(i))) return;
    Save.data.levels[ROSTER[i].id] = heroLvl(i) + 1; Save.store(); Sound.play('rank');
    Toast.show(`${dispName(ROSTER[i])} reached level ${heroLvl(i)}`, '#68ff17');
  },
  draw(c) {
    UI.reset();
    c.drawImage(BG.savanna, 0, 0); fireflies(c, this.t);
    const o = Save.data.order, i = this.sel, d = ROSTER[i], st = heroStats(i), have = owns(i);
    fbegin(c);
    backBtn(c, 21, 24, () => { Sound.play('ui'); Game.go('lobby'); });
    [0, 1, 2].forEach((s) => {
      const x = 62 + s * 46, on = s === this.slot;
      rrect(c, x, 10, 38, 28, 8); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fill(); if (on) { c.lineWidth = 1.5; c.strokeStyle = '#f2b51a'; c.stroke(); }
      label(c, String(s + 1), x + 19, 25, 13, { color: on ? '#f2b51a' : '#ffffff', weight: 600 });
      fhit(x, 6, 38, 36, () => { this.slot = s; this.pick(o[s]); Sound.play('ui'); });
    });
    label(c, dispName(d), 62, 53, 18, { font: OJ, ls: 3, align: 'left' });
    if (have) label(c, `LV ${st.lvl}`, 62, 72, 11, { color: '#f2b51a', align: 'left' });
    const f = this.big; f.x = 200; f.facing = 1;
    c.fillStyle = 'rgba(0,10,5,0.4)'; c.beginPath(); c.ellipse(200, 300, 60, 9, 0, 0, TAU); c.fill();
    renderFighter(c, f, { gy: 300, S: 0.82, alpha: have ? 1 : 0.85 });
    // region chooser + carousel
    c.fillStyle = 'rgba(0,0,0,0.38)'; c.fillRect(0, 238, 548, 164);
    label(c, 'Choose Hero Region', 24, 254, 12, { align: 'left' });
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(26, 274); c.lineTo(42, 274); c.lineTo(36, 282); c.lineTo(36, 290); c.lineTo(32, 288); c.lineTo(32, 282); c.closePath(); c.stroke();
    if (this.region !== null) { c.beginPath(); c.arc(42, 274, 3, 0, TAU); c.fillStyle = '#f2b51a'; c.fill(); }
    fhit(20, 266, 30, 30, () => { this.region = null; Sound.play('ui'); });
    let cx = 56;
    REGIONS.forEach((r, k) => {
      c.font = `500 12px ${UIF}`; const w = c.measureText(r).width + 16, on = this.region === k;
      rrect(c, cx, 269, w, 25, 4); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill(); if (on) { c.lineWidth = 1.2; c.strokeStyle = '#f2b51a'; c.stroke(); }
      label(c, r, cx + w / 2, 282, 12, { weight: 500 });
      fhit(cx, 265, w, 33, () => { this.region = on ? null : k; Sound.play('ui'); });
      cx += w + 12;
    });
    const step = Math.min(64, 520 / ROSTER.length); // the whole roster fits left of the details card
    const list = ROSTER.map((dd, k) => k).filter((k) => this.region === null || ROSTER[k].region === REGIONS[this.region]);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(24, 348); c.lineTo(24 + Math.max(0, list.length - 1) * step + 52, 348); c.stroke();
    list.forEach((k, n) => {
      const x = 24 + n * step, y = 315, mine = owns(k), afford = Save.data.coins >= ROSTER[k].price, on = k === this.sel;
      rrect(c, x, y, 52, 67, 3); c.fillStyle = mine ? '#1d3a2a' : '#152018'; c.fill();
      c.save(); rrect(c, x, y, 52, 67, 3); c.clip(); c.drawImage(fighterThumb(k, !mine && !afford), x - 21, y - 28, 94, 123); c.restore();
      rrect(c, x, y, 52, 67, 3); c.lineWidth = on ? 2 : 1.2; c.strokeStyle = on ? '#f2b51a' : 'rgba(255,255,255,0.6)'; c.stroke();
      if (o.includes(k)) label(c, String(o.indexOf(k) + 1), x + 9, y + 10, 11, { font: OJ, color: '#f2b51a' });
      if (!mine) {
        if (!afford) { c.fillStyle = 'rgba(0,0,0,0.35)'; rrect(c, x, y, 52, 67, 3); c.fill(); lockIcon(c, x + 26, y + 30, 1.1); }
        coinIcon(c, x + 12, y + 57, 0.62); label(c, String(ROSTER[k].price), x + 33, y + 58, 11, { font: OJ, ls: 0.5, color: afford ? '#ffffff' : 'rgba(255,255,255,0.55)' });
      }
      fhit(x, y, 52, 67, () => { this.pick(k); Sound.play('ui'); });
    });
    // details card
    stonePanel(c, 548, 60, 310, 342);
    creamBox(c, 557, 69, 292, 324);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.strokeRect(566, 78, 274, 306);
    label(c, `${dispName(d)} : ${d.region}`, 573, 97, 12, { font: OJ, ls: 1.5, align: 'left', color: '#ffffff', stroke: '#1a1208', lw: 3 });
    const statRow = (x, y, name, val, col, icon) => {
      c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fillStyle = '#111111'; c.fill(); icon(x, y);
      label(c, name, x + 21, y - 8, 11, { align: 'left', color: '#ffffff', stroke: '#1a1208', lw: 2.5, shadow: false });
      label(c, String(val), x + 21, y + 9, 12, { align: 'left', color: col, shadow: false, weight: 700 });
    };
    const up = st.lvl > 1 ? '#1fa51b' : '#8a8a8a';
    statRow(589, 134, 'Damage', st.dmg, up, (x, y) => { c.fillStyle = '#f3c9a0'; rrect(c, x - 7, y - 5, 14, 11, 4); c.fill(); });
    statRow(712, 134, 'HP', st.hp, '#1fa51b', (x, y) => { c.fillStyle = '#e0303a'; c.beginPath(); c.moveTo(x, y + 7); c.bezierCurveTo(x - 12, y - 2, x - 6, y - 11, x, y - 4); c.bezierCurveTo(x + 6, y - 11, x + 12, y - 2, x, y + 7); c.fill(); });
    statRow(589, 185, 'SPEED', st.speed, '#1fa51b', (x, y) => { c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x + 2, y - 10); c.lineTo(x - 6, y + 1); c.lineTo(x, y + 1); c.lineTo(x - 2, y + 10); c.lineTo(x + 6, y - 1); c.lineTo(x, y - 1); c.closePath(); c.fill(); });
    statRow(712, 185, 'BREATH', st.breath, up, (x, y) => { c.strokeStyle = '#f3b07a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 2, 7, Math.PI * 1.1, Math.PI * 1.95); c.stroke(); });
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(573, 217); c.lineTo(830, 217); c.stroke();
    label(c, 'DESCRIPTION', 573, 239, 11, { align: 'left', color: '#ffffff', stroke: '#1a1208', lw: 2.5, shadow: false });
    wrapText(c, d.desc, 573, 258, 258, 14.5, 9.5, { color: '#1a1208', shadow: false, weight: 500 });
    // action buttons
    const inSlot = o[this.slot] === i;
    if (!have) fButton(c, 573, 334, 121, 40, '', 'cyan', () => { Shop.buyHero(i); }, { draw: (bx, by) => { coinIcon(c, bx - 26, by, 0.8); label(c, d.price ? `BUY ${d.price}` : 'FREE', bx + 8, by + 1, 14); } });
    else fButton(c, 573, 334, 121, 40, inSlot ? 'SELECTED' : 'SELECT', inSlot ? 'cyan' : 'orange', inSlot ? null : () => this.assign());
    const maxed = st.lvl >= MAX_LVL;
    fButton(c, 709, 334, 121, 40, maxed ? 'MAX' : '', have && !maxed ? 'green' : 'grey', () => this.upgrade(), { draw: maxed ? null : (bx, by) => {
      coinIcon(c, bx - 24, by, 0.8); label(c, String(upgradeCost(i)), bx + 8, by + 1, 15);
      c.fillStyle = '#1b8a10'; c.beginPath(); c.moveTo(bx + 52, by - 18); c.lineTo(bx + 60, by - 9); c.lineTo(bx + 55, by - 9); c.lineTo(bx + 55, by - 3); c.lineTo(bx + 49, by - 3); c.lineTo(bx + 49, by - 9); c.lineTo(bx + 44, by - 9); c.closePath(); c.fill();
    } });
    currencyBar(c, 520);
    fend(c);
  },
};

// ============================================================== story roadmap (Figma "Roadmap" 1:329, 1:1381, 1:1530)
const MAPS = [
  [[247, 362], [311, 312], [388, 303], [462, 285], [536, 268], [508, 217], [433, 203], [364, 195], [295, 185], [228, 142], [300, 112], [370, 106], [441, 99], [518, 92], [592, 65]],
  [[346, 362], [399, 334], [459, 292], [525, 279], [597, 240], [586, 187], [533, 160], [478, 141], [429, 133], [376, 127], [313, 128], [254, 118], [298, 68], [353, 60], [412, 40]],
  [[385, 361], [325, 361], [263, 347], [207, 312], [267, 270], [340, 267], [402, 246], [455, 238], [516, 217], [571, 175], [527, 146], [455, 136], [393, 119], [439, 77], [495, 40]],
];
const Roadmap = {
  ch: 0, t: 0,
  open(ch) {
    const s = Save.data.story;
    this.ch = ch ?? Math.max(0, s.findIndex((n, k) => n < LEVELS && this.unlocked(k)));
  },
  unlocked(ch) { return ch === 0 || Save.data.story[ch - 1] >= LEVELS; },
  foe(ch, lv) { return campN(ch, lv); }, // index into ENEMIES (campaign.js)
  update(dt) { this.t += dt; },
  draw(c) {
    UI.reset();
    const ch = this.ch, done = Save.data.story[ch], pts = [0, 4, 8, 11, 14].map((k) => MAPS[ch % 3][k]);
    c.drawImage(chapterBG(ch), 0, 0);
    if (CH_TINT[ch]) { c.fillStyle = CH_TINT[ch]; c.fillRect(0, 0, W, H); }
    fbegin(c);
    // path
    c.lineCap = 'round'; c.lineJoin = 'round';
    [['rgba(70,45,20,0.55)', 16], ['rgba(214,170,100,0.55)', 9]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); MAPS[ch % 3].forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); });
    pts.forEach(([x, y], lv) => {
      const boss = isBoss(lv), state = lv < done ? 'done' : lv === done ? 'next' : 'locked', r = boss ? 26 : 22, foe = this.foe(ch, lv);
      if (state === 'next') { c.beginPath(); c.arc(x, y, r + 5 + Math.sin(this.t * 5) * 1.5, 0, TAU); c.fillStyle = 'rgba(255,200,60,0.45)'; c.fill(); }
      c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fillStyle = state === 'locked' ? '#2b2b2b' : '#e0a020'; c.fill();
      circleImg(c, enemyThumb(foe, state === 'locked'), x, y, r);
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = 1.2; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke();
      if (state === 'done') { c.beginPath(); c.arc(x + 14, y - 14, 6.5, 0, TAU); c.fillStyle = '#1fa51b'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x + 11, y - 14); c.lineTo(x + 13.5, y - 11.5); c.lineTo(x + 17.5, y - 17); c.stroke(); }
      if (boss) {
        giftIcon(c, x + 22, y - 4, 0.75);
        rrect(c, x - 27, y + 29, 54, 18, 2); c.fillStyle = '#2b2b2b'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#d8d8d8'; c.stroke();
        label(c, 'Boss', x, y + 39, 11, { font: OJ, ls: 1, shadow: false });
      } else label(c, `${ch + 1}-${lv + 1}`, x, y + 30, 11, { font: OJ, ls: 2, stroke: '#1a1a1a', lw: 3 });
      // the enemy's name beside an unlocked node
      if (state !== 'locked') label(c, ENEMIES[foe].name, x + (x > 437 ? -r - 8 : r + 8), y - 2, 9, { font: OJ, ls: 1, align: x > 437 ? 'right' : 'left', stroke: '#1a1a1a', lw: 3 });
      if (state !== 'locked') fhitC(x, y, 30, () => { Sound.play('ui'); Game.toBattle({ ch, lv }); });
      else fhitC(x, y, 22, () => Toast.show(`Clear ${ch + 1}-${done + 1} first`));
    });
    // chapter selector
    for (let k = 0; k < CHAPTERS; k++) {
      const x = 503 + k * 55, y = 352, open = this.unlocked(k), on = k === ch;
      c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fillStyle = open ? '#3a2410' : '#3c3c3c'; c.fill();
      if (open) circleImg(c, enemyThumb(this.foe(k, LEVELS - 1)), x, y, 19);
      else { c.beginPath(); c.arc(x, y, 19, 0, TAU); c.fillStyle = '#5a5a5a'; c.fill(); lockIcon(c, x, y + 1, 1.2); }
      c.beginPath(); c.arc(x, y, 21, 0, TAU); c.lineWidth = on ? 2.6 : 1.4; c.strokeStyle = on ? '#ffb02a' : open ? '#a86a20' : '#9a9a9a'; c.stroke();
      [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(x + s * 13, y - 15); c.lineTo(x + s * 20, y - 26); c.lineTo(x + s * 18, y - 12); c.closePath(); c.fillStyle = open ? '#d9c7a0' : '#8a8a8a'; c.fill(); });
      if (open) { rrect(c, x - 26, y + 15, 52, 21, 2); c.fillStyle = '#f08a10'; c.fill(); label(c, `${Save.data.story[k]}/${LEVELS}`, x, y + 26, 11, { font: OJ, ls: 1 }); }
      fhitC(x, y, 26, () => { if (open) { this.ch = k; Sound.play('ui'); } else Toast.show(`Finish chapter ${k} to unlock`); });
    }
    backBtn(c, 41, 24, () => { Sound.play('ui'); Game.go('lobby'); });
    screenTitle(c, 'STORY MODE', 80, 38);
    label(c, `CHAPTER ${ch + 1}: ${CAMPAIGN[ch].name}`, 80, 60, 10, { font: OJ, ls: 2, align: 'left', color: '#ffd36b' });
    currencyBar(c, 540);
    fend(c);
  },
};

// ============================================================== lobby (Figma "Lobby" 1:568, special offer 1:624)
const Lobby = {
  t: 0, modal: null, heroes: [], flourish: -1,
  slots: [{ x: 632, y: 452, s: 1.08, ring: '#e0a020' }, { x: 826, y: 430, s: 0.9, ring: '#3dd16a' }, { x: 438, y: 430, s: 0.9, ring: '#9a9aa0' }],
  open() { this.modal = null; this.init(); },
  init() {
    this.heroes = ROSTER.map((d) => { const f = new Fighter(d, 0); f.onField = true; return f; });
    FX.clear();
  },
  start(mode) { Sound.play('ui'); Game.toBattle(null, mode || 'versus'); },
  update(dt) {
    this.t += dt;
    this.heroes.forEach((f) => { f.anim += dt; f.t += dt; if (f.state === 'victory' && f.t > 0.9) { f.state = 'idle'; f.t = 0; } });
    FX.update(dt);
  },
  lead(slotIdx) {
    if (slotIdx === 0) return;
    const o = Save.data.order; [o[0], o[slotIdx]] = [o[slotIdx], o[0]]; Save.store();
    const f = this.heroes[o[0]]; f.state = 'victory'; f.t = 0;
    spawnFX(this.slots[0].x); FX.list.forEach((p) => { if (p.y > 440) p.y += 14; });
    Sound.play('swap');
  },
  show(m) { this.modal = m; Sound.play('ui'); if (m === 'offer') this.offerTimer(); },
  offerTimer() { const now = Date.now(); if (!Save.data.offerEnd || Save.data.offerEnd < now) { Save.data.offerEnd = now + 24 * 3600 * 1000; Save.store(); } return Save.data.offerEnd - now; },
  offerHero() { const locked = ROSTER.map((d, i) => i).filter((i) => !owns(i)); return locked.length ? locked[locked.length - 1] : -1; },
  menuItem(c, x, y, lines, icon, fn, dot) {
    badge(c, x, y); icon(x, y);
    if (dot) { c.beginPath(); c.arc(x + 14, y - 14, 5, 0, TAU); c.fillStyle = '#ff2a2a'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#ffffff'; c.stroke(); }
    lines.forEach((s, k) => label(c, s, x, y + 30 + k * 18, 14));
    fhit(x - 46, y - 24, 92, 46 + lines.length * 18, fn);
  },
  draw(c) {
    UI.reset();
    c.drawImage(BG.dojo, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) { const x = (i * 131 + this.t * (6 + (i % 4) * 4)) % W, y = 80 + ((i * 71 + this.t * 10) % 360); c.fillStyle = `rgba(255,220,150,${0.25 + 0.2 * Math.sin(this.t * 2 + i)})`; c.beginPath(); c.arc(x, y, 1.5 + (i % 3), 0, TAU); c.fill(); }
    c.restore();
    const order = Save.data.order;
    [2, 1, 0].forEach((si) => {
      const s = this.slots[si], f = this.heroes[order[si]];
      c.save(); c.translate(s.x, s.y); c.scale(1, 0.26);
      c.beginPath(); c.arc(0, 0, 92 * s.s, 0, TAU); c.fillStyle = rgba(s.ring, 0.25); c.fill();
      c.lineWidth = 8; c.strokeStyle = rgba(s.ring, 0.85); c.stroke();
      c.restore();
      f.x = s.x; f.y = 0; f.facing = si === 1 ? -1 : 1;
      renderFighter(c, f, { gy: s.y, S: s.s });
      UI.add({ x: s.x - 60 * s.s, y: s.y - 285 * s.s, w: 120 * s.s, h: 295 * s.s, fn: () => this.lead(si) });
    });
    drawFX(c, 'back'); drawFX(c, 'front');
    fbegin(c);
    const lead = ROSTER[order[0]];
    label(c, dispName(lead), 432, 324, 12, { font: OJ, ls: 2, color: '#ffe9b0' });
    // settings
    rrect(c, 41, 22, 28, 28, 4); c.fillStyle = '#22d8c8'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0b3f3a'; c.stroke();
    gearIcon(c, 55, 36, 10);
    fhit(33, 14, 44, 44, () => this.show('settings'));
    currencyBar(c, 553);
    this.menuItem(c, 57, 222, ['DAILY', 'QUEST'], (x, y) => questIcon(c, x, y), () => this.show('daily'), Daily.claimable());
    this.menuItem(c, 61, 325, ['SHOP'], (x, y) => giftIcon(c, x, y + 1, 0.9, '#ff5fa2'), () => { Sound.play('ui'); Game.go('shop'); });
    this.menuItem(c, 161, 320, ['SPECIAL', 'OFFER'], (x, y) => giftIcon(c, x, y + 1, 0.9), () => this.show('offer'), this.offerHero() >= 0 && !Save.data.offerBought);
    this.menuItem(c, 279, 317, ['REMOVE', 'ADS'], (x, y) => adsIcon(c, x, y), () => this.show('ads'));
    this.menuItem(c, 560, 327, ['HEROES'], (x, y) => circleImg(c, portraitThumb(order[0]), x, y, 12), () => { Sound.play('ui'); Game.go('heroes'); });
    this.menuItem(c, 667, 325, ['ROADMAP'], (x, y) => mapIcon(c, x, y), () => { Sound.play('ui'); Game.go('roadmap'); });
    const pulse = 1 + Math.sin(this.t * 4) * 0.03;
    c.save(); c.translate(787, 336); c.scale(pulse, pulse); c.translate(-787, -336);
    rrect(c, 745, 298, 85, 74, 12); c.fillStyle = 'rgba(70,45,20,0.6)'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,200,120,0.35)'; c.stroke();
    badge(c, 787, 320); crossedSwords(c, 787, 320, 0.85);
    label(c, 'START', 787, 356, 15);
    c.restore();
    fhit(740, 292, 95, 86, () => this.start());
    this.menuItem(c, 787, 232, ['TRAINING'], (x, y) => stickIcon(c, x, y + 1, 0.55, 'run', '#ffe58a'), () => this.start('training'));
    if (!isTouch) label(c, Pad.active ? `${Pad.name(9)} to start  ·  stick and ${Pad.okName()} to choose  ·  ${Pad.name(8)} for controls` : 'Enter to start  ·  arrows to choose  ·  T for training  ·  F2 for controls', 437, 392, 9, { weight: 500, color: 'rgba(255,240,210,0.75)' });
    if (this.modal) { UI.reset(); UI.add({ x: 0, y: 0, w: W, h: H, fn: () => {} }); this[`draw_${this.modal}`](c); }
    fend(c);
  },
  frame(c, title, x, y, w, h) {
    modalShade(c); stonePanel(c, x, y, w, h); bannerTitle(c, title, x + w / 2, y - 16, Math.min(298, w - 40));
    closeBtn(c, x + w - 8, y + 12, () => { this.modal = null; Sound.play('ui'); });
  },
  draw_offer(c) {
    this.frame(c, 'SPECIAL OFFER', 200, 70, 473, 262);
    const i = this.offerHero(), left = this.offerTimer();
    const hh = Math.floor(left / 3600000), mm = Math.floor((left % 3600000) / 60000), ss = Math.floor((left % 60000) / 1000);
    if (i >= 0 && !Save.data.offerBought) {
      const f = this.heroes[i]; f.x = 330; f.facing = 1;
      c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(330, 200, 10, 330, 200, 110); g.addColorStop(0, rgba(f.E.main, 0.45)); g.addColorStop(1, rgba(f.E.main, 0)); c.fillStyle = g; c.fillRect(220, 90, 220, 220); c.restore();
      renderFighter(c, f, { gy: 285, S: 0.66 });
      label(c, `Time Left: ${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 586, 150, 13);
      c.save(); c.shadowColor = f.E.main; c.shadowBlur = 24 * shK(); rrect(c, 550, 173, 78, 94, 3); c.fillStyle = '#1d3a2a'; c.fill(); c.restore();
      c.save(); rrect(c, 550, 173, 78, 94, 3); c.clip(); c.drawImage(fighterThumb(i), 524, 134, 130, 170); c.restore();
      rrect(c, 550, 173, 78, 94, 3); c.lineWidth = 1.5; c.strokeStyle = '#d8d8d8'; c.stroke();
      label(c, `${dispName(ROSTER[i])} + 300 gems`, 589, 285, 10, { weight: 600 });
      fButton(c, 313, 302, 249, 48, '$10.99', 'orange', () => {
        unlockHero(i); Wallet.add('gems', 300); Save.data.offerBought = true; Save.store(); Sound.play('win');
        Toast.show(`Demo purchase: ${dispName(ROSTER[i])} + 300 gems (no real payment)`, '#68ff17'); this.modal = null;
      });
      label(c, '$20.99', 437, 372, 14);
      c.strokeStyle = '#e0141a'; c.lineWidth = 2; c.beginPath(); c.moveTo(400, 376); c.lineTo(474, 368); c.stroke();
    } else {
      label(c, 'You own every hero. A new offer arrives in', 437, 170, 14);
      label(c, `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 437, 200, 22, { font: OJ, ls: 2 });
    }
  },
  draw_daily(c) {
    this.frame(c, 'DAILY QUESTS', 200, 70, 474, 262);
    const d = Daily.get();
    Daily.QUESTS.forEach((q, k) => {
      const y = 100 + k * 74, have = Math.min(d[q.key], q.goal), done = have >= q.goal, claimed = d.claimed.includes(k);
      creamBox(c, 220, y, 434, 62);
      label(c, q.text, 236, y + 18, 13, { align: 'left', color: '#1a1208', shadow: false });
      rrect(c, 236, y + 34, 220, 12, 6); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fill();
      if (have > 0) { rrect(c, 236, y + 34, 220 * (have / q.goal), 12, 6); c.fillStyle = '#ff8b17'; c.fill(); }
      label(c, `${have}/${q.goal}`, 470, y + 40, 11, { align: 'left', color: '#1a1208', shadow: false });
      (q.reward[0] === 'gems' ? gemIcon : coinIcon)(c, 520, y + 31, 0.8); label(c, `${q.reward[1]}`, 532, y + 32, 12, { align: 'left', color: '#1a1208', shadow: false });
      fButton(c, 568, y + 13, 76, 36, claimed ? 'DONE' : 'CLAIM', claimed ? 'grey' : done ? 'green' : 'grey', !claimed && done ? () => Daily.claim(k) : null, { size: 13 });
    });
  },
  draw_ads(c) {
    this.frame(c, 'REMOVE ADS', 237, 110, 400, 200);
    creamBox(c, 257, 136, 360, 92);
    label(c, Save.data.adsRemoved ? 'Ads are removed. Thank you!' : 'Play with no ad breaks, forever.', 437, 162, 14, { color: '#1a1208', shadow: false });
    label(c, 'This build has no ads yet, so the purchase is a demo.', 437, 186, 11, { color: '#5a4a3a', shadow: false, weight: 500 });
    label(c, 'No real payment is taken.', 437, 204, 11, { color: '#5a4a3a', shadow: false, weight: 500 });
    if (Save.data.adsRemoved) fButton(c, 313, 244, 249, 46, 'ADS REMOVED', 'grey', null);
    else fButton(c, 313, 244, 249, 46, '$2.99', 'orange', () => { Save.data.adsRemoved = true; Save.store(); Sound.play('win'); Toast.show('Demo purchase: ads removed (no real payment)', '#68ff17'); });
  },
  draw_settings(c) {
    this.frame(c, 'SETTINGS', 237, 34, 400, 346);
    const row = (y, name, val, fn, pencil) => {
      creamBox(c, 257, y, 360, 39);
      label(c, name, 273, y + 21, 13, { align: 'left', color: '#1a1208', shadow: false });
      rrect(c, 447, y + 6, 154, 28, 4); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fill();
      label(c, val, 459, y + 21, 12, { align: 'left', color: '#111111', shadow: false, weight: 600 });
      if (pencil) pencilIcon(c, 586, y + 21); else { c.fillStyle = '#111111'; c.beginPath(); c.moveTo(583, y + 16); c.lineTo(591, y + 21); c.lineTo(583, y + 26); c.closePath(); c.fill(); }
      fhit(257, y, 360, 42, fn);
    };
    row(54, 'Display name', Save.data.player, () => askText('Your display name', Save.data.player, 14, (v) => { Save.data.player = v; Save.store(); }), true);
    // Sound cycles On (effects + voices) -> Effects only -> Off
    row(96, 'Sound', !Sound.on ? 'Off' : Voice.on ? 'On' : 'Effects only', () => {
      if (Sound.on && Voice.on) Voice.on = false; else if (Sound.on) Sound.on = false; else { Sound.on = true; Voice.on = true; }
      Save.data.sound = Sound.on; Save.data.voices = Voice.on; Save.store(); Sound.play('ui');
    });
    row(138, 'AI rivals', DIFFS[Save.data.diff], () => { Save.data.diff = (Save.data.diff + 1) % 3; Save.store(); Sound.play('ui'); });
    row(180, 'Effects', Quality.label(), () => { Quality.cycle(); Sound.play('ui'); });
    // Flat, Key light, Fill + rim, Glow + fog (js/lighting.js); saved on this device
    row(222, 'Lighting', Lighting.label(), () => { Lighting.cycle(); Sound.play('ui'); });
    // screen shake, flashes and camera nudges (js/feel.js)
    row(264, 'Screen shake', Feel.name, () => { Feel.cycle(); Sound.play('ui'); });
    creamBox(c, 257, 308, 360, 52, 0.8);
    label(c, `Wins ${Save.data.wins}   ·   Best combo ${Save.data.best} hits`, 437, 324, 12, { color: '#1a1208', shadow: false });
    label(c, `Story: ${Save.data.story.reduce((a, b) => a + b, 0)} of ${CHAPTERS * LEVELS} fights won`, 437, 344, 12, { color: '#1a1208', shadow: false });
  },
};
