"""Facial expressions as smooth warps of the neutral face (cm), applied to skin and facial hair alike."""
import numpy as np
from shapes import HZ, EYE, EYE_R, MOUTH_Z as M
from sdf import smoothstep, bump

PIV = np.array([0, 1.7, 144.0]); SCALE = .08
def scale_head(p):
    return PIV + (p - PIV) * (1 + SCALE * smoothstep(137, 149, p[:, 2]))[:, None]
def unscale_head(p):
    q = p.copy()
    for _ in range(8): q = PIV + (p - PIV) / (1 + SCALE * smoothstep(137, 149, q[:, 2]))[:, None]
    return q

NEUTRAL = dict(smile=0, jaw=0, brow_l=0, brow_r=0, frown=0, wide=0, squint=0, pout=0, look=(0, 0))
EXPR = {
    "neutral": dict(smile=.26, squint=.08),
    "smile": dict(smile=1.08, jaw=.55, brow_l=.25, brow_r=.25, squint=.45),
    "shock": dict(smile=-.25, jaw=2.6, brow_l=1.0, brow_r=1.0, wide=.42),
    "think": dict(smile=-.55, brow_l=.75, brow_r=-.25, frown=.8, squint=.5, pout=.5, look=(16, 9)),
}

def warp(p, **kw):
    e = {**NEUTRAL, **kw}; q = p.copy(); x, y, z = p.T; ax = np.abs(x); sg = np.sign(x)
    front = smoothstep(1.5, -4, y); zs = z - .018 * ax ** 2
    # eyelids slide over the eyeball
    for s, b in ((1, e["brow_l"]), (-1, e["brow_r"])):
        c = EYE * [s, 1, 1]; d = p - c; r = np.linalg.norm(d, axis=1)
        near = (x * s > 0) * smoothstep(EYE_R + 1.1, EYE_R + .5, r) * (y < EYE[1] + 1) * smoothstep(2.5, 1.9, np.abs(d[:, 0]))
        v = d[:, 2]; up = v > 0
        dz = np.where(up, e["wide"] * .75 - e["squint"] * .22, -e["wide"] * .35 + e["squint"] * .42) * near * smoothstep(0, .35, np.abs(v)) * smoothstep(2.4, 1.1, np.abs(v))
        q[:, 2] += dz; nd = q - c; nr = np.linalg.norm(nd, axis=1, keepdims=True)
        k = (near > .01)[:, None]; q = np.where(k, c + nd * (r[:, None] / nr), q)
        g = np.exp(-((z - HZ - 3.6) / 2.9) ** 2) * (1 - near) * smoothstep(-.6, 1.2, x * s) * smoothstep(8.5, 6, ax) * front * smoothstep(EYE[2] + .9, EYE[2] + 1.7, z)
        q[:, 2] += b * g
        fr = e["frown"] * np.exp(-((ax - 1.8) / 1.9) ** 2) * g
        q[:, 2] -= .55 * fr; q[:, 0] -= s * .40 * fr
    # mouth corners and cheeks
    g = np.exp(-(((ax - 2.95) / 1.8) ** 2 + ((z - M - .2) / 1.7) ** 2)) * front
    q[:, 0] += sg * .62 * e["smile"] * g; q[:, 2] += .72 * e["smile"] * g; q[:, 1] += .30 * max(e["smile"], 0) * g
    ck = np.exp(-(((ax - 4.9) / 1.9) ** 2 + ((z - HZ + 3.6) / 1.6) ** 2)) * front * max(e["smile"], 0)
    q[:, 2] += .35 * ck; q[:, 1] -= .35 * ck
    # jaw: everything under the lip line drops; the slit splits the lips apart
    below = zs < M
    wid = 2.95 + 1.15 * np.clip(M - zs, 0, 5)
    w = np.clip(1 - (ax / wid) ** 2, 0, 1) ** .75 * front * smoothstep(M - 14, M - 7.5, z)
    q[:, 2] -= e["jaw"] * w * below
    q[:, 1] += .22 * e["jaw"] * w * below
    lift = np.clip(1 - (ax / 2.95) ** 2, 0, 1) * np.exp(-((zs - M) / 1.5) ** 2) * front * (~below)
    q[:, 2] += .16 * e["jaw"] * lift
    pt = np.exp(-((ax / 2.4) ** 2 + ((z - M) / 1.3) ** 2)) * front * e["pout"]
    q[:, 1] -= .35 * pt; q[:, 0] -= .18 * x * pt; q[:, 2] += .35 * pt * below
    return q
