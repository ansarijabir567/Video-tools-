#!/usr/bin/env bash
# Full pipeline: source video -> trimmed, transitioned, Hindi-captioned reel with music + SFX.
# Usage: run_all.sh SOURCE.mp4 PROJECT_DIR [CAPTIONS_FILE=captions.json] [FONT="Noto Sans Devanagari"]
#   English subtitles: run_all.sh in.mp4 projects/x captions_en.json "Noto Sans"
#   Stories: STORY=1 [STORY_MAX=15] run_all.sh ...  -> story/story_01.mp4, ... (safe-zone captions)
#   First run creates captions_auto.json from Whisper; copy/edit it to captions.json, then run again.
set -euo pipefail
SRC="$1"; P="$2"; CAP="${3:-captions.json}"; FONT="${4:-Poppins}"; S=/home/user/video-tools/pipeline
mkdir -p "$P"; cd "$P"
[ -f source.mp4 ] || cp "$SRC" source.mp4
python3 $S/01_find_cuts.py source.mp4 cuts.json
python3 $S/02_cut_and_transition.py source.mp4 cuts.json edited.mp4 timeline.json --lossless --hard-cut-last "${HARD_CUTS:-0}"
mkdir -p public/audio
python3 $S/02b_level_voice.py edited.mp4 public/audio/voice.wav
$S/03_transcribe_hindi.sh edited.mp4 words_raw
python3 $S/words_to_phrases.py words_raw.json captions_auto.json
if [ ! -f "$CAP" ]; then
  echo "Review captions_auto.json, save it as $CAP, then re-run."; exit 0
fi
python3 $S/04_make_music_sfx.py public/audio "$(python3 -c "import json;print(json.load(open('timeline.json'))['duration'])")"
python3 $S/04b_duck_music.py public/audio/voice.wav public/audio/music.wav public/audio/music_ducked.wav --curve duck_curve.csv
$S/05_render_reel.sh . final_reel.mp4 "$CAP" "$FONT"
# STORY=1: also split the reel into 1080x1920 Story parts (STORY_MAX seconds each, default 60) in story/
if [ "${STORY:-0}" = "1" ]; then python3 $S/06_story_export.py final_reel.mp4 story --max "${STORY_MAX:-60}"; fi
