"""Motorcycle short: posed rider, bike, road set and three shots.
Usage: python ride.py hero.blend outdir shot first last step width height samples
Shots: 1 side tracking, 2 front close-up, 3 stop and side stand. 24 fps, 120 frames each. Units cm -> m."""
import os, sys, math, bpy, numpy as np
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapes as S, face
from sdf import *

blend, out = sys.argv[1:3]; SHOT, F0, F1, STEP, RX, RY, SPP = map(int, sys.argv[3:10])
FPS, N = 24, 120
bpy.ops.wm.open_mainfile(filepath=blend)
scene = bpy.context.scene; rng = np.random.default_rng(3)
D, M = bpy.data, bpy.data.materials
hero = D.collections["Hero"]
link = lambda o: (scene.collection.objects.link(o), o)[1]

# ------------------------------------------------------------- small helpers
def lin(r, g, b):
    c = np.array([r, g, b]) / 255
    return tuple(np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1,)

def mat(name, c, rough=.5, **kw):
    m = M.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = c; b.inputs["Roughness"].default_value = rough
    for k, v in kw.items(): b.inputs[k.replace("_", " ")].default_value = v
    return m

def noisy(name, c1, c2, scale, rough=.9, bump_=.0, coord="Object"):
    m = mat(name, c1, rough); nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    co = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 6
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
    r.color_ramp.elements[0].color = c1; r.color_ramp.elements[1].color = c2
    nt.links.new(co.outputs[coord], n.inputs[0]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Base Color"])
    if bump_:
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump_; bp.inputs["Distance"].default_value = .02
        nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m

def mesh_ob(name, v, f, m, parent=None, smooth=True):
    me = D.meshes.new(name); me.from_pydata((np.asarray(v, float) * .01).tolist(), [], np.asarray(f).tolist()); me.update()
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons)); me.materials.append(m)
    o = link(D.objects.new(name, me)); o.parent = parent; return o

def sculpt(name, f, lo, hi, res, m, parent=None):
    v, t = mesh(f, lo, hi, res); return mesh_ob(name, v, t, m, parent)

def tube(name, pts, r, m, parent=None, cyclic=False, poly=False):
    cu = D.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r * .01; cu.bevel_resolution = 5; cu.use_fill_caps = True
    sp = cu.splines.new("POLY" if poly else "NURBS"); sp.points.add(len(pts) - 1)
    if not poly: sp.order_u = 3; sp.use_endpoint_u = True
    sp.use_cyclic_u = cyclic; cu.resolution_u = 8
    for q, p in zip(sp.points, pts): q.co = (*(np.asarray(p, float) * .01), 1)
    cu.materials.append(m); o = link(D.objects.new(name, cu)); o.parent = parent; return o

def lathe(name, prof, m, parent, center, axis="X", n=64):
    """prof: closed list of (radius, along-axis)."""
    prof = np.array(prof, float); k = len(prof); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    v = np.stack([np.repeat(prof[None, :, 1], n, 0), prof[None, :, 0] * np.cos(a)[:, None], prof[None, :, 0] * np.sin(a)[:, None]], -1)
    if axis == "Y": v = v[..., [1, 0, 2]]
    if axis == "Z": v = v[..., [1, 2, 0]]
    i, j = np.meshgrid(np.arange(n), np.arange(k), indexing="ij"); q = lambda i, j: (i % n) * k + j % k
    f = np.stack([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], -1).reshape(-1, 4)
    o = mesh_ob(name, v.reshape(-1, 3), f, m, parent); o.location = Vector(center) * .01
    md = o.modifiers.new("e", "EDGE_SPLIT"); md.split_angle = math.radians(40); return o

def ring(R, r, n=20, sq=1.0): a = np.linspace(0, 2 * np.pi, n, endpoint=False); return [(R + r * np.cos(t), r * sq * np.sin(t)) for t in a]
def empty(name, loc=(0, 0, 0), parent=None):
    o = link(D.objects.new(name, None)); o.parent = parent; o.location = Vector(loc) * .01; return o
def vec(*a): return np.array(a, float)

# ------------------------------------------------------------- motorcycle
RUB = mat("Rubber", (.012, .012, .013, 1), .75); BLK = mat("BlackSatin", (.02, .02, .022, 1), .38)
CHR = mat("Chrome", (.82, .82, .84, 1), .09, Metallic=1.); ALU = mat("Alloy", (.48, .49, .51, 1), .32, Metallic=1.)
RED = mat("TankRed", lin(178, 18, 24), .22, Coat_Weight=1., Coat_Roughness=.03); SEAT = mat("SeatLeather", (.022, .016, .013, 1), .5)
GLS = mat("LampGlass", (.62, .64, .66, 1), .07, Metallic=.6, Emission_Color=(1, .93, .8, 1), Emission_Strength=.12); AMB = mat("Amber", lin(240, 120, 10), .2); TAIL = mat("TailRed", lin(190, 10, 10), .2, Emission_Color=(1, .03, .02, 1), Emission_Strength=.8)
PLATE = mat("Plate", lin(235, 235, 228), .4); CREAM = mat("TankStripe", lin(240, 226, 196), .25, Coat_Weight=1.)

ROOT = empty("BikeRoot"); BIKE = empty("BikeLean", parent=ROOT)     # lean pivots on the ground contact line
RW, FW, WR_ = vec(0, 50, 30), vec(0, -84, 30), 30.0
def wheel(c, name):
    w = empty(name, c, BIKE)
    lathe(name + "Tyre", ring(WR_ - 5.2, 5.2, 24, 1.05), RUB, w, (0, 0, 0), n=96)
    for k in range(48):                                             # tread blocks make the spin readable
        a = 2 * np.pi * k / 48
        for sx in (-1, 1):
            p = [vec(sx * .6, (WR_ - .05) * np.cos(a), (WR_ - .05) * np.sin(a)), vec(sx * 3.4, (WR_ - 1.0) * np.cos(a + .07), (WR_ - 1.0) * np.sin(a + .07))]
            tube("Tread", p, .45, RUB, w, poly=True)
    lathe(name + "Rim", [(20.6, -3.6), (21.6, -3.6), (21.6, -2.6), (19.6, -1.4), (19.6, 1.4), (21.6, 2.6), (21.6, 3.6), (20.6, 3.6), (18.4, 1.8), (18.4, -1.8)], ALU, w, (0, 0, 0), n=96)
    lathe(name + "Hub", [(.1, -6), (4.4, -6), (5, -4), (3.6, -2.5), (3.6, 2.5), (5, 4), (4.4, 6), (.1, 6)], ALU, w, (0, 0, 0))
    for k in range(6):
        a = 2 * np.pi * k / 6
        for da in (-.13, .13): tube("Spoke", [vec(0, 4 * np.cos(a), 4 * np.sin(a)), vec(0, 19 * np.cos(a + da), 19 * np.sin(a + da))], .95, ALU, w, poly=True)
    lathe(name + "Disc", [(8, 5.2), (13.5, 5.2), (13.5, 5.7), (8, 5.7)], CHR, w, (0, 0, 0))
    return w
WHEELS = [wheel(RW, "RearWheel"), wheel(FW, "FrontWheel")]

def bike_body():
    B = BIKE
    # front end
    for s in (-1, 1):
        tube("Fork", [(s * 9, -84, 30), (s * 9, -66, 69)], 2.9, ALU, B, poly=True); tube("ForkTube", [(s * 9, -67, 67), (s * 9, -52, 99.5)], 2.1, CHR, B, poly=True)
        tube("Shock", [(s * 11, 47, 33), (s * 11, 37, 67)], 1.3, CHR, B, poly=True)
        h = np.linspace(0, 1, 90); a = h * 2 * np.pi * 9; p0, p1 = vec(s * 11, 46, 37), vec(s * 11, 38.5, 62)
        tube("Spring", (p0 + (p1 - p0) * h[:, None]) + np.stack([2.5 * np.cos(a), 2.5 * np.sin(a), 0 * a], 1), .55, RED, B)
        tube("Bar", [(s * 3, -52, 100.5), (s * 9, -52, 101), (s * 14, -50, 106), (s * 22, -46, 106.5), (s * 36.5, -42.4, 104.6)], 1.25, CHR, B)
        tube("Grip", [(s * 24.5, -45.3, 106.1), (s * 37, -42.3, 104.5)], 1.9, RUB, B, poly=True)
        tube("Lever", [(s * 21, -49, 106.5), (s * 26, -51, 105.6), (s * 36, -48.6, 103.6)], .55, ALU, B)
        tube("MirrorStem", [(s * 20, -46.5, 107), (s * 22, -50, 116), (s * 28, -51, 122)], .5, BLK, B)
        mo = sculpt("Mirror", lambda p: box(p, (s * 30, -51, 123.5), (6.2, 1.3, 3.8), 1.25), (s * 30 - 7.5, -54, 118), (s * 30 + 7.5, -48, 129), .35, BLK, B)
        mesh_ob("MirrorGlass", [(s * 30 + 5.2 * a_, -49.62, 123.5 + 2.9 * b_) for a_, b_ in ((-1, -.8), (1, -.8), (1, .8), (-1, .8))], [(0, 1, 2, 3)], CHR, B)
        for y, z, m_ in ((-66, 88, AMB), (62, 66, AMB)):
            o = sculpt("Indicator", lambda p: ellipsoid(p, (s * 17, y, z), (3, 2.3, 2.3)), (s * 17 - 4, y - 3, z - 3), (s * 17 + 4, y + 3, z + 3), .3, m_, B); tube("IndStem", [(s * 8, y * .97, z), (s * 15, y, z)], .6, BLK, B, poly=True)
        tube("Peg", [(s * 9, 6, 29), (s * 21, 6, 29.5)], 1.5, RUB, B, poly=True)
        tube("RearPeg", [(s * 9, 32, 38), (s * 18, 33, 39)], 1.2, RUB, B, poly=True)
        tube("Swing", [(s * 7.5, 10, 32), (s * 7.5, 50, 30)], 1.9, BLK, B, poly=True)
        tube("SubFrame", [(s * 8, -4, 68), (s * 9, 24, 68), (s * 9, 58, 72)], 1.5, BLK, B); tube("Strut", [(s * 8, 8, 34), (s * 9, 26, 67)], 1.4, BLK, B, poly=True)
        tube("Cradle", [(s * 3, -50, 84), (s * 7, -38, 45), (s * 8, -30, 23), (s * 8, 0, 22), (s * 8, 10, 32)], 1.6, BLK, B)
    tube("Spine", [(0, -52, 94), (0, -30, 80), (0, 10, 70)], 2.6, BLK, B)
    for z, y in ((99, -52), (84, -59)): sculpt("Clamp", lambda p: box(p, (0, y, z), (12, 3.6, 1.5), 1.2), (-14, y - 6, z - 3), (14, y + 6, z + 3), .4, ALU, B)
    lathe("Lamp", [(.1, 9), (4, 8.4), (7.4, 5.5), (9.2, 1), (9.4, -4), (8.8, -4.4), (.1, -3.6)], BLK, B, (0, -66, 91), "Y")
    lathe("LampRing", ring(9.3, .8), CHR, B, (0, -70.3, 91), "Y")
    lathe("LampGlass", [(.1, -6.4), (4, -5.9), (7, -5.0), (8.9, -4.0), (.1, -3.9)], GLS, B, (0, -66, 91), "Y")
    for s in (-1, 1):
        o = lathe("Gauge", [(.1, 2), (3.9, 2), (4.2, 1.2), (3.6, -3), (.1, -3)], BLK, B, (s * 4.8, -57, 104), "Z"); o.rotation_euler[0] = -.6
        o = lathe("GaugeRing", ring(4.0, .35), CHR, B, (s * 4.8, -57, 106), "Z"); o.rotation_euler[0] = -.6
    def fender(c, R, a0, a1, w_, name):
        a = np.radians(np.linspace(a0, a1, 40)); u = np.linspace(-1, 1, 13); A, U = np.meshgrid(a, u, indexing="ij"); r = R - 2.2 * np.abs(U) ** 2.6
        v = np.stack([w_ * U, c[1] + r * np.cos(A), c[2] + r * np.sin(A)], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(39), np.arange(12), indexing="ij"); q = i * 13 + j
        o = mesh_ob(name, v, np.stack([q, q + 1, q + 14, q + 13], -1).reshape(-1, 4), RED, B); m_ = o.modifiers.new("s", "SOLIDIFY"); m_.thickness = .005
    fender(FW, 33.5, 62, 192, 6.6, "FrontFender"); fender(RW, 35.5, -8, 132, 8.2, "RearFender")
    # tank, seat, side covers
    def tank(p):
        x, y, z = p; ax = np.abs(x)
        d = ellipsoid([ax, y, z], (0, -27, 84), (13.2, 25, 11.5)); d = smin(d, ellipsoid([ax, y, z], (5.5, -33, 86), (8.6, 17, 9)), 5)
        d = smax(d, 76 - z + .10 * (y + 27), 2.5); return smax(d, -ellipsoid([ax, y, z], (17.5, -9, 82), (6.5, 14, 8)), 3)
    sculpt("Tank", tank, (-17, -54, 70), (17, 0, 99), .55, RED, B)
    def stripe(p): return smax(tank(p) - .14, np.abs(p[2] - 85.5 - .05 * (p[1] + 27)) - 1.5, .1)
    sculpt("TankStripe", lambda p: smax(stripe(p), 5 - np.abs(p[0]), .1), (-17, -54, 80), (17, 0, 91), .25, CREAM, B)
    lathe("FuelCap", [(.1, 1.2), (3.2, 1.2), (3.6, .6), (3.6, -1), (.1, -1)], CHR, B, (0, -30, 95.6), "Z")
    def seat(p):
        x, y, z = p; w_ = 11.5 + 2.5 * smoothstep(2, 20, y) - 2 * smoothstep(40, 60, y); top = 72.5 + 3.5 * smoothstep(24, 32, y) + 1.5 * smoothstep(8, -6, y)
        d = smax(np.abs(x) - w_ + .035 * (z - 72) ** 2 * (z > 72), np.maximum(z - top + .012 * x * x, 66 - z), 2.6); d = smax(d, np.maximum(-5 - y, y - 60), 4)
        return d + .16 * bump(np.mod(y + 1000, 5.0), 2.5, .5) * (y > 2) * (z > 69)
    sculpt("Seat", seat, (-16, -7, 64), (16, 62, 79), .5, SEAT, B)
    for s in (-1, 1): sculpt("SideCover", lambda p: smax(ellipsoid(p, (s * 9.5, 14, 56), (3.4, 15, 11)), np.maximum(p[2] - 65, 46 - p[2] + .5 * (p[1] - 14)), 2.5), (s * 9.5 - 5, -3, 43), (s * 9.5 + 5, 31, 68), .5, RED, B)
    # engine
    sculpt("Crankcase", lambda p: smin(box(p, (0, -11, 35), (12, 19, 9.5), 5), ellipsoid(p, (0, 3, 37), (13.5, 11, 10)), 4), (-17, -33, 23), (17, 17, 49), .6, ALU, B)
    for s in (-1, 1): lathe("CaseCover", [(.1, 2.6), (6.5, 2.4), (8.2, 1.2), (8.6, -2), (.1, -2)] if s > 0 else [(.1, -2.6), (.1, 2), (8.6, 2), (8.2, -1.2), (6.5, -2.4)], CHR, B, (s * 13, -9, 35))
    for k in range(9):
        z = 46.5 + k * 2.5; c = (0, -20 - .28 * (z - 46), z); w_ = 10.5 if k < 6 else 12
        sculpt("Fin", lambda p: box(p, c, (w_, 10.5, .62), .55), (-14, c[1] - 12, z - 1.5), (14, c[1] + 12, z + 1.5), .5, ALU if k % 2 else BLK, B)
    sculpt("Cylinder", lambda p: box(p, (0, -23, 56), (8, 8, 12), 3), (-10, -33, 43), (10, -13, 70), .6, BLK, B)
    sculpt("Carb", lambda p: box(p, (0, -6, 58), (4.5, 8, 4), 2), (-6, -16, 52), (6, 4, 64), .5, ALU, B)
    tube("Exhaust", [(-4, -32, 60), (-6, -42, 56), (-10, -41, 36), (-12, -32, 22), (-13, -5, 19), (-14, 15, 22)], 2.2, CHR, B)
    tube("Muffler", [(-15, 14, 22), (-15.5, 30, 24), (-16, 74, 33)], 4.1, CHR, B, poly=True); tube("MufflerTip", [(-16, 73, 32.8), (-16.1, 76, 33.4)], 3.0, BLK, B, poly=True)
    sculpt("ChainGuard", lambda p: box(rot(p, (0, 30, 36), 0, -2), (8.6, 30, 37), (1, 23, 3.2), .8), (6, 5, 31), (11, 55, 43), .5, BLK, B)
    sculpt("TailLamp", lambda p: box(p, (0, 69, 68), (6, 3, 3.2), 1.6), (-8, 64, 63), (8, 74, 73), .4, TAIL, B)
    sculpt("PlateBack", lambda p: box(p, (0, 74, 56), (9, .5, 6), .4), (-10, 72, 49), (10, 76, 63), .35, PLATE, B); tube("PlateStem", [(0, 68, 66), (0, 73, 60)], 1.2, BLK, B, poly=True)
    st = empty("SideStand", (11, 15, 26), B)
    tube("StandLeg", [(0, 0, 0), (2.0, 0, -12), (6, 0, -26.5)], 1.5, CHR, st); tube("StandFoot", [(3, 0, -26.4), (11, 0, -26.4)], 1.9, CHR, st, poly=True); tube("StandLug", [(2.6, 0, -14), (7.5, -1, -15)], .8, ALU, st, poly=True)
    return st
STAND = bike_body()

# ------------------------------------------------------------- rider
PIV = vec(0, 2, 84); SEATED = vec(0, 1.5, -2.6); LEAN = math.radians(11)
RT = np.array(Matrix.Rotation(LEAN, 3, "X"))                          # +X rotation tips the chest toward -Y
TORSO = empty("Torso", PIV + SEATED, BIKE); TORSO.rotation_euler[0] = LEAN
to_world = lambda p: (np.asarray(p, float) - PIV) @ RT.T + PIV + SEATED
def to_local(p):
    q = [p[i] - PIV[i] - SEATED[i] for i in range(3)]; return [sum(RT[j, i] * q[j] for j in range(3)) + PIV[i] for i in range(3)]

HEADP = empty("HeadPivot", vec(0, 2.2, 146) - PIV, TORSO)
head_parts = ("Head", "Brows", "Moustache", "Goatee", "Lashes", "Hair", "ScalpCap", "Teeth", "Tongue.Mouth", "Eye.L", "Eye.R")
foot = {}
for s, tag in ((1, ".L"), (-1, ".R")): foot[s] = empty("Foot" + tag, (0, 0, 0), BIKE)
ANK = lambda s: vec(s * 12.1, 3.0, 10.5)
GONE = ("Shirt", "Jeans", "Cuff", "Hand", "Nail", "Stitch"); own = [o.name for o in hero.objects]
D.batch_remove([D.objects[n] for n in own if n.split(".")[0] in GONE or n == "Ring"])
for n in own:
    o = D.objects.get(n)
    if o is None: continue
    if n in head_parts: o.parent = HEADP; o.location -= Vector(vec(0, 2.2, 146) * .01)
    elif n.split(".")[0] in ("Collar", "Button"): o.parent = TORSO; o.location -= Vector(PIV * .01)
    else:
        s = 1 if ".L" in n else -1; o.parent = foot[s]; o.location -= Vector(ANK(s) * .01)

def expression(**kw):
    def w(b): return (face.scale_head(face.warp(face.unscale_head(b.reshape(-1, 3) * 100.), **kw)) * .01).astype(np.float32).ravel()
    vv = D.objects["Head"].data.vertices; b = np.empty(len(vv) * 3, np.float32); vv.foreach_get("co", b); vv.foreach_set("co", w(b)); D.objects["Head"].data.update()
    for n in ("Brows", "Moustache", "Goatee", "Lashes"):
        at = D.objects[n].data.attributes["position"].data; b = np.empty(len(at) * 3, np.float32); at.foreach_get("vector", b); at.foreach_set("vector", w(b))
expression(**{1: dict(smile=.45, squint=.25), 2: dict(smile=.95, jaw=.45, brow_l=.2, brow_r=.2, squint=.3), 3: dict(smile=.75, squint=.2)}[SHOT])
# drop the part of the chest that the shirt hides
import bmesh
bm = bmesh.new(); bm.from_mesh(D.objects["Head"].data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 1.318 or (v.co.z < 1.405 and abs(v.co.x) > .43 * (v.co.z - 1.318) + .02)], context="VERTS")
bm.verts.ensure_lookup_table()
for v in bm.verts: v.co.y += .020 * float(smoothstep(1.40, 1.335, np.float64(v.co.z)))
bm.to_mesh(D.objects["Head"].data); bm.free()

SKIN2 = mat("SkinPlain", lin(210, 140, 98), .5, Subsurface_Weight=.2, Subsurface_Scale=.008); SKIN2.node_tree.nodes["Principled BSDF"].inputs["Subsurface Radius"].default_value = (1, .35, .18)

def ik(a, c, l1, l2, pole):
    d = c - a; L = min(np.linalg.norm(d), (l1 + l2) * .999); u = d / np.linalg.norm(d); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(l1 * l1 - x * x, 0))
    p = pole - u * (pole @ u); return a + u * x + p / np.linalg.norm(p) * h

def frame_of(a, b, ref):
    w_ = (b - a) / np.linalg.norm(b - a); u = ref - w_ * (ref @ w_); u /= np.linalg.norm(u); return np.stack([u, np.cross(w_, u), w_])

def bone_uv(v, t, bones, scale):
    c = v[t].mean(1); best = None
    for a, b, R in bones:
        h = np.clip((c - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); dd = np.linalg.norm(c - a - h[:, None] * (b - a), axis=1)
        best = (dd, np.zeros(len(c), int)) if best is None else (np.minimum(best[0], dd), np.where(dd < best[0], len(uvs), best[1])) if False else best
    D_ = np.stack([np.linalg.norm(c - a - np.clip((c - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)[:, None] * (b - a), axis=1) for a, b, R in bones]); own = D_.argmin(0)
    uv = np.zeros((len(t), 3, 2)); p = v[t]; n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    for k, (a, b, R) in enumerate(bones):
        m = own == k; q = (p[m] - a) @ R.T; nn = n[m] @ R.T; side = np.abs(nn[:, 0]) > np.abs(nn[:, 1])
        uv[m] = np.stack([np.where(side[:, None], q[..., 1], q[..., 0]), q[..., 2]], -1)
    return uv.reshape(-1, 2) / scale

def cloth(name, f, lo, hi, res, m, bones, scale, color=None):
    v, t = mesh(f, lo, hi, res); o = mesh_ob(name, v, t, m, BIKE)
    o.data.uv_layers.new(name="UVMap").data.foreach_set("uv", bone_uv(v, t, bones, scale).astype(np.float32).ravel())
    if color is not None:
        a = o.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.tile(np.array(color, np.float32), len(v)))
    return o

def arms():
    out_ = {}
    for s in (1, -1):
        sh = to_world(vec(s * 15.6, 1.2, 132.6)); wr = vec(s * 29.3, -38.2, 109.2); el = ik(sh, wr, 25.2, 24.6, vec(s * .75, .25, -.75)); out_[s] = (sh, el, wr)
    return out_
ARMS = arms()

def along(p, a, b): u = (b - a) / np.linalg.norm(b - a); return sum((p[i] - a[i]) * u[i] for i in range(3))
def shirt(p):
    l = to_local(p); x, y, z = l; ax = np.abs(x); lq = [ax, y, z]
    fl = 1.6 * smoothstep(97, 82, z); w_, dp = S.smooth_profile(z, S.NW) + fl, S.smooth_profile(z, S.ND) + 1.4 * fl; yc = 1.2 + .6 * bump(z, 125, 15)
    d = ((np.abs(x / w_) ** 2.35 + np.abs((y - yc) / dp) ** 2.35) ** (1 / 2.35) - 1) * np.minimum(w_, dp) * .95
    wp = 1.6 * np.sin(z * .11 + x * .17) + 1.1 * np.sin(y * .35 + z * .07 + 1.3)
    d = d + S.crease(.42 * z + .3 * x + wp) * (.34 * bump(z, 94, 12) + .07) + .3 * S.crease(.5 * (ax - .8 * (138 - z)) + .5 * wp) * bump(ax, 13.5, 4) * bump(z, 124, 8)
    d = smin(d, capsule(lq, (5.5, 1.6, 139.5), (14.5, 1.3, 133.6), 4.6, 5.0), 2.5)
    for s in (1, -1):
        sh, el, wr = ARMS[s]; a = smin(capsule(p, sh, el, 5.6, 4.6), capsule(p, el, wr, 4.5, 3.6), 1.6); t1, t2 = along(p, sh, el), along(p, el, wr)
        cr = sum(p[i] * k for i, k in enumerate((.5, .33, .41)))
        a = a + .30 * S.crease(1.0 * t1 + cr) * bump(t1, 23, 6) + .24 * S.crease(1.2 * t2 - cr) * bump(t2, 16, 5) + .2 * S.crease(.7 * t1 - cr) * bump(t1, 5, 5)
        d = smin(d, smax(a, t2 - 22.5, .2), 1.3)
    d = d - .24 * smoothstep(1.8, 1.65, ax) * (y < 0) * (z < 146)
    d = smax(d, -(d + 1.0), .08); arm_far = np.abs(p[0]) > 19
    d = smax(d, np.where(arm_far | (z > 100), -5, S.hem(ax, y) + 3.5 * smoothstep(0, -8, y) - z), .15)
    d = smax(d, -np.maximum(np.maximum(ax - .43 * (z - 133.4), y + 1), 133.4 - z), .25)
    return smax(d, np.where(ax < 9.5, z - (141.8 + 2.9 * smoothstep(-5, -1, y)), -5), .2)

def build_arms_and_shirt(res=.38):
    bones = [(to_world(vec(0, 1, 82)), to_world(vec(0, 1, 138)), RT.T @ np.eye(3))]
    bones = [(bones[0][0], bones[0][1], np.stack([RT @ vec(1, 0, 0), RT @ vec(0, 1, 0), RT @ vec(0, 0, 1)]))]
    for s in (1, -1):
        sh, el, wr = ARMS[s]; bones += [(sh, el, frame_of(sh, el, vec(s, 0, 0))), (el, wr, frame_of(el, wr, vec(s, 0, 0)))]
    cloth("Shirt", shirt, (-38, -44, 74), (38, 20, 150), res, M["Shirt"], bones, 1.35)
    for s in (1, -1):
        sh, el, wr = ARMS[s]; u = (wr - el) / np.linalg.norm(wr - el)
        def cuff(p):
            t = along(p, el, wr); r = np.sqrt(np.maximum(sum((p[i] - el[i]) ** 2 for i in range(3)) - t * t, 0)); return np.maximum(np.abs(r - 3.75) - .26, np.abs(t - 21.6) - 2.9) - .08
        c = el + u * 21.6; cloth("Cuff", cuff, c - 6, c + 6, .22, M["Shirt"], [(el, wr, frame_of(el, wr, vec(s, 0, 0)))], 1.35)
        # fist wrapped round the grip; bar direction b, wrist behind and above it
        g0, g1 = vec(s * 27.0, -44.7, 105.8), vec(s * 35.6, -42.6, 104.7); b = (g1 - g0) / np.linalg.norm(g1 - g0); gc = (g0 + g1) / 2
        back = (wr - gc) - b * ((wr - gc) @ b); back /= np.linalg.norm(back); up = np.cross(b, back) * 1.; up = up if up[2] > 0 else -up
        P = lambda k, ang, r: gc + b * k + (back * math.cos(ang) + up * math.sin(ang)) * r
        def fist(p):
            d = capsule(p, wr + (wr - el) / 24.6 * -4, wr + (gc - wr) * .15, 2.75, 2.7)
            for k in (-3.3, -1.1, 1.1, 3.2):
                d = smin(d, capsule(p, wr + (gc - wr) * .15 + b * k * .35, P(k, .75, 3.5), 1.9, 1.45), 1.2)
                pts = [P(k, a_, 3.05) for a_ in np.linspace(.7, 4.3, 7)]
                for i in range(6): d = smin(d, capsule(p, pts[i], pts[i + 1], 1.16 - .03 * i, 1.13 - .03 * i), .28)
            th = [wr + (gc - wr) * .25 - b * s * s * 2.2, P(-4.2, -.5, 3.1), P(-3.6, -1.5, 3.0), P(-2.6, -2.3, 2.9)]
            for i in range(3): d = smin(d, capsule(p, th[i], th[i + 1], 1.5 - .15 * i, 1.35 - .15 * i), .6)
            return d
        sculpt("Fist", fist, np.minimum(wr, gc) - 8, np.maximum(wr, gc) + 8, .22, SKIN2, BIKE)
        if s < 0:
            q = P(1.1 * 1, 1.5, 3.05); a = np.linspace(0, 2 * np.pi, 20)[:-1]; n1 = (P(1.1, 1.5, 4.05) - q); tube("Ring", [q + n1 * 1.22 * math.cos(t) + b * 1.22 * math.sin(t) for t in a], .25, M["Silver"], BIKE, True)

HIP = {s: vec(s * 7.6, 3.0, 81.5) for s in (1, -1)}; PEG = {s: vec(s * 16.8, 9.0, 41.0) for s in (1, -1)}
DEN = (*lin(52, 92, 132)[:3], 1.)
def leg_sdf(p, s, ank):
    hip = HIP[s]; kn = ik(hip, ank, 38.5, 39.5, vec(s * .16, -1, .35)); t1, t2 = along(p, hip, kn), along(p, kn, ank); L2 = np.linalg.norm(ank - kn)
    d = smin(capsule(p, hip, kn, 8.2, 6.4), capsule(p, kn, ank, 6.4, 5.3), 2.2); cr = .42 * p[0] + .3 * p[1] + .36 * p[2]
    d = d + .30 * S.crease(.75 * t1 + cr) * bump(t1, 34, 7) + .26 * S.crease(.8 * t2 - cr) * bump(t2, 5, 6) + .36 * S.crease(1.15 * t2 + .5 * cr) * bump(t2, L2 - 7, 5) + .3 * S.crease(.5 * t1 - .8 * cr) * bump(t1, 8, 7)
    return smax(d, t2 - (L2 + 1.2), .2), kn
def build_jeans(ank, res=.45, sides=(1, -1), pelvis=True, name="Jeans"):
    def f(p):
        d = ellipsoid(p, (0, 4, 83), (13.2, 11.8, 11)) if pelvis else None
        for s in sides: e = leg_sdf(p, s, ank[s])[0]; d = e if d is None else smin(d, e, 2.2)
        return d
    bones = []; pts = [vec(0, 4, 83)] if pelvis else []
    for s in sides:
        kn = leg_sdf(np.zeros((3, 1)), s, ank[s])[1]; bones += [(HIP[s], kn, frame_of(HIP[s], kn, vec(1, 0, 0))), (kn, ank[s], frame_of(kn, ank[s], vec(1, 0, 0)))]; pts += [HIP[s], kn, ank[s]]
    pts = np.array(pts); pad = 16 if pelvis else 11
    return cloth(name, f, pts.min(0) - pad, pts.max(0) + pad, res, M["Denim"], bones, 1., DEN)
def set_foot(s, ank, pitch=0., yaw=0.): foot[s].location = Vector(ank * .01); foot[s].rotation_euler = (pitch, 0, yaw)

# ------------------------------------------------------------- world
def environment():
    asphalt = noisy("Asphalt", lin(78, 78, 82), lin(98, 97, 99), 9, .85, .25); paint = mat("RoadPaint", lin(232, 230, 222), .6); dirt = noisy("Dirt", lin(164, 128, 88), lin(190, 156, 112), 2.5, .95, .3); grass = noisy("Grass", lin(74, 112, 40), lin(122, 148, 58), 1.6, .95, .4)
    def strip(x0, x1, z, m, y0=-170, y1=70): return mesh_ob("Strip", [(x0 * 100, y0 * 100, z), (x1 * 100, y0 * 100, z), (x1 * 100, y1 * 100, z), (x0 * 100, y1 * 100, z)], [(0, 1, 2, 3)], m)
    strip(-3.6, 4.2, 0, asphalt); strip(-5.4, -3.6, -.4, dirt); strip(4.2, 6.6, -.4, dirt); strip(-120, 120, -1.2, grass, -260, 140)
    for y in np.arange(-168, 68, 6.0): strip(-1.56, -1.42, .3, paint, y, y + 3)
    for x in (-3.4, 3.98): strip(x, x + .11, .3, paint)
    # foliage: leaf cards on puffs, two tree types instanced along the verge
    bark = noisy("Bark", lin(92, 66, 46), lin(122, 92, 66), 8, .95, .5)
    def leafmat(n, c1, c2):
        m = noisy(n, c1, c2, 1.1, .6); m.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 0.; return m
    leaves = [leafmat("LeafA", lin(64, 112, 36), lin(122, 158, 52)), leafmat("LeafB", lin(84, 126, 40), lin(158, 172, 62)), leafmat("LeafC", lin(48, 98, 46), lin(92, 140, 62))]
    def tree(i, h, blobs, r0, nleaf=5200):
        r = np.random.default_rng(i); cs = [vec(r.normal(0, r0 * .55), r.normal(0, r0 * .55), h + r.uniform(-.35, .75) * r0) for _ in range(blobs)]
        P = []
        for c in cs:
            n = nleaf // blobs; u = r.normal(size=(n, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); P.append(np.c_[c + u * r0 * .62 * r.uniform(.72, 1.03, (n, 1)), u])
        P = np.concatenate(P); c, u = P[:, :3], P[:, 3:]; t = np.cross(u + r.normal(0, .55, u.shape), r.normal(size=u.shape)); t /= np.linalg.norm(t, axis=1, keepdims=True); b = np.cross(u + r.normal(0, .5, u.shape), t); b /= np.linalg.norm(b, axis=1, keepdims=True)
        sz = r.uniform(.10, .19, (len(c), 1)); v = np.stack([c - t * sz, c + b * sz * .55, c + t * sz, c - b * sz * .55], 1).reshape(-1, 3) * 100
        o = mesh_ob(f"Crown{i}", v, np.arange(len(v)).reshape(-1, 4), leaves[i % 3], smooth=False)
        core = [mesh(lambda p: np.minimum.reduce([sphere(p, k_, r0 * .50) for k_ in cs]), np.min(cs, 0) - r0 * .6, np.max(cs, 0) + r0 * .6, .16)]
        q = mesh_ob(f"Core{i}", core[0][0] * 100, core[0][1], leaves[i % 3]); tr = tube(f"Trunk{i}", [(0, 0, -20), (5, 3, h * 45), (0, 0, h * 95)], 13, bark); return [o, q, tr]
    kinds = [tree(0, 4.2, 7, 2.0), tree(1, 3.4, 5, 1.6), tree(2, 5.2, 9, 2.3), tree(3, .55, 4, .75, 1800), tree(4, .45, 3, .6, 1400)]
    for k in kinds:
        for o in k: o.hide_render = True
    def put(k, x, y, sc):
        a = rng.uniform(0, 6.28)
        for o in kinds[k]: c = link(D.objects.new("T", o.data)); c.location = (x, y, 0); c.rotation_euler[2] = a; c.scale = [sc] * 3
    for side in (-1, 1):
        y = -165.0
        while y < 66:
            put(int(rng.integers(0, 3)), (8.6 if side > 0 else -7.6 * 1) * 1 + side * rng.uniform(0, 2.2), y, rng.uniform(.85, 1.2)); y += rng.uniform(6, 10.5)
        for y in np.arange(-165, 66, 3.1): put(int(rng.integers(3, 5)), side * rng.uniform(7.0, 11.5), y + rng.uniform(-1, 1), rng.uniform(.6, 1.2))
        for y in np.arange(-240, 110, 7.5): put(int(rng.integers(0, 3)), side * rng.uniform(26, 48), y, rng.uniform(1.1, 1.9))
    # village houses behind the trees
    trim = mat("Trim", lin(238, 232, 220), .8); glass = mat("Window", lin(58, 82, 98), .12); door = mat("Door", lin(70, 98, 118), .6); roof = noisy("Roof", lin(150, 74, 50), lin(182, 98, 66), 3, .85, .3)
    cols = [lin(240, 196, 120), lin(150, 200, 196), lin(238, 158, 132), lin(226, 218, 196), lin(160, 184, 220)]
    def bx(c, h, m): x, y, z = c; a, b, d = h; v = [(x + i * a, y + j * b, z + k * d) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]; return mesh_ob("Box", np.array(v) * 100, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m, smooth=False)
    for i, y in enumerate(np.arange(-160, 60, 17.0)):
        for side in (-1, 1):
            yy = y + (8 if side > 0 else 0) + rng.uniform(-2, 2); X = side * rng.uniform(17, 20); h = rng.choice([1.7, 3.1]); w_ = rng.uniform(3, 4.4); wall = noisy("Wall", cols[int(rng.integers(5))], cols[int(rng.integers(5))], .01, .9) if False else mat("Wall", cols[(i * 2 + (side > 0) * 3) % 5], .9)
            bx((X, yy, h), (3, w_, h), wall); bx((X, yy, 2 * h + .12), (3.3, w_ + .3, .14), trim if h > 2 else roof); fx = X - side * 3.02
            for fl in range(1 if h < 2 else 2):
                for dy in (-.55, .55): bx((fx, yy + dy * w_, 1.75 + 3 * fl), (.05, .62, .62), trim); bx((fx - side * .04, yy + dy * w_, 1.75 + 3 * fl), (.05, .5, .5), glass)
            bx((fx, yy, 1.05), (.06, .5, 1.05), door); bx((fx - side * .55, yy, 2.45), (.65, 1.0, .06), roof)
    # utility poles and milestones
    pole = mat("Pole", lin(150, 146, 138), .9); ys = np.arange(-165, 66, 22.)
    for y in ys: tube("Pole", [(560 + 30, y * 100, 0), (590, y * 100, 720)], 9, pole, poly=True); tube("Arm", [(520, y * 100, 680), (660, y * 100, 680)], 4.5, pole, poly=True)
    for x in (530, 650):
        for y in ys[:-1]: t = np.linspace(0, 1, 9); tube("Wire", np.stack([0 * t + x, (y + 22 * t) * 100, 684 - 240 * t * (1 - t)], 1), .9, BLK)
    hill = noisy("Hill", lin(112, 142, 96), lin(146, 166, 118), .05, 1.)
    for k in range(14):
        a = k / 14 * 6.28 + .2; R = 290; ho = sculpt("Hill", lambda p: ellipsoid(p, (0, 0, 0), (70, 70, 20 + 12 * math.sin(k * 2.4))), (-72, -72, 0), (72, 72, 34), 6, hill); ho.scale = (100, 100, 100); ho.location = (R * math.cos(a), R * math.sin(a) - 50, -2)
    # sky: bright horizon to blue, with soft clouds
    w_ = D.worlds.new("Sky"); scene.world = w_; w_.use_nodes = True; nt = w_.node_tree; L = nt.links; bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); rp = nt.nodes.new("ShaderNodeValToRGB"); L.new(tc.outputs["Generated"], sp.inputs[0]); L.new(sp.outputs[2], rp.inputs[0])
    e = rp.color_ramp.elements; e[0].position = 0.; e[0].color = lin(255, 226, 190); e[1].position = .55; e[1].color = lin(92, 158, 224); k = e.new(.12); k.color = lin(188, 218, 238)
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.6, 1.6, 5.5); ns = nt.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 2.1; ns.inputs["Detail"].default_value = 7
    cr = nt.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = .52; cr.color_ramp.elements[1].position = .70
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[7].default_value = (1, .97, .93, 1)
    L.new(tc.outputs["Generated"], mp.inputs[0]); L.new(mp.outputs[0], ns.inputs[0]); L.new(ns.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], mx.inputs[0]); L.new(rp.outputs[0], mx.inputs[6]); L.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = .85
    sun = D.lights.new("Sun", "SUN"); sun.energy = 3.6; sun.angle = .03; sun.color = (1, .86, .68); o = link(D.objects.new("Sun", sun)); o.rotation_euler = Vector((-.62, .58, -.60)).to_track_quat("-Z", "Y").to_euler()
environment()

# ------------------------------------------------------------- animation
ez = lambda a, b, t: float(smoothstep(a, b, np.float64(t)))
cam_d = D.cameras.new("Cam"); cam = link(D.objects.new("Cam", cam_d)); scene.camera = cam; cam_d.sensor_fit = "VERTICAL"; cam_d.sensor_height = 36; cam_d.dof.use_dof = True
def aim(loc, at, lens, f=4.):
    cam.location = loc; cam.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); cam_d.lens = lens; cam_d.dof.focus_distance = (Vector(at) - Vector(loc)).length; cam_d.dof.aperture_fstop = f
fx0 = D.objects["Eye.L"]
build_arms_and_shirt()
fold, down = math.radians(78), math.radians(-14)            # side stand angles about X: folded back / deployed
STAND.rotation_euler = (fold, 0, 0)
SPEED = {1: 11.0, 2: 11.0}
def travel(t):
    if SHOT < 3: return SPEED[SHOT] * t
    T, v0 = 1.7, 5.2; u = min(t, T); return v0 * (u - u * u / (2 * T))          # brakes to a halt
STOP = travel(99) if SHOT == 3 else 0
LEAN_STAND = math.radians(8.5)
GROUND = vec(30, 2, 0); jeans = []

def pose(t):
    """Everything as a function of time, so motion blur can sample it."""
    y0 = {1: 0., 2: -52., 3: -96. + STOP}[SHOT]; d = travel(t); ROOT.location = (1.35 if SHOT < 3 else 2.9, y0 - d, 0)
    for w_ in WHEELS: w_.rotation_euler[0] = d / .30
    vib = (.0022 * math.sin(t * 61) + .006 * math.sin(t * 5.3)) * (1 if SHOT < 3 else max(0, 1 - t / 1.6)); BIKE.location[2] = vib
    lean = {1: math.radians(1.6) * math.sin(t * 1.5), 2: math.radians(4.5) * math.sin(t * 1.35 - .3), 3: 0}[SHOT]
    look = [0., 0.]; nod = -math.radians(9)
    if SHOT == 1: look = [.28 * ez(2.4, 3.2, t) * (1 - ez(4.2, 4.9, t)), .0]
    if SHOT == 2: look = [-.16 * ez(.6, 1.2, t) * (1 - ez(2.2, 2.9, t)) + .10 * ez(3.0, 3.6, t), lean * -.6]; ROOT.location[0] += .35 * math.sin(t * 1.35 - 1.1)
    if SHOT == 3:
        lean = LEAN_STAND * ez(3.45, 4.1, t) - math.radians(.6) * ez(1.5, 2.0, t) * (1 - ez(3.3, 3.6, t)); down_ = ez(1.9, 2.3, t) * (1 - ez(3.75, 4.3, t)); look = [.42 * down_ + .62 * ez(4.15, 4.6, t), 0]; nod += -math.radians(0) + math.radians(24) * down_
    BIKE.rotation_euler = (0, lean, 0)
    HEADP.rotation_euler = (nod, look[1], look[0]); TORSO.rotation_euler[0] = LEAN + .012 * math.sin(t * 5.3)
    gy = .10 * math.sin(t * 1.1) if SHOT < 3 else .9 * look[0] * .3
    for n in ("Eye.L", "Eye.R"): D.objects[n].rotation_euler = (math.radians(-2) - (math.radians(10) * down_ if SHOT == 3 else 0), 0, gy * .6)
    if SHOT < 3: return PEG
    # left foot: peg -> ground -> hook the stand -> sweep it forward -> ground
    keys = [(0, PEG[1], 0), (1.0, PEG[1], 0), (1.7, vec(28, -15, 11), .0), (2.25, vec(28, -15, 11), 0), (2.65, vec(24, 37, 29), -.5), (3.25, vec(26, 4, 16), .1), (3.6, vec(28, -15, 11), 0), (9, vec(28, -15, 11), 0)]
    for (a, p, r), (b, q, r2) in zip(keys, keys[1:]):
        if a <= t <= b: k = ez(a, b, t); ank = p + (q - p) * k; pit = r + (r2 - r) * k; lift = 4 * math.sin(math.pi * k) * (np.linalg.norm(q - p) > 8) * (t < 1.8); ank = ank + vec(0, 0, lift); break
    STAND.rotation_euler[0] = fold + (down - fold) * ez(2.68, 3.22, t)
    c, s_ = math.cos(-lean), math.sin(-lean); g = ank                       # planted foot stays put while the bike leans
    if t > 3.4: g = vec(c * ank[0] + s_ * ank[2], ank[1], -s_ * ank[0] + c * ank[2])
    set_foot(1, g, pit, .12); foot[1].rotation_euler[1] = -lean if t > 3.4 else 0
    return {1: g, -1: PEG[-1]}

def camera(t, cut=None):
    b = ROOT.location; k = t / 5
    if SHOT == 1: a = math.radians(38 + 30 * k); R = 4.3 - .5 * k; aim((b.x + R * math.cos(a) * 1.0, b.y - .15 - R * math.sin(a) + 1.1 * (1 - k), .78 + .25 * k), (b.x, b.y - .14, .90), 50, 5)
    if SHOT == 2: aim((1.35 + .55 - .75 * k, b.y - 2.65 + .25 * k, 1.18 + .12 * k), (b.x + .0, b.y - .22, 1.27), 66 + 8 * k, 3.5)
    if SHOT == 3:
        c0 = t if cut is None else cut; ins = 2.0 <= c0 < 3.72; e = 0; q = Vector((2.9, -96., 0)); loc = Vector((3.05, -2.55, .95)).lerp(Vector((2.15, -1.05, .62)), e); at = Vector((.0, -.16, .86)).lerp(Vector((.12, .0, .48)), e); at.y -= (travel(t) - STOP) * .75; 
        if ins: u = (t - 2) / 1.7; aim(q + Vector((1.75, -.95 + .22 * u, .42)), q + Vector((.14, .06, .30)), 47, 5.6)
        elif c0 >= 3.72: u = (t - 3.72) / 1.28; aim(q + Vector((2.15 - .2 * u, -2.75 + .2 * u, 1.15)), q + Vector((.1, -.16, .96)), 50 + 3 * u, 5)
        else: aim(q + loc, q + at, 46, 5)

r = scene.render; r.engine = "CYCLES"; scene.cycles.samples = SPP; scene.cycles.use_denoising = True; scene.cycles.use_adaptive_sampling = True; scene.cycles.adaptive_threshold = .03
scene.cycles.max_bounces = 3; scene.cycles.diffuse_bounces = 1; scene.cycles.glossy_bounces = 2; scene.cycles.transparent_max_bounces = 4; scene.cycles.caustics_reflective = False; scene.cycles.sample_clamp_indirect = 3
scene.cycles_curves.shape = 'RIBBONS'; scene.cycles.use_fast_gi = True; scene.cycles.fast_gi_method = 'REPLACE'; scene.cycles.ao_bounces_render = 1; scene.world.light_settings.distance = 6; scene.world.light_settings.ao_factor = .9
r.use_persistent_data = True; r.resolution_x, r.resolution_y = RX, RY; r.fps = FPS; r.use_motion_blur = True; r.motion_blur_shutter = .45
scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "Medium High Contrast"; scene.view_settings.exposure = .12
key = D.lights.new("FaceFill", "AREA"); key.size = 1.6; key.energy = {1: 72, 2: 46, 3: 62}[SHOT]; key.color = (1, .93, .84); ko = link(D.objects.new("FaceFill", key)); ko.parent = ROOT; ko.location = (1.3, -2.3, 2.3); ko.rotation_euler = (Vector((0, -.2, 1.3)) - ko.location).to_track_quat("-Z", "Y").to_euler()
ko.visible_glossy = False
for o in D.objects:                              # rigid motion blur only: far cheaper than deforming hair and cloth
    if hasattr(o, "cycles"): o.cycles.use_deform_motion = False
if os.environ.get("NOBLUR"): r.use_motion_blur = False
animated = [ROOT, BIKE, *WHEELS, HEADP, TORSO, STAND, foot[1], cam, D.objects["Eye.L"], D.objects["Eye.R"]]
for s in (1, -1): set_foot(s, PEG[s])
if SHOT < 3: build_jeans(PEG)
else: build_jeans(PEG, sides=(-1,), name="JeansBase")
legL = None; import time
for f in range(F0, F1, STEP):
    t0 = time.time()
    for df in (-1, 0, 1):
        ank = pose(max(0, (f + df) / FPS)); camera(max(0, (f + df) / FPS), f / FPS)
        for o in animated:
            o.keyframe_insert("location", frame=f + df); o.keyframe_insert("rotation_euler", frame=f + df)
        if df == 0: cur = ank
    if SHOT == 3:
        if legL is not None: me = legL.data; D.objects.remove(legL); D.meshes.remove(me)
        legL = build_jeans({1: cur[1]}, sides=(1,), pelvis=False, name="JeansL"); legL.cycles.use_deform_motion = False
    t1 = time.time(); scene.frame_set(f); r.filepath = f"{out}/s{SHOT}_{f:04d}.png"; bpy.ops.render.render(write_still=True); print("FRAME", f, round(t1 - t0, 1), round(time.time() - t1, 1), flush=True)
