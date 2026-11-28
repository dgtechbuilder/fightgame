# Inkblade: Night Hunters

A sample 2D tag-team fighting game with block-avatar fighters (rounded, long-limbed and nimble) in an ink-brush style. It's plain HTML5 canvas with no build step and no dependencies.

Open `index.html` in a browser, or serve the folder (`npx serve .` or `python3 -m http.server`) and load it on a phone in landscape.

## What's in it

- **Screens from the Figma design** (laid out on its 874 x 402 phone-landscape frames; side-by-side comparisons are in `docs/screens/`):
  - **Loading / title**: the roster on a night savanna with TAP TO PLAY.
  - **Lobby**: your three heroes on rings (click one to make them lead), gems and coins, settings, Daily Quest, Shop, Special Offer, Remove Ads, Heroes, Roadmap and Start.
  - **Heroes**: pick heroes for team slots 1 to 3, filter by region, see Damage, HP, Speed and Breath, buy locked heroes and upgrade levels with coins.
  - **Shop**: Packs (heroes), Gems, Coins and Chests.
  - **Story roadmap**: 7 chapters of 15 levels with bosses every fifth level; clearing a chapter unlocks the next.
  - **Pause**: rename yourself and the fighters on screen, Resume, Quit and Help.
  - **Economy is local mock state**: coins and gems live in `localStorage`. Gem packs, the special offer and Remove Ads are demo purchases that never take payment.
- **Battle**: a night pond arena with water reflections, fireflies and mist. Two teams of three fight with tag-ins. Resting fighters slowly recover health, and the match ends when one whole team is knocked out.
- **Combat**: a branching basic chain, an air chain, dash with invulnerability frames, four skills per fighter (rush, projectile, launcher, area burst, sky strikes) and an energy ultimate with a cinematic freeze, zoom and name banner.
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

  Long combos have light damage scaling. The combo list is also on the pause screen and the squad sheet.
- **Cast** (all original):
  - Heroes: Sora (water, katana), Hana (blossom, war fan), Kenji (thunder, odachi)
  - Demons: Hollowmaw (shadow, claws), Cinder Oni (fire, club), Veil Witch (frost, sickle)
  - Kids: Amani (fire) and Jabari (water), drawn from Dean's illustrations in `assets/fighters/`. They are image sprites animated with lean, bob and tilt rather than the procedural rig. Names, elements and skills are placeholders.
- **AI** opponent at three difficulty levels. It tags out when low on health and saves its ultimate.
- Sound effects are synthesised with WebAudio. The only asset files are the two character pictures in `assets/fighters/`. Progress is saved in `localStorage`.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move / jump | A D / W (or arrows, Space) | Left stick (push up to jump) |
| Attack (hold to combo) | J | Fist button |
| Skills 1–4 | K L U I | Four element buttons |
| Dash | Shift | Runner button |
| Ultimate (100 energy) | O | Star button (left) |
| Tag in a teammate | Q / E | Tap a small portrait |
| Pause | P / Esc | Diamond at top centre |

## Code map

Everything lives in `game.js`, in this order:

- data: elements, characters, skills
- pose keyframes and actions with hit timings
- the procedural character rig and drawing
- the FX system
- `Fighter`, `AI` and input
- background painters
- `Battle`
- roster, economy, daily quests and the menu screens (`Title`, `Shop`, `Heroes`, `Roadmap`, `Lobby`)
- the main loop
