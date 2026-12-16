#!/usr/bin/env python3
"""Cover layers: cut the person out (rembg, isnet-general-use), colour-boost them, and make an outline/glow
layer and a darker blurred night background. Feed the three PNG/JPGs to the Remotion `Cover` still
(props image=cover_bg.jpg, subject=kid_boost.png, outline=kid_outline.png).
Needs: pip install "rembg[cpu]" (first run downloads the model from GitHub).
Usage: cover_cutout.py FRAME.png OUT_DIR"""
import os, sys
from rembg import remove, new_session
from PIL import Image
raw, outdir = sys.argv[1:3]
os.makedirs(outdir, exist_ok=True)
cut = os.path.join(outdir, "kid_cut.png")
remove(Image.open(raw).convert("RGB"), session=new_session("isnet-general-use"), post_process_mask=True).save(cut)
sys.argv = [sys.argv[0], raw, cut, outdir]
import subprocess
from PIL import Image, ImageFilter, ImageChops, ImageEnhance
raw, cut, outdir = sys.argv[1:4]
kid = Image.open(cut).convert("RGBA")
alpha = kid.split()[3]
# 1) colour-boost the kid (ffmpeg grade on RGB, keep alpha)
kid.convert("RGB").save(f"{outdir}/k_rgb.png")
g = ("eq=brightness=0.03:contrast=1.12:saturation=1.22:gamma=1.06,"
     "huesaturation=saturation=0.16:intensity=0.03:colors=r+y:strength=3,"
     "colorbalance=rm=0.03:gm=0.005:bm=-0.02,unsharp=7:7:0.9:5:5:0.0")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{outdir}/k_rgb.png", "-vf", g, f"{outdir}/k_rgb2.png"], check=True)
boosted = Image.open(f"{outdir}/k_rgb2.png").convert("RGBA"); boosted.putalpha(alpha)
boosted.save(f"{outdir}/kid_boost.png")
# 2) outline + glow from the dilated mask
a = alpha.point(lambda v: 255 if v > 110 else 0)
stroke = a.filter(ImageFilter.MaxFilter(19))
glow = a.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(28))
lay = Image.new("RGBA", kid.size, (0, 0, 0, 0))
gl = Image.new("RGBA", kid.size, (255, 70, 40, 0)); gl.putalpha(glow.point(lambda v: int(v * 0.95)))
st = Image.new("RGBA", kid.size, (255, 255, 255, 0)); st.putalpha(stroke)
lay = Image.alpha_composite(lay, gl); lay = Image.alpha_composite(lay, st)
lay.save(f"{outdir}/kid_outline.png")
# 3) background: darker, teal-blue night, blurred for depth
bg = Image.open(raw).convert("RGB").filter(ImageFilter.GaussianBlur(7))
bg.save(f"{outdir}/bg0.png")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{outdir}/bg0.png", "-vf",
  "eq=brightness=-0.22:contrast=1.15:saturation=1.3,colorbalance=rs=-0.15:gs=0.02:bs=0.22:rm=-0.08:bm=0.12,huesaturation=hue=12:colors=c+b:strength=3",
  f"{outdir}/cover_bg.jpg"], check=True)
print("ok")
