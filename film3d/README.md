# film3d: 3D toon sample in the style of Masti Nagar

Code-only 3D (three.js in headless Chromium, software rendering). Deterministic: every frame is `draw(t)`.

- `src/kit.js` toon materials, ink outlines, bendable tubes, depth of field, bloom
- `src/chars.js` Mastu and the devil: IK limbs, fingers, painted faces, cape
- `src/sets.js` lane and house, bedroom, window, quilt, dust
- `src/film.js` shot list, acting, cameras, captions
- `sound.py` voice timing, mouth levels, music and effects (needs the Episode 1 work folder and a `scream.mp3` take)
- `render.mjs` stills (`--t=1,2`) or a video segment (`--from --to --fps`); `--scale=.4` for quick previews

Run `npm install` here first. Render segments in parallel, join them with ffmpeg, then add `mix.wav`.

## Episode 1, complete (about 82 s)

Six scenes played as long takes: roof to window, bedtime, the window, the bargain, the kitchen, the shadow.

- `ep01/plan.json` line times, captions and cue times: change timing here; `warp` maps film time to cut time (holds for longer lines), `film` pins a line to a film time
- `ep01/sound.py EP01_WORK_DIR OUT_DIR` (run from `film3d/`) writes `mix.wav` and `data.json`; `inst.py` holds the synths
- `src/ep01.js` acting, cameras and captions
- `src/chars.js` also has Dadaji, Mummy, half-devil Mastu, the cat and the false teeth; `src/sets.js` the kitchen, rocking chair and smoke
- `src/sheet.js` character turnaround (`--t=0,1,2,3,4,5`)

`draw(T)` takes film time. Story time in `plan.json` is film time plus `skip`, held still for two inserted beats: the clock (`clock` s, at `window`) and the slow change into half a devil (`morphLen` s, at `merge`). `--t=-1` draws the cover picture.

## Episode 2, complete (76.6 s)

- `ep02/plan.json` line times, captions, cues, all in film time (no warp); `ep02/sound.py EP02_WORK_DIR OUT_DIR` writes `mix.wav` and `data.json`
- `src/ep02.js` acting and cameras; `src/sets2.js` fridge with stairs, the fall, the office below; `src/stage.js` shared camera, caption and walk tools for new episodes
- `src/chars.js` also has Papa, the clerk (`BABU`), junior devils (`IMP`) and Queen Mummy (`{ queen: 1 }`); `sheet.js` shows them with data `{"set2":1}`
- Final sound: `python3 pipeline/episode_sounds.py episodes/ep02 SOUNDS` (ElevenLabs effects, bed and tune, cached), then `ep02/mix.py WORK SOUNDS OUT.wav`. `ep02/sound.py` still makes `data.json` for the picture. The sound files are not in the repo; reuse them in later episodes instead of buying new takes.
- `src/crowd.js` ghosts, tiny devils, popcorn, papers. The film ends on a cliffhanger (`twist`) for episode 3. `--t=-1` draws the cover.

## Episode 3
Two Papas, three questions, and a chase over the roofs on a flying rolling pin. `src/ep03.js`: `SHOTS` are the kitchen shots in story time, each with its own angle (`cam`, or `orbit` to turn round a point); `dive`, `dropShot` and `skyScene` are scenes inserted between them. `ep03/plan.json` `edit` says what plays when; `ep03/edit.py` turns story time ("sky+1.5" = 1.5 s into that scene) into film time.
Run from `film3d/`: `ep03/data.py WORK_DIR`, `ep03/mix.py WORK_DIR SOUNDS_DIR OUT.wav`, then `render.mjs src/ep03.js`. `--t=-1` draws the cover. Render four parts at once and join them.
