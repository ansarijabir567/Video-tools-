#!/usr/bin/env python3
"""Step 1 - find the parts worth keeping.
Detects silences with FFmpeg and keeps everything else, with a little padding
so words are never clipped. Writes cuts.json: [{"start": s, "end": e}, ...] in source seconds.
Usage: 01_find_cuts.py source.mp4 cuts.json [--noise -35dB] [--min-gap 0.6] [--pad 0.15]
"""
import argparse, json, re, subprocess

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--noise", default="-35dB", help="below this level counts as silence")
ap.add_argument("--min-gap", type=float, default=0.6, help="only cut pauses longer than this (s)")
ap.add_argument("--pad", type=float, default=0.15, help="keep this much air around speech (s)")
ap.add_argument("--min-keep", type=float, default=0.8, help="drop kept pieces shorter than this (s)")
a = ap.parse_args()

dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                     "-of", "csv=p=0", a.src]).decode())
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", a.src, "-vn", "-af",
                      f"silencedetect=noise={a.noise}:d={a.min_gap}", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
silences = list(zip(starts, ends + [dur] * (len(starts) - len(ends))))

keep, cursor = [], 0.0
for s, e in silences:
    if s - cursor > 0:
        keep.append([max(0.0, cursor - a.pad if cursor else 0.0), min(dur, s + a.pad)])
    cursor = e
if dur - cursor > 0:
    keep.append([max(0.0, cursor - a.pad), dur])

# merge overlaps, drop tiny pieces
merged = []
for s, e in keep:
    if merged and s <= merged[-1][1] + 0.05:
        merged[-1][1] = max(merged[-1][1], e)
    else:
        merged.append([s, e])
merged = [{"start": round(s, 3), "end": round(e, 3)} for s, e in merged if e - s >= a.min_keep]

json.dump(merged, open(a.out, "w"), indent=1)
kept = sum(c["end"] - c["start"] for c in merged)
print(f"source {dur:.1f}s -> {len(merged)} pieces, {kept:.1f}s kept, {dur - kept:.1f}s cut")
