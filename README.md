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
