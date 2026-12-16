#!/usr/bin/env python3
"""Step 6 - Story export: turn a finished reel into upload-ready Story segments.

Instagram / Facebook / WhatsApp Stories play at most 60 s per clip (WhatsApp status and older
Instagram limits: 15-30 s), so long reels are split into parts. Cuts land in a pause in the
speech when one is near the limit, so no word is chopped in half.

Every part is 1080x1920, 30 fps, H.264 High + AAC 48 kHz, with 80 ms audio fades so cuts do not
click. A source that is not 9:16 is fitted in the frame over a blurred copy of itself.

Usage: 06_story_export.py INPUT.mp4 OUT_DIR [--max 60] [--min 8] [--noise -32] [--gap 0.25]
       [--bitrate 10M]
Output: OUT_DIR/story_01.mp4, story_02.mp4, ... and OUT_DIR/story_parts.json (start/end of each).
"""
import argparse, json, os, re, subprocess, sys


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "csv=p=0", path], capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def has_audio(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries",
                          "stream=index", "-of", "csv=p=0", path], capture_output=True, text=True).stdout
    return bool(out.strip())


def pauses(path, noise, gap):
    """Midpoints of silences in the audio track (good places to cut)."""
    log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", path, "-vn", "-af",
                          f"silencedetect=noise={noise}dB:d={gap}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return [(s + e) / 2 for s, e in zip(starts, ends)]


def plan(total, cut_points, max_len, min_len):
    parts, s = [], 0.0
    while total - s > max_len + 0.01:
        # latest pause that keeps this part within the limit and not too short
        ok = [c for c in cut_points if s + min_len <= c <= s + max_len - 0.05]
        e = ok[-1] if ok else s + max_len - 0.05
        parts.append((s, e))
        s = e
    parts.append((s, total))
    # a very short tail reads as a glitch: merge it back by splitting the last two parts evenly
    if len(parts) > 1 and parts[-1][1] - parts[-1][0] < min_len:
        a, _ = parts[-2]
        mid = (a + total) / 2
        near = [c for c in cut_points if abs(c - mid) < (total - a) / 4]
        mid = min(near, key=lambda c: abs(c - mid)) if near else mid
        parts[-2:] = [(a, mid), (mid, total)]
    return parts


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input"); ap.add_argument("out_dir")
    ap.add_argument("--max", type=float, default=60, help="max seconds per Story part (default 60)")
    ap.add_argument("--min", type=float, default=8, help="shortest part allowed (default 8)")
    ap.add_argument("--noise", type=float, default=-32, help="silence threshold in dB (default -32)")
    ap.add_argument("--gap", type=float, default=0.25, help="shortest pause to cut in, s (default 0.25)")
    ap.add_argument("--bitrate", default="10M", help="video bitrate (default 10M)")
    a = ap.parse_args()
    if a.min >= a.max:
        sys.exit("--min must be smaller than --max")

    os.makedirs(a.out_dir, exist_ok=True)
    total = duration(a.input)
    audio = has_audio(a.input)
    cuts = pauses(a.input, a.noise, a.gap) if audio else []
    parts = plan(total, cuts, a.max, a.min)

    vf = ("[0:v]split=2[bg][fg];"
          "[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.08[b];"
          "[fg]scale=1080:1920:force_original_aspect_ratio=decrease:flags=lanczos[f];"
          "[b][f]overlay=(W-w)/2:(H-h)/2,fps=30,setsar=1,format=yuv420p[v]")
    report = []
    for i, (s, e) in enumerate(parts, 1):
        out = os.path.join(a.out_dir, f"story_{i:02d}.mp4")
        d = e - s
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{s:.3f}", "-t", f"{d:.3f}", "-i", a.input,
               "-filter_complex", vf, "-map", "[v]"]
        if audio:
            cmd += ["-map", "0:a:0", "-af", f"afade=t=in:d=0.08,afade=t=out:st={max(d - 0.08, 0):.3f}:d=0.08",
                    "-c:a", "aac", "-b:a", "256k", "-ar", "48000"]
        cmd += ["-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-level", "4.2",
                "-b:v", a.bitrate, "-maxrate", a.bitrate, "-bufsize", "20M", "-g", "60",
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-movflags", "+faststart", out]
        subprocess.run(cmd, check=True)
        report.append({"file": os.path.basename(out), "start": round(s, 3), "end": round(e, 3),
                       "duration": round(d, 3)})
        print(f"{out}: {s:7.2f} -> {e:7.2f}  ({d:.1f} s)")
    json.dump({"source": a.input, "max": a.max, "parts": report},
              open(os.path.join(a.out_dir, "story_parts.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
