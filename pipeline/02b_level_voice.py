#!/usr/bin/env python3
"""Step 2b - make the voice track even.
  highpass 80 Hz (rumble) -> FFT denoise (room hiss) -> compressor 5:1 (tames shouts)
  -> dynaudnorm (smooth gain riding so quiet words come up) -> limiter -> one measured fixed gain to -16 LUFS + peak limiter.
Usage: 02b_level_voice.py edited.mp4 voice.wav [--target -16]"""
import argparse, json, os, re, subprocess
ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--target", type=float, default=-16.0); a = ap.parse_args()

chain = ("highpass=f=80,afftdn=nf=-30:tn=1,"
         "acompressor=threshold=-28dB:ratio=5:attack=5:release=180:knee=8:makeup=8,"
         "dynaudnorm=f=250:g=15:p=0.9:m=10,alimiter=limit=0.89:level=false")
def run(af, out):
    cmd = ["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-y", "-i", a.src, "-vn", "-ac", "1", "-ar", "48000", "-af", af]
    return subprocess.run(cmd + ([out] if out else ["-f", "null", "-"]), capture_output=True, text=True, check=True).stderr
# Process once, then measure the real output and correct with one fixed gain (+ peak limiter).
# Fixed gain = no pumping. Repeat until within 0.5 LU of target.
def measure(path):
    log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", log.split("Summary:")[-1]).group(1))
tmp = a.out + ".stage.wav"
run(chain, tmp)
gain = 0.0
for _ in range(4):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", tmp, "-af",
                    f"volume={gain:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=false", a.out], check=True)
    I = measure(a.out)
    if abs(I - a.target) < 0.5: break
    gain += a.target - I
os.remove(tmp)
print(f"voice levelled -> {a.out} (target {a.target} LUFS)")
