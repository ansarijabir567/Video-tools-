#!/usr/bin/env bash
# Step 5 - put it together with Remotion and master the sound.
# Project dir needs: edited.mp4, timeline.json, a captions file,
#   public/audio/{voice.wav, music_ducked.wav, whoosh.wav, pop.wav, shutter.wav}  (steps 2b, 4, 4b)
# Optional cues.json (step 3c, from a script): text cards, extra SFX (public/audio/<sound>.wav), punch-in, blur, CTA time.
# Usage: 05_render_reel.sh PROJECT_DIR OUTPUT.mp4 [CAPTIONS_FILE=captions.json] [FONT="Noto Sans"]
# Quality: Remotion renders a ProRes 422 HQ intermediate (near-lossless); the delivery file is
#   H.264 High profile, 2-pass at VBITRATE (default 12M: best for YouTube/Instagram/Facebook uploads,
#   ~75 MB per minute) + AAC 320k. VBITRATE=50M VMAX=60M for an archive-grade file.
#   MASTER=1 also writes OUTPUT_master.mov: the ProRes HQ picture + uncompressed 24-bit PCM audio.
set -euo pipefail
P="$(cd "$1" && pwd)"; OUT="$(realpath -m "$2")"; CAP="${3:-captions.json}"; FONT="${4:-Poppins}"; VBITRATE="${VBITRATE:-12M}"; VMAX="${VMAX:-16M}"
R="$(cd "$(dirname "$0")/../remotion" && pwd)"
mkdir -p "$P/public/fonts"; cp -u "$R"/fonts/*.woff2 "$P/public/fonts/"; ln -f "$P/edited.mp4" "$P/public/edited.mp4" 2>/dev/null || cp "$P/edited.mp4" "$P/public/edited.mp4"
python3 - "$P" "$CAP" "$FONT" <<'PY'
import json, os, sys
P, capfile, font = sys.argv[1:4]
tl = json.load(open(f"{P}/timeline.json")); cap = json.load(open(f"{P}/{capfile}"))
ph = cap["phrases"]
shutter = next((x["start"] for x in ph if "कैमरा चालू" in x["text"] or "camera on" in x["text"]), None)
props = {"video": "edited.mp4", "duration": tl["duration"], "phrases": ph, "keywords": cap.get("keywords", []),
         "transitions": tl["transitions"], "xfade": 0.25,
         "voice": "audio/voice.wav", "music": "audio/music_ducked.wav", "musicDucked": True, "musicVolume": 1,
         "sfx": {"whoosh": "audio/whoosh.wav", "pop": "audio/pop.wav", "shutter": "audio/shutter.wav"},
         "shutterAt": shutter,
         "captionFont": f'"{font}", "Noto Sans Devanagari", sans-serif', "captionTop": 1300, "captionBottom": 280, "captionSize": 76,
         "captionWeight": 800, "highlightColor": "#FFE14D",
         # Like / Subscribe / Follow banner at the top, in the caption-free stretch (CTA_START env to move it)
         "cta": {"start": float(os.environ.get("CTA_START", 23.0)), "duration": 5.5, "top": 130},
         "sfxVolume": {"whoosh": 0.15, "pop": 0.3, "shutter": 0.18, "cta": 0.2}}
if os.path.exists(f"{P}/cues.json"):
    cues = json.load(open(f"{P}/cues.json"))
    props["overlays"] = cues.get("overlays", [])
    props["effects"] = cues.get("effects", [])
    props["sfxCues"] = []
    for c in cues.get("sfx", []):
        if os.path.exists(f"{P}/public/audio/{c['sound']}.wav"):
            props["sfxCues"].append({"at": c["at"], "src": f"audio/{c['sound']}.wav", "volume": c.get("volume", 0.3)})
        else:
            print(f"cues.json: no public/audio/{c['sound']}.wav, skipping that sound")
    if cues.get("cta") is not None and "CTA_START" not in os.environ:
        props["cta"]["start"] = cues["cta"]
json.dump(props, open(f"{P}/props.json", "w"), ensure_ascii=False, indent=1)
PY
cd "$R"
npx remotion render src/index.ts HindiReel "$P/render_raw.mov" --props="$P/props.json" \
  --public-dir="$P/public" --codec=prores --prores-profile=hq --image-format=png --concurrency=4 --log=error
# Master: two-pass LINEAR loudness normalisation (one fixed gain, no pumping) to -14 LUFS, true peak -1.5 dB
python3 - "$P/render_raw.mov" "$OUT" "$VBITRATE" "$VMAX" "${MASTER:-0}" <<'PY'
import json, re, subprocess, sys
src, out, vb, vmax, master = sys.argv[1:6]
log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", src, "-vn", "-af",
                      "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", log).group(0))
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
bufsize = f"{int(vmax[:-1]) * 2}M"
venc = ["-c:v", "libx264", "-preset", "slower", "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p",
        "-b:v", vb, "-maxrate", vmax, "-bufsize", bufsize, "-x264-params", "aq-mode=3", "-g", "60", "-bf", "2",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-passlogfile", out + ".2pass"]
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, *venc, "-pass", "1", "-an", "-f", "null", "-"], check=True)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-af", af, "-ar", "48000", *venc, "-pass", "2",
                "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out], check=True)
import glob, os
for f in glob.glob(out + ".2pass*"): os.remove(f)
if master == "1":
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-af", af, "-ar", "48000",
                    "-c:v", "copy", "-c:a", "pcm_s24le", out.rsplit(".", 1)[0] + "_master.mov"], check=True)
PY
echo "done: $OUT"
