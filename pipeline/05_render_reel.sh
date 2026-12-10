#!/usr/bin/env bash
# Step 5 - put it together with Remotion and master the sound.
#   project dir must contain: edited.mp4, timeline.json, captions.json, public/audio/{music,whoosh,pop,shutter}.wav
# Usage: 05_render_reel.sh PROJECT_DIR OUTPUT.mp4
set -euo pipefail
P="$(cd "$1" && pwd)"; OUT="$(realpath -m "$2")"; R=/home/user/video-tools/remotion
mkdir -p "$P/public"; ln -f "$P/edited.mp4" "$P/public/edited.mp4" 2>/dev/null || cp "$P/edited.mp4" "$P/public/edited.mp4"
python3 - "$P" <<'PY'
import json, sys, os
P = sys.argv[1]
tl = json.load(open(f"{P}/timeline.json")); cap = json.load(open(f"{P}/captions.json"))
ph = cap["phrases"]
shutter = next((x["start"] for x in ph if "कैमरा चालू" in x["text"]), None)
props = {"video": "edited.mp4", "duration": tl["duration"], "phrases": ph, "keywords": cap.get("keywords", []),
         "transitions": tl["transitions"], "xfade": 0.25,
         "music": "audio/music.wav", "musicVolume": 0.45, "musicDuck": 0.16,
         "sfx": {"whoosh": "audio/whoosh.wav", "pop": "audio/pop.wav", "shutter": "audio/shutter.wav"},
         "shutterAt": shutter}
json.dump(props, open(f"{P}/props.json", "w"), ensure_ascii=False, indent=1)
PY
cd "$R"
npx remotion render src/index.ts HindiReel "$P/render_raw.mp4" --props="$P/props.json" \
  --public-dir="$P/public" --crf=17 --concurrency=4 --log=error
# Master: loudness -14 LUFS (Instagram/YouTube), true peak -1.5 dB
ffmpeg -v error -y -i "$P/render_raw.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 \
  -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "done: $OUT"
