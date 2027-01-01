# Inkblade: Legends of Africa

A sample 2D tag-team fighting game with block-avatar fighters (rounded, long-limbed and nimble) in an ink-brush style, set in Africa with African heroes and mythology. It's plain HTML5 canvas with no build step and no dependencies.

Play it at **https://dgtechbuilder.github.io/fightgame/** (deployed from `main` by `.github/workflows/pages.yml`), or open `index.html` in a browser, or serve the folder (`npx serve .` or `python3 -m http.server`) and load it on a phone in landscape.

## What's in it

- **Screens from the Figma design** (laid out on its 874 x 402 phone-landscape frames; side-by-side comparisons are in `docs/screens/`):
  - **Loading / title**: the roster on a night savanna with TAP TO PLAY.
  - **Lobby**: your three heroes on rings (click one to make them lead), gems and coins, settings (name, sound, foe difficulty, effects quality, lighting), Daily Quest, Shop, Special Offer, Remove Ads, Heroes, Roadmap, Training (T) and Start.
  - **Heroes**: pick heroes for team slots 1 to 3, filter by region, see Damage, HP, Speed and Breath, buy locked heroes and upgrade levels with coins.
  - **Shop**: Packs (heroes), Gems, Coins and Chests.
  - **Story campaign**: 30 one-on-one fights across 6 chapters, each against a different enemy with its own story scene, powers and fighting style; the fifth fight of each chapter is its boss, and clearing a chapter unlocks the next.
  - **Pause**: rename yourself and the fighters on screen, Resume, Quit and Help.
  - **Economy is local mock state**: coins and gems live in `localStorage`. Gem packs, the special offer and Remove Ads are demo purchases that never take payment.
- **Battle**: a night pond arena with water reflections, fireflies and mist. Two teams of three fight with tag-ins. Resting fighters slowly recover health, and the match ends when one whole team is knocked out, or after 180 seconds, when the team with more total health left wins.
- **Arenas**: every level is three screens wide (3840 units) and seen through the same 1280 x 600 view. The camera follows the pair, both fighters always stay on screen (`CAM.spread` in `js/battle.js` is the furthest apart they can get), and the level ends at a wall on each side. Each of the seven arenas has three layers painted in Blender: sky (moves at 0.1 of the camera), landmark (0.45) and ground (1). Tiles are resized once to the screen's pixels and then copied unscaled, so they stay cheap on low-end phones; small or low-quality screens load the light set (`assets/arenas/lite`, 103 to 166 KB an arena). Sources and the rebuild script are in `tools/arenas`. Fighters are shaded toward the feet and away from the stage's key light, rim-lit in that light's colour, and cast a soft shadow away from it. Low effects quality uses plain fighters.
- **Spacing**: fighters keep a body gap of about 128 px (more for big bosses) and can't stand inside or on top of each other; their hurtboxes are 88 px wide, so blades land at reach. Dashes, rush skills and ultimates may still pass through, and any overlap is pushed out within a few frames. Against a wall the free fighter takes the whole push.
- **Guard and duck**: hold guard to stand and block, or hold down to duck and block low. Lows (shin kick, sweep, slide) get past a standing guard; overheads (Hammer Down, jump attacks) get past a duck; head kicks and spinning backhands sail over a duck. Blocking costs a little chip damage and drains a guard meter (shown under the fighter) that refills when you stop; an empty meter is a guard break. Guarding just before a hit is a **parry**: no damage, and a melee attacker is left open.
- **Dodge**: the dodge button on its own leans out of the way, toward the foe dashes through, away flips back, down rolls under. Slipping a hit shows DODGED!, gives 8 energy and readies the next dodge.
- **Training**: no clock and no KOs, a full ultimate meter, health that refills, and a combo damage readout. The dummy can stand, guard, fight back or duck.
- **Combat**: three attack buttons (light hand, strong hand, kick) whose moves change with the direction held, an air chain, dodges with invulnerability frames, four skills per fighter (rush, projectile, launcher, area burst, sky strikes) and an energy ultimate with a cinematic freeze, zoom and name banner.
- **Hit feel**: hitstop, camera punch-in, screen shake, impact bursts, slash flashes, ink splatter, comic hit words, squash on the victim, a red vignette when you take a heavy hit, and layered hit sounds with a per-element layer and a little reverb.
- **Combos** (named on screen, with ranks from NICE! to LEGENDARY! and a meter bonus):

  | Combo | Input |
  | --- | --- |
  | Triple Cut | J J J |
  | Piercing Lunge | J J, then hold toward the foe + J |
  | Rising Slash | J J, then hold away + J (launches) |
  | Sky Rave | Rising Slash, W to jump-cancel, then J J J in the air (ground bounce) |
  | Meteor Drop | J J J in the air |
  | Gale Slash | Shift then J |
  | Skill Cancel | any hit into a skill |

  Any light hit can go into any other button, and the third hit is always an ender, for example J J N or N N H.

- **Moves** (each with its own animation and effect; numbers are in `ACTIONS`, `js/data.js`):

  | Move | Input | What it does |
  | --- | --- | --- |
  | Uppercut | Down + H | Launches highest; jump after it to follow |
  | Hammer Down | H | Slow overhead, bounces them off the ground |
  | Palm Strike | Toward + H | Shoves them back on their feet |
  | Spinning Backhand | Away + H | High, throws them away |
  | Low, middle, high kick | N N N | Shin, body, then a head kick that knocks down |
  | Push Kick | Toward + N | Pushes them across the stage on their feet |
  | Spinning Heel | Away + N | High and slow, throws the furthest |
  | Leg Sweep | Down + N | Low, trips |
  | Flying Kick | N in the air | Overhead, flies forward |
  | Low jab | Down + J | Quick, leads into the uppercut |
  | Gale Slash, Rising Knee, Slide Tackle | Dash, then J, H or N | Slash, launch, or low trip |

  A second launch in one combo lifts 28% less and a third 50% less, so nobody is juggled for ever.
- **Weapons hit differently** (`WEAPONS` in `js/data.js`): on the triple hit, a staff lifts, a spear or musket drives back, an axe bounces them off the ground, Sango's oshe and clubs throw, claws cut three times and a whip pulls in. Weapons also change reach, throw distance and guard damage on every weapon move. Kicks, palm and knee are the same for everyone.

  Long combos have light damage scaling. The combo list is also on the pause screen and the squad sheet.
- **Cast** (all original):
  - Heroes from African history (free): Mekatilili wa Menza of the Giriama (wind, staff), Queen Nzinga of Ndongo (sun, axe), Shaka of the Zulu (fire, iklwa spear)
  - African mythology (shop): Sango, Yoruba orisha of thunder (double axe oshe), Mami Wata, the water spirit (staff), Anansi, the Akan spider trickster (shadow, claws)
  - Story campaign (`js/campaign.js`), from the slave trade to the end of empire:
    1. The Chained Coast: Chain Raider, The Overseer, Ship Captain, Fort Governor, boss Captain of the Fort (Mombasa, 1593)
    2. Queen Against Empire (Nzinga, 1620s to 1650s): Conquistador, Musketeer, Slave Broker, Iron Captain, boss Governor of Luanda
    3. The Scramble (1884 to 1908): The Map-Maker, Ivory Hunter, Company Agent, Rubber Enforcer, boss The Rubber King
    4. Resistance Rises: Tax Collector (Hut Tax War, 1898), Maxim Gunner, Imperial Officer (Maji Maji, 1905), District Commissioner (Giriama, 1913), boss The Invading General (Adwa, 1896)
    5. Spirits of the Land: Adze, Popobawa, Tokoloshe, Ninki Nanka, boss Grootslang
    6. The Last Stand: Diamond Magnate, Pass-Law Enforcer, Soldier of Fortune, Impundulu, boss The Hollow Emperor
  - Enemies are invaders, slavers, colonial officials and folklore spirits written as archetypes; none is a named real person, and no African people is cast as the enemy
  - Powers: chains (slow), drain, volleys, cannon fire, lightning, armor, shield wall, lifesteal, haste, blink, poison, regeneration, ground quake, darkness and fury. Styles: rusher, brute, sniper, turtle, trickster and duelist
  - Every fight is on one of the seven African stages (Kushaba, Maji Falls, Pwani Coast, Mlima Pass, Jangwani, Msitu, Kilele). Looks use African hair (afro, braids, locs), gele headwraps, crowns, feathers, beads, cowries, and kente, kitenge, shuka and scale patterns.
  - Kids: Amani (fire) and Jabari (water), based on Dean's illustrations in `assets/fighters/`. Names, elements and skills are placeholders.
  - Nyota, the Star Hood (sun, free): redrawn from Dean's reference illustration, signed HANI!FO. Name, story, element and skills are placeholders.
- **Paper characters**: all nine playable fighters are flat 2D storybook art on a bone rig (`js/puppet.js`). Idle, walk, guard, hurt and win are hand-keyed moves; attacks, skills, air moves and knockdowns are worked out from the same `POSES` and `ACTIONS` as the drawn rig, so timing and reach are unchanged. Hair, hats and cloth trail with movement. Campaign enemies still use the drawn rig in `js/rig.js`. To change the art or moves, edit `tools/characters/cast.py`, `chars.py` or `rig.py`, then run `python3 tools/characters/export_game.py` (needs `pip install shapely numpy`). `build_blend.py` makes the matching Blender project from the same files (needs `pip install bpy`).
- **Boons** (`js/boons.js`): from the second fight of each chapter you pick one of three boons, and keep them until the chapter ends. There are nine, and many set each other off: a Talking Drum echo or a Sango's Call bolt also burns if you hold Ember Ink. Each boon adds 7% to the enemy's health, so the chapter still builds to its boss.
- **Boss wind-ups**: a chapter boss shows each skill before it comes out, with its own mark, sound and length (0.38 to 0.62 s). Hitting the boss during the warning stops the skill.
- **Close finishes**: a defeat shows how much health the other side had left.
- **Screen shake** (Settings, `js/feel.js`): Full, Gentle or Off. It also covers flashes and the small camera nudge on heavy hits. `feel.js` is shared with Kunta's other web games.
- **Power-ups** drop onto the stage during fights (`js/powerups.js`): Baobab Fruit (heal), Cowrie Shells (+50 energy), and for 7 seconds Maasai Shield (40% less damage), Talking Drum (25% faster) and Spirit Mask (30% harder hits). Whichever fighter touches it first gets it.
- **AI** opponent at three difficulty levels. It tags out when low on health, saves its ultimate, blocks (more often on harder levels) and pressures a guarding player with multi-hit skills.
- **Lighting looks** (Settings > Lighting, saved on the device): four looks for the fights.

  | Look | What you see |
  | --- | --- |
  | Flat | Even light: no shading on the fighters, no rim, no shadows, no vignette, no glow or fog. Cheapest and plainest to read. |
  | Key light | One hard light from the stage's light side: a strong lit side and dark side on each fighter, darker feet, a longer, darker cast shadow, and the scenery dimmed on the side away from the light. No rim. |
  | Fill + rim (default) | The look the game already had: soft fill so the shadow side stays readable, plus a rim of the stage light's colour along each fighter's edge. |
  | Glow + fog | Fill + rim, plus glow on hits, slashes, bursts, lightning, projectiles, skills, ultimates, power-ups (and whoever holds one) and the stage's own lights (sun, moon, lanterns, lightning), and haze in the stage's horizon colour laid between the arena layers, thickest on the sky. |

  `js/lighting.js` owns the looks (`LIGHTING_LOOKS`, `getLighting()`, `setLighting(id)`, and `applyLighting(stage)`, which `Battle.draw` calls each frame); the choice is kept in `localStorage` under `inkblade-lighting`, and a missing or unknown value means Fill + rim. Glows are cached sprites drawn with additive blending and the fog is cached gradients, so no look allocates per frame. Low effects quality keeps plain fighters in every look; there, Glow + fog keeps the sprite glows (capped lower) and hazes the sky layer only.
- **Effects quality**: auto, high or low, in Settings. Auto drops to low if a battle runs slowly. Press 0 (or add `?fps` to the URL) for an FPS meter.
- Sound effects and character voices are synthesised with WebAudio (voices use formant synthesis: every fighter grunts when hit, cries out when launched or knocked down, screams on KO, shouts on big attacks, skills and ults, and laughs on a win). Settings > Sound cycles On, Effects only (no voices) and Off. The two pictures in `assets/fighters/` are the source art for Amani and Jabari; the game no longer loads them. Progress is saved in `localStorage`.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move / jump | A D / W (or arrows, Space) | Left stick (push up to jump) |
| Duck, guards low | S (or Down) | Pull the stick down |
| Guard (tap just before a hit to parry) | F | Hold the shield button |
| Light hand (hold to combo) | J | Fist button |
| Strong hand | H | Hammer button |
| Kick | N | Boot button |
| Skills 1–4 | K L U I | Four element buttons |
| Dodge (toward, away or down for a dash, flip or roll) | Shift | Runner button |
| Ultimate (100 energy) | O | Star button (left) |
| Tag in a teammate | Q / E | Tap a small portrait |
| Pause | P / Esc | Diamond at top centre |
| Training: switch dummy | T | Tap the training panel |
| FPS meter | 0 | (add `?fps` to the URL) |

## Testing

`tests/smoke.mjs` plays the game in headless Chromium and fails on any JS error. It walks every screen, plays versus on Hard (attacks, skills, dash, guard, tag), forces a time-out, checks what every move, weapon, guard height and dodge does to a training dummy, runs training, a power-up pickup, every fighter on the Heroes screen, every paper character in every state and attack, each lighting look (on high and low effects, the Settings row, and the choice surviving a reload), the story scene and one-on-one campaign fights (all 30 enemies and their powers, a boss enrage), then plays a battle on an iPhone-sized touch screen using the on-screen stick and attack button. GitHub Actions runs it on every push and pull request (`.github/workflows/smoke.yml`).

To run it yourself:

```
npm install --no-save playwright && npx playwright install chromium
node tests/smoke.mjs
```

## Crash reports

The published game can send its errors to [Sentry](https://sentry.io), so a crash on a player's device reaches the team with the browser, the connection and where in the code it happened. It stays off until the repository has the variable `SENTRY_DSN` (*Settings → Secrets and variables → Actions → Variables*; the Sentry project's DSN, from *Project settings → Client Keys*). The Pages deploy then writes it, with the commit as the version, into `js/sentry-config.js`; the committed copy has an empty DSN, so local play sends nothing.

- `js/crash-reports.js` is tiny and runs before the game. The Sentry SDK (`js/vendor/sentry.min.js`, 35 KB gzipped) downloads after the game has loaded, so the start is never slower.
- Reports carry no name, cookies, query string or console messages. In the Sentry project's *Security & Privacy* settings, turn on **Data Scrubber** and **Prevent Storing of IP Addresses**.
- Reports made offline wait on the device (up to 30) and go when the signal returns; at most 25 go per visit. Errors the game logs with `console.error` are reported too.
- Nothing is sent from automated browsers (the smoke test) or with `?nosentry` in the address.
- `js/vendor/sentry.min.js` is built from `tools/sentry-sdk.mjs`: `npm i --no-save @sentry/browser@11.26.0 esbuild@0.24.2 && npx esbuild tools/sentry-sdk.mjs --bundle --minify --format=iife --target=es2017 --legal-comments=none --outfile=js/vendor/sentry.min.js`.

## Code map

The game is split into plain scripts in `js/`, loaded in order by `index.html`. They are classic scripts, not ES modules, so there is still no build step and opening `index.html` straight from disk keeps working. Top-level names (`Battle`, `FX`, `rrect`…) are shared across the files, so a file can only use another file's names at load time if that file comes earlier in the list; inside functions, anything goes.

| File | What's in it |
| --- | --- |
| `js/core.js` | utilities, canvas sizing and safe areas, save data, effects quality, synthesised audio |
| `js/voice.js` | character voices: per-fighter voice profiles and formant-synthesised reaction lines (hurt, launched, knockdown, KO, attack, skill, ult, win) |
| `js/lighting.js` | the lighting looks (Flat, Key light, Fill + rim, Glow + fog): the look table, saving the choice, shading and rim numbers for the fighters, stage key light and fog, and glow sprites |
| `js/data.js` | elements, skills, projectiles, pose keyframes and attack timings |
| `js/rig.js` | the procedural character rig: skeleton, body parts, heads, weapons, and the lit render (shading and rim light) |
| `js/puppet.js` | the paper characters: turns fighter states and `POSES` into bone poses and draws the shapes, portraits and dash ghosts |
| `js/puppet-data.js` | the paper characters' shapes, bones and moves (generated, don't edit by hand) |
| `js/fx.js` | particles and hit effects |
| `js/fighter.js` | `Fighter` state machine (including guard) and the `AI` opponent |
| `js/input.js` | keyboard and touch input, on-screen control layout (`CTRL`) |
| `js/ui.js` | stage backgrounds and shared UI drawing helpers |
| `js/battle.js` | `Battle`: hits, blocking, body spacing, projectiles, follow camera, HUD, touch controls, pause and results |
| `js/economy.js` | profile, roster stats and the mock economy (local only, no real payments) |
| `js/menus.js` | Figma-unit drawing helpers and menu backgrounds |
| `js/screens.js` | `Title`, `Shop`, `Heroes`, `Roadmap` and `Lobby` |
| `js/arena-data.js` | generated: where each arena picture tile goes |
| `js/arenas.js` | the seven arenas: light side, colours and weather of each, loading, sizing and drawing the layers |
| `js/story.js` | boss title card and enrage at half health, and the moving weather over each arena |
| `js/campaign.js` | the story campaign: 6 chapters, 30 enemies with stories, powers and fighting styles, the story scene before each fight |
| `js/powerups.js` | African power-ups that drop onto the stage: spawning, pickup, timed effects and their drawn icons |
| `js/main.js` | scene switching, the main loop, the `window.__inkblade` test hook and boot |

## Game controllers

Connect a controller and press any button: Xbox, PlayStation, Nintendo Switch, 8BitDo and other USB pads, and clip-on phone
controllers all work, with the right button names on screen. On an Xbox / PlayStation pad: X / □ light hand, Y / △ strong hand, B / ○ kick, A / ✕ or up jump,
down duck, RB / R1 dodge, LT / L2 guard, LB / L1 ultimate, and hold RT / R2 for the four skills (face buttons) and tags (d-pad up / down). Select (or F2) lists the controls and sets up a controller whose
buttons come out mixed up. Keyboard and touch still work, and the game pauses if a controller drops out. `js/pad.js` reads the controllers and `js/pads.js` is this game's mapping.
