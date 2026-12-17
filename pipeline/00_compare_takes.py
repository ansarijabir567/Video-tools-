#!/usr/bin/env python3
"""Step 0 - compare several takes of each scene and suggest the best one. Nothing is rendered or cut.
For every clip:
  - transcribes it (whisper.cpp, Hindi) and finds which script lines it contains, with a match score
  - speech clarity (Whisper's average word confidence), words per second
  - audio: loudness (LUFS), peak (clipping), background noise level
  - picture: sharpness, brightness, camera shake (how much the frame moves between samples)
  - dead air before the first / after the last word
  - a contact sheet (6 frames) next to the report, for judging acting and framing by eye
Takes are grouped by the scene whose lines they cover best and ranked inside each scene.
Usage: 00_compare_takes.py script.json OUT_DIR clip1.mp4 clip2.mp4 ... [--model small]
Writes OUT_DIR/takes.json, OUT_DIR/takes.md and OUT_DIR/sheets/<clip>.jpg
"""
import argparse, difflib, json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("script"); ap.add_argument("out"); ap.add_argument("clips", nargs="+")
ap.add_argument("--model", default="small")
a = ap.parse_args()
VT = os.environ.get("VT", "/home/user/video-tools")
os.makedirs(f"{a.out}/sheets", exist_ok=True)
sc = json.load(open(a.script))
lines = [dict(l, scene=s["id"], scene_name=s["name"]) for s in sc["scenes"] for l in s["lines"]]


def norm(s):
    s = unicodedata.normalize("NFD", unicodedata.normalize("NFC", s).lower()).replace("\u093c", "").replace("\u0901", "\u0902")
    return re.sub(r"[\W_]+", "", s)


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(path):
    d = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate",
                        "-of", "json", path]).stdout)
    v = next((s for s in d["streams"] if s["codec_type"] == "video"), {})
    num, den = map(int, v.get("r_frame_rate", "0/1").split("/"))
    return float(d["format"]["duration"]), v.get("width"), v.get("height"), round(num / den, 2) if den else None, \
        any(s["codec_type"] == "audio" for s in d["streams"])


def transcribe(path):
    with tempfile.TemporaryDirectory() as td:
        wav, out = f"{td}/a.wav", f"{td}/w"
        run(["ffmpeg", "-v", "error", "-y", "-i", path, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav])
        run(["whisper-cli", "-m", f"{VT}/whisper.cpp/models/ggml-{a.model}.bin", "-f", wav, "-l", "hi", "-mc", "0",
             "-t", str(os.cpu_count()), "--vad", "-vm", f"{VT}/whisper.cpp/models/ggml-silero-v6.2.0.bin",
             "-ml", "1", "-sow", "-ojf", "-of", out, "-np"])
        if not os.path.exists(out + ".json"):
            return []
        segs = json.load(open(out + ".json"))["transcription"]
    words = []
    for s in segs:
        t = s["text"].strip()
        if not norm(t):
            continue
        ps = [tk.get("p", 0) for tk in s.get("tokens", []) if not tk.get("text", "").startswith("[_")]
        words.append({"t": t, "n": norm(t), "s": s["offsets"]["from"] / 1000, "e": s["offsets"]["to"] / 1000,
                      "p": float(np.mean(ps)) if ps else 0.0})
    return words


def find_lines(words):
    """best match of every script line anywhere in the clip"""
    found = []
    for l in lines:
        tg, nw = norm(l["text"]), len(l["text"].split())
        best = (0.0, 0, 0)
        for i in range(len(words)):
            for k in range(max(1, nw - 3), nw + 5):
                if i + k > len(words): break
                r = difflib.SequenceMatcher(None, tg, "".join(w["n"] for w in words[i:i + k]), autojunk=False).ratio()
                if r > best[0]: best = (r, i, k)
        if best[0] >= 0.5:
            r, i, k = best
            found.append({"line": l["id"], "scene": l["scene"], "score": round(r, 2), "start": words[i]["s"],
                          "end": words[i + k - 1]["e"], "heard": " ".join(w["t"] for w in words[i:i + k]),
                          "optional": bool(l.get("optional"))})
    return found


def audio_stats(path):
    log = run(["ffmpeg", "-nostdin", "-hide_banner", "-i", path, "-vn", "-af", "ebur128=peak=true:framelog=verbose",
               "-f", "null", "-"]).stderr
    st = [float(x) for x in re.findall(r"S:\s*(-?[\d.]+)", log) if float(x) > -120]
    I = re.findall(r"I:\s*(-?[\d.]+) LUFS", log)
    pk = re.findall(r"Peak:\s*(-?[\d.]+|-inf) dBFS", log)
    return {"lufs": float(I[-1]) if I else None,
            "peak_dbfs": float(pk[-1]) if pk and pk[-1] != "-inf" else None,
            "noise_lufs": round(float(np.percentile(st, 10)), 1) if st else None}


def picture_stats(path, dur, name, w0, h):
    """12 grey frames at 320 px: sharpness (Laplacian variance), brightness, shake (frame-to-frame difference)"""
    n = 12
    raw = run_bytes(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={n / max(dur, 0.5):.4f},scale=320:568,format=gray",
                     "-frames:v", str(n), "-f", "rawvideo", "-"])
    H = 568   # fixed size (phone clips may carry rotation metadata); same for every take, so they compare fairly
    fr = np.frombuffer(raw, np.uint8)
    fr = fr[: len(fr) // (320 * H) * 320 * H].reshape(-1, H, 320).astype(float)
    lap = [np.var(f[1:-1, 1:-1] * 4 - f[:-2, 1:-1] - f[2:, 1:-1] - f[1:-1, :-2] - f[1:-1, 2:]) for f in fr]
    diff = [np.mean(np.abs(fr[i] - fr[i - 1])) for i in range(1, len(fr))]
    # contact sheet: 6 frames in a row
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"fps={6 / max(dur, 0.5):.4f},scale=240:-2,tile=6x1:padding=4",
         "-frames:v", "1", "-q:v", "4", f"{a.out}/sheets/{name}.jpg"])
    return {"sharpness": round(float(np.median(lap)), 1), "brightness": round(float(fr.mean()), 1),
            "motion": round(float(np.median(diff)), 1) if diff else None}


def run_bytes(cmd):
    return subprocess.run(cmd, capture_output=True).stdout


takes = []
for path in a.clips:
    name = os.path.splitext(os.path.basename(path))[0]
    print(f"analysing {name} ...", file=sys.stderr)
    dur, w, h, fps, has_audio = probe(path)
    words = transcribe(path) if has_audio else []
    found = find_lines(words)
    tk = {"clip": path, "name": name, "duration": round(dur, 2), "size": f"{w}x{h}", "fps": fps,
          "words": len(words), "heard": " ".join(x["t"] for x in words),
          "clarity": round(float(np.mean([x["p"] for x in words])), 2) if words else None,
          "lead_in": round(words[0]["s"], 2) if words else None,
          "tail": round(dur - words[-1]["e"], 2) if words else None,
          "lines": found, **(audio_stats(path) if has_audio else {}), **picture_stats(path, dur, name, w, h)}
    # the scene this take is for = the scene with the most matched script text
    by_scene = {}
    for f in found:
        by_scene[f["scene"]] = by_scene.get(f["scene"], 0) + f["score"] * len(norm(next(l["text"] for l in lines if l["id"] == f["line"])))
    tk["scene"] = max(by_scene, key=by_scene.get) if by_scene else "?"
    takes.append(tk)

# ---------- score takes inside each scene ----------
def score(tk, peers):
    req = [l for l in lines if l["scene"] == tk["scene"] and not l.get("optional")]
    got = {f["line"]: f["score"] for f in tk["lines"] if f["scene"] == tk["scene"]}
    coverage = np.mean([got.get(l["id"], 0) for l in req]) if req else 1.0   # are all lines said, and said right
    bonus = 0.05 * sum(1 for l in lines if l["scene"] == tk["scene"] and l.get("optional") and l["id"] in got)
    clarity = tk["clarity"] or 0
    sharp = [p["sharpness"] for p in peers]
    sharp_rel = tk["sharpness"] / max(sharp) if max(sharp) > 0 else 1
    clip_pen = 0.15 if (tk.get("peak_dbfs") is not None and tk["peak_dbfs"] > -0.5) else 0
    return round(0.55 * coverage + 0.25 * clarity + 0.20 * sharp_rel + bonus - clip_pen, 3)


scenes_order = [s["id"] for s in sc["scenes"]] + ["?"]
report = {}
for sid in scenes_order:
    peers = [t for t in takes if t["scene"] == sid]
    for t in peers:
        t["score"] = score(t, peers)
    if peers:
        report[sid] = sorted(peers, key=lambda t: -t["score"])
json.dump(report, open(f"{a.out}/takes.json", "w"), ensure_ascii=False, indent=1)

# ---------- markdown report ----------
names = {s["id"]: s["name"] for s in sc["scenes"]}
md = ["# टेक की तुलना (Take comparison)", ""]
for sid, ts in report.items():
    md += [f"## {names.get(sid, 'पहचान नहीं हुई')} ({sid})", "",
           "| रैंक | क्लिप | स्कोर | लंबाई | लाइनें (मैच) | साफ़ आवाज़ | शार्पनेस | रोशनी | हिलना | लाउडनेस / पीक | शुरू/अंत की चुप्पी |",
           "|---|---|---|---|---|---|---|---|---|---|---|"]
    for r, t in enumerate(ts, 1):
        ln = ", ".join(f"{f['line']} {f['score']:.2f}" for f in t["lines"] if f["scene"] == sid) or "-"
        pk = t.get("peak_dbfs")
        md.append(f"| {r} | {t['name']} | {t['score']:.2f} | {t['duration']:.1f}s | {ln} | {t['clarity']} | {t['sharpness']} | "
                  f"{t['brightness']} | {t['motion']} | {t.get('lufs')} / {pk}{' ⚠ क्लिपिंग' if pk is not None and pk > -0.5 else ''} | "
                  f"{t['lead_in']}s / {t['tail']}s |")
    md += [""] + [f"- **{t['name']}** सुना गया: {t['heard'] or '(कुछ नहीं)'}" for t in ts] + [""]
open(f"{a.out}/takes.md", "w").write("\n".join(md))
print("\n".join(md))
