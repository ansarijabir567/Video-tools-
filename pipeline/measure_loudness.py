#!/usr/bin/env python3
"""Measure loudness consistency: short-term (3 s) and momentary (400 ms) LUFS over time.
Usage: measure_loudness.py FILE [--speech-only captions.json]
Prints integrated LUFS, spread of momentary loudness while sound is present, and biggest 100 ms jump."""
import json, re, subprocess, sys, statistics as st
f = sys.argv[1]
log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-vn", "-af", "ebur128=metadata=0", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
rows = [(float(t), float(m), float(s)) for t, m, s in
        re.findall(r"t:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+)\s+S:\s*(-?[\d.]+)", log)]
I = re.search(r"I:\s+(-?[\d.]+) LUFS", log.split("Summary:")[-1]).group(1)
M = [m for _, m, _ in rows if m > -45]                    # ignore near-silence
S = [s for t, _, s in rows if s > -45 and t > 3]
jumps = [abs(rows[i][1] - rows[i-1][1]) for i in range(1, len(rows)) if rows[i][1] > -45 and rows[i-1][1] > -45]
G = [m for m in M if m > float(I) - 12]                   # speech-gated: only while someone is talking
gs = st.quantiles(G, n=10)[-1] - st.quantiles(G, n=10)[0]
print(f"{f.split('/')[-1]:28s} speech-gated spread (p90-p10) {gs:4.1f} LU")
print(f"{f.split('/')[-1]:28s} integrated {I:>6} LUFS | momentary spread (p90-p10) {st.quantiles(M, n=10)[-1]-st.quantiles(M, n=10)[0]:5.1f} LU"
      f" | short-term spread {max(S)-min(S):5.1f} LU | largest 100ms jump {max(jumps):4.1f} LU")
