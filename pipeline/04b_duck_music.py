#!/usr/bin/env python3
"""Step 4b - smooth, voice-driven music ducking (sidechain style, done offline so it is sample-accurate).
  1. music is normalised to the same loudness as the voice (default -16 LUFS)
  2. voice activity is read from the levelled voice track (RMS, 10 ms steps)
  3. hold 0.4 s (no pumping between words) + look-ahead 0.35 s (music is already down when a word starts)
  4. gain moves with a speed limit (down 20 dB/s, up 8 dB/s) and a 150 ms smoothing window -> no jumps
Music sits BED dB under the voice in pauses and DUCK dB under it while talking.
Usage: 04b_duck_music.py voice.wav music.wav out.wav [--bed -7] [--duck -15] [--curve gain.csv]"""
import argparse, re, subprocess, wave
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument("voice"); ap.add_argument("music"); ap.add_argument("out")
ap.add_argument("--bed", type=float, default=-7.0, help="music level vs voice in pauses (dB)")
ap.add_argument("--duck", type=float, default=-12.0, help="music level vs voice while talking (dB)")
ap.add_argument("--target", type=float, default=-16.0)
ap.add_argument("--threshold", type=float, default=-30.0, help="voice RMS (dBFS) that counts as talking")
ap.add_argument("--hold", type=float, default=0.4); ap.add_argument("--lookahead", type=float, default=0.35)
ap.add_argument("--down", type=float, default=20.0, help="max dB/s going down")
ap.add_argument("--up", type=float, default=8.0, help="max dB/s coming back up")
ap.add_argument("--curve", help="write time,gain_db CSV for checking")
a = ap.parse_args()

def read(path):
    with wave.open(path) as w:
        sr, ch = w.getframerate(), w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
    return sr, x.reshape(-1, ch).T
def lufs(path):
    log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", log.split("Summary:")[-1]).group(1))

sr, v = read(a.voice); srm, m = read(a.music); assert sr == srm == 48000
v = v.mean(0); n = m.shape[1]; v = np.pad(v, (0, max(0, n - len(v))))[:n]
norm = a.target - lufs(a.music)                       # match music loudness to voice

hop = sr // 100                                       # 10 ms
frames = len(v) // hop
rms = np.sqrt(np.mean(v[: frames * hop].reshape(frames, hop) ** 2, 1) + 1e-12)
talk = 20 * np.log10(rms) > a.threshold
k = int(a.hold * 100); la = int(a.lookahead * 100)
held = np.convolve(talk.astype(float), np.ones(k + la), "full")[k - 1 : k - 1 + frames] > 0   # extends before (look-ahead) and after (hold)
target = np.where(held, a.duck, a.bed)

g = np.empty(frames); g[0] = target[0]
for i in range(1, frames):                            # speed-limited gain (no jumps)
    d = target[i] - g[i-1]
    g[i] = g[i-1] + np.clip(d, -a.down / 100, a.up / 100)
win = np.hanning(15); g = np.convolve(np.pad(g, 7, mode="edge"), win / win.sum(), "valid")   # round the corners

t_hop = (np.arange(frames) + 0.5) * hop
gain_db = np.interp(np.arange(n), t_hop, g) + norm
out = m * (10 ** (gain_db / 20))
with wave.open(a.out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(out, -1, 1).T * 32767).astype("<i2").tobytes())
if a.curve:
    np.savetxt(a.curve, np.c_[t_hop / sr, g], delimiter=",", fmt="%.3f", header="time_s,gain_db_vs_voice")
slope = np.max(np.abs(np.diff(g))) * 100
print(f"music normalised {norm:+.1f} dB; ducking {a.bed} -> {a.duck} dB vs voice; "
      f"talking {held.mean()*100:.0f}% of the time; fastest gain change {slope:.1f} dB/s")
