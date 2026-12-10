#!/usr/bin/env bash
# Step 5 - put it together with Remotion and master the sound.
# Project dir needs: edited.mp4, timeline.json, a captions file,
#   public/audio/{voice.wav, music_ducked.wav, whoosh.wav, pop.wav, shutter.wav}  (steps 2b, 4, 4b)
# Usage: 05_render_reel.sh PROJECT_DIR OUTPUT.mp4 [CAPTIONS_FILE=captions.json] [FONT="Noto Sans Devanagari"]
set -euo pipefail
P="$(cd "$1" && pwd)"; OUT="$(realpath -m "$2")"; CAP="${3:-captions.json}"; FONT="${4:-Noto Sans Devanagari}"
R=/home/user/video-tools/remotion
mkdir -p "$P/public"; ln -f "$P/edited.mp4" "$P/public/edited.mp4" 2>/dev/null || cp "$P/edited.mp4" "$P/public/edited.mp4"
python3 - "$P" "$CAP" "$FONT" <<'PY'
import json, sys
P, capfile, font = sys.argv[1:4]
tl = json.load(open(f"{P}/timeline.json")); cap = json.load(open(f"{P}/{capfile}"))
ph = cap["phrases"]
shutter = next((x["start"] for x in ph if "कैमरा चालू" in x["text"] or "camera on" in x["text"]), None)
props = {"video": "edited.mp4", "duration": tl["duration"], "phrases": ph, "keywords": cap.get("keywords", []),
         "transitions": tl["transitions"], "xfade": 0.25,
         "voice": "audio/voice.wav", "music": "audio/music_ducked.wav", "musicDucked": True, "musicVolume": 1,
         "sfx": {"whoosh": "audio/whoosh.wav", "pop": "audio/pop.wav", "shutter": "audio/shutter.wav"},
         "shutterAt": shutter,
         "captionFont": f'"{font}", "Noto Sans", sans-serif', "captionTop": 1300, "captionBottom": 280, "captionSize": 76}
json.dump(props, open(f"{P}/props.json", "w"), ensure_ascii=False, indent=1)
PY
cd "$R"
npx remotion render src/index.ts HindiReel "$P/render_raw.mp4" --props="$P/props.json" \
  --public-dir="$P/public" --crf=17 --concurrency=4 --log=error
# Master: two-pass LINEAR loudness normalisation (one fixed gain, no pumping) to -14 LUFS, true peak -1.5 dB
python3 - "$P/render_raw.mp4" "$OUT" <<'PY'
import json, re, subprocess, sys
src, out = sys.argv[1:3]
log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", src, "-vn", "-af",
                      "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", log).group(0))
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-c:v", "copy", "-af", af, "-ar", "48000",
                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)
PY
echo "done: $OUT"
