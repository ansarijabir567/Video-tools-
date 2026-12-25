#!/usr/bin/env python3
"""Step 2 (multi-clip) - build one edit from several source clips, following an edit list (EDL).

For when a reel is shot as several takes/clips: pick the best piece of each, in any order.
Per piece:  src (key into "sources"), in/out (seconds in that source),
            speed (>1 = fast-forward, audio muted), reverse (true = play backwards, e.g. a rewind effect),
            ramp (true: a fast-forward eases in and out instead of a constant speed),
            freeze (seconds: hold the frame at `in` as a still, silent), tempo (speech speed-up with pitch kept,
            e.g. 1.1; default = EDL "tempo", 1.0), look (named colour grade),
            zoom (1.0 = full frame; e.g. 1.1 punch-in), trim (true = cut pauses inside the piece),
            captions [[src_start, src_end, "text"], ...] in source time (moved onto the new timeline),
            tag (free label, kept in timeline.json for overlays / SFX).
Per source: path, gain_db (match loud and quiet recordings before levelling).
Pieces are joined with hard cuts; inside a trimmed piece, sub-cuts alternate zoom (1.0 / 1.08) so jump cuts look intentional.

Writes:  edited.mp4 (picture, near-lossless, + the raw voice), voice_raw.wav (gain-matched voice, 48 kHz mono),
         timeline.json (duration, pieces with output times, phrases on the new timeline, cut times).
Usage:   02m_multi_edit.py edl.json OUT_DIR
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

edl = json.load(open(sys.argv[1])); out = sys.argv[2]
os.makedirs(f"{out}/pieces", exist_ok=True)
FPS = edl.get("fps", 30); W, H = edl.get("size", [1080, 1920])
LOOKS = {"none": "null", **edl.get("looks", {})}
SR = 48000
src = edl["sources"]

def run(cmd): subprocess.run(cmd, check=True)
jobs = []          # per-segment ffmpeg commands, run a few at a time

def speech_regions(path, a, b, gain):
    """Speech parts of [a, b] in source seconds (silencedetect on a cleaned copy)."""
    log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-ss", str(a), "-to", str(b), "-i", path, "-vn",
                          "-af", f"volume={gain}dB,highpass=f=80,lowpass=f=8000,afftdn=nf=-25,dynaudnorm=f=150:g=15,"
                                 f"silencedetect=noise={edl.get('silence_db', -30)}dB:d={edl.get('min_gap', 0.45)}",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    ss = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    se += [b - a] * (len(ss) - len(se))
    reg, t = [], 0.0
    for s0, s1 in zip(ss, se):
        if s0 - t > 0.12: reg.append([t, s0])
        t = s1
    if (b - a) - t > 0.12: reg.append([t, b - a])
    pad = edl.get("pad", 0.12)
    reg = [[max(0, x - pad) + a, min(b - a, y + pad) + a] for x, y in reg]
    merged = []
    for x, y in reg:
        if merged and x - merged[-1][1] < edl.get("merge_gap", 0.3): merged[-1][1] = y
        else: merged.append([x, y])
    return merged or [[a, b]]

segs = []          # flat list of rendered segments
for pi, p in enumerate(edl["pieces"]):
    s = src[p["src"]]; spd = p.get("speed", 1.0)
    if p.get("freeze"):     # still frame held for `freeze` seconds
        segs.append({"piece": pi, "src": p["src"], "a": p["in"], "b": p["in"] + p["freeze"], "speed": 1.0, "freeze": True,
                     "look": p.get("look", "none"), "zoom": p.get("zoom", 1.0)}); continue
    if p.get("ramp") and spd > 1 and not p.get("reverse"):   # speed-ramp: ease in -> fast -> ease out, same total length
        L = p["out"] - p["in"]; D = L / spd; edge = min(0.3, D / 4); se = max(1.3, min(spd, spd / 3))
        le = edge * se; mid = L - 2 * le
        if mid > 0 and D - 2 * edge > 0.1:
            for a, b, v in ((p["in"], p["in"] + le, se), (p["in"] + le, p["out"] - le, mid / (D - 2 * edge)), (p["out"] - le, p["out"], se)):
                segs.append({"piece": pi, "src": p["src"], "a": a, "b": b, "speed": v, "tempo": 1.0, "look": p.get("look", "none"),
                             "zoom": p.get("zoom", 1.0), "reverse": False})
            continue
    parts = speech_regions(s["path"], p["in"], p["out"], s.get("gain_db", 0)) if p.get("trim") and spd == 1 else [[p["in"], p["out"]]]
    for k, (a, b) in enumerate(parts):
        z = p.get("zoom", 1.0) * (edl.get("subcut_zoom", 1.08) if (len(parts) > 1 and k % 2) else 1.0)
        tempo = p.get("tempo", edl.get("tempo", 1.0)) if spd == 1 and not p.get("reverse") else 1.0
        segs.append({"piece": pi, "src": p["src"], "a": a, "b": b, "speed": spd * tempo, "tempo": tempo, "look": p.get("look", "none"), "zoom": z,
                     "reverse": bool(p.get("reverse"))})

t = 0.0; frames_total = 0
for i, g in enumerate(segs):
    s = src[g["src"]]
    nf = max(1, round((g["b"] - g["a"]) / g["speed"] * FPS)); dur = nf / FPS
    g["start"], g["end"] = round(frames_total / FPS, 4), round((frames_total + nf) / FPS, 4)
    frames_total += nf
    zw, zh = int(W * g["zoom"]) // 2 * 2, int(H * g["zoom"]) // 2 * 2
    head = (f"trim=start_frame=0:end_frame=1,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={dur:.4f},"
            if g.get("freeze") else f"trim=start=0:end={g['b']-g['a']:.4f},setpts=(PTS-STARTPTS)/{g['speed']},")
    vf = (head + f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},"
          f"scale={zw}:{zh}:flags=lanczos,crop={W}:{H},{LOOKS[g['look']]},fps={FPS},"
          + ("reverse," if g.get("reverse") else "") + f"format=yuv420p,setsar=1,trim=end_frame={nf}")
    vp = f"{out}/pieces/v{i:03d}.mkv"
    jobs.append(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{g['a']:.4f}", "-i", s["path"], "-map", "0:v:0", "-vf", vf, "-an",
         "-c:v", "libx264", "-preset", "fast", "-crf", "8", "-g", str(FPS), vp])
    ap = f"{out}/pieces/a{i:03d}.wav"
    if g["speed"] == g.get("tempo", 1.0) and not g.get("freeze") and not g.get("reverse"):
        tp = f"atempo={g['tempo']}," if g.get("tempo", 1.0) != 1.0 else ""
        jobs.append(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", str(g["a"]), "-t", f"{(g['b'] - g['a']):.4f}", "-i", s["path"], "-map", "0:a:0",
             "-af", f"volume={s.get('gain_db', 0)}dB,{tp}apad,atrim=end={dur:.4f},afade=t=in:d=0.015,afade=t=out:st={max(0, dur-0.02):.4f}:d=0.02",
             "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s24le", ap])
    else:   # fast-forward / freeze / reverse: no voice (music + SFX carry it)
        jobs.append(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{dur:.4f}",
             "-c:a", "pcm_s24le", ap])

with ThreadPoolExecutor(int(edl.get("jobs", 3))) as ex: list(ex.map(run, jobs))

with open(f"{out}/pieces/v.txt", "w") as f: f.writelines(f"file 'v{i:03d}.mkv'\n" for i in range(len(segs)))
with open(f"{out}/pieces/a.txt", "w") as f: f.writelines(f"file 'a{i:03d}.wav'\n" for i in range(len(segs)))
run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{out}/pieces/a.txt", "-c:a", "pcm_s24le", f"{out}/voice_raw.wav"])
run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{out}/pieces/v.txt", "-i", f"{out}/voice_raw.wav",
     "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", f"{out}/edited.mp4"])

def to_out(pi, ts):
    """source time inside piece pi -> output time (snaps into the nearest kept segment)"""
    cand = [g for g in segs if g["piece"] == pi]
    for g in cand:
        if ts < g["a"]: return g["start"]
        if ts <= g["b"]: return g["start"] + (ts - g["a"]) / g["speed"]
    return cand[-1]["end"]

phrases, pieces = [], []
for pi, p in enumerate(edl["pieces"]):
    gs = [g for g in segs if g["piece"] == pi]
    pieces.append({"tag": p.get("tag", ""), "src": p["src"], "start": gs[0]["start"], "end": gs[-1]["end"], "look": p.get("look", "none"),
                   "speed": p.get("speed", 1.0)})
    for a, b, text in p.get("captions", []):
        s0, s1 = to_out(pi, a), to_out(pi, b)
        if s1 - s0 > 0.15: phrases.append({"start": round(s0, 3), "end": round(s1, 3), "text": text})
total = frames_total / FPS
cuts = [g["start"] for g in segs[1:]]
json.dump({"duration": round(total, 3), "fps": FPS, "pieces": pieces, "phrases": phrases, "cuts": cuts,
           "transitions": [], "segments": segs}, open(f"{out}/timeline.json", "w"), ensure_ascii=False, indent=1)
print(f"edited: {total:.2f}s, {len(edl['pieces'])} pieces, {len(segs)} segments")
