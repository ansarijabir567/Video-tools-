#!/usr/bin/env bash
# Render an animated episode. Usage: make_episode.sh EPISODE_DIR WORK_DIR MODEL_DIR OUTPUT.mp4
# EPISODE_DIR/script.json has the dialogue; edit it and re-run. Shots: remotion/src/ep01/Film.tsx (60 fps).
# ELEVEN=1 uses ElevenLabs voices (cached in WORK_DIR). MODEL_DIR: see episode_voices.py (pip install kokoro-onnx soundfile).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; R="$HERE/../remotion"; mkdir -p "$2"/{fonts,brand}
W="$(cd "$2" && pwd)"; OUT="$(realpath -m "$4")"
cp "$R"/fonts/*.woff2 "$W/fonts/"; cp "$R"/brand/logo.png "$W/brand/"
python3 "$HERE/episode_voices.py" "$1" "$W" "$3" ${ELEVEN:+--eleven}
python3 "$HERE/episode01_sound.py" "$W"
cd "$R"
npx remotion render src/index.ts Episode01 "$W/raw.mp4" --props="$W/timeline.json" --public-dir="$W" --codec=h264 --crf=16 --x264-preset=veryfast \
  --image-format=jpeg --jpeg-quality=95 --color-space=bt709 --concurrency=4 --audio-codec=aac --audio-bitrate=320k --log=error
G=$(ffmpeg -hide_banner -nostats -i "$W/raw.mp4" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/ I:/{print -14-$2}')
ffmpeg -v error -y -i "$W/raw.mp4" -c:v libx264 -preset fast -b:v 12M -maxrate 16M -bufsize 24M -pix_fmt yuv420p -af "volume=${G}dB,alimiter=limit=0.84:level=false" -ar 48000 -c:a aac -b:a 320k -movflags +faststart "$OUT"
echo "done: $OUT"
