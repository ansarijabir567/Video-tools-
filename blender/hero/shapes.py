"""Anatomy and clothing of the hero as distance fields. Front is -Y, up is +Z, cm."""
import numpy as np
from sdf import *

HZ = 160.0                       # head origin height (eye line)
EYE = np.array([4.4, -5.6, HZ + 0.1])
EYE_W = 1.98
EYE_R = 2.45
MOUTH_Z = HZ - 7.65

def eye_opening(ax, z):
    """Almond shape: <0 inside the opening."""
    u = (ax - EYE[0]) / EYE_W
    zc = EYE[2] + 0.12 * (ax - EYE[0])
    top = 1.10 * np.clip(1 - np.abs(u) ** 2.3, 0, None) ** 0.75
    bot = 0.90 * np.clip(1 - np.abs(u) ** 2.2, 0, None) ** 0.8
    dz = z - zc
    return np.where(np.abs(u) < 1, np.maximum(dz - top, -dz - bot), 0.25 + (np.abs(u) - 1) * 2.1)

def skull(p):
    x, y, z = p; ax = np.abs(x); q = [ax, y, z]
    d = ellipsoid(q, (0, 1.2, HZ + 2.5), (8.6, 9.6, 8.7))
    return smin(d, ellipsoid(q, (0, -2.0, HZ - 3.9), (7.75, 6.9, 8.6)), 2.5)

def head(p):
    x, y, z = p; ax = np.abs(x); q = [ax, y, z]; Z = HZ; M = MOUTH_Z
    d = skull(p)
    d = smin(d, capsule(q, (4.9, 1.2, Z - 7.0), (1.9, -6.5, Z - 11.9), 1.6, 1.8), 2.6)
    d = smin(d, ellipsoid(q, (0, -7.0, Z - 11.9), (2.4, 2.0, 1.8)), 2.0)
    d = smin(d, ellipsoid(q, (4.9, -4.9, Z - 3.6), (2.6, 2.1, 2.6)), 2.4)
    d = smin(d, capsule(q, (2.0, -7.3, Z + 2.7), (5.8, -5.7, Z + 2.9), 0.75, 0.6), 2.2)
    # eye sockets, then lids wrapped over the eyeballs
    d = smax(d, -ellipsoid(q, (3.9, -9.3, Z + 0.2), (2.6, 1.7, 1.7)), 1.8)
    d = smin(d, sphere(q, EYE, EYE_R + 0.34), 0.7)
    lid = eye_opening(ax, z)
    d = d + 0.13 * bump(lid, 0.50, 0.15) * smoothstep(EYE[2] + .2, EYE[2] + .7, z) * smoothstep(EYE[2] + 2.6, EYE[2] + 2.0, z) * smoothstep(1.02, .8, np.abs(ax - EYE[0]) / EYE_W) * (y < -5)
    # nose
    d = smin(d, capsule(q, (0, -7.9, Z + 1.6), (0, -9.9, Z - 3.0), 0.78, 1.0), 1.4)
    d = smin(d, ellipsoid(q, (0, -10.3, Z - 3.35), (1.3, 1.3, 1.1)), 0.7)
    d = smin(d, ellipsoid(q, (1.45, -9.25, Z - 3.95), (0.76, 1.1, 0.8)), 0.4)
    d = smax(d, -ellipsoid(q, (0.82, -10.0, Z - 4.75), (0.46, 0.7, 0.5)), 0.25)
    # mouth mound, lips, philtrum
    d = smin(d, ellipsoid(q, (0, -6.9, M + .2), (3.9, 2.7, 2.7)), 1.6)
    curve = 0.055 * ax ** 2; zs = z - 0.018 * ax ** 2
    bow = 0.10 * bump(ax, 0, .45)
    d = smin(d, capsule([ax, y - curve, zs + bow], (0, -9.45, M + 0.5), (2.9, -8.95, M + 0.14), 0.66, 0.22), 0.28)
    d = smin(d, capsule([ax, y - curve, zs], (0, -9.35, M - 0.66), (2.5, -8.95, M - 0.22), 0.80, 0.25), 0.28)
    d = d + 0.14 * bump(ax, 0, 0.38) * bump(z, M + 1.9, 0.7) * (y < -6)
    d = d + 0.34 * bump(z, M - 2.0, 0.6) * bump(ax, 0, 1.9) * (y < -5)
    # ears
    e = rot(q, (8.0, 2.6, Z - 3.6), 2, -33)
    c = (8.0, 4.6, Z - 3.3)
    ear = ellipsoid(e, c, (0.85, 2.6, 3.5))
    ear = smin(ear, ellipsoid(e, (c[0] - .2, c[1] - 1.3, c[2] - 3.0), (0.65, 1.25, 1.3)), 0.8)
    ear = smax(ear, -ellipsoid(e, (c[0] + .85, c[1] - .2, c[2] + .2), (0.95, 1.9, 2.7)), 0.3)
    ear = smin(ear, capsule(e, (c[0] + .05, c[1] + .7, c[2] - 1.9), (c[0] + .05, c[1] + .9, c[2] + 1.5), .38, .30), 0.5)
    ear = smax(ear, -ellipsoid(e, (c[0] + .5, c[1] - 1.0, c[2] - .5), (0.9, .85, 1.1)), 0.3)
    ear = smin(ear, ellipsoid(e, (c[0] + .1, c[1] - 2.1, c[2] - .8), (0.5, 0.5, 0.85)), 0.3)
    d = smin(d, ear, 1.0)
    # neck and the bit of chest visible in the collar
    d = smin(d, capsule(q, (0, 2.3, Z - 8), (0, 2.2, Z - 21), 5.7, 6.0), 1.6)
    d = smin(d, capsule(q, (3.0, -3.7, Z - 18), (1.3, -4.0, Z - 21), 0.25, 0.35), 1.8)
    d = smin(d, ellipsoid(q, (0, 1.5, Z - 28), (15, 8.6, 9)), 3.5)
    d = smax(d, (Z - 32) - z, 0.3)
    # open the lids and the mouth
    d = smax(d, -np.maximum(eye_opening(ax, z), y + 5.2), 0.10)
    d = smax(d, -sphere(q, EYE, EYE_R + 0.03), 0.05)
    slit = ellipsoid([ax, y, zs], (0, -7.7, M), (3.1, 2.7, 0.15))
    d = smax(d, -slit, 0.1)
    return d

FINGERS = ((-4.0, 1.0, .75), (-2.05, 1.08, .95), (-0.1, 1.0, 1.15), (1.7, 0.82, 1.35))
THUMB = [(23.0, -4.0, 80.3), (22.1, -6.0, 77.3), (21.7, -6.7, 74.6), (21.5, -6.7, 72.6)]

def hand(p):
    """Left hand hanging relaxed; palm faces the thigh (-X), thumb forward (-Y)."""
    d = box(p, (23.9, -1.2, 78.6), (1.45, 3.9, 4.3), 1.35)
    d = smin(d, capsule(p, (23.9, -0.4, 90), (23.9, -0.8, 82), 2.5, 2.6, (0.95, 1.12, 1)), 1.6)
    d = smin(d, ellipsoid(p, (23.0, -3.3, 79.3), (1.6, 1.8, 3.2)), 1.2)
    for y0, ln, c in FINGERS:
        a = np.array([24.1, y0, 75.3]); r = 0.95 if ln > .9 else 0.82
        for L, ang in ((3.5 * ln, 9 * c), (2.5 * ln, 24 * c), (2.1 * ln, 38 * c)):
            t = np.radians(ang)
            b = a + L * np.array([-np.sin(t), (y0 + 1) * 0.03, -np.cos(t)])
            d = smin(d, capsule(p, a, b, r, r * 0.93), 0.35)
            a, r = b, r * 0.93
    th = THUMB
    for i, (r0, r1) in enumerate(((1.45, 1.12), (1.1, .98), (.98, .8))):
        d = smin(d, capsule(p, th[i], th[i + 1], r0, r1), 0.6)
    return d

def crease(s):
    """Sharp-valley fold profile."""
    return 2.1 * (0.5 + 0.5 * np.sin(s)) ** 2.4 - 0.75

NZ = np.array([76, 84, 95, 108, 122, 131, 137, 141, 144.5, 149.])
NW = np.array([17.0, 16.6, 15.3, 15.2, 16.6, 16.6, 14.2, 11.0, 8.2, 7.2])
ND = np.array([11.6, 11.4, 10.8, 10.9, 11.7, 11.4, 10.2, 8.8, 7.6, 7.2])

def smooth_profile(z, vals):
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(NZ, vals)(np.clip(z, NZ[0], NZ[-1])).astype(np.float32)

SH, EL, WR = (15.6, 1.2, 132.6), (22.6, 2.2, 109.0), (23.9, -0.4, 84.5)

def shirt_solid(p):
    x, y, z = p; ax = np.abs(x); q = [ax, y, z]
    w, dp = smooth_profile(z, NW), smooth_profile(z, ND)
    yc = 1.2 + 0.6 * bump(z, 125, 15)
    n = 2.35
    k = (np.abs(x / w) ** n + np.abs((y - yc) / dp) ** n) ** (1 / n)
    d = (k - 1) * np.minimum(w, dp) * 0.95
    # drape folds on the torso
    s = np.sign(x) + 1e-3
    warp = 1.6 * np.sin(z * 0.11 + x * 0.17) + 1.1 * np.sin(y * 0.35 + z * 0.07 + 1.3)
    f = crease(0.42 * z + 0.30 * ax * s + warp) * (0.20 * bump(z, 92, 11) + 0.06)
    f += 0.30 * crease(0.55 * (ax - 0.8 * (138 - z)) + 0.5 * warp) * bump(ax, 14.5, 4) * bump(z, 124, 8)
    f += 0.18 * crease(0.75 * x + 0.6 * warp) * bump(z, 80, 7)
    d = d + f
    # sleeves with gathered folds at the elbow and above the cuff
    a = smin(capsule(q, SH, EL, 5.9, 4.9), capsule(q, EL, WR, 4.8, 3.9), 1.5)
    sw = 1.3 * np.sin(0.45 * y + 0.2 * z * s) + 0.8 * np.sin(0.5 * ax + 2)
    g = 0.42 * crease(0.85 * z + 0.45 * y + sw) * bump(z, 109, 8.5)
    g += 0.34 * crease(1.25 * z - 0.35 * y + sw) * bump(z, 92.5, 4.5)
    g += 0.2 * crease(0.55 * z + 0.7 * y + sw) * bump(z, 124, 8)
    a = a + g
    d = smin(d, capsule(q, (5.5, 1.6, 139.5), (14.5, 1.3, 133.6), 4.6, 5.0), 2.5)
    d = smin(d, a, 2.0)
    return d

def hem(ax, y):
    return 79.6 + 3.6 * smoothstep(7, 16.5, ax) + 0.0 * y

def shirt(p):
    x, y, z = p; ax = np.abs(x)
    d = shirt_solid(p)
    sleeve = ax > 18.2
    d = d - 0.24 * smoothstep(1.8, 1.65, ax) * (y < 0) * (z < 146)      # placket
    yoke = bump(z, 133.0 - 0.02 * ax ** 2 * 0, 0.16) * (y > 2)
    d = d + 0.10 * yoke
    d = smax(d, -(d + 1.0), 0.08)                                        # hollow
    low = np.where(sleeve, 88.2, hem(ax, y))
    d = smax(d, low - z, 0.15)
    vneck = ax - 0.60 * (z - 134.0)
    d = smax(d, -np.maximum(np.maximum(vneck, y + 1.0), 134.0 - z), 0.25)
    d = smax(d, z - (145.5 - 0.0 * y), 0.2)
    return d

def cuff(p):
    x, y, z = p
    c = np.asarray([23.85, -0.35])
    r = np.sqrt((x - c[0]) ** 2 + ((y - c[1]) / 1.06) ** 2)
    d = np.maximum(np.abs(r - 4.05 - 0.03 * (z - 85)) - 0.24, np.abs(z - 86.6) - 2.9)
    return d - 0.08

def jeans(p):
    x, y, z = p; ax = np.abs(x); q = [ax, y, z]
    leg = smin(capsule(q, (7.4, 1.6, 84), (10.2, 0.9, 47), 8.5, 6.7, (1, 1.08, 1)),
               capsule(q, (10.4, 0.9, 47), (11.9, 2.2, 8.0), 6.8, 5.9, (1, 1.08, 1)), 2)
    w = 1.4 * np.sin(0.5 * y + 0.3 * ax) + 0.9 * np.sin(0.21 * z + ax * 0.4 + np.sign(x))
    leg = leg + 0.42 * crease(0.62 * z + 0.35 * y + w) * bump(z, 47, 9)
    leg = leg + 0.55 * crease(0.95 * z - 0.30 * y + w) * bump(z, 15.5, 7)
    leg = leg + 0.40 * crease(0.45 * z - 0.75 * ax + 0.5 * w) * bump(z, 73, 8)
    pel = ellipsoid(q, (0, 1.4, 86), (14.2, 10.2, 13))
    d = smin(leg, pel, 1.8)
    ang = np.abs(y - 1.2)
    d = d + 0.10 * np.exp(-(ang / 0.16) ** 2) * (ax > 10)                 # side seam
    # back pockets: a raised patch with a stitched edge
    pk = np.maximum(np.abs(ax - 8.0) - 4.6, np.maximum(z - 82.5, 69.5 + 0.35 * np.abs(ax - 8.0) - z))
    d = d - 0.20 * smoothstep(0.1, -0.1, pk) * (y > 4)
    d = smax(d, 7.0 - z, 0.15)
    return d

# ---- shoe, built for the left foot around (0,0,0) = ankle footprint centre ----
def foot_w(y):
    t = np.clip((y + 17.5) / 29, 0, 1)            # 0 toe .. 1 heel
    return 5.35 * (1 - np.abs(2 * t - 1) ** 3.2) ** 0.45 * (1 - 0.20 * smoothstep(.3, .75, t)) + 1e-3

def outline(x, y):
    sh = 0.9 * np.sin(np.clip((y + 17.5) / 29, 0, 1) * np.pi)
    return np.maximum((np.abs(x + 0.35 * sh) - foot_w(y)) * 0.8, np.maximum(-17.5 - y, y - 11.5))

def sole(p):
    x, y, z = p
    top = 2.7 + 1.1 * smoothstep(2, 11, y) + 0.5 * smoothstep(-12, -17, y)
    bot = 1.5 * smoothstep(-10, -17.5, y) ** 2 + 0.5 * smoothstep(8, 11.5, y)
    d = smax(outline(x, y), np.maximum(z - top, bot - z), 0.7)
    d = d + 0.10 * bump(z, top - 0.95, 0.13)
    return d

def heel(p):
    x, y, z = p
    d = sole(p) - 0.14
    return smax(d, np.maximum(-(y - 1.5 + 2.2 * (z - 1.5)), np.maximum(z - 3.3, 0.75 - z)), 0.35)

def upper(p):
    x, y, z = p
    o = outline(x, y) + 0.35
    t = smoothstep(-17, 3, y)
    top = 4.6 + 6.8 * t ** 1.25 - 1.2 * smoothstep(3, 8, y) + 1.5 * smoothstep(8, 11, y)
    dome = (np.abs(x) / 5.4) ** 2 * (2.4 + 2.2 * t)
    narrow = (np.abs(x) - (5.3 - 0.20 * np.clip(z - 3, 0, 9))) * 0.9
    d = smax(smax(o, narrow, 0.8), (z - top + dome) * 0.72, 1.9)
    d = smax(d, 1.8 - z, 0.1)
    hole = ellipsoid(p, (0, 4.6, 12.0), (3.7, 5.6, 5.0))
    d = smax(d, -hole, 0.7)
    return d

def tongue(p):
    q = rot(p, (0, -2.5, 8.5), 0, 33)
    return box(q, (0, -2.6, 8.6), (2.5, 5.4, 0.55), 0.5)

def finger_tips():
    out = []
    for y0, ln, c in FINGERS:
        a = np.array([24.1, y0, 75.3]); r = 0.95 if ln > .9 else 0.82
        for L, ang in ((3.5 * ln, 9 * c), (2.5 * ln, 24 * c), (2.1 * ln, 38 * c)):
            t = np.radians(ang); b = a + L * np.array([-np.sin(t), (y0 + 1) * 0.03, -np.cos(t)]); p0 = a; a = b; r *= .93
        out.append((p0, b, r, np.array([1., 0, 0])))
    out.append((np.array(THUMB[2]), np.array(THUMB[3]), .8, np.array([.75, -.66, 0])))
    return out
TIPS = finger_tips()
