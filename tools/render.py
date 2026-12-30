# Renders the hangar models with Cycles. usage: render.py <mode> <outdir> <w> <h> <samples> id[,id]
import bpy, sys, json, math, numpy as np, os, time
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.abspath(__file__))
mode, out, W, H, SPP, ids = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6].split(',')
os.makedirs(out, exist_ok=True)
OV = json.load(open(f'{HERE}/poses.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
import addon_utils
try: addon_utils.enable('cycles')
except Exception as e: print('addon', e)
sc.render.engine = 'CYCLES'
cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 2; cy.transparent_max_bounces = 48; cy.caustics_reflective = False; cy.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.use_persistent_data = False
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .22
pm = np.fromfile(f'{HERE}/out/models/panel.raw', np.uint8).astype(np.float32) / 255
N = int(math.sqrt(pm.size)); img = bpy.data.images.new('panel', N, N, alpha=False); img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(np.stack([pm, pm, pm, np.ones_like(pm)], 1).ravel())
def mat(name, panel):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get('Principled BSDF') or nt.nodes.new('ShaderNodeBsdfPrincipled'); L = nt.links
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    def s(k, v): b.inputs[k].default_value = v
    if name in ('skin', 'foam', 'tile', 'wood', 'metal'):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UV'; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / panel, 1 / panel, 1); L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = {'skin': .95, 'foam': .3, 'tile': .8, 'wood': .5, 'metal': .55}[name]
        L.new(a.outputs[0], mx.inputs[6]); L.new(t.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .4; bp.inputs['Distance'].default_value = panel * .004; L.new(t.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
        s('Roughness', {'skin': .38, 'foam': .85, 'tile': .6, 'wood': .4, 'metal': .3}[name]); s('Metallic', {'metal': .9}.get(name, .12 if name == 'skin' else 0))
        if name == 'skin': s('Coat Weight', .25); s('Coat Roughness', .2)
    else:
        L.new(a.outputs[0], b.inputs['Base Color'])
        if name == 'glass': s('Roughness', .06); s('Metallic', .35); s('Coat Weight', 1); s('Coat Roughness', .03)
        if name == 'dark': s('Roughness', .7)
        if name == 'hot': s('Roughness', .45); s('Metallic', .7)
        if name == 'glow': L.new(a.outputs[0], b.inputs['Emission Color']); s('Emission Strength', 7)
        if name == 'hot': L.new(a.outputs[0], b.inputs['Emission Color']); s('Emission Strength', .6)
        if name == 'film': s('Roughness', .15); s('Alpha', .28); s('Coat Weight', 1)
        if name == 'solar': s('Roughness', .15); s('Metallic', .5); s('Coat Weight', 1)
    if name == 'plume': # emissive, see-through at the edge and toward the tip
        N_ = nt.nodes; out_ = next(n for n in N_ if n.type == 'OUTPUT_MATERIAL'); em = N_.new('ShaderNodeEmission'); em.inputs[1].default_value = 3.2; tr = N_.new('ShaderNodeBsdfTransparent'); mxs = N_.new('ShaderNodeMixShader')
        uv = N_.new('ShaderNodeUVMap'); uv.uv_map = 'UV'; sx = N_.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sx.inputs[0]); lw = N_.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5
        def mth(op, *a):
            n = N_.new('ShaderNodeMath'); n.operation = op; n.use_clamp = True
            for k, v in enumerate(a): (L.new(v, n.inputs[k]) if hasattr(v, 'links') else setattr(n.inputs[k], 'default_value', v))
            return n.outputs[0]
        core = mth('POWER', mth('SUBTRACT', 1.0, lw.outputs[1]), 2.2); fade = mth('POWER', mth('SUBTRACT', 1.0, sx.outputs[0]), 1.7); f_ = mth('MULTIPLY', mth('MULTIPLY', core, fade), .62)
        w = N_.new('ShaderNodeMix'); w.data_type = 'RGBA'; w.inputs[7].default_value = (1, .93, .8, 1); L.new(mth('POWER', mth('MULTIPLY', fade, core), 3.0), w.inputs[0]); L.new(a.outputs[0], w.inputs[6]); L.new(w.outputs[2], em.inputs[0])
        L.new(f_, mxs.inputs[0]); L.new(tr.outputs[0], mxs.inputs[1]); L.new(em.outputs[0], mxs.inputs[2]); L.new(mxs.outputs[0], out_.inputs[0])
    return m
def load(i):
    J = json.load(open(f'{HERE}/out/models/{i}.json')); raw = np.fromfile(f'{HERE}/out/models/{i}.bin', np.float32); obs = []
    for p in J['parts']:
        c = p['count']; o = p['off'] // 4; P = raw[o:o + c * 3].reshape(-1, 3); Nn = raw[o + c * 3:o + c * 6].reshape(-1, 3); U = raw[o + c * 6:o + c * 8]; C = raw[o + c * 8:o + c * 11].reshape(-1, 3)
        # kit (x aft, y up, z side) to Blender (nose toward -Y? keep x aft, z up, y = -side)
        Q = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); M = np.stack([Nn[:, 0], -Nn[:, 2], Nn[:, 1]], 1)
        me = bpy.data.meshes.new(p['mat']); me.vertices.add(c); me.vertices.foreach_set('co', Q.ravel()); me.loops.add(c); me.loops.foreach_set('vertex_index', np.arange(c, dtype=np.int32)); n = c // 3
        me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, c, 3, dtype=np.int32)); me.update(calc_edges=True)
        me.uv_layers.new(name='UV').data.foreach_set('uv', U); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.concatenate([C, np.ones((c, 1), np.float32)], 1).ravel())
        me.polygons.foreach_set('use_smooth', np.ones(n, bool)); me.normals_split_custom_set(M.tolist())
        me.materials.append(mat(p['mat'], J['opt'].get('panel', 4))); ob = bpy.data.objects.new(p['mat'], me); sc.collection.objects.link(ob); obs.append((ob, Q))
    return J, obs
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes.get('Background') or world.node_tree.nodes.new('ShaderNodeBackground')
if not bg.outputs[0].links:
    o = world.node_tree.nodes.new('ShaderNodeOutputWorld'); world.node_tree.links.new(bg.outputs[0], o.inputs[0])
bg.inputs[0].default_value = (.16, .10, .30, 1); bg.inputs[1].default_value = .3
def area(loc, tgt, size, size_y, power, col):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = size_y; l.energy = power; l.color = col; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; sc.collection.objects.link(o); return o
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
R1 = 10.0 # models are scaled so their radius is about 1 and lit by one fixed rig
def rig(kind):
    k = [area((-2.2, -3.0, 3.6), (0, 0, 0), 2.4, 2.4, 260, (1, .96, .90)),      # key, front left above
         area((2.6, 3.4, 2.0), (0, 0, 0), 4.5, .8, 210, (.50, .22, 1)),         # violet rim behind
         area((3.4, -2.6, .5), (0, 0, 0), 1.0, 4, 55, (.75, .45, 1)),             # violet kick
         area((-3.8, .8, -1.6), (0, 0, 0), 3, 2, 45, (.45, .55, 1)),              # cool fill below
         area((0, 0, 4.4), (0, 0, 0), 5, .35, 80, (1, 1, 1))]                      # overhead strip, long highlight
    return k
rig(mode)
for i in ids:
    t0 = time.time(); J, obs = load(i); allp = np.concatenate([q for o_, q in obs if not o_.name.startswith('plume')]);
    for o_, _ in obs:
        if o_.name.startswith('plume'): o_.visible_shadow = False; o_.hide_render = not OV.get(i, {}).get('burn', J['opt'].get('rocket', False))
    lo, hi = allp.min(0), allp.max(0); mid = (lo + hi) / 2; rad = np.linalg.norm(hi - lo) / 2; s = 1.35 / rad
    o = OV.get(i, {}); rk = J['opt'].get('rocket')
    base = Matrix.Scale(s, 4) @ Matrix.Translation(-Vector(mid.tolist()))
    if rk: # rocket climbing: nose up and right
        d = dict(pitch=44, yaw=232, roll=0, az=0, el=-4, lens=26); d.update(o)
    else: d = dict(pitch=9, yaw=0, roll=20, az=-48, el=17, lens=55); d.update(o)
    if mode == 'ortho': # rockets stand upright seen from the side, aircraft seen from above; frame is the exact bounding box
        d.update(pitch=0, yaw=0, roll=0, az=0, el=0)
    # model space: nose at -x. yaw/pitch/roll applied about the centre
    Rm = Euler((0, 0, math.radians(d['yaw']))).to_matrix().to_4x4() @ Euler((0, math.radians(d['pitch']), 0)).to_matrix().to_4x4() @ Euler((math.radians(d['roll']), 0, 0)).to_matrix().to_4x4()
    Mx = Rm @ base
    for ob, _ in obs: ob.matrix_world = Mx
    if mode == 'ortho':
        ppm = OV.get('_ppm', {}).get(i) or min(16, 900 / (hi[0] - lo[0]))
        ln = (hi[0] - lo[0]); wd = max(abs(lo[1]), abs(hi[1])) * 2 if not rk else max(hi[1] - lo[1], hi[2] - lo[2]); side = rk and (hi[2] - lo[2]) >= (hi[1] - lo[1]) - 1e-3
        if not rk: wd = hi[1] - lo[1]
        else: wd = (hi[2] - lo[2]) if side else (hi[1] - lo[1])
        for ob, _ in obs: ob.matrix_world = base; ob.hide_render = ob.name.startswith('plume')
        cam.data.type = 'ORTHO'; up = Vector((-1, 0, 0)); dv = Vector((0, -1, 0)) if side else Vector((0, 0, 1)) # camera direction from the model
        zc = dv; xc = up.cross(zc); m3 = Matrix((xc, up, zc)).transposed(); cam.matrix_world = Matrix.Translation(dv * 5) @ m3.to_4x4()
        big = max(ln, wd); px = 900 / big; sc.render.resolution_x = max(8, round(wd * px)); sc.render.resolution_y = max(8, round(ln * px)); cam.data.ortho_scale = big * s
        sc.render.filepath = f'{out}/{i}.png'; bpy.ops.render.render(write_still=True); print('ORTHO', i, round(ln, 2), round(wd, 2), flush=True)
        for ob, _ in obs: me = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
        continue
    A = np.array(Mx); pts = allp[:: max(1, len(allp) // 20000)] @ A[:3, :3].T + A[:3, 3]
    cam.data.lens = d['lens']; cam.data.sensor_width = 36; az, el = math.radians(d['az']), math.radians(d['el'])
    dr = Vector((math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el))) # camera direction from the centre (az 0 = from -y)
    q = (-dr).to_track_quat('-Z', 'Y'); Rc = np.array(q.to_matrix()); fx = d['lens'] / 36 * 2; fy = fx * W / H; m = d.get('fill', .93)
    ext = J['opt'].get('rocket') and d.get('burn', True)
    if ext: # leave room for the exhaust behind the tail
        tail = allp[allp[:, 0] > hi[0] - .02 * (hi[0] - lo[0])]; tail = tail.copy(); tail[:, 0] += (hi[0] - lo[0]) * .1; pts = np.concatenate([pts, tail @ A[:3, :3].T + A[:3, 3]])
    P = pts @ Rc # camera axes, before translation
    lo_, hi_ = .5, 60; off = np.zeros(2)
    for _ in range(40): # smallest distance that fits, recentred each step
        D = (lo_ + hi_) / 2; z = D - P[:, 2]; ok = z.min() > .15
        if ok:
            u, v = P[:, 0] * fx / z, P[:, 1] * fy / z
            for _k in range(6):
                off = np.array([0., 0.]) if _k == 0 else off + np.array([(u.max() + u.min()) / 2 * D / fx, (v.max() + v.min()) / 2 * D / fy]); u, v = (P[:, 0] - off[0]) * fx / z, (P[:, 1] - off[1]) * fy / z
            ok = max(abs(u).max(), abs(v).max()) < m
        if ok: hi_ = D; best = (D, off.copy())
        else: lo_ = D
    D, off = best; cam.rotation_euler = q.to_euler(); cam.location = Vector((Rc @ np.array([off[0], off[1], D])).tolist())
    sc.render.filepath = f'{out}/{i}.png'; bpy.ops.render.render(write_still=True)
    print('RENDER', i, round(time.time() - t0, 1), 's', flush=True)
    for ob, _ in obs: me = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
