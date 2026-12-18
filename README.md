# Video toolchain: quick reference

| Tool | Where | Run it |
|---|---|---|
| FFmpeg 6.1.1 | /usr/bin/ffmpeg | `ffmpeg ...` (x264, x265, libass, opus, mp3, vpx) |
| whisper.cpp (base.en) | whisper.cpp/ | `whisper-transcribe clip.mp4` → clip.json + clip.srt (one word per entry) |
| words for Remotion | bin/whisper2words.py | `python3 bin/whisper2words.py clip.json words.json` |
| yt-dlp | pip | `yt-dlp -f "bv*+ba/b" URL` (needs network access to the site) |
| Remotion 4.0.549 | remotion/ | `cd remotion && npx remotion render src/index.ts KineticCaptions out.mp4 --props=props.json` |
| HyperFrames 0.10.25 | hyperframes/ | `cd hyperframes/card-test && npx hyperframes render . -o out.mp4` |

Remotion props: `{"title": "...", "words": [{"text","start","end"}], "audio": "file-in-remotion/public"}`.
Remotion and HyperFrames use the pre-installed Chromium in /opt/pw-browsers.
HyperFrames compositions must load GSAP from `vendor/gsap.min.js`, because the jsDelivr CDN is blocked.
HyperFrames telemetry is disabled.
More Whisper models: `cd whisper.cpp && bash models/download-ggml-model.sh small.en`

## Reel pipeline (`pipeline/`): trim → transitions → Hindi captions → music + SFX

```bash
pipeline/run_all.sh /path/to/video.mp4 projects/myclip   # 1st run: cuts, transitions, transcript -> captions_auto.json
# review captions_auto.json, save as projects/myclip/captions.json, then:
pipeline/run_all.sh /path/to/video.mp4 projects/myclip   # 2nd run: music, SFX, Remotion render -> final_reel.mp4
```

| Step | Script | What it does |
|---|---|---|
| 1 | `01_find_cuts.py` | FFmpeg silencedetect → keeps speech with padding (`--min-gap`, `--pad`, `--noise`) |
| 2 | `02_cut_and_transition.py` | Trims pieces, alternating 110% punch-in, 0.25 s cross-dissolves, fade in/out, colour grade (`--grade`, default contrast 1.12 / saturation 1.3), `--lossless` intermediate → `edited.mp4` + `timeline.json` |
| 2b | `02b_level_voice.py` | Voice cleanup + levelling: high-pass, denoise, 5:1 compressor, dynaudnorm, limiter, fixed gain to -16 LUFS |
| 3 | `03_transcribe_hindi.sh` | whisper.cpp `small` model, Hindi, Silero VAD, word timings |
| 3b | `words_to_phrases.py` | Groups words into caption phrases, drops Whisper repeat-loops |
| 4 | `04_make_music_sfx.py` | Generates original music (C-G-Am-F, 100 BPM) + whoosh/pop/shutter SFX |
| 4g | `04g_ghost_music_sfx.py` | Horror variant of step 4: D-minor drone + wind + music-box tune, and tap, ding, swoosh, powerdown, knock, bats, scratch, slam, fire, rewind, thunder, creak, payal (anklet bells), heartbeat, hit, buzz (flickering light), riser, sting |
| 4c | `04c_comedy_music_sfx.py` | Comedy variant of step 4: bouncy 112 BPM F-major plucked-string theme + bassoon bass + light drums, `--sneak A B` (tiptoe pattern), `--stop A B` (music drops out before a punchline), `--big A` (fuller ending); SFX boing, pop, scratch, whoosh, swoosh, ding, tap, rimshot, dundun, slideup/slidedown, boom, click (door latch), shutter, crunch, zip, wahwah (sad trombone), bonk, sparkle, tada, punch, bell (boxing), error (beep) |
| 4m | `04m_gm_music_sfx.py` | Same comedy score and options as 4c but played on real recorded instruments (MIDI via mido, rendered by FluidSynth with the FluidR3 GM soundfont, MIT licence): pizzicato, bassoon, clarinet, marimba, glockenspiel, woodblock, drum kit; sampled SFX wahwah (trombone), dundun (brass + timpani), rimshot, slideup/slidedown (whistle), boing, tada, applause, sparkle, bell, hit (orchestra hit), ding. Run 4c first, then 4m to overwrite those with the sampled versions. Needs `apt install fluidsynth fluid-soundfont-gm`, `pip install mido` |
| 4b | `04b_duck_music.py` | Music matched to voice loudness, voice-driven ducking (-7 dB in pauses, -12 dB under speech), 0.35 s look-ahead, 0.4 s hold, max 20 dB/s down / 8 dB/s up, no jumps |
| 5 | `05_render_reel.sh` | Remotion `HindiReel`: video + word-by-word captions in the lower third (keywords coloured) + levelled voice + ducked music + SFX, then two-pass linear loudness master to -14 LUFS |
| 5m | `master.py` | The loudness master + H.264 delivery encode used by step 5 (also callable on any Remotion render) |
| 6 | `06_story_export.py` | Story parts: 1080x1920 30 fps, split at speech pauses to `--max` s (default 60; use 15 for WhatsApp/short Stories), non-9:16 sources fitted over a blurred fill, 80 ms audio fades → `story/story_01.mp4`, … + `story_parts.json` |
| - | `remap_times.py` | Moves every time in a props/captions file to a new edit, even after pieces were split or trimmed |
| - | `measure_loudness.py` | Loudness consistency report (integrated, speech-gated spread, short-term spread, largest 100 ms jump) |

Stories: `STORY=1 STORY_MAX=60 pipeline/run_all.sh in.mp4 projects/x` keeps captions 420 px above the bottom and the banner 300 px below the top (clear of the Story reply box and profile bar), then writes the parts. Any finished video: `python3 pipeline/06_story_export.py final_reel.mp4 story --max 15`.
Cover: `python3 pipeline/cover_cutout.py frame.png public/` cuts the person out (rembg) and writes kid_boost.png, kid_outline.png, cover_bg.jpg; then Remotion still `Cover` (`npx remotion still src/index.ts Cover cover.png --props=cover_props.json`): golden title, circle + arrow label, moon, bats, red eyes, ghost, channel pill; key content kept inside the 3:4 profile-grid crop.
Scary stories: Remotion `GhostStory` = `HindiReel` + opening hook (camcorder REC overlay + teaser line), VHS rewind into the story, title smash, film grain + dust, light flicker with red eyes in the dark, giant glitch word on scares, a cartoon ghost peek (`ghostPeek`), story graphics from `StoryFx.tsx` (`fx`: house + bats, door slam, inverter power-off, gate knock, payal, claws, fire), keyword zoom punches (`punches`), golden hook line (`hook.big`), channel watermark (`channel`), and a reel-style ending from `EndSequence.tsx` (`endSeq`: pointer taps a Like heart on the right rail, then Subscribe, then Follow, then a channel card with avatar), scare flash/shake/red tint, creeping push-ins, timed SFX cues and a "डर लगा?" end card. Props add `hook`, `rewind`, `title`, `subtitle`, `titleStart`, `titleEnd`, `grain`, `eyes`, `scareText`, `flicker`, `scares`, `pushes`, `cues`, `endCard`; render it like step 5 with `GhostStory` in place of `HindiReel`, then `python3 pipeline/master.py render_raw.mov out.mp4 12M 16M 0`.

Funny reels / vlogs: Remotion `ComedyReel` = `HindiReel` + gold hook (`hook`: text, big gold word, emoji), focus zooms onto a point (`focus`), zoom punches, shakes, white flashes, emoji/label stickers (`stickers`, kinds emoji / pill / tag / gold), big meme words (`memes`), a "caught on camera" REC frame (`rec`), a "थोड़ी देर बाद…" time card (`timecard`) with a fast-forward badge (`ffBadge`), a fighting-game health-bar HUD (`hud`: left bar drops on each event, K.O. stamp; `koAt` {x, y, size} moves it off faces), a fake error dialog that stacks up (`errors`), emoji rain (`rains`, `sides` keeps faces clear), scene-change whips (`whips`: blur + zoom kick), a slow alternating push-in / pull-out on each story shot (`drifts`) so static shots never sit dead, a persistent white title strip (`strip`), meme cutaway ranges (`cutaways`: HUD and strip hide there; the cutaways themselves are cut into edited.mp4 as a 16:9 clip over its own blurred copy), timed SFX `cues`, channel watermark and the `endSeq` ending (`questionColor`/`questionSize` restyle its question; `thanks`/`thanksSub` add a "Thanks for Watching" line over the final card). Captions sit outside the zoom (`HindiReel` `layer` = base / captions), so zooms never push them off screen. `ComedyCover` is the matching bright still: sunburst, cut-out with white sticker outline, polaroid inset, gold title, white shout, channel pill.
English subtitles: `pipeline/run_all.sh in.mp4 projects/x captions_en.json "Noto Sans"`.
`captions.json`: `{"keywords": [...], "phrases": [{"start", "end", "text"}]}`, with times on the edited video. Edit the text and re-run step 5 only.
Replace `public/audio/music.wav` with your own track if you prefer.
Models needed: `ggml-small.bin` (`models/download-ggml-model.sh small`) and Silero VAD (`models/download-vad-model.sh silero-v6.2.0`).

### Quality settings
- Intermediates: lossless H.264 (qp 0, ALAC) → Remotion ProRes 422 HQ (PNG frames), so quality is not lost between steps.
- Archive-grade delivery: `VBITRATE=50M VMAX=60M`.
- `MASTER=1` also writes `*_master.mov`: ProRes 422 HQ 10-bit + 24-bit PCM (~230 Mbps, for archiving/re-editing).
- Delivery default: 2-pass H.264 High 4.2 at 12 Mbps (max 16), AAC 320k, the best upload for YouTube Shorts, Instagram and Facebook Reels (~75 MB/min).
- Captions: Poppins ExtraBold (`remotion/fonts`, SIL OFL), word being spoken in yellow (`highlightColor`); `keywordColor` is optional.
- Like / Subscribe / Follow banner (`remotion/src/CallToAction.tsx`): top of frame, 5.5 s, generic icons; move with `CTA_START=30`.
- SFX volumes in `05_render_reel.sh` → `sfxVolume` (whoosh 0.15, pop 0.3, shutter 0.18, CTA taps 0.2).
- Short pieces: `02_cut_and_transition.py --hard-cut-last 6` turns the last 6 joins into clean cuts (no dissolve, no whoosh).
  Dissolving a punched-in shot into a normal one shows a double image, which looks like a glitch on quick cuts.
  After changing cuts, `remap_captions.py old_timeline.json timeline.json captions*.json` moves caption times to match.
