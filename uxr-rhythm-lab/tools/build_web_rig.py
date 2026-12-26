
import bpy, bmesh, math, os
from mathutils import Vector, Quaternion, Matrix

PROJ = "/Users/philwang/WorkBuddy/2026-12-25-23-51-57/uxr-rhythm-lab"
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
    skin=mat("Skin", "#FFE1D2", 0.6), hair=mat("Hair", "#4B3163", 0.45),
    dress=mat("Dress", "#B9A0F2", 0.6), sleeve=mat("Sleeve", "#CBB8F7", 0.6),
    band=mat("Waistband", "#8C6CD9", 0.5), white=mat("White", "#FCFAFF", 0.6),
    shoe=mat("Shoes", "#9874E6", 0.35), bow=mat("Bow", "#F69BC9", 0.45),
    bowknot=mat("BowKnot", "#EE7DB6", 0.45), star=mat("Star", "#FFDF6E", 0.35),
    mic=mat("MicHead", "#3F3B70", 0.3, metal=0.4), micgrip=mat("MicGrip", "#9D8CE2", 0.4),
    mouth=mat("Mouth", "#B83C57", 0.5), tongue=mat("Tongue", "#F28B9C", 0.5),
    blush=mat("Blush", "#F7A3B3", 0.7), line=mat("EyeLine", "#3A2750", 0.5),
    eyehi=mat("EyeHi", "#FFFFFF", 0.3),
    stage_side=mat("StageSide", "#A98CEC", 0.5), stage_top=mat("StageTop", "#DCCFFB", 0.55),
    stage_inner=mat("StageInner", "#FDF1FB", 0.6), bulb=mat("Bulb", "#FFD15A", 0.3, emit=7.0),
    spk=mat("SpeakerBox", "#BBA8F3", 0.5), spk_front=mat("SpeakerFront", "#A58FEA", 0.5),
    cone_ring=mat("ConeRing", "#7B63CF", 0.45), cone=mat("Cone", "#CDBFF8", 0.5),
    tweet=mat("Tweeter", "#F5B4CF", 0.4),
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
    bm.normal_update(); bm.to_mesh(me); bm.free()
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
s = cylinder("Stage_Base", (0,0,STAGE_H/2), STAGE_R, STAGE_H, M['stage_side'], stage, verts=72); bevel(s, 0.05, 3)
cylinder("Stage_Top", (0,0,STAGE_H+0.006), STAGE_R-0.05, 0.02, M['stage_top'], stage, verts=72)
cylinder("Stage_Spot", (0,-0.25,STAGE_H+0.016), 1.45, 0.02, M['stage_inner'], stage, verts=64, scale=(1,0.82,1))
N_B = 36
for i in range(N_B):
    a = i/N_B*2*math.pi
    sphere(f"Stage_Bulb_{i:02d}", (STAGE_R*math.cos(a), STAGE_R*math.sin(a), STAGE_H*0.5), (0.05,0.05,0.05), M['bulb'], stage, seg=10, ring=6)

TOP = STAGE_H + 0.02
def speaker(name, x, rotz):
    root = empty(name, (x, 0.8, TOP), rotz); root.scale = (1.18, 1.18, 1.18)
    W, D, H = 0.62, 0.46, 1.0
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, H/2))
    box = bpy.context.active_object; box.scale = (W, D, H)
    finish(box, name+"_Box", M['spk'], root); bevel(box, 0.07, 3)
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
    return root
speaker("Speaker_L", -1.78, math.radians(-14))
speaker("Speaker_R",  1.78, math.radians(14))

# ================= GIRL (all coords in Girl-local space) =================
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
# ---- legs: hip -> knee -> foot (straight rest pose, hidden top inside skirt) ----
for sx, tag in ((-1, 'R'), (1, 'L')):
    x = 0.12*sx
    hip, knee, foot = Vector((x,0,0.62)), Vector((x,0,0.36)), Vector((x,0,0.10))
    JP['Leg_'+tag], JP['Knee_'+tag], JP['Foot_'+tag] = hip, knee, foot
    between(f"Thigh_{tag}", hip, knee, 0.057, M['skin'], G)
    sphere(f"KneeBall_{tag}", knee, (0.056,)*3, M['skin'], G)
    between(f"Shin_{tag}", knee, (x,0,0.24), 0.053, M['skin'], G)
    between(f"Sock_{tag}", (x,0,0.245), (x,0,0.09), 0.061, M['white'], G)
    torus(f"SockCuff_{tag}", (x,0,0.25), 0.061, 0.021, M['white'], G)
    sphere(f"Shoe_{tag}", (x, -0.05, 0.07), (0.105, 0.16, 0.075), M['shoe'], G)
sphere("Bloomers", (0,0,0.63), (0.205,0.175,0.13), M['white'], G)

# ---- skirt ----
bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=0.52, radius2=0.2, depth=0.4, location=(0,0,0.68))
sk = bpy.context.active_object
for v in sk.data.vertices:
    th = math.atan2(v.co.y, v.co.x); k = (0.2 - v.co.z)/0.4
    f = 1 + 0.06*k*math.cos(12*th)
    v.co.x *= f; v.co.y *= f
finish(sk, "Skirt", M['dress'], G, ang=60)
N_R = 22
for i in range(N_R):
    a = i/N_R*2*math.pi
    sphere(f"Ruffle_{i:02d}", (0.5*math.cos(a), 0.5*math.sin(a), 0.48), (0.085,0.085,0.055), M['white'], G, seg=14, ring=8)
torus("RuffleBand", (0,0,0.49), 0.5, 0.045, M['white'], G, scale=(1,1,0.8))
torus("Waistband", (0,0,0.875), 0.2, 0.035, M['band'], G)
bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.215, radius2=0.155, depth=0.26, location=(0,0,0.99))
finish(bpy.context.active_object, "Bodice", M['dress'], G, ang=60)
sphere("Chest", (0,0,1.09), (0.16,0.14,0.07), M['dress'], G)
for sx, tag in ((-1,'R'), (1,'L')):
    q = Vector((sx*0.35, -1, 0.9)).normalized().to_track_quat('-Y', 'Z')
    sphere(f"Collar_{tag}", (sx*0.065, -0.11, 1.1), (0.085, 0.03, 0.055), M['white'], G, rot=q)
star("ChestStar", (0, -0.2, 1.0), 0.06, M['star'], (0,-1,0.15), G)
between("Neck", (0,0,1.06), (0,0,1.22), 0.065, M['skin'], G)

# ---- arms: open A-pose rest, shoulder -> elbow -> wrist ----
ARM = math.radians(28)
for sx, tag in ((-1,'R'), (1,'L')):
    sh = Vector((sx*0.2, 0, 1.02)); d = Vector((sx*math.sin(ARM), 0, -math.cos(ARM)))
    el = sh + d*0.27; wr = el + d*0.25; hc = wr + d*0.045
    JP['Shoulder_'+tag], JP['Elbow_'+tag], JP['Hand_'+tag] = sh, el, wr
    sphere(f"Sleeve_{tag}", (sx*0.2,0,1.03), (0.105,0.1,0.095), M['sleeve'], G)
    between(f"UpperArm_{tag}", sh, el, 0.054, M['skin'], G)
    sphere(f"Elbow_{tag}", el, (0.055,)*3, M['skin'], G)
    between(f"ForeArm_{tag}", el, wr, 0.052, M['skin'], G)
    sphere(f"Hand_{tag}", hc, (0.066,0.062,0.07), M['skin'], G)
    if tag == 'R':
        mic = empty("Mic", hc, 0, G)   # mic points along -Y (= +Z in glTF), web aims it at the mouth
        between("MicGrip", (0,0.05,0), (0,-0.2,0), 0.026, M['micgrip'], mic, r2=0.036)
        sphere("MicHead", (0,-0.27,0), (0.076,)*3, M['mic'], mic)
        torus("MicRing", (0,-0.215,0), 0.048, 0.012, M['micgrip'], mic, rot=Vector((0,-1,0)).to_track_quat('Z','Y'))

# ---- head ----
sphere("Head", HC, (HA, HB, HCZ), M['skin'], G, seg=40, ring=20)

def eye_pts(cx, cz, shape, side):
    pts = []
    if shape == 'dizzy':
        k = 1 if side < 0 else -1
        raw = [(cx - k*0.045, cz+0.035), (cx + k*0.045, cz), (cx - k*0.045, cz-0.035)]
        for x, z in raw: pts.append(head_surf(x, z, 0.006)[0])
        return pts
    for i in range(11):
        t = -1 + 2*i/10
        x = cx + 0.072*t
        if shape == 'soft':  z = cz - 0.028*(1 - t*t)          # U  relaxed closed
        else:                z = cz - 0.022 + 0.034*(1 - t*t)  # ^  happy closed
        pts.append(head_surf(x, z, 0.005)[0])
    return pts

expr = {}
for name in ("Expr_Soft", "Expr_Happy", "Expr_Dizzy", "Expr_Open", "Expr_Star"):
    expr[name] = empty(name, (0,0,0), 0, G)
for sx, tag in ((-1,'R'), (1,'L')):
    cx, cz = 0.165*sx, 1.53
    tube(f"EyeSoft_{tag}", eye_pts(cx, cz, 'soft', sx), 0.011, M['line'], expr["Expr_Soft"])
    tube(f"EyeHappy_{tag}", eye_pts(cx, cz, 'happy', sx), 0.012, M['line'], expr["Expr_Happy"])
    tube(f"EyeDizzy_{tag}", eye_pts(cx, cz, 'dizzy', sx), 0.011, M['line'], expr["Expr_Dizzy"])
    on_head(f"EyeOpen_{tag}", cx, 1.535, (0.052, 0.02, 0.074), M['line'], 0.0, expr["Expr_Open"])
    on_head(f"EyeHi_{tag}", cx - 0.016, 1.565, (0.019, 0.008, 0.019), M['eyehi'], 0.016, expr["Expr_Open"])
    on_head(f"EyeHi2_{tag}", cx + 0.018, 1.51, (0.009, 0.005, 0.009), M['eyehi'], 0.016, expr["Expr_Open"])
    p, n = head_surf(cx, 1.535, 0.012)
    star(f"EyeStar_{tag}", p, 0.062, M['star'], n, expr["Expr_Star"], thick=0.012)

brows = empty("Brows", (0,0,0), 0, G)
for sx, tag in ((-1,'R'), (1,'L')):
    cx = 0.17*sx
    pts = [head_surf(cx + 0.055*t, 1.645 + 0.012*(1-t*t) - 0.01*t*sx, 0.006)[0] for t in [-1 + 2*i/6 for i in range(7)]]
    tube(f"Brow_{tag}", pts, 0.008, M['hair'], brows)

mo_p, _ = head_surf(0.0, 1.405, 0.0)
mouth_open = empty("Mouth_Open", mo_p, 0, G)
mo = on_head("MouthShape", 0.0, 1.405, (0.068, 0.02, 0.055), M['mouth'], -0.006)
tg = on_head("Tongue", 0.0, 1.38, (0.042, 0.014, 0.022), M['tongue'], 0.006)
reparent(mo, mouth_open); reparent(tg, mouth_open)
smile = empty("Mouth_Smile", (0,0,0), 0, G)
tube("SmileLine", [head_surf(0.055*t, 1.42 - 0.024*(1-t*t), 0.005)[0] for t in [-1 + 2*i/8 for i in range(9)]], 0.009, M['line'], smile)
on_head("Blush_R", -0.27, 1.44, (0.062, 0.012, 0.036), M['blush'], 0.0)
on_head("Blush_L", 0.27, 1.44, (0.062, 0.012, 0.036), M['blush'], 0.0)

# ---- hair ----
sphere("Hair_Cap", (0, 0.12, 1.62), (0.47, 0.43, 0.45), M['hair'], G, seg=40, ring=20)
for i, x in enumerate((-0.34, -0.24, -0.13, -0.04, 0.05, 0.15, 0.25, 0.35)):
    z = 1.76 - 0.08*abs(x)
    on_head(f"Bang_{i}", x, z, (0.085, 0.045, 0.16 - 0.1*abs(x)), M['hair'], -0.004)
sphere("Hair_Back", (0, 0.3, 1.12), (0.56, 0.2, 0.72), M['hair'], G, seg=32, ring=16)
for sx, tag in ((-1,'R'), (1,'L')):
    sphere(f"Hair_Side_{tag}", (sx*0.43, 0.08, 1.25), (0.15, 0.15, 0.46), M['hair'], G, rot=Quaternion((0,1,0), sx*-0.18))
    sphere(f"Hair_Tip_{tag}", (sx*0.56, 0.16, 0.72), (0.15, 0.13, 0.27), M['hair'], G, rot=Quaternion((0,1,0), sx*-0.35))
HAIR_C, HAIR_R = Vector((0, 0.12, 1.62)), Vector((0.47, 0.43, 0.45))
def hair_surf(x, z, off=0.0):
    v = 1 - (x/HAIR_R.x)**2 - ((z-HAIR_C.z)/HAIR_R.z)**2
    y = HAIR_C.y - HAIR_R.y*math.sqrt(max(v, 0.0))
    n = Vector((x/HAIR_R.x**2, (y-HAIR_C.y)/HAIR_R.y**2, (z-HAIR_C.z)/HAIR_R.z**2)).normalized()
    return Vector((x, y, z)) + n*off, n
bow = empty("Bow", hair_surf(-0.3, 1.9, 0.045)[0], 0, G)
bow.rotation_euler = (math.radians(-15), math.radians(-25), math.radians(10))
for sx, tag in ((-1,'A'), (1,'B')):
    sphere(f"Bow_Loop_{tag}", (sx*0.1, 0, 0), (0.1, 0.05, 0.075), M['bow'], bow, rot=Quaternion((0,1,0), sx*0.35))
sphere("Bow_Knot", (0, -0.02, 0), (0.05, 0.045, 0.05), M['bowknot'], bow)
p, n = hair_surf(0.32, 1.82, 0.025)
star("HairStar", p, 0.08, M['star'], n, G)

# ================= JOINTS (rig) =================
J = {}
def joint(name, pos, parent=None):
    pos = Vector(pos)
    if parent is None: o = empty("J_"+name, pos, 0, G)
    else:              o = empty("J_"+name, pos - JP[parent], 0, J[parent])
    J[name] = o; JP[name] = pos
joint('Hips', (0,0,0.80))
joint('Spine', (0,0,0.88), 'Hips')
joint('Head', (0,0,1.16), 'Spine')
joint('HairBack', (0,0.1,1.5), 'Head')
for tag in ('R','L'):
    sh, el, wr = JP['Shoulder_'+tag], JP['Elbow_'+tag], JP['Hand_'+tag]
    hip, knee, foot = JP['Leg_'+tag], JP['Knee_'+tag], JP['Foot_'+tag]
    joint('Shoulder_'+tag, sh, 'Spine'); joint('Elbow_'+tag, el, 'Shoulder_'+tag); joint('Hand_'+tag, wr, 'Elbow_'+tag)
    joint('Leg_'+tag, hip, 'Hips'); joint('Knee_'+tag, knee, 'Leg_'+tag); joint('Foot_'+tag, foot, 'Knee_'+tag)

ASSIGN = {
  'Hips': ['Skirt','RuffleBand','Waistband','Bloomers'] + [f'Ruffle_{i:02d}' for i in range(N_R)],
  'Spine': ['Bodice','Chest','Collar_R','Collar_L','ChestStar','Neck'],
  'Head': ['Head','Mouth_Open','Mouth_Smile','Blush_R','Blush_L','Hair_Cap','HairStar','Bow','Brows'] + list(expr.keys()) + [f'Bang_{i}' for i in range(8)],
  'HairBack': ['Hair_Back','Hair_Side_R','Hair_Side_L','Hair_Tip_R','Hair_Tip_L'],
}
for tag in ('R','L'):
    ASSIGN['Shoulder_'+tag] = ['Sleeve_'+tag, 'UpperArm_'+tag]
    ASSIGN['Elbow_'+tag] = ['Elbow_'+tag, 'ForeArm_'+tag]
    ASSIGN['Hand_'+tag] = ['Hand_'+tag] + (['Mic'] if tag == 'R' else [])
    ASSIGN['Leg_'+tag] = ['Thigh_'+tag]
    ASSIGN['Knee_'+tag] = ['KneeBall_'+tag, 'Shin_'+tag, 'Sock_'+tag, 'SockCuff_'+tag]
    ASSIGN['Foot_'+tag] = ['Shoe_'+tag]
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
bpy.ops.render.render(write_still=True)
for o in scene.objects: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TOOLS, "yangguagua_rig.blend"))

# ================= export =================
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
    if o.type in ('MESH', 'EMPTY'): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(ASSETS, "yangguagua_rig.glb"), export_format='GLB', use_selection=True, export_apply=True)
print("DONE")
