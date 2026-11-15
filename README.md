# Inkblade: Night Hunters

A sample 2D tag-team fighting game in a chibi stick-fighter, ink-brush style. It's plain HTML5 canvas with no build step and no dependencies.

Open `index.html` in a browser, or serve the folder (`npx serve .` or `python3 -m http.server`) and load it on a phone in landscape.

## What's in it

- **Lobby**: an amber dojo with your three heroes on numbered rings. Click a hero to make them lead. You can also see win and best-combo counts, switch foe difficulty, turn sound on or off, and open a squad sheet listing every skill.
- **Battle**: a night pond arena with water reflections, fireflies and mist. Two teams of three fight with tag-ins. Resting fighters slowly recover health, and the match ends when one whole team is knocked out.
- **Combat**: a 3-hit basic combo, an air attack, dash with invulnerability frames, four skills per fighter (rush, projectile, launcher, area burst, sky strikes) and an energy ultimate with a cinematic freeze, zoom and name banner. Also hitstop, screen shake, slash arcs, weapon trails, damage numbers and a combo counter.
- **Cast** (all original):
  - Heroes: Sora (water, katana), Hana (blossom, war fan), Kenji (thunder, odachi)
  - Demons: Hollowmaw (shadow, claws), Cinder Oni (fire, club), Veil Witch (frost, sickle)
- **AI** opponent at three difficulty levels. It tags out when low on health and saves its ultimate.
- Sound effects are synthesised with WebAudio, so the game has no asset files. Progress is saved in `localStorage`.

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
- `Battle`, `Lobby` and the main loop
