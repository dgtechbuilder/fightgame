// Inkblade: Story campaign. Thirty fights, one enemy each, across six chapters of African history and folklore.
// Classic script (not a module): top-level names are shared with the other js/ files, loaded in order by index.html.
'use strict';
// ============================================================== chapters
// Enemies are invaders, slavers, colonial officials and folklore spirits. They are archetypes, not named
// real people, and no African people or present-day group is cast as the enemy.
const CAMPAIGN = [
  { name: 'THE CHAINED COAST', era: '1480s to 1600s · the slave trade comes to the coasts' },
  { name: 'QUEEN AGAINST EMPIRE', era: '1620s to 1650s · Nzinga of Ndongo and Matamba' },
  { name: 'THE SCRAMBLE', era: '1884 to 1908 · Africa carved up at a table in Berlin' },
  { name: 'RESISTANCE RISES', era: '1896 to 1914 · Adwa, the Hut Tax War, Maji Maji, Giriama' },
  { name: 'SPIRITS OF THE LAND', era: 'Folklore · the old spirits wake' },
  { name: 'THE LAST STAND', era: 'Diamonds, pass laws, mercenaries, and the end of empire' },
];
// Fighting styles change how the AI moves (fighter.js AI.think) and its base reflexes.
const STYLES = {
  rusher: { label: 'Rusher', text: 'charges in and never lets up', skills: ['rush', 'rise', 'burst', 'wave'], aggr: 0.15, block: -0.05 },
  brute: { label: 'Brute', text: 'slow and heavy, every blow hurts', skills: ['burst', 'rise', 'rush', 'wave'], aggr: 0.1, block: -0.05 },
  sniper: { label: 'Sniper', text: 'keeps away and shoots from range', skills: ['wave', 'rain', 'rush', 'burst'], aggr: -0.1, block: 0 },
  turtle: { label: 'Turtle', text: 'guards a lot and punishes mistakes', skills: ['wave', 'burst', 'rise', 'rush'], aggr: -0.05, block: 0.3 },
  trickster: { label: 'Trickster', text: 'jumps, dashes and strikes from odd angles', skills: ['rush', 'wave', 'rain', 'rise'], aggr: 0.05, block: 0 },
  duelist: { label: 'Duelist', text: 'balanced, patient and precise', skills: ['rush', 'wave', 'rise', 'burst'], aggr: 0, block: 0.12 },
};
// What each power does in a fight (campaignTick, campDamage, campaignOnHit below).
const POWERS = {
  chains: 'Iron chains: melee hits slow you down',
  drain: 'Each hit drains your ultimate energy',
  volley: 'Fires a volley of three shots',
  gatling: 'Fires long bursts of five shots',
  cannon: 'Calls down cannon fire on you',
  storm: 'Calls lightning down on you',
  armor: 'Thick armor: takes less damage',
  shieldwall: 'Raises a shield wall that blocks most damage',
  lifesteal: 'Heals by feeding on every hit',
  haste: 'Moves much faster than you',
  blink: 'Vanishes and reappears behind you',
  poison: 'Hits poison you for a few seconds',
  regen: 'Slowly heals over time',
  quake: 'Shakes the ground: jump or get hit',
  darkness: 'Puts out the light around you',
  fury: 'Hits much harder below half health',
};
// Body presets for the looks below.
const LOOK = {
  officer: { skin: '#e8c3a3', hair: 'shaved', hairColor: '#5a3a1a', coat: '#1f2a4a', coatLen: 58, pattern: 'braid', patternColor: '#d4a640', inner: '#efe6d0', pants: '#22232e', wraps: '#1a1410', sash: '#d4a640', blade: '#dcdcd2', hilt: '#d4a640' },
  raider: { skin: '#6a4a36', hair: 'shaved', hairColor: '#1a1210', acc: 'headband', accColor: '#3a2a1a', coat: '#3a2a1a', coatLen: 46, pattern: null, inner: '#5a4a3a', pants: '#2a2018', wraps: '#4a3a2a', sash: '#7a1a1a', blade: '#9aa0a8', hilt: '#3a2a1a' },
  spirit: { skin: '#2a2236', hair: 'wild', hairColor: '#e8e0ff', coat: '#14101c', coatLen: 50, pattern: 'scales', patternColor: '#d4c0ff', inner: '#2a2236', pants: '#14101c', wraps: '#2a2236', sash: '#d4c0ff', blade: '#d4c0ff', hilt: '#14101c' },
};
const look = (base, o) => Object.assign({}, LOOK[base], o);
// Powers that fire on a timer (the rest are passive).
const TIMED_POWERS = ['volley', 'cannon', 'storm', 'blink', 'quake', 'shieldwall'];
// The thirty enemies, in order. Every fifth one is its chapter's boss.
const ENEMIES = [
  // ---------------------------------------------------------- 1. The Chained Coast
  { name: 'CHAIN RAIDER', title: 'Hunter of the Coast Road', el: 'shadow', hp: 900, speed: 1.08, style: 'rusher', pw: ['chains'], stage: 0, ult: 'Night Raid',
    look: look('raider', { weapon: 'club', blade: '#4a3a2a' }),
    story: 'The 1480s. Foreign ships now anchor below a new stone castle at Elmina on the Gold Coast, and raiders sweep inland to fill them with captives. Their leader is coming for your village tonight. Meet him at the river ford and break the first chain.' },
  { name: 'THE OVERSEER', title: 'Master of the Barracoon', el: 'fire', hp: 1080, speed: 0.88, style: 'brute', pw: ['drain'], stage: 2, ult: 'Iron Lash',
    look: look('raider', { skin: '#d9a88a', hair: 'bob', hairColor: '#3a2a1a', acc: null, coat: '#5a3a22', inner: '#c8b896', weapon: 'whip', blade: '#3a2a1a' }),
    story: 'The captives are held in a barracoon, a pen by the shore, until the next ship comes. The Overseer runs it with a whip and a ring of keys. Take his keys and open every pen before the tide turns.' },
  { name: 'SHIP CAPTAIN', title: 'Captain of the Middle Passage', el: 'water', hp: 960, speed: 1.0, style: 'duelist', pw: ['volley'], stage: 2, ult: 'Broadside',
    look: look('officer', { coat: '#1a2436', acc: 'tricorn', accColor: '#1a1a1a', hair: 'long', hairColor: '#4a3020', weapon: 'saber' }),
    story: 'A ship waits offshore with an empty hold. Its captain means to fill it and sail the Middle Passage to the Americas, a voyage many never survive. Row out at dawn and stop him on the sand.' },
  { name: 'FORT GOVERNOR', title: 'Keeper of the Castle Walls', el: 'fire', hp: 1000, speed: 0.94, style: 'turtle', pw: ['armor', 'cannon'], stage: 2, ult: 'Castle Guns',
    look: look('officer', { coat: '#6a1a1a', acc: 'tricorn', accColor: '#2a1a10', hairColor: '#c8c0b0', hair: 'long', weapon: 'saber' }),
    story: 'Behind thick castle walls, the Governor counts gold and signs away lives. His cannons cover the whole beach. Climb the walls at night and face him on the ramparts.' },
  { name: 'CAPTAIN OF THE FORT', title: 'Lord of the Mombasa Fort', el: 'fire', hp: 1060, speed: 1.0, style: 'duelist', pw: ['armor', 'cannon', 'volley'], stage: 2, ult: 'Harbour Guns', boss: 1.26,
    look: look('officer', { coat: '#2a2a2a', pattern: 'braid', acc: 'morion', accColor: '#b8bcc4', hairColor: '#2a1a10', weapon: 'saber' }),
    story: '1593. On the far side of Africa, a fort rises over Mombasa harbour to seize the Swahili coast and its trade. Its captain fires on every dhow that will not pay him. Take the harbour back for the coast.' },
  // ---------------------------------------------------------- 2. Queen Against Empire
  { name: 'CONQUISTADOR', title: 'Iron Shell of the Kwanza', el: 'frost', hp: 980, speed: 0.92, style: 'turtle', pw: ['shieldwall'], stage: 1, ult: 'Steel March',
    look: look('officer', { coat: '#7a7e88', pattern: null, inner: '#a8acb4', acc: 'morion', accColor: '#c8ccd4', hairColor: '#2a1a10', weapon: 'saber' }),
    story: 'The 1620s, Ndongo. Queen Nzinga has refused to bow to the foreign governor in Luanda. He sends armoured soldiers up the Kwanza River to break her. Hold the river crossing for the Queen.' },
  { name: 'MUSKETEER', title: 'Sharpshooter of the Garrison', el: 'fire', hp: 860, speed: 1.02, style: 'sniper', pw: ['volley'], stage: 1, ult: 'Line of Fire',
    look: look('officer', { coat: '#3a4a2a', pattern: null, acc: 'tricorn', accColor: '#2a2018', hairColor: '#6a4a2a', weapon: 'musket', blade: '#8a8e96', hilt: '#5a3a1a' }),
    story: 'Musketeers hold the cliffs above the falls and shoot anyone who tries to cross. Climb fast and close the distance, or be cut down from afar.' },
  { name: 'SLAVE BROKER', title: 'Keeper of the Black Ledger', el: 'shadow', hp: 920, speed: 1.1, style: 'trickster', pw: ['lifesteal', 'drain'], stage: 2, ult: 'Debt of Blood',
    look: look('officer', { coat: '#2a1a2a', pattern: null, inner: '#efe6d0', acc: 'tricorn', accColor: '#1a1a1a', hair: 'bob', hairColor: '#2a1a10', weapon: 'whip', blade: '#2a1a10' }),
    story: 'Every war the governor starts fills the broker\'s ledger. He buys captives taken in the fighting and ships them west. Burn the ledger and free the column on the road to the coast.' },
  { name: 'IRON CAPTAIN', title: 'Leader of the Hired Column', el: 'thunder', hp: 940, speed: 1.3, style: 'rusher', pw: ['haste'], stage: 5, ult: 'Forced March',
    look: look('officer', { coat: '#4a4a52', pattern: null, acc: 'morion', accColor: '#9aa0a8', hairColor: '#8a6a3a', weapon: 'saber' }),
    story: 'The governor hires a hard captain and a mercenary column to hunt the Queen through the forests of Matamba. He is quick and he never rests. Ambush him under the trees.' },
  { name: 'GOVERNOR OF LUANDA', title: 'Hand of a Foreign Crown', el: 'blossom', hp: 1080, speed: 0.98, style: 'turtle', pw: ['armor', 'shieldwall', 'volley'], stage: 2, ult: 'Royal Decree', boss: 1.28,
    look: look('officer', { coat: '#1a1a1a', pattern: 'braid', inner: '#efe6d0', acc: 'tricorn', accColor: '#1a1a1a', hair: 'long', hairColor: '#d8d0c0', weapon: 'saber' }),
    story: 'The 1640s. Nzinga has made allies and won back her lands, and the governor hides behind the walls of Luanda. End his war on Ndongo and Matamba once and for all.' },
  // ---------------------------------------------------------- 3. The Scramble
  { name: 'THE MAP-MAKER', title: 'Drawer of False Borders', el: 'shadow', hp: 880, speed: 1.06, style: 'trickster', pw: ['blink'], stage: 4, ult: 'Straight Lines',
    look: look('officer', { coat: '#c8b48a', pattern: null, inner: '#efe6d0', acc: 'pith', accColor: '#efe6d0', weapon: 'staff', hilt: '#6a4a2a', blade: '#d4a640' }),
    story: '1884. In Berlin, men gather round a table to carve Africa into colonies without asking a single African. Their map-maker walks ahead of them, drawing straight lines through kingdoms and families. Tear up his map.' },
  { name: 'IVORY HUNTER', title: 'Butcher of the Herds', el: 'frost', hp: 900, speed: 1.0, style: 'sniper', pw: ['poison'], stage: 0, ult: 'Last Herd',
    look: look('officer', { coat: '#8a7a52', pattern: null, inner: '#c8b896', acc: 'pith', accColor: '#d8ccb0', hairColor: '#a87a3a', weapon: 'musket', blade: '#6a6e76', hilt: '#5a3a1a' }),
    story: 'Behind the new borders come the hunters, shooting elephants by the thousand for their ivory. One of them has emptied a whole valley. Track him across the savanna before the last herd falls.' },
  { name: 'COMPANY AGENT', title: 'Signer of False Treaties', el: 'shadow', hp: 940, speed: 1.0, style: 'duelist', pw: ['lifesteal'], stage: 3, ult: 'Fine Print',
    look: look('officer', { coat: '#1a1a1a', pattern: null, inner: '#efe6d0', acc: 'tophat', accColor: '#1a1a1a', hair: 'bob', hairColor: '#8a6a3a', weapon: 'staff', hilt: '#1a1a1a', blade: '#d4a640' }),
    story: 'A charter company agent visits rulers with treaties written in a language they cannot read, then claims their land and mines. Call him out before he takes another kingdom.' },
  { name: 'RUBBER ENFORCER', title: 'Overseer of the Quota', el: 'fire', hp: 1100, speed: 0.86, style: 'brute', pw: ['chains', 'drain'], stage: 5, ult: 'The Quota',
    look: look('officer', { coat: '#e8e4d8', pattern: null, inner: '#c8c4b8', acc: 'kepi', accColor: '#e8e4d8', hairColor: '#3a2a1a', weapon: 'club', blade: '#3a2a1a' }),
    story: 'The 1890s, the Congo. Villages must bring in wild rubber or be punished, and the enforcer counts every basket. Break his post in the forest and end the quota.' },
  { name: 'THE RUBBER KING', title: 'Owner of a Stolen Country', el: 'blossom', hp: 1100, speed: 0.96, style: 'duelist', pw: ['armor', 'lifesteal', 'fury'], stage: 5, ult: 'Private Kingdom', boss: 1.3,
    look: look('officer', { coat: '#3a1a2a', pattern: 'braid', inner: '#efe6d0', acc: 'crown', accColor: '#d4a640', hair: 'long', hairColor: '#c8c0b0', weapon: 'saber' }),
    story: 'He has never set foot in the Congo, yet he calls the whole land his private property. Millions have suffered for his profits, and now the world is starting to hear the truth. Make him answer for it.' },
  // ---------------------------------------------------------- 4. Resistance Rises
  { name: 'TAX COLLECTOR', title: 'Taker of the Hut Tax', el: 'thunder', hp: 900, speed: 1.04, style: 'duelist', pw: ['drain'], stage: 0, ult: 'Every Last Coin',
    look: look('officer', { coat: '#b8a070', pattern: null, inner: '#efe6d0', acc: 'pith', accColor: '#efe6d0', weapon: 'staff', hilt: '#5a3a1a', blade: '#5a3a1a' }),
    story: '1898, Sierra Leone. A new tax on every house must be paid in coin, forcing people to work for the colony. The people rise in the Hut Tax War. Turn the collector away at the village gate.' },
  { name: 'MAXIM GUNNER', title: 'Crew of the Machine Gun', el: 'thunder', hp: 880, speed: 0.96, style: 'sniper', pw: ['volley', 'gatling'], stage: 3, ult: 'Hail of Lead',
    look: look('officer', { coat: '#8a7a52', pattern: null, acc: 'pith', accColor: '#d8ccb0', weapon: 'musket', blade: '#4a4e56', hilt: '#3a2a1a' }),
    story: 'The invaders\' newest weapon fires hundreds of rounds a minute. A gun crew holds the mountain pass to cut down anyone who resists. Get close and silence the gun.' },
  { name: 'IMPERIAL OFFICER', title: 'Commander of the Punitive Column', el: 'fire', hp: 960, speed: 1.02, style: 'duelist', pw: ['cannon'], stage: 1, ult: 'Scorched Earth',
    look: look('officer', { coat: '#d8d4c8', pattern: 'braid', acc: 'kepi', accColor: '#d8d4c8', hairColor: '#8a6a3a', weapon: 'saber' }),
    story: '1905, German East Africa. People rise in the Maji Maji war, trusting sacred water to protect them. A punitive column burns the fields to starve the land. Stop the officer who leads it.' },
  { name: 'DISTRICT COMMISSIONER', title: 'Ruler of the Coast District', el: 'frost', hp: 960, speed: 0.98, style: 'turtle', pw: ['chains', 'shieldwall'], stage: 2, ult: 'Exile Order',
    look: look('officer', { coat: '#efe6d0', pattern: null, inner: '#d8d0c0', acc: 'pith', accColor: '#efe6d0', hairColor: '#c8a060', weapon: 'staff', hilt: '#3a2a1a', blade: '#d4a640' }),
    story: '1913, the Kenyan coast. The commissioner orders Giriama young men into forced labour. Mekatilili wa Menza calls her people to refuse, and he sends her into exile far away. She is walking home. Meet him first.' },
  { name: 'THE INVADING GENERAL', title: 'Commander of the Army at Adwa', el: 'fire', hp: 1100, speed: 1.04, style: 'rusher', pw: ['cannon', 'volley', 'fury'], stage: 3, ult: 'Final Assault', boss: 1.3,
    look: look('officer', { coat: '#1f2a4a', pattern: 'braid', acc: 'kepi', accColor: '#1f2a4a', hairColor: '#d8d0c0', weapon: 'saber' }),
    story: '1 March 1896. An invading army marches into the highlands to conquer Ethiopia. Emperor Menelik II and Empress Taytu have gathered the nation at Adwa. Win the battle that keeps Ethiopia free.' },
  // ---------------------------------------------------------- 5. Spirits of the Land
  { name: 'ADZE', title: 'Firefly Vampire of the Ewe', el: 'fire', hp: 880, speed: 1.12, style: 'trickster', pw: ['lifesteal', 'blink'], stage: 5, ult: 'Swarm of Lights',
    look: look('spirit', { skin: '#5a1a10', hair: 'wild', hairColor: '#ff8a2a', acc: 'eyes', accColor: '#ffd27a', coat: '#3a120a', patternColor: '#ffb13a', sash: '#ffb13a', weapon: 'claws', blade: '#ffb13a' }),
    story: 'With the invaders driven from the valley, old spirits stir in the dark. In Ewe stories the Adze flies as a firefly and feeds on the strength of the living. Catch it before dawn.' },
  { name: 'POPOBAWA', title: 'Bat-Winged Terror of Pemba', el: 'shadow', hp: 940, speed: 1.06, style: 'rusher', pw: ['darkness', 'drain'], stage: 2, ult: 'Lights Out',
    look: look('spirit', { skin: '#241a22', coat: '#1a1424', patternColor: '#6a5a8a', acc: 'horns', accColor: '#3a2a3a', sash: '#ff4a6a', weapon: 'claws', blade: '#ff4a6a' }),
    story: 'On Pemba and Zanzibar, people tell of the Popobawa, a bat-winged spirit that comes at night and steals sleep. When it arrives, the lamps go out. You will have to fight it in the dark.' },
  { name: 'TOKOLOSHE', title: 'Mischief of the Riverbank', el: 'water', hp: 820, speed: 1.28, style: 'trickster', pw: ['blink', 'haste'], stage: 1, ult: 'River Tricks', size: 0.82,
    look: look('spirit', { skin: '#3a4a3a', hair: 'shaved', hairColor: '#1a2a1a', coat: null, pattern: null, pants: '#1a2a1a', wraps: '#3a4a3a', sash: '#7fe0ff', weapon: 'claws', blade: '#7fe0ff' }),
    story: 'In Zulu and Xhosa stories the Tokoloshe is a small, sly river spirit that someone calls up to cause trouble. One has been set loose at the falls. It is tiny, fast and hard to pin down.' },
  { name: 'NINKI NANKA', title: 'Dragon of the Gambia Swamps', el: 'frost', hp: 1040, speed: 0.86, style: 'brute', pw: ['poison', 'armor'], stage: 5, ult: 'Swamp Breath',
    look: look('spirit', { skin: '#3a4a3a', hair: 'shaved', hairColor: '#1d3a2c', coat: '#1d3a2c', pattern: 'scales', patternColor: '#9fffc8', acc: 'horns', accColor: '#2f8a5a', sash: '#9fffc8', weapon: 'claws', blade: '#9fffc8' }),
    story: 'Along the Gambia River, elders warn children never to look at the Ninki Nanka, the great swamp dragon. It has crawled out of the swamp and blocks the forest road.' },
  { name: 'GROOTSLANG', title: 'Serpent of the Richtersveld', el: 'fire', hp: 1160, speed: 0.92, style: 'brute', pw: ['quake', 'regen'], stage: 4, ult: 'Coils of the Earth', boss: 1.34,
    look: look('spirit', { skin: '#6a4a1a', hair: 'shaved', hairColor: '#2a1a0a', coat: '#6a4a1a', pattern: 'scales', patternColor: '#ffe08a', acc: 'horns', accColor: '#ffd27a', sash: '#c8462a', weapon: 'claws', blade: '#ffe08a' }),
    story: 'In the Richtersveld of South Africa, a cave is said to hold the Grootslang, a serpent as old as the world, coiled round a lake of diamonds. Greed for those diamonds has woken it. Face it in the desert.' },
  // ---------------------------------------------------------- 6. The Last Stand
  { name: 'DIAMOND MAGNATE', title: 'Lord of the Big Hole', el: 'blossom', hp: 1000, speed: 0.94, style: 'turtle', pw: ['armor', 'lifesteal'], stage: 4, ult: 'Every Mine Is Mine',
    look: look('officer', { coat: '#1a1a1a', pattern: null, inner: '#efe6d0', acc: 'tophat', accColor: '#1a1a1a', hair: 'bob', hairColor: '#c8a060', weapon: 'staff', hilt: '#1a1a1a', blade: '#e8f4ff' }),
    story: 'The 1870s, Kimberley. A rush for diamonds tears open the earth, and one magnate buys up every mine while the miners are locked in compounds. Break into his strongroom.' },
  { name: 'PASS-LAW ENFORCER', title: 'Keeper of the Pass Book', el: 'frost', hp: 980, speed: 1.0, style: 'turtle', pw: ['chains', 'shieldwall'], stage: 3, ult: 'Show Your Pass',
    look: look('officer', { coat: '#3a4a5a', pattern: null, inner: '#d8d0c0', acc: 'kepi', accColor: '#3a4a5a', hairColor: '#3a2a1a', weapon: 'club', blade: '#2a2a2a' }),
    story: 'Under apartheid, Black South Africans must carry a pass book to move in their own country. In March 1960, police at Sharpeville open fire on people protesting the pass laws. Stand with the marchers and burn the pass.' },
  { name: 'SOLDIER OF FORTUNE', title: 'Hired Gun for Any Empire', el: 'fire', hp: 940, speed: 1.24, style: 'rusher', pw: ['haste', 'volley'], stage: 5, ult: 'Paid in Full',
    look: look('officer', { coat: '#4a5a3a', pattern: null, inner: '#3a4a2a', acc: 'kepi', accColor: '#2a2a2a', hairColor: '#c8a060', weapon: 'musket', blade: '#3a3e46', hilt: '#2a2a2a' }),
    story: 'The 1960s. New nations are winning their freedom, and foreign mercenaries are hired to tear them apart. This soldier of fortune fights for pay, not for any cause. Send him home.' },
  { name: 'IMPUNDULU', title: 'Lightning Bird of the Storm', el: 'thunder', hp: 960, speed: 1.12, style: 'trickster', pw: ['storm', 'blink'], stage: 6, ult: 'Sky Fire',
    look: look('spirit', { skin: '#2a2236', hair: 'wild', hairColor: '#f4f0ff', acc: 'feathers', accColor: '#d4140f', coat: '#14101c', patternColor: '#d4c0ff', sash: '#d4140f', weapon: 'claws', blade: '#fff7c2' }),
    story: 'Before the last battle, the sky itself turns against you. The Impundulu, the lightning bird of Zulu and Xhosa stories, strikes wherever it lands. Climb to the peak through the storm.' },
  { name: 'THE HOLLOW EMPEROR', title: 'Every Empire That Came for Africa', el: 'shadow', hp: 1200, speed: 1.02, style: 'duelist', pw: ['armor', 'storm', 'blink', 'lifesteal'], stage: 6, ult: 'The Long Night', boss: 1.38,
    look: look('officer', { skin: '#c8c0d0', coat: '#0e0a14', pattern: 'braid', patternColor: '#d4a640', inner: '#2a2236', acc: 'crown', accColor: '#d4a640', hair: 'long', hairColor: '#e8e0ff', sash: '#a46bff', weapon: 'saber', blade: '#e6d6ff' }),
    story: 'At the top of Kilele waits the Hollow Emperor, a spirit built from every empire that tried to own Africa: the ships, the maps, the chains and the guns. He is not one man, and he lives only while people forget. Remember everything, and finish it.' },
];
const campN = (ch, lv) => ch * LEVELS + lv;
// A fresh def for enemy n (its own copy, because enrage speeds up the def).
function enemyDef(n) {
  const e = ENEMIES[n], st = STYLES[e.style], names = { rush: 'Charge', wave: 'Shot', rise: 'Uppercut', burst: 'Blast', rain: 'Barrage' };
  return { id: `foe${n}`, name: e.name, title: e.title, el: e.el, hp: e.hp, speed: e.speed, look: Object.assign({}, e.look), skills: st.skills.map((k) => [k, names[k]]), ult: e.ult };
}
function makeEnemy(n, team) {
  const e = ENEMIES[n], f = new Fighter(enemyDef(n), team);
  f.camp = { n, pw: new Set(e.pw), t: {}, q: [], shieldT: 0, fired: {} };
  f.size = e.boss || e.size || 1;
  if (e.boss) f.boss = { name: e.name, title: e.title, ch: Math.floor(n / LEVELS), enraged: false };
  return f;
}
function enemyThumb(n, gray) {
  const key = `e${n}${gray ? 'g' : ''}`;
  if (Thumbs[key]) return Thumbs[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const f = new Fighter(enemyDef(n), 0); f.anim = 0.6;
  drawPortrait(cv.getContext('2d'), f, 48, 48, 46, 1);
  if (gray) grayifySafe(cv);
  return (Thumbs[key] = cv);
}
// Story fights: one enemy, scaled up the further in it is.
function setupCampaignFight(B, st) {
  const n = campN(st.ch, st.lv), e = ENEMIES[n], f = makeEnemy(n, 1);
  B.campN = n;
  B.teams[1] = { f: [f], active: 0, swapCd: 0 };
  const hpK = (1.25 + n * 0.03) * (e.boss ? 1.15 : 1);
  f.maxHp = f.hp = f.hpShow = Math.round(e.hp * hpK);
  f.pow = (0.8 + n * 0.012) * (e.boss ? 1.08 : 1);
  const S = STYLES[e.style];
  B.ai.style = e.style; B.ai.aggr = clamp(B.ai.aggr + S.aggr, 0.2, 0.95); B.ai.blockP = clamp(B.ai.blockP + S.block, 0.05, 0.85);
  B.bgCh = e.stage; stageBG(B.bgCh); stageLayers(B.bgCh);
  B.introLen = e.boss ? BOSS_INTRO : 0.9;
}

// ============================================================== powers in a fight
function campaignTick(B, dt) {
  for (const f of B.teams[0].f) {
    if (f.slowT > 0) f.slowT -= dt;
    if (f.poisonT > 0) { f.poisonT -= dt; if (f.onField && f.hp > 1 && f.state !== 'ko') f.hp = Math.max(1, f.hp - f.maxHp * 0.016 * dt); }
  }
  const e = B.teams[1].f[0], P = B.active(0);
  if (!e || !e.camp || !e.onField || e.hp <= 0 || e.state === 'ko') return;
  const C = e.camp, has = (k) => C.pw.has(k), free = e.state === 'idle' || e.state === 'walk';
  if (C.shieldT > 0) C.shieldT -= dt;
  if (has('regen') && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.006 * dt);
  // queued volley shots
  for (let i = C.q.length - 1; i >= 0; i--) {
    C.q[i] -= dt;
    if (C.q[i] <= 0) {
      C.q.splice(i, 1);
      if (P.onField) e.facing = P.x > e.x ? 1 : -1;
      B.spawnProj(e); const p = B.proj[B.proj.length - 1]; p.dmg *= 0.42; p.r *= 0.62; p.y = e.y + 120 + rand(-12, 12);
    }
  }
  const every = (k, sec, fn) => {
    if (!has(k)) return;
    C.t[k] = (C.t[k] ?? sec * rand(0.45, 0.7)) - dt;
    if (C.t[k] > 0) return;
    if (fn() === false) C.t[k] = 0.4; else { C.t[k] = sec * rand(0.85, 1.15); C.fired[k] = (C.fired[k] || 0) + 1; }
  };
  every('volley', has('gatling') ? 3.8 : 4.6, () => {
    if (!free || !P.onField) return false;
    const n = has('gatling') ? 5 : 3, gap = has('gatling') ? 0.13 : 0.24;
    for (let i = 0; i < n; i++) C.q.push(0.15 + i * gap);
    FX.add({ type: 'text', x: e.x, y: GROUND - e.y - 270 * (e.size || 1), text: 'VOLLEY', size: 22, color: e.E.light, life: 0.8 });
  });
  every('cannon', 7, () => { if (!P.onField) return false; B.spawnStrikes(e); });
  every('storm', 6, () => { if (!P.onField) return false; B.spawnStrikes(e); B.bolt(P.x + rand(-160, 160), e.E.light); B.flash = 0.12; B.flashColor = e.E.light; Sound.play('zap'); });
  every('blink', 6.5, () => {
    if (!free || !P.onField || Math.abs(P.x - e.x) < 220) return false;
    const puff = (x) => { for (let i = 0; i < 10; i++) FX.add({ type: 'smoke', x: x + rand(-30, 30), y: GROUND - rand(20, 200), vx: rand(-60, 60), vy: rand(-80, 0), life: rand(0.4, 0.7), size: rand(10, 18), color: e.E.light }); };
    puff(e.x); e.x = clamp(P.x - P.facing * 95, LEFT, RIGHT); e.facing = P.x > e.x ? 1 : -1; puff(e.x); Sound.play('swap');
  });
  every('quake', 6.5, () => {
    if (!free || !P.onField) return false;
    B.shake = 16; Sound.play('boom');
    for (let i = 0; i < 3; i++) FX.add({ type: 'ring', x: e.x, y: GROUND + 4, life: 0.5 + i * 0.15, size: 20, r1: 520, w: 10, flat: 0.18, color: i % 2 ? e.E.light : e.E.main, layer: 'back' });
    if (P.y < 20 && Math.abs(P.x - e.x) < 560) B.applyHit(e, P, { dmg: 36, kb: 200, stun: 0.5, pop: 420, dir: Math.sign(P.x - e.x) || 1, hy: 40, proj: true, aoe: true });
  });
  every('shieldwall', 7.5, () => {
    C.shieldT = 2.5; Sound.play('ui');
    FX.add({ type: 'ring', x: e.x, y: GROUND - e.y - 120, life: 0.5, size: 30, r1: 140, w: 10, color: e.E.light });
  });
}
// Damage multiplier from campaign powers (in Battle.applyHit).
function campDamage(att, def) {
  let m = 1;
  if (def.camp) { if (def.camp.pw.has('armor')) m *= 0.8; if (def.camp.shieldT > 0) m *= 0.25; }
  if (att.camp && att.camp.pw.has('fury') && att.hp < att.maxHp * 0.5) m *= 1.3;
  return m;
}
// After a hit lands (in Battle.applyHit).
function campaignOnHit(B, att, def, dmg, h) {
  if (!att.camp || def.team !== 0) return;
  const pw = att.camp.pw;
  if (pw.has('lifesteal')) att.hp = Math.min(att.maxHp, att.hp + dmg * 0.25);
  if (pw.has('drain')) def.energy = Math.max(0, def.energy - 12);
  if (pw.has('chains') && !h.proj) def.slowT = 2.5;
  if (pw.has('poison')) def.poisonT = 3;
}
const campSpeed = (f) => (f.slowT > 0 ? 0.6 : 1);
// Marks on a fighter: chains, poison and the shield wall.
function drawCampMarks(c, f, t) {
  if (f.slowT > 0 && f.state !== 'ko') {
    c.save(); c.strokeStyle = '#9aa0a8'; c.lineWidth = 4;
    for (let i = 0; i < 7; i++) { const a = t * 2 + (i * TAU) / 7; c.beginPath(); c.ellipse(f.x + Math.cos(a) * 36, GROUND - 22 + Math.sin(a) * 6, 7, 4, a, 0, TAU); c.stroke(); }
    c.restore();
  }
  if (f.poisonT > 0 && f.state !== 'ko' && Math.random() < 0.4) FX.add({ type: 'dot', x: f.x + rand(-30, 30), y: GROUND - f.y - rand(40, 200), vx: 0, vy: rand(-120, -50), life: 0.6, size: rand(3, 6), color: pick(['#5fd69a', '#9fffc8']) });
  if (f.camp && f.camp.shieldT > 0 && f.onField) {
    const s = f.size || 1, cy = GROUND - f.y - 115 * s, k = 0.6 + 0.4 * Math.sin(t * 12);
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(f.E.light, 0.35 + 0.3 * k); c.lineWidth = 6;
    c.beginPath(); c.ellipse(f.x, cy, 80 * s, 130 * s, 0, 0, TAU); c.stroke();
    c.fillStyle = rgba(f.E.main, 0.12); c.fill(); c.restore();
  }
}
// Popobawa puts out the light: only a circle around the player stays lit (screen space, after the world).
function drawCampaignOverlay(c, B) {
  const e = B.teams[1] && B.teams[1].f[0];
  if (!e || !e.camp || !e.camp.pw.has('darkness') || e.hp <= 0 || B.phase === 'story') return;
  const P = B.active(0), z = B.cam.z, px = (P.x - B.cam.x) * z + W / 2, py = (GROUND - P.y - 110 - B.cam.y) * z + H / 2;
  const g = c.createRadialGradient(px, py, 140 * z, px, py, 340 * z);
  g.addColorStop(0, 'rgba(4,2,10,0)'); g.addColorStop(1, 'rgba(4,2,10,0.84)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

// ============================================================== story scene before each fight
function drawStoryCard(c, B) {
  if (B.boonOffer) { drawBoonPick(c, B); return; }
  const n = B.campN, e = ENEMIES[n], ch = Math.floor(n / LEVELS), lv = n % LEVELS, f = B.teams[1].f[0];
  const k = easeOut(clamp(B.pt / 0.35, 0, 1));
  UI.add({ x: 0, y: 0, w: W, h: H, fn: () => B.beginFight() });
  c.save(); c.globalAlpha = k;
  c.fillStyle = 'rgba(6,8,14,0.78)'; c.fillRect(0, 0, W, H);
  fbegin(c);
  stonePanel(c, 70, 16, 734, 370);
  label(c, `CHAPTER ${ch + 1}  ·  ${CAMPAIGN[ch].name}`, 437, 38, 14, { font: OJ, ls: 3, color: '#ffd36b' });
  label(c, CAMPAIGN[ch].era, 437, 56, 9, { weight: 500, color: 'rgba(255,255,255,0.75)' });
  // enemy
  const px = 178, py = 160;
  c.beginPath(); c.arc(px, py, 66, 0, TAU); c.fillStyle = f.E.dark; c.fill();
  circleImg(c, enemyThumb(n), px, py, 62); ringFrame(c, px, py, 62, e.boss ? '#ffd36b' : f.E.light, 4);
  if (e.boss) { rrect(c, px - 34, py + 52, 68, 20, 3); c.fillStyle = '#d4140f'; c.fill(); label(c, 'BOSS', px, py + 62, 11, { font: OJ, ls: 2 }); }
  label(c, e.name, px, 254, e.name.length > 16 ? 13 : 16, { font: OJ, ls: 2 });
  wrapText(c, e.title, px, 274, 190, 12, 9, { align: 'center', color: f.E.light });
  label(c, `FIGHT ${n + 1} OF ${ENEMIES.length}`, px, 318, 10, { font: OJ, ls: 2, color: 'rgba(255,255,255,0.7)' });
  // story, powers, style
  creamBox(c, 290, 76, 492, 236);
  wrapText(c, e.story, 306, 96, 460, 16, 11, { color: '#1a1208', shadow: false });
  const S = STYLES[e.style];
  let y = 214;
  label(c, 'POWERS', 306, y, 10, { align: 'left', color: '#9a1a0a', shadow: false });
  e.pw.forEach((p) => { label(c, `·  ${POWERS[p]}`, 366, y, 10, { align: 'left', color: '#1a1208', shadow: false, weight: 500 }); y += 15; });
  y += 4;
  label(c, 'STYLE', 306, y, 10, { align: 'left', color: '#9a1a0a', shadow: false });
  label(c, `${S.label}: ${S.text}`, 366, y, 10, { align: 'left', color: '#1a1208', shadow: false, weight: 500 });
  fButton(c, 467, 322, 170, 44, 'FIGHT', 'red', () => B.beginFight());
  label(c, isTouch ? 'Tap anywhere to fight' : Pad.active ? `Press ${Pad.okName()} to fight` : 'Press Enter or tap to fight', 380, 344, 9, { weight: 500, color: 'rgba(255,255,255,0.7)' });
  if (lv === 0 && ch === 0) label(c, 'Defeat all 30 enemies to free the land', 437, 378, 9, { weight: 600, color: '#ffd36b' });
  fend(c);
  c.restore();
}
// Line on the result screen after a campaign fight.
function campaignResultLine(B) {
  const n = B.campN, e = ENEMIES[n];
  if (!B.result.win) return `${e.name} still stands. Try again.`;
  if (n === ENEMIES.length - 1) return 'The Hollow Emperor falls. Africa remembers. The campaign is complete.';
  return `${e.name} is defeated.  Next: ${ENEMIES[n + 1].name}`;
}
