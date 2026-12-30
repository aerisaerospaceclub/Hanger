# The hangar scene behind the front page: one camera, lights off and lights on. usage: hero.py <id> <out> <w> <h> <samples> <wide|tall> [dark]
import bpy, sys, math, json, runpy
import numpy as np
from mathutils import Vector, Matrix, Euler
ident, out, W, H, SPP, shape = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]; dark = 'dark' in sys.argv
import re, os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render.py')).read()
argv = sys.argv; sys.argv = ['render.py', 'card', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'tmp'), str(W), str(H), str(SPP), 'none']
exec(compile(src.split("world = bpy.data.worlds.new")[0], 'render', 'exec')); sys.argv = argv; out = argv[2]; shape = argv[6]
sc.render.film_transparent = False; sc.view_settings.exposure = .02; sc.view_settings.look = 'AgX - High Contrast'; cy.max_bounces = 7; cy.glossy_bounces = 4; cy.diffuse_bounces = 3
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; b = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
if not b.outputs[0].links: o = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(b.outputs[0], o.inputs[0])
b.inputs[0].default_value = (.02, .012, .04, 1); b.inputs[1].default_value = .5
def M(name, col, rough=.5, metal=0, emit=0, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; p = n.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = emit
    if bump:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump; r = n.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = rough * .45; r.inputs[4].default_value = rough * 1.7; n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], p.inputs['Roughness'])
    return m
def box(x, y, z, sx, sy, sz, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (sx, sy, sz); o.data.materials.append(m); return o
floor, wall, steel, dk = M('floor', (.035, .03, .05), .22, 0, 0, .35), M('wall', (.05, .035, .085), .6, .3), M('steel', (.09, .07, .13), .45, .8), M('dk', (.015, .012, .02), .7)
on = 0 if dark else 1; tube, tubeV, line = M('tube', (1, .93, 1), .5, 0, 26 * on + .02), M('tubeV', (.42, .10, 1), .5, 0, 34 * on + .02), M('line', (.5, .2, .9), .4, 0, .0)
# model: nose toward -x; Blender +x is aft
J, obs = load(ident); allp = np.concatenate([q for _, q in obs]); lo, hi = allp.min(0), allp.max(0); L = hi[0] - lo[0]
lift = -lo[2] + 1.35; yaw = math.radians(-0); T = Matrix.Translation((-L / 2, 0, lift))
for ob, _ in obs: ob.matrix_world = T; ob.hide_render = ob.name.startswith('plume')
def leg(x, y, z, r, n=2, gap=.34): # undercarriage so it stands on the floor
    bpy.ops.mesh.primitive_cylinder_add(radius=.11, depth=z, location=(x - L / 2, y, r + z / 2)); bpy.context.object.data.materials.append(steel)
    for i in range(n): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=.24, location=(x - L / 2, y + (i - (n - 1) / 2) * gap, r), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(dk); bpy.ops.object.shade_smooth()
leg(6.8, 0, lift - .7, .36, 2, .36)
for s in (1, -1): leg(18.6, s * 2.6, lift - .55, .42, 3, .32)
HW, HL0, HL1, HT = 21, -46, 34, 13.5
box(0, 0, -.05, 200, 120, .1, floor)
box(HL1, 0, HT / 2, .4, HW * 2, HT, wall)
for i in range(15): box(HL1 - .3, -HW + 1.4 + i * 2.8, HT / 2, .25, .22, HT, steel) # rear doors
for s in (1, -1):
    box((HL0 + HL1) / 2, s * HW, HT / 2, HL1 - HL0, .4, HT, wall)
    for i in range(9): x = HL1 - 3 - i * 9; box(x, s * (HW - .5), HT / 2, .55, .7, HT, steel)
    for z, m in ((.5, tubeV), (6.4, tubeV)): box(-4, s * (HW - .95), z, 72, .09, .13, m)
box((HL0 + HL1) / 2, 0, HT + 1.2, HL1 - HL0, HW * 2, .3, wall)
for i in range(9): # roof trusses and the light strips slung between them
    x = HL1 - 3 - i * 9; box(x, 0, HT + .7, .35, HW * 2, .3, steel); box(x, 0, HT - .5, .35, HW * 2, .22, steel)
    for k in range(14): y = -HW + 1.5 + k * 3; box(x, y, HT + .1, .14, .14, 1.3, steel, (math.radians(38 if k % 2 else -38), 0, 0))
for y in (-13.5, -5.2, 5.2, 13.5):
    for i in range(8): x = HL1 - 7.5 - i * 9; box(x, y, HT - .75, 7.4, .3, .1, tube); box(x, y, HT - .62, 7.6, .5, .16, steel)
for s in (1, -1): box(-4, s * 11, .012, 76, .16, .012, tubeV if not dark else line) # floor strips
if dark: # a door left ajar behind, so the shape still reads
    l = bpy.data.lights.new('d', 'AREA'); l.shape = 'RECTANGLE'; l.size = 1.2; l.size_y = 10; l.energy = 2600; l.color = (.55, .4, 1); o = bpy.data.objects.new('d', l); o.location = (HL1 - 1, 5, 6); o.rotation_euler = (Vector((-10, -2, 1)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
else:
    for loc, e, c, s in (((-24, -18, 10), 6200, (1, .95, .9), 7), ((-34, 10, 7), 3600, (.6, .3, 1), 6)):
        l = bpy.data.lights.new('k', 'AREA'); l.size = s; l.energy = e; l.color = c; o = bpy.data.objects.new('k', l); o.location = loc; o.rotation_euler = (Vector((-4, 0, 1.5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False; sc.collection.objects.link(o)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
if shape == 'wide': loc, tgt, cam.data.lens = (-29.5, -12.6, 4.3), (-5.2, 2.9, 3.5), 31
else: loc, tgt, cam.data.lens = (-37, -10.5, 5.0), (-4, .1, 2.6), 43
cam.location = loc; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
if shape == 'wide': cam.data.shift_x = -.02
sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('HERO', out)
