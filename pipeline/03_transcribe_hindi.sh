#!/usr/bin/env bash
# Step 3 - word-level Hindi transcription with whisper.cpp.
#   - multilingual model (default: small), language forced to Hindi
#   - Silero VAD so silence/noise is skipped (stops Whisper repeating itself)
#   - -mc 0: don't carry earlier text forward (another guard against loops)
# Usage: 03_transcribe_hindi.sh edited.mp4 out_prefix [model]
# Writes out_prefix.json (whisper.cpp full JSON, one word per segment) and out_prefix.srt
set -euo pipefail
in="$1"; out="$2"; model="${3:-small}"
WC="${VT:-/home/user/video-tools}/whisper.cpp"   # where bin/setup-environment.sh put whisper.cpp
wav="$(mktemp --suffix .wav)"; trap 'rm -f "$wav"' EXIT
ffmpeg -v error -y -i "$in" -ar 16000 -ac 1 -c:a pcm_s16le "$wav"
whisper-cli -m "$WC/models/ggml-$model.bin" -f "$wav" -l hi -mc 0 -t "$(nproc)" \
  --vad -vm "$WC/models/ggml-silero-v6.2.0.bin" \
  -ml 1 -sow -ojf -osrt -of "$out" -np >/dev/null 2>&1
echo "$out.json $out.srt"
