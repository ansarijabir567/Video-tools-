#!/usr/bin/env bash
# Step 5 - put it together with Remotion and master the sound.
# Project dir needs: edited.mp4, timeline.json, a captions file,
#   public/audio/{voice.wav, music_ducked.wav, whoosh.wav, pop.wav, shutter.wav}  (steps 2b, 4, 4b)
# Usage: 05_render_reel.sh PROJECT_DIR OUTPUT.mp4 [CAPTIONS_FILE=captions.json] [FONT="Noto Sans"]
# Quality: Remotion renders a ProRes 422 HQ intermediate (near-lossless); the delivery file is
#   H.264 High profile, 2-pass at VBITRATE (default 12M: best for YouTube/Instagram/Facebook uploads,
#   ~75 MB per minute) + AAC 320k. VBITRATE=50M VMAX=60M for an archive-grade file.
#   STORY=1 moves captions up to 420 px from the bottom and the banner down to 300 px (Story safe zones).
#   MASTER=1 also writes OUTPUT_master.mov: the ProRes HQ picture + uncompressed 24-bit PCM audio.
set -euo pipefail
P="$(cd "$1" && pwd)"; OUT="$(realpath -m "$2")"; CAP="${3:-captions.json}"; FONT="${4:-Poppins}"; VBITRATE="${VBITRATE:-12M}"; VMAX="${VMAX:-16M}"
R=/home/user/video-tools/remotion
mkdir -p "$P/public/fonts"; cp -u "$R"/fonts/*.woff2 "$P/public/fonts/"; ln -f "$P/edited.mp4" "$P/public/edited.mp4" 2>/dev/null || cp "$P/edited.mp4" "$P/public/edited.mp4"
python3 - "$P" "$CAP" "$FONT" <<'PY'
import json, os, sys
P, capfile, font = sys.argv[1:4]
tl = json.load(open(f"{P}/timeline.json")); cap = json.load(open(f"{P}/{capfile}"))
ph = cap["phrases"]
# STORY=1: keep captions and the banner out of the Story app UI (profile bar on top, reply box at the bottom)
story = os.environ.get("STORY", "0") == "1"
shutter = next((x["start"] for x in ph if "कैमरा चालू" in x["text"] or "camera on" in x["text"]), None)
props = {"video": "edited.mp4", "duration": tl["duration"], "phrases": ph, "keywords": cap.get("keywords", []),
         "transitions": tl["transitions"], "xfade": 0.25,
         "voice": "audio/voice.wav", "music": "audio/music_ducked.wav", "musicDucked": True, "musicVolume": 1,
         "sfx": {"whoosh": "audio/whoosh.wav", "pop": "audio/pop.wav", "shutter": "audio/shutter.wav"},
         "shutterAt": shutter,
         "captionFont": f'"{font}", "Noto Sans Devanagari", sans-serif', "captionTop": 1300, "captionBottom": story and 420 or 280, "captionSize": 76,
         "captionWeight": 800, "highlightColor": "#FFE14D",
         # Like / Subscribe / Follow banner at the top, in the caption-free stretch (CTA_START env to move it)
         "cta": {"start": float(os.environ.get("CTA_START", 23.0)), "duration": 5.5, "top": story and 300 or 130},
         "sfxVolume": {"whoosh": 0.15, "pop": 0.3, "shutter": 0.18, "cta": 0.2}}
json.dump(props, open(f"{P}/props.json", "w"), ensure_ascii=False, indent=1)
PY
cd "$R"
npx remotion render src/index.ts HindiReel "$P/render_raw.mov" --props="$P/props.json" \
  --public-dir="$P/public" --codec=prores --prores-profile=hq --image-format=png --concurrency=4 --log=error
# Master: two-pass LINEAR loudness normalisation (one fixed gain, no pumping) to -14 LUFS, true peak -1.5 dB
python3 "$(dirname "$0")/master.py" "$P/render_raw.mov" "$OUT" "$VBITRATE" "$VMAX" "${MASTER:-0}"
echo "done: $OUT"
