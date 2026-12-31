# film3d: 3D toon sample in the style of Masti Nagar

Code-only 3D (three.js in headless Chromium, software rendering). Deterministic: every frame is `draw(t)`.

- `src/kit.js` toon materials, ink outlines, bendable tubes, depth of field, bloom
- `src/chars.js` Mastu and the devil: IK limbs, fingers, painted faces, cape
- `src/sets.js` lane and house, bedroom, window, quilt, dust
- `src/film.js` shot list, acting, cameras, captions
- `sound.py` voice timing, mouth levels, music and effects (needs the Episode 1 work folder and a `scream.mp3` take)
- `render.mjs` stills (`--t=1,2`) or a video segment (`--from --to --fps`); `--scale=.4` for quick previews

Run `npm install` here first. Render segments in parallel, join them with ffmpeg, then add `mix.wav`.
