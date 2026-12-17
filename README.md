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
| 3c | `03c_script_to_captions.py` | With a written script (`SCRIPT=...`): aligns each script line to the transcript, so captions use the script's words with real timings (speaker colours); resolves the script's cues (text cards, SFX, punch-in, blur, CTA) into `cues.json`. Lines it can't find are marked `check` |
| 4 | `04_make_music_sfx.py` | Generates original music (C-G-Am-F, 100 BPM) + whoosh/pop/shutter/rewind/creak/steps/boss SFX |
| 4b | `04b_duck_music.py` | Music matched to voice loudness, voice-driven ducking (-7 dB in pauses, -12 dB under speech), 0.35 s look-ahead, 0.4 s hold, max 20 dB/s down / 8 dB/s up, no jumps |
| 5 | `05_render_reel.sh` | Remotion `HindiReel`: video + word-by-word captions in the lower third (keywords coloured) + levelled voice + ducked music + SFX, then two-pass linear loudness master to -14 LUFS |
| - | `measure_loudness.py` | Loudness consistency report (integrated, speech-gated spread, short-term spread, largest 100 ms jump) |

English subtitles: `pipeline/run_all.sh in.mp4 projects/x captions_en.json "Noto Sans"`.

From a script kit (`kits/<name>/script.json`, e.g. `kits/chachu-ka-chashma`):
`SCRIPT=kits/chachu-ka-chashma/script.json CUT_ARGS="--min-gap 1.5 --noise=-45dB" pipeline/run_all.sh in.mp4 projects/chachu`.
`CUT_ARGS` is passed to step 1; gentler cuts keep quiet acting shots. See the kit's README for the shoot list.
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
