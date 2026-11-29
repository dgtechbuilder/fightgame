# Inkblade: Night Hunters

A sample 2D tag-team fighting game with block-avatar fighters (rounded, long-limbed and nimble) in an ink-brush style. It's plain HTML5 canvas with no build step and no dependencies.

Play it at **https://dgtechbuilder.github.io/fightgame/** (deployed from `main` by `.github/workflows/pages.yml`), or open `index.html` in a browser, or serve the folder (`npx serve .` or `python3 -m http.server`) and load it on a phone in landscape.

## What's in it

- **Lobby**: an amber dojo with your three heroes on numbered rings. Click a hero to make them lead. You can also see win and best-combo counts, switch foe difficulty, turn sound on or off, open a squad sheet listing every skill, or start training (T).
- **Battle**: a night pond arena with water reflections, fireflies and mist. Two teams of three fight with tag-ins. Resting fighters slowly recover health, and the match ends when one whole team is knocked out, or after 180 seconds, when the team with more total health left wins.
- **Guard**: hold guard to block hits from the front for a little chip damage. Blocking drains a guard meter (shown under the fighter) that refills when you stop; an empty meter is a guard break. Guarding just before a hit is a **parry**: no damage, and a melee attacker is left open.
- **Training**: no clock and no KOs, a full ultimate meter, health that refills, and a combo damage readout. The dummy can stand, guard or fight back.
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
- **AI** opponent at three difficulty levels. It tags out when low on health, saves its ultimate, blocks (more often on harder levels) and pressures a guarding player with multi-hit skills.
- **Effects quality**: auto, high or low, in the pause menu. Auto drops to low if a battle runs slowly. Press F (or add `?fps` to the URL) for an FPS meter.
- Sound effects are synthesised with WebAudio, so the game has no asset files. Progress is saved in `localStorage`.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move / jump | A D / W (or arrows, Space) | Left stick (push up to jump) |
| Guard (tap just before a hit to parry) | S (or Down) | Pull the stick down |
| Attack (hold to combo) | J | Fist button |
| Skills 1–4 | K L U I | Four element buttons |
| Dash | Shift | Runner button |
| Ultimate (100 energy) | O | Star button (left) |
| Tag in a teammate | Q / E | Tap a small portrait |
| Pause | P / Esc | Diamond at top centre |
| Training: switch dummy | T | Tap the training panel |
| FPS meter | F | (add `?fps` to the URL) |

## Code map

Everything lives in `game.js`, in this order:

- data: elements, characters, skills
- pose keyframes and actions with hit timings
- the procedural character rig and drawing
- the FX system
- `Fighter`, `AI` and input
- background painters
- `Battle`, `Lobby` and the main loop
