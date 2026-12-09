#!/usr/bin/env python3
"""whisper.cpp -ojf JSON (-ml 1) -> [{text,start,end}] word list in seconds."""
import json, sys
d = json.load(open(sys.argv[1]))
w = [{"text": s["text"].strip(), "start": s["offsets"]["from"] / 1000, "end": s["offsets"]["to"] / 1000}
     for s in d["transcription"] if s["text"].strip()]
json.dump(w, open(sys.argv[2], "w"), indent=1)
