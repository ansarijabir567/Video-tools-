#!/usr/bin/env bash
# Channel intro (4 s): OUT_DIR/intro_vertical.mp4 (1080x1920) and OUT_DIR/intro_wide.mp4 (1920x1080).
# Usage: make_intro.sh OUT_DIR      Re-run intro_split_logo.py first only if the logo changes.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; R="$HERE/../remotion"
mkdir -p "$1"; OUT="$(cd "$1" && pwd)"; W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
mkdir -p "$W/audio" "$W/brand" "$W/fonts"
cp "$R"/brand/*.png "$W/brand/"; cp "$R"/fonts/*.woff2 "$W/fonts/"
python3 "$HERE/intro_audio.py" "$W/audio/intro.wav"
cd "$R"
render() { npx remotion render src/index.ts "$1" "$OUT/$2" --public-dir="$W" --codec=h264 --crf=14 --image-format=png \
  --pixel-format=yuv420p --color-space=bt709 --audio-bitrate=320k --concurrency=2 --log=error; }
render IntroVertical intro_vertical.mp4 & a=$!
render IntroWide intro_wide.mp4 & b=$!
wait $a; wait $b
echo "done: $OUT"
