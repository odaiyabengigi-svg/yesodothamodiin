"""
"נתונים → מידע → ידע → תבונה" — זירת ארבע הרמות, נבנית ומרונדרת ב-Blender
(מצב רקע, Cycles על ה-GPU).

    node tools/dikw-stage/build.mjs              # כל הרינדורים, לאתר
    node tools/dikw-stage/build.mjs --preview    # רזולוציה נמוכה, לבדיקה

ארבע במות בשורה אחת, מימין לשמאל (כיוון הקריאה): נתונים, מידע, ידע, תבונה.
  נתונים — מסמכים, תצלומים, טבלה ואות מפוזרים באוויר, וחלקיקי זהב סביבם.
  מידע   — אותם פריטים במסגרות: לוח מפה עם סמן, עמודות, טבעת ורשימה, ושורות
           מסודרות של אותם חלקיקים.
  ידע    — שלוש שכבות מפה זו מעל זו, רשת צמתים וקשרים, וחוטי אור שמחברים
           בין השכבות אל אזור מודגש.
  תבונה  — כיפת זכוכית ובה תמונת שטח, מוקד וטבעות סביבו, שלוש קשתות של
           כיווני המשך, ולוח מגמה עם תחזית.

אין בסצנה טקסט, תוויות או ממשק — כל אלה ב-HTML (DikwStage.jsx).

התוצרים (src/features/intelligence-cycle/assets/dikw):
  stage-1..4.webp        — הזירה כולה, במה אחת מוארת בכל פעם (2400×1090)
  stage-1..4-1400.webp   — אותו רינדור ברוחב 1400
  close-1..4.webp        — מבט קרוב על הבמה הפעילה, לטלפון (1000×800)
  layout.json            — מיקומי הבמות בתמונה (אחוזים), לתוויות ולמצלמה
"""

import bpy
import bmesh
import json
import math
import os
import sys

import numpy as np
from mathutils import Vector, noise
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True  # בלי __pycache__ בתיקיית הכלי
sys.path.insert(0, HERE)
import textures as TX  # noqa: E402

PROJECT = os.path.abspath(os.path.join(HERE, "..", ".."))
TERRAIN = os.path.join(PROJECT, "src", "features", "intelligence-cycle", "assets", "terrain-base.webp")
ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
PREVIEW = "--preview" in ARGS


def arg(name, default=None):
    for a in ARGS:
        if a.startswith(f"--{name}="):
            return a.split("=", 1)[1]
    return default


OUT = arg("out", os.path.join(PROJECT, "src", "features", "intelligence-cycle", "assets", "dikw"))
ONLY = arg("only")  # desktop | close
STATES = [int(s) for s in arg("states", "1,2,3,4").split(",")]
os.makedirs(OUT, exist_ok=True)

STAGE_W, STAGE_H = (960, 457) if PREVIEW else (2400, 1143)
CLOSE_W, CLOSE_H = (500, 400) if PREVIEW else (1000, 800)
SAMPLES = int(arg("samples", 40 if PREVIEW else 160))

# ארבע הבמות: נתונים מימין (‎+X), תבונה משמאל
SPACING = 3.05
PX = [SPACING * 1.5, SPACING * 0.5, -SPACING * 0.5, -SPACING * 1.5]
PLAT_W, PLAT_D, PLAT_H = 2.4, 2.1, 0.28
TOP = PLAT_H + 0.12  # פני הבמה (מעל הבסיס)

# ============================================================
# ניקוי וצבעים
# ============================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def lin(c):
    """sRGB → ליניארי"""
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c[:3]) + (1.0,)


GOLD = lin((1.0, 0.72, 0.3))
GOLD_HOT = lin((1.0, 0.8, 0.45))
CYAN = lin((0.42, 0.86, 0.97))
STEEL = lin((0.5, 0.66, 0.8))
NAVY = lin((0.02, 0.06, 0.1))

# מצב התאורה: כל רשומה — (במה, פונקציה(מוארת?))
STATE = []


def on_state(k, fn):
    STATE.append((k, fn))


def set_state(active):
    for k, fn in STATE:
        fn(k == active)


# ============================================================
# טקסטורות
# ============================================================
def load_terrain():
    img = bpy.data.images.load(TERRAIN)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    arr = px.reshape(h, w, 4)[::-1]

    def crop(x0, y0, x1, y1):
        return arr[y0:y1, x0:x1].copy()

    return {
        "city": crop(1215, 322, 1677, 688),
        "fields": crop(795, 484, 1236, 838),
        "mountains": crop(258, 269, 752, 699),
        "coast": crop(1180, 720, 1760, 1236),
    }


def to_image(name, canvas):
    im = bpy.data.images.new(name, canvas.w, canvas.h, alpha=True)
    im.colorspace_settings.name = "sRGB"
    im.alpha_mode = "STRAIGHT"
    im.pixels.foreach_set(np.ascontiguousarray(canvas.a[::-1]).ravel())
    im.pack()
    return im


print("textures…")
TEX = {k: to_image(k, c) for k, c in TX.make_all(load_terrain()).items()}

# ============================================================
# חומרים
# ============================================================
def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out


def mat_emit(name, color, lit, dim=None, k=None, dim_color=None):
    m, nt, out = new_mat(name)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = color
    em.inputs["Strength"].default_value = lit
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    if k is not None:

        def fn(on, em=em):
            em.inputs["Strength"].default_value = lit if on else dim
            em.inputs["Color"].default_value = color if on or dim_color is None else dim_color

        on_state(k, fn)
    return m


def mat_holo(name, image, lit, dim, k, opacity=1.0, lit_tint=None):
    """לוח הולוגרפי: התמונה כאור, השקיפות לפי ערוץ האלפא"""
    m, nt, out = new_mat(name)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Smart"
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = lit
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = opacity
    nt.links.new(tex.outputs["Alpha"], mul.inputs[0])
    nt.links.new(mul.outputs[0], mix.inputs["Fac"])
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])

    def fn(on, em=em):
        em.inputs["Strength"].default_value = lit if on else dim

    on_state(k, fn)
    m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
    return m


def mat_paper(name, image, k):
    m, nt, out = new_mat(name)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Smart"
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.5
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])

    def fn(on, b=bsdf):
        b.inputs["Emission Strength"].default_value = 0.9 if on else 0.04

    on_state(k, fn)
    return m


def mat_metal(name, color, rough=0.3, metallic=0.85):
    m, nt, out = new_mat(name)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    return m


def mat_deck(name, k):
    """פני הבמה: זכוכית כהה מבריקה, ועליה רשת דקה שזוהרת בטורקיז"""
    m, nt, out = new_mat(name)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = TEX["deck"]
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = lin((0.025, 0.05, 0.08))
    bsdf.inputs["Metallic"].default_value = 0.6
    bsdf.inputs["Roughness"].default_value = 0.16
    bsdf.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])

    def fn(on, b=bsdf):
        b.inputs["Emission Strength"].default_value = 1.6 if on else 0.6

    on_state(k, fn)
    return m


def mat_glass(name, tint, k=None, rim=CYAN):
    """זכוכית דקה: שבירה מזערית, השתקפות, ושפה זוהרת לפי זווית המבט"""
    m, nt, out = new_mat(name)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = tint
    bsdf.inputs["Transmission Weight"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = 0.03
    bsdf.inputs["IOR"].default_value = 1.05
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.55
    ramp.color_ramp.elements[1].position = 1.0
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = rim
    mulc = nt.nodes.new("ShaderNodeMath")
    mulc.operation = "MULTIPLY"
    mulc.inputs[1].default_value = 2.0
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(lw.outputs["Facing"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mulc.inputs[0])
    nt.links.new(mulc.outputs[0], em.inputs["Strength"])
    nt.links.new(bsdf.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs["Surface"])
    if k is not None:

        def fn(on, mc=mulc):
            mc.inputs[1].default_value = 2.2 if on else 0.6

        on_state(k, fn)
    return m


def mat_terrain_disc(name, k):
    m, nt, out = new_mat(name)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = TEX["dome_disc"]
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.7
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])

    def fn(on, b=bsdf):
        b.inputs["Emission Strength"].default_value = 1.5 if on else 0.35

    on_state(k, fn)
    return m


# ============================================================
# גאומטריה
# ============================================================
def link(ob, parent=None):
    scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def mesh_obj(name, bm, mats, parent=None, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for mt in mats:
        me.materials.append(mt)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return link(bpy.data.objects.new(name, me), parent)


def empty(name, loc, rot=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.location = loc
    ob.rotation_euler = [math.radians(a) for a in rot]
    return link(ob, parent)


def rrect_pts(w, d, r, seg=12):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def slab(name, w, d, h, r, z0, mat_top, mat_side, parent=None, bevel=0.025):
    bm = bmesh.new()
    pts = rrect_pts(w, d, r)
    bot = [bm.verts.new((x, y, z0)) for x, y in pts]
    top = [bm.verts.new((x, y, z0 + h)) for x, y in pts]
    ft = bm.faces.new(top)
    ft.material_index = 0
    fb = bm.faces.new(list(reversed(bot)))
    fb.material_index = 1
    sides = []
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((bot[i], bot[j], top[j], top[i]))
        f.material_index = 1
        sides.append(f)
    uv = bm.loops.layers.uv.new()
    for loop in ft.loops:
        x, y = loop.vert.co.x, loop.vert.co.y
        loop[uv].uv = (x / w + 0.5, y / d + 0.5)
    for f in sides:
        f.smooth = True
    ob = mesh_obj(name, bm, [mat_top, mat_side], parent)
    mod = ob.modifiers.new("bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 3
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(50)
    return ob


def tube(name, pts, radius, mat, parent=None, cyclic=False, bezier=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    if bezier:
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(len(pts) - 1)
        for bp, p in zip(sp.bezier_points, pts):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = "AUTO"
        sp.resolution_u = 24
    else:
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for pt, (x, y, z) in zip(sp.points, pts):
            pt.co = (x, y, z, 1)
    sp.use_cyclic_u = cyclic
    cu.materials.append(mat)
    return link(bpy.data.objects.new(name, cu), parent)


def ring(name, radius, z, r_tube, mat, parent=None, seg=96):
    pts = [(radius * math.cos(2 * math.pi * i / seg), radius * math.sin(2 * math.pi * i / seg), z) for i in range(seg)]
    return tube(name, pts, r_tube, mat, parent, cyclic=True)


def plane(name, w, h, mat, loc, rot, parent=None):
    """מלבן בגודל w×h במישור XY המקומי; UV מלא"""
    bm = bmesh.new()
    vs = [bm.verts.new((sx * w / 2, sy * h / 2, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for loop, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = c
    ob = mesh_obj(name, bm, [mat], parent)
    ob.location = loc
    ob.rotation_euler = [math.radians(a) for a in rot]
    return ob


def card(name, w, h, t, front, edge, loc, rot, parent=None):
    """כרטיס דק: הפנים — הטקסטורה, השוליים — חומר הקצה"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= h
        v.co.z *= t
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        if f.normal.z > 0.9:
            f.material_index = 0
            for loop in f.loops:
                loop[uv].uv = (loop.vert.co.x / w + 0.5, loop.vert.co.y / h + 0.5)
        else:
            f.material_index = 1
    ob = mesh_obj(name, bm, [front, edge], parent)
    ob.location = loc
    ob.rotation_euler = [math.radians(a) for a in rot]
    return ob


def sphere(name, r, mat, loc, parent=None, seg=48):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    ob = mesh_obj(name, bm, [mat], parent, smooth=True)
    ob.location = loc
    return ob


def cylinder(name, r, h, mat, loc, parent=None, seg=64, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    for f in bm.faces:
        f.smooth = len(f.verts) == 4
    ob = mesh_obj(name, bm, [mat], parent)
    ob.location = loc
    return ob


def beam(name, h, r, mat, loc, parent=None):
    return cylinder(name, r, h, mat, (loc[0], loc[1], loc[2] + h / 2), parent, seg=16)


# ============================================================
# הבמה — בסיס, משטח, שפת אור, והילה על הקרקע
# ============================================================
M_SIDE = mat_metal("plinth", lin((0.05, 0.08, 0.12)), rough=0.28)
M_BASE = mat_metal("base", lin((0.03, 0.05, 0.08)), rough=0.4)


def platform(k):
    root = empty(f"Platform_{k + 1}", (PX[k], 0, 0))
    slab(f"Base_{k}", PLAT_W + 0.34, PLAT_D + 0.3, 0.12, 0.42, 0.0, M_BASE, M_BASE, root)
    slab(f"Deck_{k}", PLAT_W, PLAT_D, PLAT_H, 0.32, 0.12, mat_deck(f"deck_{k}", k), M_SIDE, root)
    rim = mat_emit(f"rim_{k}", GOLD_HOT, 26, 0.9, k, dim_color=STEEL)
    side = mat_emit(f"side_{k}", GOLD, 12, 0.45, k, dim_color=STEEL)
    inset = 0.07
    tube(f"Rim_{k}", [(x, y, TOP + 0.004) for x, y in rrect_pts(PLAT_W - inset * 2, PLAT_D - inset * 2, 0.26)], 0.011, rim, root, cyclic=True)
    tube(f"Side_{k}", [(x, y, 0.19) for x, y in rrect_pts(PLAT_W + 0.012, PLAT_D + 0.012, 0.325)], 0.008, side, root, cyclic=True)
    tube(f"Foot_{k}", [(x, y, 0.06) for x, y in rrect_pts(PLAT_W + 0.36, PLAT_D + 0.32, 0.43)], 0.006, side, root, cyclic=True)

    # הילה על הקרקע: זהב לבמה הפעילה, כחול חלש לשאר
    m, nt, out = new_mat(f"halo_{k}")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.36, 0.42, 1)
    em = nt.nodes.new("ShaderNodeEmission")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 2.2
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], pw.inputs[0])
    nt.links.new(pw.outputs[0], mix.inputs["Fac"])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])

    def fn(on, em=em):
        em.inputs["Color"].default_value = GOLD if on else lin((0.25, 0.55, 0.8))
        em.inputs["Strength"].default_value = 2.4 if on else 0.35

    on_state(k, fn)
    plane(f"Halo_{k}", 5.6, 4.8, m, (0, 0, 0.004), (0, 0, 0), root)

    # אור זהב מעל הבמה הפעילה
    L = bpy.data.lights.new(f"KeyGold_{k}", "AREA")
    L.shape = "DISK"
    L.size = 2.4
    L.color = (1.0, 0.72, 0.38)
    lo = link(bpy.data.objects.new(f"KeyGold_{k}", L), root)
    lo.location = (0, -1.2, 4.2)
    lo.rotation_euler = (math.radians(18), 0, 0)

    def fl(on, L=L):
        L.energy = 170 if on else 0

    on_state(k, fl)
    return root


# ============================================================
# 1 — נתונים: חומר גלם מפוזר
# ============================================================
def stage_data(root, k):
    edge = mat_metal(f"cardEdge_{k}", lin((0.75, 0.78, 0.8)), rough=0.4, metallic=0.2)
    dark_edge = mat_metal(f"cardEdgeDark_{k}", lin((0.08, 0.14, 0.2)), rough=0.3)
    z = 0.0
    items = [
        ("doc_a", "paper", 0.5, 0.66, (-0.52, 0.28, z + 1.25), (78, -6, -15)),
        ("photo_a", "holo", 0.72, 0.53, (0.42, 0.42, z + 1.55), (74, 9, 15)),
        ("table", "holo", 0.66, 0.47, (0.72, -0.34, z + 0.78), (62, -12, 23)),
        ("signal", "holo", 0.62, 0.4, (-0.74, -0.38, z + 0.7), (66, 13, -21)),
        ("photo_b", "holo", 0.56, 0.41, (-0.08, 0.6, z + 2.08), (80, 5, -7)),
        ("doc_b", "paper", 0.42, 0.55, (0.95, 0.4, z + 2.02), (76, 14, 19)),
        ("map_scrap", "holo", 0.5, 0.37, (-1.0, 0.25, z + 1.9), (74, -15, 12)),
    ]
    for name, kind, w, h, loc, rot in items:
        if kind == "paper":
            front = mat_paper(f"{name}_{k}", TEX[name], k)
            card(f"Card_{name}", w, h, 0.008, front, edge, loc, rot, root)
        else:
            front = mat_holo(f"{name}_{k}", TEX[name], 1.7, 0.26, k)
            card(f"Card_{name}", w, h, 0.012, front, dark_edge, loc, rot, root)

    # חלקיקי זהב — ריבועים קטנים, מפוזרים באקראי
    gold = mat_emit(f"bits_{k}", GOLD_HOT, 14, 1.6, k)
    cyan = mat_emit(f"bitsC_{k}", CYAN, 8, 1.0, k)
    rng = np.random.default_rng(11)
    for i in range(52):
        while True:
            p = rng.uniform((-1.25, -0.95, 0.35), (1.25, 0.95, 2.45))
            if (p[0] / 1.3) ** 2 + (p[1] / 1.0) ** 2 + ((p[2] - 1.4) / 1.15) ** 2 < 1:
                break
        s = rng.uniform(0.035, 0.085)
        card(f"Bit_{i}", s, s, 0.006, gold if i % 4 else cyan, gold if i % 4 else cyan, (p[0], p[1], z + p[2] - 0.2), tuple(rng.uniform(0, 360, 3)), root)


# ============================================================
# 2 — מידע: אותם פריטים במסגרות ובהקשר
# ============================================================
def stage_info(root, k):
    z = 0.0
    panels = [
        ("dash_main", 1.62, 1.0, (0, 0.42, z + 1.42), (84, 0, 0)),
        ("dash_bars", 0.78, 0.61, (-1.18, 0.05, z + 1.68), (84, 0, 26)),
        ("dash_list", 0.6, 0.77, (1.2, 0.05, z + 1.48), (84, 0, -26)),
        ("dash_donut", 0.78, 0.61, (-1.12, -0.05, z + 0.9), (84, 0, 26)),
    ]
    frame_m = mat_emit(f"frame_{k}", CYAN, 6, 0.8, k)
    for name, w, h, loc, rot in panels:
        mat = mat_holo(f"{name}_{k}", TEX[name], 1.9, 0.26, k)
        p = plane(f"Panel_{name}", w, h, mat, loc, rot, root)
        # עומק: לוח זכוכית דק מאחורי כל לוח
        g = plane(f"PanelBack_{name}", w * 1.04, h * 1.06, mat_glass(f"pglass_{name}", lin((0.6, 0.85, 0.95)), k), (0, 0, -0.03), (0, 0, 0), p)
        g.rotation_euler = (0, 0, 0)
    # עמוד התמיכה של הלוח המרכזי
    beam("InfoStem", 0.92, 0.03, M_SIDE, (0, 0.5, z), root)
    tube("InfoStemGlow", [(0, 0.44, z + 0.02), (0, 0.44, z + 0.9)], 0.006, frame_m, root)

    # שורות מסודרות של אותם חלקיקים — מה שהיה מפוזר, עכשיו בסדר
    gold = mat_emit(f"tiles_{k}", GOLD_HOT, 9, 1.2, k)
    cyan = mat_emit(f"tilesC_{k}", CYAN, 6, 0.8, k)
    for row in range(3):
        for col in range(9):
            x = -0.36 + col * 0.11 + 0.5
            y = -0.78 + row * 0.13
            mat = gold if (col + row) % 3 == 0 else cyan
            card(f"Tile_{row}_{col}", 0.075, 0.075, 0.01, mat, mat, (x, y, z + 0.08 + row * 0.0), (0, 0, 0), root)
    # קונסולה קדמית
    con = card("Console", 0.98, 0.42, 0.05, mat_holo(f"console_{k}", TEX["dash_list"], 0.9, 0.25, k), M_SIDE, (0.62, -0.66, z + 0.32), (38, 0, 0), root)


# ============================================================
# 3 — ידע: שכבות, צמתים וקשרים
# ============================================================
def stage_knowledge(root, k):
    z = 0.0
    W, H = 1.86, 1.45
    tilt = 16
    layers = []
    for i, (name, dz, op, rotz) in enumerate((("layer_base", 0.55, 1.0, -2), ("layer_mid", 1.12, 1.0, 3), ("layer_top", 1.69, 1.0, -1))):
        e = empty(f"Layer_{i}", (0.0, 0.08, z + dz), (tilt, 0, rotz), root)
        plane(f"LayerImg_{i}", W, H, mat_holo(f"{name}_{k}", TEX[name], 1.6 if i != 1 else 2.0, 0.26, k, opacity=op), (0, 0, 0), (0, 0, 0), e)
        g = slab(f"LayerGlass_{i}", W + 0.04, H + 0.04, 0.018, 0.03, -0.02, mat_glass(f"lglass_{i}_{k}", lin((0.6, 0.85, 0.95)), k), mat_glass(f"lglassS_{i}_{k}", lin((0.6, 0.85, 0.95)), k), e, bevel=0.005)
        layers.append(e)

    # רשת הצמתים — על השכבה העליונה
    top = layers[2]
    node_m = mat_emit(f"nodes_{k}", GOLD_HOT, 22, 2.0, k)
    link_m = mat_emit(f"links_{k}", GOLD, 7, 0.9, k)
    linkc_m = mat_emit(f"linksC_{k}", CYAN, 6, 0.7, k)
    nodes = [(-0.62, 0.38), (-0.18, 0.5), (0.34, 0.42), (0.7, 0.1), (0.28, -0.05), (-0.3, -0.02), (-0.66, -0.36), (0.05, -0.42), (0.6, -0.4)]
    edges = [(0, 1), (1, 2), (2, 3), (2, 4), (1, 5), (4, 5), (5, 6), (5, 7), (4, 7), (7, 8), (3, 8), (0, 5), (4, 3)]
    for i, (x, y) in enumerate(nodes):
        sphere(f"Node_{i}", 0.05 if i in (4, 5) else 0.034, node_m, (x, y, 0.035), top, seg=24)
    for a, b in edges:
        (x0, y0), (x1, y1) = nodes[a], nodes[b]
        tube(f"Link_{a}_{b}", [(x0, y0, 0.035), (x1, y1, 0.035)], 0.0065, link_m if (a + b) % 2 == 0 else linkc_m, top)
    # חוטי אור בין השכבות — מן הצמתים המרכזיים אל האזור המודגש שבשכבת האמצע
    thread = mat_emit(f"threads_{k}", GOLD_HOT, 10, 0.9, k)
    for i in (4, 5, 2):
        x, y = nodes[i]
        tube(f"Thread_{i}", [(x, y, 0.03), (x * 0.4, y * 0.4 - 0.05, -0.58), (0.0, 0.02, -1.14)], 0.005, thread, top, bezier=True)
    sphere("HotSpot", 0.06, node_m, (0.0, 0.02, 0.03), layers[1], seg=24)

    L = bpy.data.lights.new("KnowledgeSpot", "POINT")
    L.shadow_soft_size = 0.04
    L.color = (1.0, 0.7, 0.35)
    lo = link(bpy.data.objects.new("KnowledgeSpot", L), layers[1])
    lo.location = (0, 0, 0.2)

    def fl(on, L=L):
        L.energy = 40 if on else 4

    on_state(k, fl)


# ============================================================
# 4 — תבונה: תמונת מצב, מוקד, הערכה ותחזית
# ============================================================
def stage_wisdom(root, k):
    z = 0.0
    R = 1.0
    cz = z + 0.06 + R * 0.92
    # בסיס הכיפה
    cylinder("DomeBase", 0.86, 0.1, M_SIDE, (0, 0, z + 0.05), root)
    ring_m = mat_emit(f"domeRing_{k}", GOLD_HOT, 20, 1.4, k, dim_color=STEEL)
    ring("DomeRing", 0.87, z + 0.1, 0.012, ring_m, root)
    ring("DomeRing2", 0.8, z + 0.02, 0.006, ring_m, root)
    # הכיפה
    glass = mat_glass(f"dome_{k}", lin((0.75, 0.92, 1.0)), k, rim=lin((0.55, 0.85, 1.0)))
    sphere("Dome", R, glass, (0, 0, cz), root, seg=96)

    # פני השטח בתוך הכיפה — דיסקה עם תבליט קל
    disc_z = cz - 0.32
    rd = 0.88
    bm = bmesh.new()
    rings_n, seg = 40, 120
    uv = bm.loops.layers.uv.new()
    grid = []
    for i in range(rings_n + 1):
        rr = rd * i / rings_n
        row = []
        for j in range(seg if i else 1):
            a = 2 * math.pi * j / seg
            x, y = rr * math.cos(a), rr * math.sin(a)
            fall = max(0.0, 1 - (rr / rd) ** 2)
            hgt = noise.fractal(Vector((x * 2.2 + 3, y * 2.2, 0)), 1.0, 2.0, 5) * 0.09 * fall
            row.append(bm.verts.new((x, y, hgt)))
        grid.append(row)
    for i in range(rings_n):
        a_row, b_row = grid[i], grid[i + 1]
        for j in range(seg):
            j2 = (j + 1) % seg
            vs = (a_row[0], b_row[j], b_row[j2]) if i == 0 else (a_row[j], b_row[j], b_row[j2], a_row[j2])
            f = bm.faces.new(vs)
            f.smooth = True
            for loop in f.loops:
                loop[uv].uv = (loop.vert.co.x / (2 * rd) + 0.5, loop.vert.co.y / (2 * rd) + 0.5)
    disc = mesh_obj("Terrain", bm, [mat_terrain_disc(f"terrain_{k}", k)], root)
    disc.location = (0, 0, disc_z)

    # המוקד — נקודת אור, קרן, וטבעות סביבה
    hot = mat_emit(f"focus_{k}", GOLD_HOT, 40, 3, k)
    fx, fy = 0.1, 0.07
    sphere("Focus", 0.045, hot, (fx, fy, disc_z + 0.07), root, seg=24)
    beam_m = mat_emit(f"beam_{k}", GOLD_HOT, 9, 0.8, k)
    beam("FocusBeam", 0.38, 0.006, beam_m, (fx, fy, disc_z + 0.07), root)
    rr_m = mat_emit(f"radar_{k}", GOLD, 9, 1.0, k)
    for i, rr in enumerate((0.16, 0.28, 0.42)):
        ring(f"Radar_{i}", rr, 0.0, 0.0045, rr_m, empty(f"RadarRoot_{i}", (fx, fy, disc_z + 0.07 + i * 0.012), parent=root))

    # שלוש קשתות — כיווני המשך אפשריים (תרחישים), אחת מודגשת
    arc_main = mat_emit(f"arcMain_{k}", GOLD_HOT, 16, 1.4, k)
    arc_alt = mat_emit(f"arcAlt_{k}", CYAN, 8, 0.8, k)
    end_m = mat_emit(f"arcEnd_{k}", GOLD_HOT, 26, 2.0, k)
    endc_m = mat_emit(f"arcEndC_{k}", CYAN, 14, 1.2, k)
    o = (fx, fy, disc_z + 0.1)
    arcs = [((0.7, -0.38, disc_z + 0.08), arc_main, end_m), ((-0.66, -0.3, disc_z + 0.07), arc_alt, endc_m), ((-0.2, 0.72, disc_z + 0.06), arc_alt, endc_m)]
    for i, (end, m, em) in enumerate(arcs):
        mid = ((o[0] + end[0]) * 0.5, (o[1] + end[1]) * 0.5, max(o[2], end[2]) + 0.2)
        tube(f"Arc_{i}", [o, mid, end], 0.0075 if i == 0 else 0.005, m, root, bezier=True)
        sphere(f"ArcEnd_{i}", 0.04 if i == 0 else 0.028, em, end, root, seg=20)

    # הערכה: לוח מגמה מעל הכיפה, ותג מכ"ם לצדה
    trend = mat_holo(f"trend_{k}", TEX["trend"], 2.0, 0.28, k)
    plane("Trend", 1.2, 0.78, trend, (0.6, 0.2, z + 2.12), (80, 0, -16), root)
    badge = mat_holo(f"badge_{k}", TEX["badge"], 1.4, 0.32, k)
    plane("Badge", 0.42, 0.42, badge, (-0.98, -0.12, z + 1.62), (82, 0, 24), root)


# ============================================================
# קרקע: מישור כהה ומבריק במרכז, ורכסים עם עורקי זהב סביב
# ============================================================
def ground():
    nx, ny = 340, 240
    X = np.linspace(-38, 38, nx)
    Y = np.linspace(-16, 40, ny)
    verts = []
    for y in Y:
        for x in X:
            dx = max(abs(x) - 9.5, 0) / 8.0
            dyb = max(y - 6.0, 0) / 12.0
            dyf = max(-y - 4.0, 0) / 4.0
            m = min(1.0, math.sqrt(dx * dx + dyb * dyb + dyf * dyf))
            m = m * m * (3 - 2 * m)
            amp = 0.7 + 2.4 * min(1.0, max(0.0, (y - 6) / 26))
            h = noise.ridged_multi_fractal(Vector((x * 0.11, y * 0.11, 0.5)), 1.0, 2.0, 6, 1.0, 2.0, noise_basis="PERLIN_ORIGINAL")
            verts.append((x, y, max(0.0, h - 0.35) * amp * m - 0.002))
    faces = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i
            faces.append((a, a + 1, a + nx + 1, a + nx))
    me = bpy.data.meshes.new("Ground")
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    ob = link(bpy.data.objects.new("Ground", me))

    m, nt, out = new_mat("ground")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = lin((0.014, 0.034, 0.055))
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    # מבריק במישור, מחוספס ברכסים
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.inputs["From Min"].default_value = 0.0
    rough.inputs["From Max"].default_value = 0.4
    rough.inputs["To Min"].default_value = 0.34
    rough.inputs["To Max"].default_value = 0.8
    nt.links.new(sep.outputs["Z"], rough.inputs["Value"])
    nt.links.new(rough.outputs[0], bsdf.inputs["Roughness"])

    # עורקי זהב: קווי שווה-ערך של רעש — קווים מתפתלים כמו נהרות או קווי
    # גובה — בכתמים, רק על המדרונות, ונמוגים במרחק
    tc = nt.nodes.new("ShaderNodeTexCoord")

    def node(kind, **inputs):
        n = nt.nodes.new(kind)
        for key, v in inputs.items():
            n.inputs[key.replace("_", " ")].default_value = v
        return n

    def math_op(op, a=None, b=None, va=None, vb=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        if va is not None:
            n.inputs[0].default_value = va
        if vb is not None:
            n.inputs[1].default_value = vb
        if a is not None:
            nt.links.new(a, n.inputs[0])
        if b is not None:
            nt.links.new(b, n.inputs[1])
        return n.outputs[0]

    def isoline(scale, width, detail=6):
        nz = node("ShaderNodeTexNoise", Scale=scale, Detail=detail, Roughness=0.55)
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        d = math_op("ABSOLUTE", math_op("SUBTRACT", nz.outputs["Fac"], vb=0.5))
        mr = node("ShaderNodeMapRange", From_Min=0.0, From_Max=width, To_Min=1.0, To_Max=0.0)
        nt.links.new(d, mr.inputs["Value"])
        return mr.outputs[0]

    lines = math_op("MAXIMUM", isoline(0.16, 0.009), math_op("MULTIPLY", isoline(0.42, 0.006), vb=0.55))
    patch_n = node("ShaderNodeTexNoise", Scale=0.07, Detail=2)
    nt.links.new(tc.outputs["Object"], patch_n.inputs["Vector"])
    patch = node("ShaderNodeMapRange", From_Min=0.42, From_Max=0.62)
    nt.links.new(patch_n.outputs["Fac"], patch.inputs["Value"])
    slope = node("ShaderNodeMapRange", From_Min=0.06, From_Max=0.7)
    nt.links.new(sep.outputs["Z"], slope.inputs["Value"])
    far = node("ShaderNodeMapRange", From_Min=6.0, From_Max=20.0, To_Min=1.0, To_Max=0.22)
    nt.links.new(sep.outputs["Y"], far.inputs["Value"])
    mask = math_op("MULTIPLY", math_op("MULTIPLY", patch.outputs[0], slope.outputs[0]), far.outputs[0])
    strength = math_op("MULTIPLY", math_op("MULTIPLY", lines, mask), vb=1.7)
    bsdf.inputs["Emission Color"].default_value = lin((1.0, 0.66, 0.25))
    nt.links.new(strength, bsdf.inputs["Emission Strength"])
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    me.materials.append(m)
    return ob


# ============================================================
# עולם, אור, מצלמה, קומפוזיציה
# ============================================================
def world():
    w = bpy.data.worlds.new("World")
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = lin((0.03, 0.08, 0.13))
    ramp.color_ramp.elements[1].position = 0.45
    ramp.color_ramp.elements[1].color = lin((0.006, 0.016, 0.03))
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.0
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out.inputs["Surface"])
    if "--no-fog" not in ARGS:
        vol = nt.nodes.new("ShaderNodeVolumePrincipled")
        vol.inputs["Density"].default_value = 0.0045
        vol.inputs["Color"].default_value = lin((0.55, 0.75, 0.9))
        vol.inputs["Anisotropy"].default_value = 0.3
        nt.links.new(vol.outputs[0], out.inputs["Volume"])


def area(name, loc, target, size, energy, color):
    L = bpy.data.lights.new(name, "AREA")
    L.size = size
    L.energy = energy
    L.color = color
    ob = link(bpy.data.objects.new(name, L))
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


def camera():
    cam = bpy.data.cameras.new("Camera")
    ob = link(bpy.data.objects.new("Camera", cam))
    scene.camera = ob
    cam.sensor_fit = "HORIZONTAL"
    cam.sensor_width = 36
    return ob


def aim(cam_ob, target, dist, elev, lens, shift=(0, 0), fstop=5.6):
    t = Vector(target)
    e = math.radians(elev)
    loc = t + Vector((0, -math.cos(e), math.sin(e))) * dist
    cam_ob.location = loc
    cam_ob.rotation_euler = (t - loc).to_track_quat("-Z", "Y").to_euler()
    c = cam_ob.data
    c.lens = lens
    c.shift_x, c.shift_y = shift
    c.dof.use_dof = True
    c.dof.focus_distance = dist
    c.dof.aperture_fstop = fstop


def compositor():
    ng = bpy.data.node_groups.new("Composite", "CompositorNodeTree")
    scene.compositing_node_group = ng
    ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    for t in ("Bloom", "BLOOM"):
        try:
            gl.inputs["Type"].default_value = t
            break
        except Exception:
            pass
    gl.inputs["Threshold"].default_value = 0.85
    gl.inputs["Strength"].default_value = 0.55
    try:
        gl.inputs["Size"].default_value = 0.72
    except Exception:
        pass
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
    ng.links.new(gl.outputs["Image"], out.inputs[0])


def render_setup():
    scene.render.engine = "CYCLES"
    cy = scene.cycles
    # GPU רק לפי בקשה (--gpu): במכונת הפיתוח מנהל ההתקן של NVIDIA ישן מדי
    # לגרעיני ה-CUDA של Blender 5.1, ולכן ברירת המחדל היא המעבד
    if "--gpu" in ARGS:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "CUDA"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "CUDA"
        cy.device = "GPU"
    else:
        cy.device = "CPU"
        scene.render.threads_mode = "AUTO"
    cy.samples = SAMPLES
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    cy.max_bounces = 10
    cy.transmission_bounces = 10
    cy.transparent_max_bounces = 24
    cy.volume_bounces = 0
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 8
    cy.volume_step_rate = 4
    scene.render.use_compositing = True
    vs = scene.view_settings
    vs.view_transform = "AgX"
    for look in ("AgX - Medium High Contrast", "Medium High Contrast", "AgX - Punchy", "Punchy"):
        try:
            vs.look = look
            break
        except Exception:
            pass
    vs.exposure = 0.15
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 90 if PREVIEW else 84
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False


def render(path, w, h):
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


def downscale(src, dst, w):
    img = bpy.data.images.load(src)
    h = round(img.size[1] * w / img.size[0])
    img.scale(w, h)
    img.file_format = "WEBP"
    img.filepath_raw = dst
    try:
        img.save(filepath=dst, quality=82)
    except TypeError:
        img.save()
    print("wrote", dst)


# ============================================================
# בנייה
# ============================================================
print("building…")
world()
ground()
# הפריטים של כל במה — תחת Empty שעל פני הבמה, בקנה מידה משלו
ITEM_SCALE = (1.3, 1.22, 1.2, 1.14)
for k, build in enumerate((stage_data, stage_info, stage_knowledge, stage_wisdom)):
    root = platform(k)
    items = empty(f"Items_{k + 1}", (0, 0, TOP), parent=root)
    items.scale = (ITEM_SCALE[k],) * 3
    build(items, k)

area("Key", (-8, -10, 14), (0, 0, 0.6), 10, 620, (0.82, 0.9, 1.0))
area("Rim", (2, 14, 8), (0, 0, 1.2), 12, 1400, (0.35, 0.68, 1.0))
area("Fill", (0, -14, 2.5), (0, 0, 1.0), 16, 110, (0.55, 0.75, 1.0))

# מקורות האור מאירים בלבד: מאז Blender 4 נורה עם רדיוס נראית ככדור — גם
# ישירות במצלמה וגם מבעד לזכוכית של השכבות והכיפה
for ob in scene.objects:
    if ob.type == "LIGHT":
        ob.visible_camera = False
        ob.visible_transmission = False

cam = camera()
render_setup()
compositor()

TARGET = (0.0, 0.0, 1.35)
DIST, ELEV, LENS = 18.0, 25.0, 35
SHIFT = (0.105, -0.012)

layout = {"stage": {"width": STAGE_W, "height": STAGE_H}, "close": {"width": CLOSE_W, "height": CLOSE_H}, "platforms": []}

if ONLY in (None, "desktop"):
    aim(cam, TARGET, DIST, ELEV, LENS, SHIFT, fstop=5.6)
    scene.render.resolution_x, scene.render.resolution_y = STAGE_W, STAGE_H
    bpy.context.view_layer.update()

    def pct(p):
        v = world_to_camera_view(scene, cam, Vector(p))
        return [round(v.x * 100, 2), round((1 - v.y) * 100, 2)]

    for k in range(4):
        layout["platforms"].append(
            {
                "label": pct((PX[k], -PLAT_D / 2 - 0.15, 0.0)),
                "center": pct((PX[k], 0.0, TOP + 1.1)),
                "top": pct((PX[k], 0.0, TOP + 2.55)),
                "left": pct((PX[k] - PLAT_W / 2 - 0.17, -PLAT_D / 2 - 0.15, 0.0)),
                "right": pct((PX[k] + PLAT_W / 2 + 0.17, -PLAT_D / 2 - 0.15, 0.0)),
            }
        )
    if not PREVIEW or "--layout" in ARGS:
        with open(os.path.join(OUT, "layout.json"), "w", encoding="utf8") as f:
            json.dump(layout, f, indent=2)
    for s in STATES:
        set_state(s - 1)
        p = os.path.join(OUT, f"stage-{s}.webp")
        render(p, STAGE_W, STAGE_H)
        if not PREVIEW:
            downscale(p, os.path.join(OUT, f"stage-{s}-1400.webp"), 1400)

if ONLY in (None, "close"):
    for s in STATES:
        k = s - 1
        aim(cam, (PX[k], 0.05, TOP + 1.0), 7.6, 20.0, 36, (0, -0.02), fstop=4.0)
        set_state(k)
        render(os.path.join(OUT, f"close-{s}.webp"), CLOSE_W, CLOSE_H)

print("done")
