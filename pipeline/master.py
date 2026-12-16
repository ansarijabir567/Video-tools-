#!/usr/bin/env python3
"""Master a rendered reel: two-pass LINEAR loudness normalisation (one fixed gain, no pumping) to -14 LUFS,
true peak -1.5 dB, then H.264 High 2-pass at VBITRATE + AAC 320k. MASTER=1 also writes OUT_master.mov
(ProRes picture copied + 24-bit PCM audio).
Usage: master.py RENDER.mov OUT.mp4 VBITRATE VMAX MASTER(0|1)
(env LEVEL=5.1 for 1440p/2K and up; default 4.2 for 1080p; env VF = extra video filter, e.g. a final downscale)
"""
import json, os, re, subprocess, sys
src, out, vb, vmax, master = sys.argv[1:6]
log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", src, "-vn", "-af",
                      "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", log).group(0))
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
bufsize = f"{int(vmax[:-1]) * 2}M"
vf = ["-vf", os.environ["VF"]] if os.environ.get("VF") else []   # e.g. VF=scale=1440:2560:flags=lanczos
venc = vf + ["-c:v", "libx264", "-preset", "slower", "-profile:v", "high", "-level", os.environ.get("LEVEL", "4.2"), "-pix_fmt", "yuv420p",
        "-b:v", vb, "-maxrate", vmax, "-bufsize", bufsize, "-x264-params", "aq-mode=3", "-g", "60", "-bf", "2",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-passlogfile", out + ".2pass"]
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, *venc, "-pass", "1", "-an", "-f", "null", "-"], check=True)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-af", af, "-ar", "48000", *venc, "-pass", "2",
                "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out], check=True)
import glob, os
for f in glob.glob(out + ".2pass*"): os.remove(f)
if master == "1":
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-af", af, "-ar", "48000",
                    "-c:v", "copy", "-c:a", "pcm_s24le", out.rsplit(".", 1)[0] + "_master.mov"], check=True)
