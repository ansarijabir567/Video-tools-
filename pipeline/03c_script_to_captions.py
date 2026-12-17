#!/usr/bin/env python3
"""Step 3c - use the written script for captions, with timings from the Whisper transcript.
Whisper gets Hindi words wrong; the script has the right words. Each script line (in order) is matched to the
stretch of transcribed words that sounds most like it, and takes that stretch's start/end time.
Writes:
  captions.json  {"keywords", "phrases": [{start, end, text, color, line}]}  (lines it could not find get "check": true)
  cues.json      on-screen text cards, sound effects, punch-in zooms, blur, CTA, with times on the edited video
Cue times are anchored to script lines ({"line": id, "edge": "start"|"end", "offset": s}), so they follow the real edit.
Without a transcript (--words omitted or missing) the scenes' planned times are used, for a preview.
Usage: 03c_script_to_captions.py script.json captions.json cues.json [--words words_raw.json] [--duration 40]
                                 [--min-score 0.5] [--max-words 5]
"""
import argparse, difflib, json, os, re, unicodedata

ap = argparse.ArgumentParser()
ap.add_argument("script"); ap.add_argument("captions"); ap.add_argument("cues")
ap.add_argument("--words", help="whisper.cpp JSON from step 3 (one word per segment)")
ap.add_argument("--duration", type=float, help="edited video length (s); default: from the script's planned times")
ap.add_argument("--min-score", type=float, default=0.5, help="similarity (0-1) needed to accept a match")
ap.add_argument("--max-words", type=int, default=5, help="words per caption phrase")
a = ap.parse_args()

sc = json.load(open(a.script))
lines = [dict(l, scene=s["id"]) for s in sc["scenes"] for l in s["lines"]]
planned_end = max(s["planned"][1] for s in sc["scenes"])
duration = a.duration or planned_end


def norm(s):
    """compare by sound: drop punctuation, spaces, nukta (ज़=ज), chandrabindu=anusvara"""
    s = unicodedata.normalize("NFC", s).lower().replace("\u093c", "").replace("\u0901", "\u0902")
    s = unicodedata.normalize("NFD", s).replace("\u093c", "")
    return re.sub(r"[\W_]+", "", s)


# ---------- match script lines to transcript words ----------
words = []
if a.words and os.path.exists(a.words):
    segs = json.load(open(a.words))["transcription"]
    words = [{"n": norm(x["text"]), "s": x["offsets"]["from"] / 1000, "e": x["offsets"]["to"] / 1000}
             for x in segs if norm(x["text"])]

timed = {}          # line id -> (start, end, score)
if words:
    # Global alignment (dynamic programming): lines stay in order, each takes a stretch of words or is skipped,
    # stretches never overlap. Maximises the total of (similarity - threshold) x line length, so a line that was
    # not said cannot steal words from the line after it.
    from functools import lru_cache
    import sys
    sys.setrecursionlimit(100000)
    W = len(words)
    tg = [norm(l["text"]) for l in lines]
    nw = [len(l["text"].split()) for l in lines]
    need = [a.min_score + (0.15 if l.get("optional") else 0) for l in lines]   # optional lines: stricter

    @lru_cache(maxsize=None)
    def sim(j, i, k):
        cand = "".join(w["n"] for w in words[i:i + k])
        return difflib.SequenceMatcher(None, tg[j], cand, autojunk=False).ratio()

    best, choice = {}, {}
    for j in range(len(lines), -1, -1):
        for i in range(W, -1, -1):
            if j == len(lines):
                best[j, i] = 0.0; continue
            opts = [(best[j + 1, i], ("skip",)), ]
            if i < W:
                opts.append((best[j, i + 1], ("word",)))
                for k in range(max(1, nw[j] - 3), nw[j] + 5):
                    if i + k > W: break
                    sc_ = sim(j, i, k)
                    if sc_ >= need[j]:
                        opts.append(((sc_ - need[j]) * len(tg[j]) + best[j + 1, i + k], ("match", k, sc_)))
            best[j, i], choice[j, i] = max(opts, key=lambda o: o[0])
    j = i = 0
    while j < len(lines):
        c = choice[j, i]
        if c[0] == "skip": j += 1
        elif c[0] == "word": i += 1
        else:
            k, score = c[1], c[2]
            timed[lines[j]["id"]] = (words[i]["s"], min(duration, words[i + k - 1]["e"]), round(score, 2))
            i += k; j += 1

# optional lines that were not said are dropped; required ones get estimated times and "check"
lines = [l for l in lines if l["id"] in timed or not l.get("optional")]
scale = duration / planned_end


def planned_slot(l):
    """even split of the line's scene (planned times, scaled to the video length)"""
    scene = next(s for s in sc["scenes"] if s["id"] == l["scene"])
    sl = [x for x in lines if x["scene"] == l["scene"]]
    s0, s1 = scene["planned"][0] * scale, scene["planned"][1] * scale
    j, n = sl.index(l), len(sl)
    start = s0 + (s1 - s0) * j / n
    talk = 0.4 + 0.075 * len(norm(l["text"]))           # rough speaking time for the line
    return start, start + min((s1 - s0) * 0.9 / n, talk)


for j, l in enumerate(lines):
    if l["id"] in timed:
        continue
    if not words:
        timed[l["id"]] = (*planned_slot(l), None)
        continue
    # between the nearest matched neighbours
    prev_end = max([timed[x["id"]][1] for x in lines[:j] if x["id"] in timed] or [0.0])
    nxt = [timed[x["id"]][0] for x in lines[j + 1:] if x["id"] in timed]
    next_start = min(nxt) if nxt else duration
    est = planned_slot(l)
    s = min(max(est[0], prev_end + 0.1), next_start - 0.6)
    timed[l["id"]] = (max(prev_end, s), min(next_start, s + max(0.8, est[1] - est[0])), None)
    l["check"] = True

# ---------- captions ----------
def chunks(text, n):
    """split a line into caption phrases of <= n words, preferring to break after … ! ? ।"""
    out, cur = [], []
    for w in text.split():
        cur.append(w)
        if len(cur) >= n or (len(cur) >= 2 and w[-1] in "…!?।,"):
            out.append(cur); cur = []
    if cur:
        if out and len(cur) == 1 and len(out[-1]) < n:
            out[-1] += cur
        else:
            out.append(cur)
    return [" ".join(c) for c in out]


phrases = []
for l in lines:
    s, e, _ = timed[l["id"]]
    parts = chunks(l["text"], a.max_words)
    total = sum(len(norm(x)) or 1 for x in parts)
    t = s
    color = sc["speakers"].get(l["speaker"], {}).get("color")
    for x in parts:
        d = (e - s) * (len(norm(x)) or 1) / total
        ph = {"start": round(t, 3), "end": round(t + d, 3), "text": x, "line": l["id"]}
        if color: ph["color"] = color
        if l.get("check"): ph["check"] = True
        phrases.append(ph); t += d
json.dump({"keywords": sc.get("keywords", []), "phrases": phrases}, open(a.captions, "w"), ensure_ascii=False, indent=1)

# ---------- cues ----------
def resolve(at):
    if isinstance(at, (int, float)):
        return float(at)
    if at["line"] not in timed:
        return None
    s, e, _ = timed[at["line"]]
    return (e if at.get("edge") == "end" else s) + at.get("offset", 0.0)


cues = {"overlays": [], "sfx": [], "effects": [], "cta": None}
skipped = []
for c in sc.get("cues", []):
    t = resolve(c["at"])
    if t is None:
        skipped.append(c); continue
    t = round(min(max(0.0, t), duration), 3)
    end = round(min(duration, t + c.get("duration", 0)), 3)
    if c["type"] == "text":
        cues["overlays"].append({"start": t, "end": end, "text": c["text"]})
    elif c["type"] == "sfx":
        cues["sfx"].append({"at": t, "sound": c["sound"], "volume": c.get("volume", 0.3)})
    elif c["type"] in ("punch", "blur"):
        fx = {"type": c["type"], "start": t, "end": end}
        if "zoom" in c: fx["zoom"] = c["zoom"]
        if "amount" in c: fx["amount"] = c["amount"]
        cues["effects"].append(fx)
    elif c["type"] == "cta":
        cues["cta"] = t
json.dump(cues, open(a.cues, "w"), ensure_ascii=False, indent=1)

# ---------- report ----------
src = "transcript" if words else "planned times (no transcript)"
print(f"timings from {src}; video {duration:.1f}s")
for l in lines:
    s, e, score = timed[l["id"]]
    flag = "  <- CHECK: not found in transcript" if l.get("check") else ""
    print(f"  {l['id']:9s} {s:6.2f}-{e:6.2f}  {'' if score is None else f'match {score:.2f}':10s} {l['text']}{flag}")
for c in skipped:
    print(f"  skipped cue {c['type']} {c.get('text', c.get('sound', ''))}: line {c['at']['line']} not in the video")
print(f"{len(phrases)} phrases -> {a.captions}; {sum(len(v) for v in cues.values() if isinstance(v, list))} cues -> {a.cues}")
