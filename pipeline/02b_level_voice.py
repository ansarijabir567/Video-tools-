#!/usr/bin/env python3
"""Step 2b - make the voice track even.
  highpass 80 Hz (rumble) -> FFT denoise (room hiss) -> compressor 5:1 (tames shouts)
  -> dynaudnorm (smooth gain riding so quiet words come up) -> limiter -> one measured fixed gain to -16 LUFS + peak limiter.
  --rnnoise MODEL.rnnn: AI denoise first (FFmpeg arnndn; models: github.com/richardpl/arnndn-models, e.g. sh.rnnn),
    plus --presence: cut room boxiness (300 Hz) and lift clarity (3 kHz) for far-away / muffled phone recordings,
    and --clear: take the heavy bass/low-mid weight off a deep voice on a chest mic (with --presence: the house voice preset).
Usage: 02b_level_voice.py edited.mp4 voice.wav [--target -16] [--rnnoise sh.rnnn] [--presence] [--natural]
    --natural is the house voice: open and natural, not pressed (chosen by ear over --presence --clear)."""
import argparse, json, os, re, subprocess
ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--target", type=float, default=-16.0)
ap.add_argument("--rnnoise", help="arnndn model file")
ap.add_argument("--presence", action="store_true")
ap.add_argument("--clear", action="store_true", help="de-boom a deep voice on a chest mic: less 140-450 Hz weight, more 3-5 kHz clarity (use with --presence)")
ap.add_argument("--natural", action="store_true", help="house voice preset: light RNNoise, mild de-boom, open highs, gentle compression (replaces the chain; needs --rnnoise)")
ap.add_argument("--crisp", type=float, default=0, help="with --natural: less bass weight and more consonant clarity, for a deep voice on a muffled mic (dB, try 4-7)")
a = ap.parse_args()

pre = (f"highpass=f=80,arnndn=m='{a.rnnoise}':mix=0.9," if a.rnnoise else "")
pre += ("highpass=f=100:poles=2,equalizer=f=130:t=q:w=1.2:g=-4.5,equalizer=f=240:t=q:w=1.0:g=-5,equalizer=f=420:t=q:w=1.2:g=-2,"
        "equalizer=f=2800:t=q:w=1.0:g=3,equalizer=f=5000:t=q:w=1.4:g=1.5,highshelf=f=9000:g=1,deesser=i=0.3," if a.clear else "")
pre += ("equalizer=f=300:t=q:w=1.2:g=-3,equalizer=f=3200:t=q:w=1.4:g=3.5,equalizer=f=7500:t=q:w=2:g=-1.5," if a.presence else "")
chain = (pre + "highpass=f=80,afftdn=nf=-30:tn=1,"
         "acompressor=threshold=-28dB:ratio=5:attack=5:release=180:knee=8:makeup=8,"
         "dynaudnorm=f=250:g=15:p=0.9:m=10,alimiter=limit=0.89:level=false")
if a.natural:
    chain = ((f"highpass=f=80,arnndn=m='{a.rnnoise}':mix={0.8 if a.crisp else 0.55}," if a.rnnoise else "") +
             "highpass=f=90:poles=2,equalizer=f=180:t=q:w=1.0:g=-2.5,equalizer=f=350:t=q:w=1.2:g=-1.5,"
             "equalizer=f=3500:t=q:w=1.0:g=2.5,highshelf=f=8000:g=2.5," +
             (f"equalizer=f=130:t=q:w=1.0:g={-0.8 * a.crisp:.1f},equalizer=f=230:t=q:w=1.0:g={-0.8 * a.crisp:.1f},equalizer=f=480:t=q:w=0.9:g={-0.6 * a.crisp:.1f},"
              f"equalizer=f=2900:t=q:w=1.0:g={0.5 * a.crisp:.1f},equalizer=f=5000:t=q:w=0.9:g={a.crisp:.1f},deesser=i=0.35," if a.crisp else "deesser=i=0.2,") +
             "acompressor=threshold=-24dB:ratio=2.5:attack=12:release=200:knee=6:makeup=4,"
             "dynaudnorm=f=400:g=21:p=0.9:m=4,alimiter=limit=0.89:level=false")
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
