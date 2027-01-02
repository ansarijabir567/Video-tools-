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

## Episode 2
Papa follows Mummy through the fridge to the office below; she flies him home on her rolling pin.
- `ep02/plan.json` line times, captions, cues in story time; `edit` inserts `hook` (the opening in the air), `stop` (time stands still), `sky` (the ride home) and `cta`. `ep02/edit.py` turns story time into film time.
- `src/ep02.js` acting; cameras are cut lists for `shots` in `src/stage.js` (straight moves, or turns round a point). `src/sets2.js` fridge with stairs, the fall, the office.
- Run from `film3d/`: `ep02/data.py WORK_DIR`, `ep02/mix.py WORK_DIR SOUNDS_DIR OUT.wav`, then `render.mjs src/ep02.js`. `bed`, `music`, `music2` and most effects are the Episode 3 files, reused. `--t=-1` draws the cover.

## Episode 3
Two Papas, three questions, and a chase over the roofs on a flying rolling pin. `src/ep03.js`: `SHOTS` are the kitchen shots in story time, each with its own angle (`cam`, or `orbit` to turn round a point); `dive`, `dropShot` and `skyScene` are scenes inserted between them. `ep03/plan.json` `edit` says what plays when; `ep03/edit.py` turns story time ("sky+1.5" = 1.5 s into that scene) into film time.
Run from `film3d/`: `ep03/data.py WORK_DIR`, `ep03/mix.py WORK_DIR SOUNDS_DIR OUT.wav`, then `render.mjs src/ep03.js`. `--t=-1` draws the cover. Render four parts at once and join them.

## Papa's hacks 1: fridge as an AC
Papa sits at an open fridge; Mummy explains with a bucket of water why the room gets hotter. `src/jugaad01.js`: `cast` (acting), `wet` (water that turns into heat), `lift` (the bucket in the fridge), `air` (cold air, arrows), cameras in `scene`; the opening 5 s is a teaser before the story goes back two hours. `src/heat.js` (the heat characters), `src/banner.js` (channel banner: `--t=0 --w=2560 --h=1440`).
Times follow the voices: `jugaad01/plan.json` gives each line its gap after the one before, and every cue in the code is tied to a line's start or end.
Run from `film3d/`: `jugaad01/data.py WORK_DIR`, `jugaad01/mix.py WORK_DIR SOUNDS_DIR OUT.wav`, then `render.mjs src/jugaad01.js`. `--t=-1` draws the cover. The 32 to 34 degree readings are illustrative.

## Episode 4

"फ़ोन वाला पापा!" (`src/ep04.js`). Line times follow the voices: `ep04/plan.json` holds the gaps, the code uses `c[id]` / `e[id]`.

- Run from `film3d/`: `ep04/data.py WORK_DIR`, `ep04/mix.py WORK_DIR SOUNDS_DIR OUT.wav`, then `render.mjs src/ep04.js`. `--t=-1` draws the cover. Sounds are the files of Episodes 2 and 3 plus `episodes/ep04/sounds.json`.
- New here: the steel plate ride (`slide`), the plate towers, the wall clock (`time(minutes)`) and the big horned face (`giantAt`), for reuse in Episode 5.
