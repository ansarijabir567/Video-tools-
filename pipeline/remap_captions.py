#!/usr/bin/env python3
"""Move caption times from an old edit timeline to a new one (after changing cuts/transitions).
Each time is mapped old edit time -> source time -> new edit time, using the pieces in timeline.json.
Usage: remap_captions.py old_timeline.json new_timeline.json captions.json [more captions files...]  (edits in place, keeps .bak)"""
import json, shutil, sys
old, new = (json.load(open(f))["pieces"] for f in sys.argv[1:3])
def remap(t):
    i = max((k for k, p in enumerate(old) if p["start"] <= t), default=0)   # later piece wins in overlaps
    src = old[i]["src_start"] + (t - old[i]["start"])
    return round(new[i]["start"] + (src - new[i]["src_start"]), 3)
for f in sys.argv[3:]:
    shutil.copy(f, f + ".bak"); d = json.load(open(f))
    for ph in d["phrases"]:
        ph["start"], ph["end"] = remap(ph["start"]), remap(ph["end"])
    json.dump(d, open(f, "w"), ensure_ascii=False, indent=1)
    print(f"remapped {len(d['phrases'])} phrases in {f}")
