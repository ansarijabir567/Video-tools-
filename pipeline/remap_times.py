#!/usr/bin/env python3
"""Move every time in a props/captions JSON from an old edit to a new one, even when pieces were split or
trimmed: old edit time -> source time -> new edit time. A time that falls in footage the new edit dropped
snaps to the nearest kept moment. Keys remapped: start, end, at (and dur/duration stretch with them),
plus list entries under "scares" and "transitions" is rebuilt from the new timeline.
Usage: remap_times.py old_timeline.json new_timeline.json FILE.json [more...]   (edits in place, keeps .bak)"""
import json, shutil, sys
old, new = (json.load(open(f))["pieces"] for f in sys.argv[1:3])
def to_src(t):
    i = max((k for k, p in enumerate(old) if p["start"] <= t), default=0)
    return old[i]["src_start"] + (t - old[i]["start"])
def to_new(src):
    best = None
    for p in new:
        if p["src_start"] <= src <= p["src_end"]:
            return round(p["start"] + src - p["src_start"], 3)
        for edge, at in ((p["src_start"], p["start"]), (p["src_end"], p["end"])):
            d = abs(src - edge)
            if best is None or d < best[0]: best = (d, at)
    return round(best[1], 3)
remap = lambda t: to_new(to_src(t))
def walk(x):
    if isinstance(x, dict):
        if "at" in x:
            a0 = x["at"]; x["at"] = remap(a0)
            if "dur" in x: x["dur"] = round(max(0.1, remap(a0 + x["dur"]) - x["at"]), 3)
            if "duration" in x and "start" not in x: x["duration"] = round(max(0.1, remap(a0 + x["duration"]) - x["at"]), 3)
        if "start" in x and "end" in x:
            x["start"], x["end"] = remap(x["start"]), remap(x["end"])
        elif "start" in x and isinstance(x["start"], (int, float)):
            x["start"] = remap(x["start"])
        for k, v in x.items():
            if k == "scares": x[k] = [remap(s) for s in v]
            elif isinstance(v, (dict, list)) and k not in ("transitions",): walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
for f in sys.argv[3:]:
    shutil.copy(f, f + ".bak"); d = json.load(open(f)); walk(d)
    json.dump(d, open(f, "w"), ensure_ascii=False, indent=1)
