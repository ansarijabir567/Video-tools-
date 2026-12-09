#!/bin/bash
# Video toolchain: FFmpeg, yt-dlp, whisper.cpp (base.en), Remotion, HyperFrames
set -e
VT="${VT:-/home/user/video-tools}"
mkdir -p "$VT/bin" "$VT/tests"
command -v ffmpeg >/dev/null || (apt-get update -q && apt-get install -y -q ffmpeg)
pip3 install --break-system-packages -q -U yt-dlp
if [ ! -x "$VT/whisper.cpp/build/bin/whisper-cli" ]; then
  [ -d "$VT/whisper.cpp" ] || git clone -q --depth 1 https://github.com/ggml-org/whisper.cpp.git "$VT/whisper.cpp"
  cmake -S "$VT/whisper.cpp" -B "$VT/whisper.cpp/build" -DCMAKE_BUILD_TYPE=Release -DWHISPER_BUILD_TESTS=OFF >/dev/null
  cmake --build "$VT/whisper.cpp/build" -j"$(nproc)" --config Release >/dev/null
fi
[ -s "$VT/whisper.cpp/models/ggml-base.en.bin" ] || bash "$VT/whisper.cpp/models/download-ggml-model.sh" base.en >/dev/null
ln -sf "$VT/whisper.cpp/build/bin/whisper-cli" /usr/local/bin/whisper-cli
cat > /usr/local/bin/whisper-transcribe <<EOS
#!/usr/bin/env bash
# Usage: whisper-transcribe <media> [model]  -> <media>.json (word-level) + <media>.srt
set -euo pipefail
in="\$1"; M="$VT/whisper.cpp/models/ggml-\${2:-base.en}.bin"; base="\${in%.*}"; wav="\$(mktemp --suffix .wav)"
ffmpeg -v error -y -i "\$in" -ar 16000 -ac 1 -c:a pcm_s16le "\$wav"
whisper-cli -m "\$M" -f "\$wav" -ml 1 -sow -ojf -osrt -of "\$base" -np >/dev/null 2>&1
rm -f "\$wav"; echo "\$base.json \$base.srt"
EOS
chmod +x /usr/local/bin/whisper-transcribe
cat > "$VT/bin/whisper2words.py" <<'EOS'
#!/usr/bin/env python3
"""whisper.cpp -ojf JSON (-ml 1) -> [{text,start,end}] word list in seconds."""
import json, sys
d = json.load(open(sys.argv[1]))
w = [{"text": s["text"].strip(), "start": s["offsets"]["from"] / 1000, "end": s["offsets"]["to"] / 1000}
     for s in d["transcription"] if s["text"].strip()]
json.dump(w, open(sys.argv[2], "w"), indent=1)
EOS
mkdir -p "$VT/remotion" "$VT/hyperframes"
cd "$VT/remotion"; [ -f package.json ] || npm init -y >/dev/null
npm i -s remotion@4.0.549 @remotion/cli@4.0.549 @remotion/renderer@4.0.549 react@19 react-dom@19
npm i -s -D typescript @types/react
cd "$VT/hyperframes"; [ -f package.json ] || npm init -y >/dev/null
npm i -s hyperframes@0.10.25 gsap@3.15.0
HYPERFRAMES_NO_TELEMETRY=1 npx hyperframes telemetry disable >/dev/null 2>&1 || true
