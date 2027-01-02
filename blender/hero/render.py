"""Studio render. Usage: python render.py hero.blend out.png view [width height samples]"""
import os, sys, bpy, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import face
from mathutils import Vector
turn = ([a[7:] for a in sys.argv if a.startswith('--turn=')] + [''])[0]
expr = ([a[7:] for a in sys.argv if a.startswith('--expr=')] + ['neutral'])[0]; sys.argv = [a for a in sys.argv if not a.startswith('--')]
blend, out, view = sys.argv[1:4]; W, H, N = (list(map(int, sys.argv[4:7])) + [540, 960, 48])[:3] if len(sys.argv) > 4 else (540, 960, 48)
bpy.ops.wm.open_mainfile(filepath=blend); s = bpy.context.scene
if face.EXPR[expr]:
    def w(buf): return (face.scale_head(face.warp(face.unscale_head(buf.reshape(-1, 3) * 100.), **face.EXPR[expr])) * .01).astype(np.float32).ravel()
    vv = bpy.data.objects["Head"].data.vertices; b = np.empty(len(vv) * 3, np.float32); vv.foreach_get("co", b); vv.foreach_set("co", w(b)); bpy.data.objects["Head"].data.update()
    for n in ("Brows", "Moustache", "Goatee", "Lashes"):
        at = bpy.data.objects[n].data.attributes["position"].data; b = np.empty(len(at) * 3, np.float32); at.foreach_get("vector", b); at.foreach_set("vector", w(b))
    yaw, pitch = face.EXPR[expr].get("look", (0, 0))
    for n in ("Eye.L", "Eye.R"): bpy.data.objects[n].rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
VIEWS = {"front": (0, .90, 2.02, 85), "side": (-90, .90, 2.02, 85), "back": (180, .90, 2.02, 85), "q": (-32, .90, 2.02, 85),
         "face": (0, 1.585, .50, 90), "faceq": (-35, 1.585, .50, 90), "faces": (-90, 1.585, .50, 90), "busts": (-12, 1.53, .66, 85), "neck": (-12, 1.43, .26, 85), "expr": (-8, 1.545, .62, 85), "bust": (-18, 1.45, .95, 85),
         "hand": (-50, .78, .36, 85), "eye": (-35, 1.60, .16, 90), "shoe": (-50, .09, .5, 85), "shirt": (0, 1.1, .95, 85)}
az, z, size, lens = VIEWS[view]
def obj(name, data, loc, aim):
    o = bpy.data.objects.new(name, data); s.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
a = math.radians(az); cam = bpy.data.cameras.new("Cam"); cam.lens = lens; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
dist = size * lens / 36; d = Vector((math.sin(a), -math.cos(a), .03)); x0 = -.24 if view == "hand" else 0
s.camera = obj("Cam", cam, Vector((x0, 0, z)) + d * dist, (x0, 0, z))
def light(n, az_, h, dist_, size_, e, c):
    l = bpy.data.lights.new(n, "AREA"); l.size = size_; l.energy = e; l.color = c; t = a + math.radians(az_)
    obj(n, l, (math.sin(t) * dist_, -math.cos(t) * dist_, h), (0, 0, 1.2))
light("Key", 42, 2.7, 2.8, 1.1, 78, (1, .95, .90)); light("Fill", -50, 1.7, 3.2, 2.4, 24, (.86, .91, 1))
light("Rim", 150, 2.6, 2.6, .9, 48, (1, .95, .9)); light("Rim2", -145, 2.3, 2.6, .8, 46, (.62, .76, 1))
w = bpy.data.worlds.new("W"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.86, .86, .90, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .34
import numpy as np
n = 24; pr = [(-3.2, 0)] + [(1.6 + 1.6 * math.sin(t), 1.6 - 1.6 * math.cos(t)) for t in np.linspace(0, math.pi / 2, n)] + [(3.2, 5)]
vs = []; 
for y_, z_ in pr:
    for x_ in (-7, 7): vs.append((x_ * math.cos(a) - y_ * math.sin(a), x_ * math.sin(a) + y_ * math.cos(a), z_))
me = bpy.data.meshes.new("Cyc"); me.from_pydata(vs, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)]); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
m = bpy.data.materials.new("Cyc"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (.86, .83, .83, 1); m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .9; me.materials.append(m)
s.collection.objects.link(bpy.data.objects.new("Cyc", me))
r = s.render; r.engine = "CYCLES"; s.cycles.samples = N; s.cycles.use_denoising = True; r.resolution_x, r.resolution_y = W, H
s.view_settings.view_transform = "Standard"
try: s.view_settings.look = "Medium High Contrast"
except TypeError: pass
s.view_settings.exposure = -.10; r.filepath = out
if turn:                                         # --turn=first,last,total : rotate the hero in place
    first, last, total = map(int, turn.split(",")); piv = bpy.data.objects.new("Turn", None); s.collection.objects.link(piv)
    for o in bpy.data.collections["Hero"].objects: o.parent = piv
    for f in range(first, last):
        piv.rotation_euler[2] = 2 * math.pi * f / total; r.filepath = f"{out}{f:04d}.png"; bpy.ops.render.render(write_still=True)
else: bpy.ops.render.render(write_still=True)
