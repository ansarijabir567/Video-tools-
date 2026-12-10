#!/usr/bin/env python3
"""Group whisper.cpp word timings (-ml 1 -ojf) into short caption phrases for captions.json.
Drops Whisper's repeat loops (same word 3+ times in a row). Usage: words_to_phrases.py words_raw.json captions_auto.json"""
import json, sys
segs = [s for s in json.load(open(sys.argv[1]))["transcription"] if s["text"].strip()]
words = [{"t": s["text"].strip(), "s": s["offsets"]["from"] / 1000, "e": s["offsets"]["to"] / 1000} for s in segs]
clean = [w for i, w in enumerate(words) if not (i >= 2 and w["t"] == words[i-1]["t"] == words[i-2]["t"])]
phrases, cur = [], []
for w in clean:
    if cur and (w["s"] - cur[-1]["e"] > 0.4 or len(cur) >= 5 or cur[-1]["t"][-1] in ".,!?।"):
        phrases.append(cur); cur = []
    cur.append(w)
if cur: phrases.append(cur)
out = {"keywords": [], "phrases": [{"start": p[0]["s"], "end": p[-1]["e"], "text": " ".join(w["t"] for w in p)} for p in phrases]}
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
print(len(out["phrases"]), "phrases ->", sys.argv[2])
