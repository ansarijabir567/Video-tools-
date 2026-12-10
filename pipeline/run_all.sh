#!/usr/bin/env bash
# Full pipeline: source video -> trimmed, transitioned, Hindi-captioned reel with music + SFX.
# Usage: run_all.sh SOURCE.mp4 PROJECT_DIR
#   First run creates captions_auto.json from Whisper; copy/edit it to captions.json, then run again.
set -euo pipefail
SRC="$1"; P="$2"; S=/home/user/video-tools/pipeline
mkdir -p "$P"; cd "$P"
[ -f source.mp4 ] || cp "$SRC" source.mp4
python3 $S/01_find_cuts.py source.mp4 cuts.json
python3 $S/02_cut_and_transition.py source.mp4 cuts.json edited.mp4 timeline.json
$S/03_transcribe_hindi.sh edited.mp4 words_raw
python3 $S/words_to_phrases.py words_raw.json captions_auto.json
if [ ! -f captions.json ]; then
  echo "Review captions_auto.json, save it as captions.json, then re-run."; exit 0
fi
python3 $S/04_make_music_sfx.py public/audio "$(python3 -c "import json;print(json.load(open('timeline.json'))['duration'])")"
$S/05_render_reel.sh . final_reel.mp4
