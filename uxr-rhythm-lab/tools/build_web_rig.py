
import bpy, bmesh, math, os
from mathutils import Vector, Quaternion, Matrix

PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(PROJ, "assets"); TOOLS = os.path.join(PROJ, "tools")
os.makedirs(ASSETS, exist_ok=True); os.makedirs(TOOLS, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(((x+0.055)/1.055)**2.4 if x > 0.04045 else x/12.92 for x in c)

def mat(name, hexc, rough=0.55, emit=0.0, metal=0.0):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    b = m.node_tree.nodes.get("Principled BSDF")
    col = srgb(hexc)
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*col, 1)
        b.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = (*col, 1)
    return m

M = dict(
    skin=mat("Skin", "#FFDED4", 0.6), hair=mat("Hair", "#38234C", 0.45),
    dress=mat("Dress", "#8979D1", 0.6), sleeve=mat("Sleeve", "#EDDFFF", 0.6),
    band=mat("Waistband", "#44316F", 0.5), white=mat("White", "#FCFAFF", 0.6),
    shoe=mat("Shoes", "#554592", 0.35), bow=mat("Bow", "#F381AA", 0.45),
    bowknot=mat("BowKnot", "#C44682", 0.45), star=mat("Star", "#FFCE77", 0.35),
    mic=mat("MicHead", "#3F3B70", 0.3, metal=0.4), micgrip=mat("MicGrip", "#9D8CE2", 0.4),
    mouth=mat("Mouth", "#B83C57", 0.5), tongue=mat("Tongue", "#F28B9C", 0.5),
    blush=mat("Blush", "#F7A3B3", 0.7), line=mat("EyeLine", "#3A2750", 0.5),
    eyehi=mat("EyeHi", "#FFFFFF", 0.3),
    stage_side=mat("StageSide", "#342953", 0.5), stage_top=mat("StageTop", "#605390", 0.55),
    stage_inner=mat("StageInner", "#8371B0", 0.6), bulb=mat("Bulb", "#FFD15A", 0.3, emit=1.0),
    spk=mat("SpeakerBox", "#403564", 0.5), spk_front=mat("SpeakerFront", "#282044", 0.5),
    cone_ring=mat("ConeRing", "#AA7CAB", 0.45), cone=mat("Cone", "#645384", 0.5),
    tweet=mat("Tweeter", "#FFC58A", 0.4),
)

def smooth(o, angle=None):
    for p in o.data.polygons: p.use_smooth = True
    if angle is not None:
        try: o.data.set_sharp_from_angle(angle=math.radians(angle))
        except Exception: pass

def finish(o, name, m, parent=None, ang=None):
    o.name = name; o.data.name = name
    o.data.materials.clear(); o.data.materials.append(m)
    smooth(o, ang)
    if parent is not None: o.parent = parent
    return o

def sphere(name, loc, scale, m, parent=None, rot=None, seg=24, ring=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1, location=loc)
    o = bpy.context.active_object; o.scale = scale
    if rot is not None:
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rot
    return finish(o, name, m, parent)

def between(name, p1, p2, r1, m, parent=None, r2=None, verts=20):
    p1, p2 = Vector(p1), Vector(p2); d = p2 - p1
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r1, depth=d.length, location=(p1+p2)/2)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d.length, location=(p1+p2)/2)
    o = bpy.context.active_object
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return finish(o, name, m, parent, ang=40)

def torus(name, loc, R, r, m, parent=None, scale=(1,1,1), rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=40, minor_segments=10, location=loc)
    o = bpy.context.active_object; o.scale = scale
    if rot is not None:
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rot
    return finish(o, name, m, parent)

def cylinder(name, loc, r, depth, m, parent=None, verts=48, scale=(1,1,1), rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc)
    o = bpy.context.active_object; o.scale = scale
    if rot is not None:
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rot
    return finish(o, name, m, parent, ang=40)

def bevel(o, w, seg=3):
    md = o.modifiers.new("Bevel", 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'
    return o

def star(name, loc, R, m, normal=(0,-1,0), parent=None, thick=None):
    thick = thick or R*0.35
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    ring = []
    for i in range(10):
        a = math.pi/2 + i*math.pi/5
        rr = R if i % 2 == 0 else R*0.45
        ring.append(bm.verts.new((rr*math.cos(a), 0, rr*math.sin(a))))
    f = bm.verts.new((0, -thick, 0)); b = bm.verts.new((0, thick*0.4, 0))
    for i in range(10):
        a, c = ring[i], ring[(i+1) % 10]
        bm.faces.new((f, c, a)); bm.faces.new((b, a, c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(normal).to_track_quat('-Y', 'Z')
    o.data.materials.append(m)
    if parent is not None: o.parent = parent
    return o

def empty(name, loc=(0,0,0), rotz=0.0, parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o)
    if parent is not None: o.parent = parent
    o.location = loc; o.rotation_euler = (0, 0, rotz)
    o.empty_display_size = 0.08
    return o

def tube(name, pts, depth, m, parent):
    cu = bpy.data.curves.new(name+"_c", 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = depth; cu.bevel_resolution = 2; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    co = bpy.data.objects.new(name+"_tmp", cu); bpy.context.collection.objects.link(co)
    co.parent = parent
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(co.evaluated_get(dg))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.parent = parent; o.matrix_basis = co.matrix_basis.copy()
    bpy.data.objects.remove(co); bpy.data.curves.remove(cu)
    me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return o

def reparent(o, p):
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy()
    o.parent = p
    o.matrix_parent_inverse = Matrix.Identity(4)
    o.matrix_world = mw

# ================= STAGE =================
STAGE_R, STAGE_H = 2.4, 0.36
stage = empty("Stage")
s = cylinder("Stage_Base", (0,0,STAGE_H/2), STAGE_R, STAGE_H, M['stage_side'], stage, verts=96); bevel(s, 0.05, 4)
torus("Stage_Rim", (0,0,STAGE_H+0.012), STAGE_R-0.035, 0.022, M['cone_ring'], stage)
for i in range(8):
    a = math.pi + math.pi*(i+0.5)/8
    star(f"Stage_Star_{i}", (2.02*math.cos(a), 2.02*math.sin(a), STAGE_H+0.03), 0.065, M['star'], (0,-0.02,1), stage, thick=0.01)
cylinder("Stage_Top", (0,0,STAGE_H+0.006), STAGE_R-0.05, 0.02, M['stage_top'], stage, verts=72)
cylinder("Stage_Spot", (0,-0.25,STAGE_H+0.016), 1.45, 0.02, M['stage_inner'], stage, verts=64, scale=(1,0.82,1))
for j,z in enumerate([0.055,0.313]):
    torus(f"Stage_Inlay_{j}", (0,0,z), STAGE_R, 0.009, M['star'], stage)
torus("Stage_Halo", (0,-0.25,0.392), 1.46, 0.009, M['star'], stage, scale=(1,0.82,1))
N_B = 36
for i in range(N_B):
    a = i/N_B*2*math.pi
    sphere(f"Stage_Bulb_{i:02d}", (STAGE_R*math.cos(a), STAGE_R*math.sin(a), STAGE_H*0.5), (0.031,0.031,0.031), M['bulb'], stage, seg=10, ring=6)

TOP = STAGE_H + 0.02
def speaker(name, x, rotz):
    root = empty(name, (x, 0.8, TOP), rotz); root.scale = (1.18, 1.18, 1.18)
    W, D, H = 0.62, 0.46, 1.0
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, H/2))
    box = bpy.context.active_object; box.scale = (W, D, H)
    finish(box, name+"_Box", M['spk'], root); bevel(box, 0.07, 5)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -D/2-0.005, H/2))
    fr = bpy.context.active_object; fr.scale = (W-0.1, 0.02, H-0.1)
    finish(fr, name+"_Front", M['spk_front'], root); bevel(fr, 0.04, 2)
    face = Vector((0,-1,0)).to_track_quat('Z', 'Y')
    yf = -D/2 - 0.02
    torus(name+"_TweeterRing", (0, yf, H*0.78), 0.085, 0.022, M['cone_ring'], root, rot=face)
    sphere(name+"_Tweeter", (0, yf+0.01, H*0.78), (0.05,0.03,0.05), M['tweet'], root)
    torus(name+"_WooferRing", (0, yf, H*0.36), 0.2, 0.035, M['cone_ring'], root, rot=face)
    # woofer group pivots at cone center so the web can pulse it on kick
    wg = empty(name+"_Woofer", (0, yf, H*0.36), 0, root)
    cylinder(name+"_WooferCone", (0, 0.012, 0), 0.19, 0.02, M['cone_ring'], wg, verts=40, rot=face)
    torus(name+"_WooferInner", (0, -0.005, 0), 0.12, 0.022, M['cone'], wg, rot=face)
    sphere(name+"_Dome", (0, -0.005, 0), (0.085,0.04,0.085), M['cone'], wg)
    torus(name+"_Gold", (0, yf-.023, .36), .222, .005, M['star'], root, rot=face)
    star(name+"_Star", (0,yf-.049,.36),.046,M['star'],parent=root)
    return root
speaker("Speaker_L", -1.78, math.radians(-14))
speaker("Speaker_R",  1.78, math.radians(14))

# ================= GIRL v2 (refined; all coords in Girl-local space, -Y = front) =================
M.update(dict(
    silk=mat("Silk", "#6051A5", 0.4), accent=mat("Highlight", "#594073", 0.4),
    pearl=mat("Pearl", "#FFF2D4", 0.3), cyan=mat("Opal", "#77E5DE", 0.3),
    iris=mat("Iris", "#6943A9", 0.35), irislow=mat("IrisLow", "#AD99FF", 0.35), pupil=mat("Pupil", "#211538", 0.3),
    hairhi=mat("HairHi", "#88639D", 0.4), sole=mat("Sole", "#6A4DB4", 0.45), nose=mat("Nose", "#F3B3A4", 0.6),
    trim=mat("Trim", "#44316F", 0.5), lace=mat("Lace", "#FFFDFE", 0.65),
))

def catmull(pts, n):
    P = [Vector(p) for p in pts]; P = [P[0] + (P[0]-P[1])] + P + [P[-1] + (P[-1]-P[-2])]
    out = []; segs = len(P) - 3
    for i in range(n):
        u = i/(n-1)*segs; k = min(int(u), segs-1); t = u - k
        p0, p1, p2, p3 = P[k], P[k+1], P[k+2], P[k+3]
        out.append(0.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t*t*t))
    return out

def strand(name, pts, w0, m, parent, th=0.38, center=None, seg=8, samples=18, wfun=None, w1=0.004):
    P = catmull(pts, samples)
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for i, p in enumerate(P):
        t = i/(samples-1)
        T = (P[min(i+1, samples-1)] - P[max(i-1, 0)]).normalized()
        c = center(p) if callable(center) else (Vector(center) if center is not None else p + Vector((0, 0, -1)))
        N = (p - c); N = (N - T*N.dot(T))
        if N.length < 1e-6: N = Vector((0, -1, 0)) - T*T.y
        N.normalize(); B = T.cross(N).normalized()
        w = wfun(t) if wfun else (w0*(1 - 0.94*t**1.5) + w1)
        ring = []
        for k in range(seg):
            a = 2*math.pi*k/seg
            ring.append(bm.verts.new(p + B*math.cos(a)*w + N*math.sin(a)*w*th))
        rings.append(ring)
    for i in range(len(rings)-1):
        a, b = rings[i], rings[i+1]
        for k in range(seg): bm.faces.new((a[k], a[(k+1) % seg], b[(k+1) % seg], b[k]))
    for ring, p in ((rings[0], P[0]), (rings[-1], P[-1])):
        cv = bm.verts.new(p)
        for k in range(seg): bm.faces.new((ring[k], ring[(k+1) % seg], cv))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    for pg in me.polygons: pg.use_smooth = True
    if parent is not None: o.parent = parent
    return o

def lathe(name, prof, m, parent=None, seg=64, sy=1.0, mod=None, loop=False, caps=True, cx=0.0, cy=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []; n = len(prof)
    for i, (r, z) in enumerate(prof):
        ring = []
        for j in range(seg):
            th = 2*math.pi*j/seg
            f = mod(th, i/(n-1)) if mod else 1.0
            ring.append(bm.verts.new((cx + r*f*math.cos(th), cy + r*f*math.sin(th)*sy, z)))
        rings.append(ring)
    pairs = [(i, i+1) for i in range(n-1)] + ([(n-1, 0)] if loop else [])
    for ia, ib in pairs:
        a, b = rings[ia], rings[ib]
        for j in range(seg): bm.faces.new((a[j], a[(j+1) % seg], b[(j+1) % seg], b[j]))
    if caps and not loop:
        for idx in (0, n-1):
            r, z = prof[idx]
            if r > 1e-4:
                cv = bm.verts.new((cx, cy, z)); ring = rings[idx]
                for j in range(seg): bm.faces.new((ring[j], ring[(j+1) % seg], cv))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    for pg in me.polygons: pg.use_smooth = True
    if parent is not None: o.parent = parent
    return o

G = empty("Girl", (0, -0.2, TOP)); G.scale = (1.38, 1.38, 1.38)
HC = Vector((0, 0, 1.55)); HA, HB, HCZ = 0.43, 0.40, 0.40

def head_surf(x, z, off=0.0):
    v = 1 - (x/HA)**2 - ((z-HC.z)/HCZ)**2
    y = -HB*math.sqrt(max(v, 0.0))
    p = Vector((x, y, z))
    n = Vector((x/HA**2, y/HB**2, (z-HC.z)/HCZ**2)).normalized()
    return p + n*off, n

def on_head(name, x, z, scale, m, off=0.0, parent=None):
    p, n = head_surf(x, z, off)
    return sphere(name, p, scale, m, parent or G, rot=n.to_track_quat('-Y', 'Z'))

JP = {}
# ---- legs: hip -> knee -> foot ----
for sx, tag in ((-1, 'R'), (1, 'L')):
    x = 0.12*sx
    hip, knee, foot = Vector((x,0,0.62)), Vector((x,0,0.36)), Vector((x,0,0.10))
    JP['Leg_'+tag], JP['Knee_'+tag], JP['Foot_'+tag] = hip, knee, foot
    between(f"Thigh_{tag}", hip, knee, 0.058, M['skin'], G, r2=0.05)
    sphere(f"KneeBall_{tag}", knee, (0.05,)*3, M['skin'], G)
    between(f"Shin_{tag}", knee, (x,0,0.3), 0.05, M['skin'], G, r2=0.048)
    between(f"Sock_{tag}", (x,0,0.335), (x,0,0.085), 0.053, M['white'], G, r2=0.045)
    torus(f"SockFrill_{tag}", (x,0,0.335), 0.056, 0.017, M['lace'], G)
    sh = sphere(f"Shoe_{tag}", (x, -0.035, 0.068), (0.074, 0.118, 0.056), M['shoe'], G, seg=32, ring=16)
    for v in sh.data.vertices:
        if v.co.z < -0.35: v.co.z = -0.35 - (v.co.z + 0.35)*0.15
    cylinder(f"ShoeSole_{tag}", (x, -0.035, 0.026), 1.0, 0.018, M['sole'], G, verts=32, scale=(0.078, 0.122, 1))
    torus(f"ShoeStrap_{tag}", (x, -0.03, 0.098), 0.052, 0.011, M['shoe'], G, scale=(1, 1.15, 1), rot=Quaternion((1,0,0), -0.35))
    sphere(f"ShoeBuckle_{tag}", (x + sx*0.054, -0.045, 0.092), (0.014, 0.009, 0.014), M['star'], G, seg=12, ring=8)
sphere("Bloomers", (0,0,0.63), (0.2,0.17,0.13), M['lace'], G)

# ---- skirt (pleated bell) + petticoat lace + hem trim ----
skirt = lathe("Skirt", [(0.205,0.885),(0.235,0.85),(0.3,0.765),(0.385,0.665),(0.465,0.575),(0.515,0.51),(0.525,0.492)], M['dress'], G,
      seg=160, sy=0.9, mod=lambda th, t: 1 + 0.052*t*math.cos(16*th))
# Follow actual folds rather than clipping a circular ribbon through the hem.
dresswork = empty("Embroidery",parent=G)
skirt.data.materials.append(M['silk'])
for face in skirt.data.polygons:
    if face.center.z < .58: face.material_index=1
def on_skirt(th, z):
    r=(.465+(.575-z)*.765+.006)*(1+.052*math.cos(16*th))
    return Vector((r*math.cos(th),.9*r*math.sin(th),z))
for i,z in enumerate([.511,.568]):
    tube('HemTrim' if i==0 else 'HemThread', [on_skirt(j*math.pi/128,z) for j in range(257)], .006 if i==0 else .003, M['star'], dresswork)
for i in range(16):
    a=math.pi*i/8
    pt=on_skirt(a,.54)
    if i%2:
        sphere(f"Pearl_{i}",pt,(.012,)*3,M['pearl'],dresswork,seg=10,ring=6)
    else:
        star(f"HemStar_{i}",pt,.022,M['star'],(math.cos(a),math.sin(a),.72),dresswork)
for i in range(8):
    th=math.pi*i/4
    path=[]
    for j in range(25):
        u=(j-12)/12
        a=th+u*math.pi/8
        z=.598+.058*u*u
        r=(.469-(z-.575)*.89)*(1+.04*math.cos(16*a))
        path.append((r*math.cos(a),.9*r*math.sin(a),z))
    tube(f"Embroidery_{i}",path,.004,M['pearl'],dresswork)
lathe("Petticoat", [(0.47,0.53),(0.53,0.47),(0.545,0.445),(0.5,0.44),(0.42,0.47)], M['lace'], G,
      seg=120, sy=0.9, loop=True, mod=lambda th, t: 1 + 0.045*abs(math.cos(11*th))*min(1, t*1.6))
torus("Waistband", (0,0,0.875), 0.205, 0.03, M['band'], G, scale=(1,0.86,1))
wb = empty("WaistBow", (0, 0.19, 0.88), 0, G)
for sx in (-1, 1):
    sphere(f"WaistBowLoop_{'A' if sx<0 else 'B'}", (sx*0.07, 0.0, 0.0), (0.07,0.03,0.05), M['bow'], wb, rot=Quaternion((0,1,0), sx*0.3))
    strand(f"WaistBowTail_{'A' if sx<0 else 'B'}", [(sx*0.02,0.01,-0.01),(sx*0.05,0.03,-0.12),(sx*0.075,0.04,-0.22)], 0.028, M['bow'], wb, th=0.25, center=lambda p: Vector((p.x, p.y-1, p.z)), w1=0.012, wfun=lambda t: 0.028 - 0.006*t)
sphere("WaistBowKnot", (0, 0.005, 0), (0.03,0.028,0.03), M['bowknot'], wb)

# ---- bodice, collar, chest bow ----
lathe("Bodice", [(0.07,1.17),(0.13,1.145),(0.18,1.105),(0.19,1.05),(0.175,0.98),(0.17,0.92),(0.205,0.87)], M['dress'], G, seg=64, sy=0.84)
lathe("Collar", [(0.075,1.172),(0.17,1.14),(0.255,1.075),(0.27,1.052),(0.255,1.045),(0.16,1.115),(0.07,1.155)], M['white'], G,
      seg=72, sy=0.86, loop=True, mod=lambda th, t: 1 - 0.22*max(0.0, -math.sin(th))**6)
torus("CollarTrim", (0,0,1.058), 0.262, 0.009, M['trim'], G, scale=(1,0.86,1))
between("Neck", (0,0,1.08), (0,0,1.24), 0.058, M['skin'], G)
cb = empty("ChestBow", (0, -0.2, 1.085), 0, G)
for sx, tg in ((-1,'A'), (1,'B')):
    sphere(f"ChestBowLoop_{tg}", (sx*0.068, 0, 0.008), (0.07,0.032,0.05), M['bow'], cb, rot=Quaternion((0,1,0), sx*0.4))
    strand(f"ChestBowTail_{tg}", [(sx*0.012,-0.005,-0.01),(sx*0.04,-0.01,-0.07),(sx*0.06,-0.004,-0.13)], 0.024, M['bow'], cb, th=0.3,
           center=lambda p: Vector((p.x, p.y+1, p.z)), wfun=lambda t: 0.024 - 0.004*t)
sphere("ChestBowKnot", (0, -0.012, 0.004), (0.032,0.028,0.032), M['bowknot'], cb)
star("ChestStar", (0, -0.045, 0.006), 0.034, M['star'], (0,-1,0.1), cb, thick=0.012)

# ---- arms: open A-pose rest, shoulder -> elbow -> wrist ----
ARM = math.radians(28)
for sx, tag in ((-1,'R'), (1,'L')):
    sh = Vector((sx*0.2, 0, 1.02)); d = Vector((sx*math.sin(ARM), 0, -math.cos(ARM)))
    el = sh + d*0.27; wr = el + d*0.25
    JP['Shoulder_'+tag], JP['Elbow_'+tag], JP['Hand_'+tag] = sh, el, wr
    sl = sphere(f"Sleeve_{tag}", sh + d*0.025 + Vector((0,0,0.012)), (0.112,0.104,0.1), M['sleeve'], G, seg=48, ring=20)
    for v in sl.data.vertices:
        a = math.atan2(v.co.y, v.co.x); f = 1 + 0.06*math.cos(10*a)*max(0.0, 1 - abs(v.co.z))
        v.co.x *= f; v.co.y *= f
    torus(f"SleeveCuff_{tag}", sh + d*0.1, 0.056, 0.016, M['lace'], G, rot=d.to_track_quat('Z','Y'))
    between(f"UpperArm_{tag}", sh, el, 0.05, M['skin'], G, r2=0.044)
    sphere(f"Elbow_{tag}", el, (0.044,)*3, M['skin'], G)
    between(f"ForeArm_{tag}", el, wr, 0.044, M['skin'], G, r2=0.036)
    q = d.to_track_quat('Z', 'Y')
    sphere(f"Hand_{tag}", wr + d*0.04, (0.044,0.032,0.05), M['skin'], G, rot=q)
    sphere(f"HandFingers_{tag}", wr + d*0.082 + Vector((0,0.004,0)), (0.041,0.03,0.04), M['skin'], G, rot=q)
    sphere(f"HandThumb_{tag}", wr + d*0.045 + Vector((sx*-0.012,-0.03,0)), (0.017,0.017,0.03), M['skin'], G, rot=Quaternion((0,1,0), sx*-0.5)@q)
    if tag == 'R':
        mic = empty("Mic", wr + d*0.06, 0, G)   # mic points along -Y (= +Z in glTF), web aims it at the mouth
        between("MicGrip", (0,0.06,0), (0,-0.19,0), 0.022, M['micgrip'], mic, r2=0.032)
        torus("MicBand", (0,-0.19,0), 0.036, 0.01, M['star'], mic, rot=Vector((0,-1,0)).to_track_quat('Z','Y'))
        sphere("MicHead", (0,-0.255,0), (0.07,)*3, M['mic'], mic, seg=32, ring=16)
        for k, yy in enumerate((-0.225, -0.255, -0.285)):
            rr = math.sqrt(max(0.0, 0.0715**2 - (yy+0.255)**2))
            torus(f"MicGrille_{k}", (0,yy,0), rr, 0.004, M['micgrip'], mic, rot=Vector((0,-1,0)).to_track_quat('Z','Y'))

# ---- head (slightly tapered chin) ----
hd = sphere("Head", HC, (HA, HB, HCZ), M['skin'], G, seg=56, ring=28)
for v in hd.data.vertices:
    if v.co.z < 0:
        k = v.co.z**2; v.co.x *= 1 - 0.1*k; v.co.y *= 1 - 0.05*k
on_head("Nose", 0.0, 1.462, (0.011, 0.007, 0.008), M['nose'], 0.001)

def eye_pts(cx, cz, shape, side):
    pts = []
    if shape == 'dizzy':
        k = 1 if side < 0 else -1
        raw = [(cx - k*0.045, cz+0.035), (cx + k*0.045, cz), (cx - k*0.045, cz-0.035)]
        for x, z in raw: pts.append(head_surf(x, z, 0.006)[0])
        return pts
    for i in range(11):
        t = -1 + 2*i/10
        x = cx + 0.07*t
        if shape == 'soft':  z = cz - 0.026*(1 - t*t)
        else:                z = cz - 0.022 + 0.036*(1 - t*t)
        pts.append(head_surf(x, z, 0.005)[0])
    return pts

expr = {}
for name in ("Expr_Soft", "Expr_Happy", "Expr_Dizzy", "Expr_Open", "Expr_Star"):
    expr[name] = empty(name, (0,0,0), 0, G)
for sx, tag in ((-1,'R'), (1,'L')):
    cx, cz = 0.163*sx, 1.528
    tube(f"EyeSoft_{tag}", eye_pts(cx, cz, 'soft', sx), 0.011, M['line'], expr["Expr_Soft"])
    tube(f"EyeHappy_{tag}", eye_pts(cx, cz, 'happy', sx), 0.012, M['line'], expr["Expr_Happy"])
    tube(f"EyeDizzy_{tag}", eye_pts(cx, cz, 'dizzy', sx), 0.011, M['line'], expr["Expr_Dizzy"])
    # open eye: dark rim -> iris -> lower glow -> pupil -> highlights; iris group can be shifted for eye-look
    og = empty(f"EyeOpenG_{tag}", (0,0,0), 0, expr["Expr_Open"])
    on_head(f"EyeWhite_{tag}",cx,cz,(.074,.017,.081),M['white'],.002,og)
    on_head(f"EyeRim_{tag}", cx, cz, (0.059, 0.02, 0.08), M['line'], 0.008, og)
    ip, _ = head_surf(cx, cz, 0.0)
    ig = empty(f"Iris_{tag}", ip, 0, og)
    parts = [
        on_head(f"EyeIris_{tag}", cx, cz - 0.004, (0.047, 0.018, 0.067), M['iris'], 0.014),
        on_head(f"EyeIrisLow_{tag}", cx, cz - 0.036, (0.036, 0.01, 0.026), M['irislow'], 0.025),
        on_head(f"EyePupil_{tag}", cx, cz + 0.004, (0.024, 0.01, 0.034), M['pupil'], 0.029),
        on_head(f"EyeHi_{tag}", cx - 0.014*sx - 0.006, cz + 0.032, (0.02, 0.008, 0.023), M['eyehi'], 0.038),
        on_head(f"EyeHi2_{tag}", cx + 0.016*sx, cz - 0.022, (0.009, 0.005, 0.009), M['eyehi'], 0.038),
    ]
    parts.append(on_head(f"EyeOpal_{tag}",cx-.012*sx,cz-.047,(.015,.005,.008),M['cyan'],.033))
    for o in parts: reparent(o, ig)
    lash = []
    for i in range(10):
        a = math.radians(15 + 150*i/9)
        x = cx - sx*0.064*math.cos(a); z = cz + 0.074*math.sin(a) + 0.004
        lash.append(head_surf(x, z, 0.017)[0])
    lash.append(head_surf(cx + sx*0.085, cz + 0.042, 0.015)[0])
    tube(f"EyeLash_{tag}", lash, 0.011, M['line'], og)
    p, n = head_surf(cx, cz, 0.012)
    star(f"EyeStar_{tag}", p, 0.062, M['star'], n, expr["Expr_Star"], thick=0.012)

brows = empty("Brows", (0,0,0), 0, G)
for sx, tag in ((-1,'R'), (1,'L')):
    cx = 0.165*sx
    pts = [head_surf(cx + 0.05*t, 1.652 + 0.01*(1-t*t) - 0.008*t*sx, 0.007)[0] for t in [-1 + 2*i/6 for i in range(7)]]
    tube(f"Brow_{tag}", pts, 0.0075, M['hair'], brows)

mo_p, _ = head_surf(0.0, 1.405, 0.0)
mouth_open = empty("Mouth_Open", mo_p, 0, G)
mo = on_head("MouthShape", 0.0, 1.405, (0.056, 0.02, 0.046), M['mouth'], -0.006)
tg = on_head("Tongue", 0.0, 1.384, (0.034, 0.012, 0.018), M['tongue'], 0.006)
reparent(mo, mouth_open); reparent(tg, mouth_open)
smile = empty("Mouth_Smile", (0,0,0), 0, G)
tube("SmileLine", [head_surf(0.042*t, 1.418 - 0.02*(1-t*t), 0.005)[0] for t in [-1 + 2*i/8 for i in range(9)]], 0.008, M['line'], smile)
on_head("Blush_R", -0.255, 1.445, (0.06, 0.012, 0.032), M['blush'], 0.004)
on_head("Blush_L", 0.255, 1.445, (0.06, 0.012, 0.032), M['blush'], 0.004)

# ---- hair: cap + tapered strands ----
HS_C = Vector((0, 0.03, 1.585)); HS_R = Vector((0.475, 0.455, 0.47))
def shell(u, v, off=0.0):
    return Vector((HS_C.x + (HS_R.x+off)*math.cos(v)*math.sin(u), HS_C.y - (HS_R.y+off)*math.cos(v)*math.cos(u), HS_C.z + (HS_R.z+off)*math.sin(v)))
HEADC = lambda p: HS_C
sphere("Hair_Cap", (0, 0.1, 1.63), (0.478, 0.44, 0.458), M['hair'], G, seg=48, ring=24)
NB = 9
for i in range(NB):
    u = -0.98 + 1.96*i/(NB-1)
    ve = [0.05, 0.23, 0.28, 0.35, 0.28, 0.21, 0.18, 0.25, 0.08][i]
    path = [shell(u*0.55-0.35, 1.25, -0.02), shell(u*0.8-0.21, 0.95, 0.0), shell(u, 0.62, 0.006), shell(u*0.97, 0.4, 0.004), shell(u*0.95+0.08, ve, -0.012)]
    strand(f"Bang_{i}", path, 0.086, M['accent' if i in (1,4,7) else 'hair'], G, th=0.38, center=HEADC, samples=24)
for sx, tag in ((-1,'R'), (1,'L')):
    for k, (uu, zend, w) in enumerate(((1.2, 1.06, 0.07), (1.42, 1.12, 0.075))):
        u = sx*uu
        p3 = shell(u, -0.3, 0.025)
        path = [shell(u*0.85, 0.95, 0.0), shell(u, 0.45, 0.012), shell(u, 0.0, 0.02), p3,
                Vector((p3.x*1.02, p3.y - 0.02, 1.26)), Vector((p3.x*0.97, p3.y - 0.045, zend + 0.06)), Vector((p3.x*0.86, p3.y - 0.07, zend))]
        strand(f"SideLock_{tag}{k}", path, w, M['hair'], G, th=0.4, center=lambda p: Vector((0, 0.03, min(p.z, 1.585))), samples=22)
# hair shine ("angel ring") segments
for k, (ua, ub) in enumerate(((-1.25, -0.52), (-0.34, 0.34), (0.52, 1.25))):
    path = [shell(ua + (ub-ua)*j/4, 0.74 - 0.04*math.sin(math.pi*j/4), 0.034) for j in range(5)]
    strand(f"HairHi_{k}", path, 0.016, M['hairhi'], G, th=0.3, center=HEADC, samples=12, wfun=lambda t: 0.016*math.sin(math.pi*min(1, max(0.08, t))))
# back long hair (rides on HairBack joint)
sphere("Hair_Back", (0, 0.24, 1.2), (0.42, 0.17, 0.5), M['hair'], G, seg=32, ring=16)
NBK = 11
for i in range(NBK):
    u = 1.72 + (2*math.pi - 3.44)*i/(NBK-1)
    su, cu = math.sin(u), -math.cos(u)
    rad = lambda r, z, dy=0.0: Vector((r*su, 0.03 + r*cu*0.95 + dy, z))
    curl = 0.06 if i % 2 else 0.03
    path = [shell(u, 1.0, -0.01), shell(u, 0.45, 0.012), shell(u, -0.15, 0.03),
            rad(0.45, 1.3, 0.02), rad(0.47, 1.06, 0.04), rad(0.5, 0.86, 0.05), rad(0.53 + curl, 0.74, 0.04), rad(0.5 + curl, 0.68, 0.02)]
    strand(f"BackStrand_{i:02d}", path, 0.105, M['accent' if i%3==1 else 'hair'], G, th=0.42, center=lambda p: Vector((0, 0.06, p.z)), samples=24)
# ahoge (own joint, springy)
strand("Ahoge", [(0.0,0.02,2.02),(0.01,-0.03,2.13),(0.06,-0.09,2.19),(0.12,-0.09,2.15)], 0.03, M['hair'], G, th=0.45,
       center=lambda p: Vector((p.x, p.y + 0.3, p.z - 0.2)), samples=14)

HAIR_C, HAIR_R = Vector((0, 0.1, 1.63)), Vector((0.478, 0.44, 0.458))
def hair_surf(x, z, off=0.0):
    v = 1 - (x/HAIR_R.x)**2 - ((z-HAIR_C.z)/HAIR_R.z)**2
    y = HAIR_C.y - HAIR_R.y*math.sqrt(max(v, 0.0))
    n = Vector((x/HAIR_R.x**2, (y-HAIR_C.y)/HAIR_R.y**2, (z-HAIR_C.z)/HAIR_R.z**2)).normalized()
    return Vector((x, y, z)) + n*off, n
bow = empty("Bow", hair_surf(-0.32, 1.9, 0.06)[0], 0, G)
bow.rotation_euler = (math.radians(-15), math.radians(-25), math.radians(10))
for sx, tag in ((-1,'A'), (1,'B')):
    bl = sphere(f"Bow_Loop_{tag}", (sx*0.1, 0, 0), (0.1, 0.05, 0.075), M['bow'], bow, rot=Quaternion((0,1,0), sx*0.35), seg=32, ring=16)
    for v in bl.data.vertices:
        if v.co.x*sx < 0: v.co.z *= 0.6 + 0.4*(1 + v.co.x*sx)
    strand(f"Bow_Tail_{tag}", [(sx*0.02,0.0,-0.02),(sx*0.05,0.01,-0.09),(sx*0.08,0.02,-0.15)], 0.026, M['bow'], bow, th=0.3,
           center=lambda p: Vector((p.x, p.y+1, p.z)), wfun=lambda t: 0.026 - 0.006*t)
sphere("Bow_Knot", (0, -0.02, 0), (0.045, 0.04, 0.045), M['bowknot'], bow)
star("Bow_Gold", (0,-.062,0),.044,M['star'],parent=bow)
sphere("Bow_Gem",(0,-.078,0),(.018,.012,.018),M['cyan'],bow)
for i in range(7):
    pt = shell(.94+.042*i,.54-.055*i,.049)
    sphere(f"PearlClip_{i}",pt,(.014,)*3,M['pearl'],G,seg=12,ring=8)
p = shell(0.72, 0.6, 0.06); n = (p - HS_C).normalized()
star("HairStar", p, 0.085, M['star'], n, G, thick=0.03)

# ================= JOINTS (rig) =================
J = {}
def joint(name, pos, parent=None):
    pos = Vector(pos)
    if parent is None: o = empty("J_"+name, pos, 0, G)
    else:              o = empty("J_"+name, pos - JP[parent], 0, J[parent])
    J[name] = o; JP[name] = pos
joint('Hips', (0,0,0.80))
joint('Skirt', (0,0,0.86), 'Hips')
joint('Spine', (0,0,0.88), 'Hips')
joint('Head', (0,0,1.16), 'Spine')
joint('HairBack', (0,0.1,1.5), 'Head')
joint('Ahoge', (0,0.02,2.02), 'Head')
for tag in ('R','L'):
    sh, el, wr = JP['Shoulder_'+tag], JP['Elbow_'+tag], JP['Hand_'+tag]
    hip, knee, foot = JP['Leg_'+tag], JP['Knee_'+tag], JP['Foot_'+tag]
    joint('Shoulder_'+tag, sh, 'Spine'); joint('Elbow_'+tag, el, 'Shoulder_'+tag); joint('Hand_'+tag, wr, 'Elbow_'+tag)
    joint('Leg_'+tag, hip, 'Hips'); joint('Knee_'+tag, knee, 'Leg_'+tag); joint('Foot_'+tag, foot, 'Knee_'+tag)

ASSIGN = {
  'Hips': ['Waistband','Bloomers','WaistBow'],
  'Skirt': ['Skirt','Embroidery','Petticoat'],
  'Spine': ['Bodice','Collar','CollarTrim','ChestBow','Neck'],
  'Head': ['Head','Nose','Mouth_Open','Mouth_Smile','Blush_R','Blush_L','Hair_Cap','HairStar','Bow','Brows'] + list(expr.keys()) + [f'PearlClip_{i}' for i in range(7)]
          + [f'Bang_{i}' for i in range(NB)] + [f'SideLock_{t}{k}' for t in 'RL' for k in range(2)] + [f'HairHi_{k}' for k in range(3)],
  'HairBack': ['Hair_Back'] + [f'BackStrand_{i:02d}' for i in range(NBK)],
  'Ahoge': ['Ahoge'],
}
for tag in ('R','L'):
    ASSIGN['Shoulder_'+tag] = ['Sleeve_'+tag, 'SleeveCuff_'+tag, 'UpperArm_'+tag]
    ASSIGN['Elbow_'+tag] = ['Elbow_'+tag, 'ForeArm_'+tag]
    ASSIGN['Hand_'+tag] = ['Hand_'+tag, 'HandFingers_'+tag, 'HandThumb_'+tag] + (['Mic'] if tag == 'R' else [])
    ASSIGN['Leg_'+tag] = ['Thigh_'+tag]
    ASSIGN['Knee_'+tag] = ['KneeBall_'+tag, 'Shin_'+tag, 'Sock_'+tag, 'SockFrill_'+tag]
    ASSIGN['Foot_'+tag] = ['Shoe_'+tag, 'ShoeSole_'+tag, 'ShoeStrap_'+tag, 'ShoeBuckle_'+tag]
for jn, names in ASSIGN.items():
    for nm in names:
        reparent(bpy.data.objects[nm], J[jn])
left = [o.name for o in G.children if not o.name.startswith('J_')]
print("UNASSIGNED", left)

# ================= quick test render (rest pose) =================
for o in list(expr.values()):
    for c in o.children: c.hide_render = (o.name != 'Expr_Open')
bpy.data.objects['Mouth_Smile'].children[0].hide_render = True
world = bpy.data.worlds.new("World"); scene.world = world
try: world.use_nodes = True
except Exception: pass
world.node_tree.nodes.get("Background").inputs[0].default_value = (*srgb("#EEE6FB"), 1)
def light(name, loc, energy, size):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector((0,0,1)) - Vector(loc)).to_track_quat('-Z', 'Y')
light("Key", (-4,-6,7), 420, 5); light("Fill", (6,-4,3), 140, 6); light("Rim", (0,6,5), 320, 4)
cd = bpy.data.cameras.new("Cam"); cd.lens = 50
cam = bpy.data.objects.new("Cam", cd); bpy.context.collection.objects.link(cam); scene.camera = cam
cam.location = (0, -10.0, 3.0); cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (Vector((0,0,1.45)) - Vector(cam.location)).to_track_quat('-Z','Y')
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: scene.render.engine = eng; break
    except Exception: continue
try: scene.eevee.taa_render_samples = 16
except Exception: pass
scene.render.resolution_x, scene.render.resolution_y = 900, 700
try:
    scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Punchy'; scene.view_settings.exposure = 0.55
except Exception: pass
scene.render.filepath = os.path.join(TOOLS, "rig_rest_test.png")
if '--preview' in __import__('sys').argv: bpy.ops.render.render(write_still=True)
cam.location = (0.0, -6.2, 3.35); cam.rotation_quaternion = (Vector((0,0,2.45)) - Vector(cam.location)).to_track_quat('-Z','Y')
cd.lens = 85
scene.render.filepath = os.path.join(TOOLS, "rig_face_test.png")
if '--preview' in __import__('sys').argv: bpy.ops.render.render(write_still=True)
for o in scene.objects: o.hide_render = False
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TOOLS, "yangguagua_rig.blend"))

# ================= export =================
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
    if o.type in ('MESH', 'EMPTY'): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(ASSETS, "yangguagua_rig.glb"), export_format='GLB', use_selection=True, export_apply=True)
print("DONE")