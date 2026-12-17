#!/usr/bin/env bash
# Full pipeline: source video -> trimmed, transitioned, Hindi-captioned reel with music + SFX.
# Usage: run_all.sh SOURCE.mp4 PROJECT_DIR [CAPTIONS_FILE=captions.json] [FONT="Noto Sans Devanagari"]
#   From a written script: SCRIPT=kits/chachu-ka-chashma/script.json run_all.sh in.mp4 projects/chachu
#     -> captions.json + cues.json come from the script, timed by the transcript (step 3c)
#   CUT_ARGS="--min-gap 1.5 --noise=-45dB" passes options to step 1 (gentler cuts keep quiet acting shots)
#   English subtitles: run_all.sh in.mp4 projects/x captions_en.json "Noto Sans"
#   First run creates captions_auto.json from Whisper; copy/edit it to captions.json, then run again.
set -euo pipefail
SRC="$(realpath "$1")"; P="$2"; CAP="${3:-captions.json}"; FONT="${4:-Poppins}"; S="$(cd "$(dirname "$0")" && pwd)"
[ -n "${SCRIPT:-}" ] && SCRIPT="$(realpath "$SCRIPT")"
mkdir -p "$P"; cd "$P"
[ -f source.mp4 ] || cp "$SRC" source.mp4
python3 $S/01_find_cuts.py source.mp4 cuts.json ${CUT_ARGS:-}
python3 $S/02_cut_and_transition.py source.mp4 cuts.json edited.mp4 timeline.json --lossless --hard-cut-last "${HARD_CUTS:-0}"
mkdir -p public/audio
python3 $S/02b_level_voice.py edited.mp4 public/audio/voice.wav
$S/03_transcribe_hindi.sh edited.mp4 words_raw
python3 $S/words_to_phrases.py words_raw.json captions_auto.json
DUR="$(python3 -c "import json;print(json.load(open('timeline.json'))['duration'])")"
if [ -n "${SCRIPT:-}" ] && [ ! -f script.json ]; then cp "$SCRIPT" script.json; fi
if [ -f script.json ] && [ ! -f "$CAP" ]; then
  python3 $S/03c_script_to_captions.py script.json "$CAP" cues.json --words words_raw.json --duration "$DUR"
  echo "Check the lines marked CHECK above, fix times in $CAP / cues.json if needed, then re-run."; exit 0
fi
if [ ! -f "$CAP" ]; then
  echo "Review captions_auto.json, save it as $CAP, then re-run."; exit 0
fi
python3 $S/04_make_music_sfx.py public/audio "$DUR"
python3 $S/04b_duck_music.py public/audio/voice.wav public/audio/music.wav public/audio/music_ducked.wav --curve duck_curve.csv
$S/05_render_reel.sh . final_reel.mp4 "$CAP" "$FONT"
