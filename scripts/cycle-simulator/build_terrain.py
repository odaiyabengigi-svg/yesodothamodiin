"""
זירת הסימולטור "בונים תמונה מודיעינית" — בניית המודל ב-Blender (מצב רקע).

    node scripts/cycle-simulator/build-model.mjs

לוח מפה תלת־ממדי של אזור בדיוני: רכסי הרים במערב ובצפון, שפלה חקלאית,
עיר ונמל במזרח, קו חוף ומפרץ בדרום, כבישים. מעל השטח אזורי מידע שקופים
(נדלקים מהקוד), מסלול תנועה, חמש נקודות עיגון למוקדים, ותבניות של סמן
וטבעת הדגשה. אין במפה שמות מקומות, סמלים או מפה של מקום אמיתי.

התוצרים:
  public/models/intelligence-terrain.glb      — המודל (Draco, טקסטורה JPEG)
  public/models/intelligence-terrain-map.webp — המפה במבט על, לתצוגה ללא WebGL

שמות האובייקטים הם החוזה עם הקוד (src/features/intelligence-cycle/simulator/three):
Board, BoardEdge, Terrain, Water, Route_Main,
Zone_Activity, Zone_Interest_North, Zone_Interest_South, Zone_Collection_Coast,
Zone_Change_Harbor, MarkerTemplate, RingTemplate, Anchor_POI_1..5.

מערכת הקואורדינטות: המפה 2.0 × 1.4 יחידות, מרכזה בראשית. ‏u (0..1) משמאל
לימין = X, ‏v (0..1) מקרוב לרחוק = Y ב-Blender (‎-Z ב-glTF). גובה Z.
"""

import math
import os
import sys
import tempfile

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(PROJECT, "public", "models", "intelligence-terrain.glb")
OUT_2D = os.path.join(PROJECT, "public", "models", "intelligence-terrain-map.webp")
TEX = tempfile.mkdtemp(prefix="cycle-terrain-")

MAP_W, MAP_D = 2.0, 1.4
RELIEF = 0.22          # גובה ההרים הגבוהים ביותר מעל פני הלוח
SEA = 0.028            # גובה פני הים
BOARD_T = 0.11         # עובי הלוח
GW, GH = 321, 225      # רשת הגובה
TW, TH = 1536, 1075    # טקסטורת הצבע

# המוקדים (u, v) — אותם ערכים שב-data/simulator.js (pois)
POIS = {
    1: (0.40, 0.50),   # עיירה במרכז השפלה
    2: (0.70, 0.61),   # העיר והנמל — מוקד הפעילות
    3: (0.27, 0.30),   # שדות בדרום-מערב
    4: (0.64, 0.27),   # רצועת החוף הדרומית
    5: (0.46, 0.80),   # עמק בשולי ההרים בצפון
}

# ---------------------------------------------------------------- כלים
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def hexc(h):
    return np.array([int(h[i : i + 2], 16) / 255.0 for i in (1, 3, 5)])


def ramp(t, stops):
    t = np.clip(t, 0, 1)
    out = np.zeros(t.shape + (3,))
    for i in range(len(stops) - 1):
        a, ca = stops[i]
        b, cb = stops[i + 1]
        m = (t >= a) & (t <= b) if i == len(stops) - 2 else (t >= a) & (t < b)
        k = ((t - a) / max(b - a, 1e-6))[..., None]
        out[m] = (hexc(ca) * (1 - k) + hexc(cb) * k)[m]
    return out


def value_noise(X, Y, seed, scale):
    """רעש ערך חלק (bicubic-ish) — דטרמיניסטי לפי seed"""
    rng = np.random.default_rng(seed)
    n = 64
    grid = rng.random((n + 1, n + 1))
    grid[-1] = grid[0]
    grid[:, -1] = grid[:, 0]
    fx = (X * scale) % n
    fy = (Y * scale) % n
    x0 = fx.astype(int)
    y0 = fy.astype(int)
    tx = fx - x0
    ty = fy - y0
    tx = tx * tx * (3 - 2 * tx)
    ty = ty * ty * (3 - 2 * ty)
    a = grid[y0, x0]
    b = grid[y0, x0 + 1]
    c = grid[y0 + 1, x0]
    d = grid[y0 + 1, x0 + 1]
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty


def fbm(X, Y, seed, octaves=5, base=3.0, gain=0.5):
    out = np.zeros_like(X)
    amp, s, tot = 1.0, base, 0.0
    for i in range(octaves):
        out += amp * value_noise(X, Y, seed + i * 17, s)
        tot += amp
        amp *= gain
        s *= 2.0
    return out / tot


def ridged(X, Y, seed, octaves=5, base=3.0):
    out = np.zeros_like(X)
    amp, s, tot = 1.0, base, 0.0
    for i in range(octaves):
        n = 1.0 - abs(value_noise(X, Y, seed + i * 23, s) * 2 - 1)
        out += amp * n * n
        tot += amp
        amp *= 0.5
        s *= 2.0
    return out / tot


def grid_uv(W, H):
    u = np.linspace(0, 1, W)
    v = np.linspace(0, 1, H)
    return np.meshgrid(u, v)


# ---------------------------------------------------------------- שטח
def sea_mask(U, V, soft=0.01):
    """1 בים. חוף מזרחי מתפתל, מפרץ בדרום, ולשון ים בפינה הצפון-מזרחית"""
    coast = 0.845 - 0.05 * np.sin(V * 5.5 + 0.8) - 0.035 * (value_noise(U, V, 5, 6.0) - 0.5)
    east = smoothstep(coast - soft, coast + soft, U)
    bay = 1 - smoothstep(0.17, 0.19 + soft * 4, np.hypot((U - 0.60) * 0.85, (V - 0.06) * 1.3))
    bay2 = 1 - smoothstep(0.09, 0.11, np.hypot((U - 0.75) * 0.9, (V - 0.16)))
    ne = 1 - smoothstep(0.12, 0.14, np.hypot((U - 0.93), (V - 0.90) * 0.8))
    return np.clip(np.maximum.reduce([east, bay, bay2, ne]), 0, 1)


def city_mask(U, V):
    d = np.hypot((U - 0.69) / 0.135, (V - 0.60) / 0.115)
    d = d + 0.18 * (value_noise(U, V, 9, 9.0) - 0.5)
    return 1 - smoothstep(0.85, 1.05, d)


def town_mask(U, V):
    d = np.hypot((U - POIS[1][0]) / 0.05, (V - POIS[1][1]) / 0.045)
    return 1 - smoothstep(0.8, 1.1, d)


def heightfield(U, V):
    base = 0.10 + 0.05 * (fbm(U, V, 1, base=2.5) - 0.5)
    mw = smoothstep(0.30, 0.06, U) * (1 - smoothstep(0.86, 0.98, V) * 0.0)
    mn = smoothstep(0.76, 0.96, V) * smoothstep(0.08, 0.30, U) * (1 - smoothstep(0.80, 0.92, U))
    mnw = np.maximum(mw, mn)
    ridge = ridged(U * 1.4, V, 3, base=2.2)
    mountains = mnw * (0.42 + 0.58 * ridge)
    h = base + mountains * 0.95
    # רכס קטן בחצי-אי הדרומי
    pen = 1 - smoothstep(0.09, 0.14, np.hypot((U - 0.48) / 1.1, (V - 0.16)))
    h += pen * 0.12 * (0.4 + 0.6 * ridged(U, V, 7, base=4.0))
    # העיר והעיירה: שטוחות
    c = city_mask(U, V)
    h = h * (1 - c) + 0.11 * c
    t = town_mask(U, V)
    h = h * (1 - t) + np.where(t > 0, np.minimum(h, 0.125), h) * t
    # הים: מדרון חוף רך
    s = sea_mask(U, V, soft=0.025)
    h = h * (1 - s) + (SEA - 0.04) * s
    return np.clip(h, 0.0, 1.0)


def paint_texture(W, H):
    U, V = grid_uv(W, H)
    h = heightfield(U, V)
    sea = sea_mask(U, V, soft=0.006)
    city = city_mask(U, V)
    town = town_mask(U, V)
    n = value_noise(U, V, 11, 40.0)
    n2 = fbm(U, V, 13, base=18.0)

    land = ramp((h - 0.08) / 0.95, [
        (0.00, "#c9b98a"), (0.04, "#9fb46a"), (0.14, "#6f9a4e"), (0.26, "#7d925a"),
        (0.38, "#8e8a62"), (0.52, "#8a7556"), (0.70, "#9c8a73"), (0.86, "#bfb3a1"), (0.95, "#e4ddd1"), (1.00, "#f3efe8"),
    ])
    land *= (0.92 + 0.16 * n)[..., None]

    # שדות: טלאים בשפלה ובדרום-מערב
    plains = (1 - smoothstep(0.17, 0.30, h)) * (1 - sea) * (1 - city) * smoothstep(0.1, 0.3, U)
    cell = np.floor(U * 28 + 0.6 * np.sin(V * 14)) + np.floor(V * 20 + 0.4 * np.cos(U * 9)) * 31
    rng = np.random.default_rng(3)
    pal = np.array([hexc(c) for c in ("#a9b857", "#8fae4f", "#c9bf6e", "#7f9f49", "#b8aa63", "#97b25a")])
    pick = pal[(cell.astype(int) * 7919) % len(pal)]
    edge = (np.abs((U * 28) % 1 - 0.5) > 0.485) | (np.abs((V * 20) % 1 - 0.5) > 0.48)
    fields = np.where(edge[..., None], pick * 0.86, pick)
    land = land * (1 - plains[..., None] * 0.85) + fields * plains[..., None] * 0.85

    # העיר: גושי בניינים אפורים ברשת, עם רחובות
    gx = (U * 64) % 1
    gy = (V * 46) % 1
    street = ((gx < 0.12) | (gy < 0.14)) & (n2 > 0.22)
    block = ramp(n2, [(0, "#a9a39a"), (0.5, "#c3bdb3"), (1, "#8e8a84")])
    urban = np.where(street[..., None], hexc("#5d5b58"), block)
    um = np.maximum(city, town * 0.9)
    land = land * (1 - um[..., None]) + urban * um[..., None]

    # חוף ומים
    beach = smoothstep(0.0, 0.55, sea) * (1 - smoothstep(0.55, 1.0, sea))
    land = land * (1 - beach[..., None] * 0.6) + hexc("#e5d6ad") * beach[..., None] * 0.6
    depth = smoothstep(0.55, 1.0, sea) * (1 - smoothstep(0.0, 0.06, h))
    water = ramp(depth, [(0, "#79c7d2"), (0.35, "#2f95b3"), (1, "#145f84")])
    water *= (0.95 + 0.1 * value_noise(U, V, 21, 60.0))[..., None]
    img = land * (1 - smoothstep(0.5, 0.75, sea))[..., None] + water * smoothstep(0.5, 0.75, sea)[..., None]

    # כבישים: שני צירים ראשיים
    for pts, w in ((ROAD_MAIN, 0.0085), (ROAD_NORTH, 0.0065), (ROAD_COAST, 0.0055)):
        d = dist_to_path(U, V, pts)
        line = 1 - smoothstep(w * 0.6, w, d)
        img = img * (1 - line[..., None]) + hexc("#4c4a46") * line[..., None]
        dash = (1 - smoothstep(0.0012, 0.0022, d)) * ((np.floor(U * 160 + V * 60) % 2) == 0)
        img = img * (1 - dash[..., None] * 0.5) + hexc("#d8d2c4") * dash[..., None] * 0.5

    # הצללת תבליט (hillshade): אור מצפון-מערב, לפי הנורמל של שדה הגובה
    gy_, gx_ = np.gradient(h * 0.45, 1.0 / W, 1.0 / H)
    nx, ny, nz = -gx_, -gy_, np.ones_like(h) * 1.0
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    lx, ly, lz = -0.55, 0.45, 0.7
    ndl = (nx * lx + ny * ly + nz * lz) / ln
    shade = np.clip(0.55 + 0.62 * ndl, 0.55, 1.22)
    img *= shade[..., None]
    return np.clip(img, 0, 1), h


def catmull(points, per=32):
    p = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = (np.array(q) for q in (p[i - 1], p[i], p[i + 1], p[i + 2]))
        for k in range(per):
            s = k / per
            out.append(0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s ** 3))
    out.append(np.array(p[-2]))
    return np.array(out)


def dist_to_path(U, V, pts):
    path = catmull(pts, 40)
    d = np.full(U.shape, 9.0)
    for a, b in zip(path[:-1], path[1:]):
        ab = b - a
        L2 = float(ab @ ab) + 1e-12
        t = np.clip(((U - a[0]) * ab[0] + (V - a[1]) * ab[1]) / L2, 0, 1)
        px = a[0] + t * ab[0]
        py = a[1] + t * ab[1]
        d = np.minimum(d, np.hypot((U - px), (V - py) * (MAP_D / MAP_W)))
    return d


ROAD_MAIN = [(0.16, 0.22), (0.27, 0.31), (0.40, 0.49), (0.52, 0.55), (0.63, 0.59), (0.74, 0.62), (0.80, 0.60)]
ROAD_NORTH = [(0.40, 0.49), (0.43, 0.63), (0.46, 0.79), (0.52, 0.90)]
ROAD_COAST = [(0.63, 0.59), (0.66, 0.42), (0.64, 0.27), (0.56, 0.17)]


# ---------------------------------------------------------------- Blender
scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def material(name, color=(0.8, 0.8, 0.8, 1), rough=0.6, metal=0.0, image=None, emission=None, alpha=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
    else:
        p.inputs["Base Color"].default_value = color
    if emission is not None:
        p.inputs["Emission Color"].default_value = emission
        p.inputs["Emission Strength"].default_value = 1.0
    if alpha is not None:
        p.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
        m.show_transparent_back = False
    return m


def save_image(name, rgb, fmt, path, quality=88):
    H, W = rgb.shape[:2]
    img = bpy.data.images.new(name, W, H, alpha=True)
    buf = np.ones((H, W, 4), dtype=np.float32)
    buf[..., :3] = rgb  # שורה 0 = v=0 (הצד הקרוב) — תחתית התמונה, כמו ב-UV
    img.pixels.foreach_set(buf.ravel())
    s = bpy.context.scene
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    st = s.render.image_settings
    st.file_format = fmt
    st.color_mode = "RGB"
    st.quality = quality
    img.save_render(filepath=path, scene=s)
    return img


def mesh_obj(name, verts, faces, mat=None, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [list(map(int, f)) for f in faces])
    me.update()
    if uvs is not None:
        uv = me.uv_layers.new(name="UVMap")
        loops = np.zeros((len(me.loops), 2), dtype=np.float32)
        for poly in me.polygons:
            for li in poly.loop_indices:
                loops[li] = uvs[me.loops[li].vertex_index]
        uv.data.foreach_set("uv", loops.ravel())
    if mat is not None:
        me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return o


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True


def uv_xy(u, v):
    return (u - 0.5) * MAP_W, (v - 0.5) * MAP_D


# --- הטקסטורה ושדה הגובה
TEX_RGB, H_TEX = paint_texture(TW, TH)
tex_path = os.path.join(TEX, "terrain.jpg")
tex_img = save_image("terrain_color", TEX_RGB, "JPEG", tex_path, 86)
tex_img = bpy.data.images.load(tex_path)
tex_img.colorspace_settings.name = "sRGB"

U, V = grid_uv(GW, GH)
HF = heightfield(U, V) * RELIEF


def height_at(u, v):
    """גובה פני השטח בנקודה (u, v) — דגימה בילינארית של רשת הגובה"""
    x = np.clip(u * (GW - 1), 0, GW - 1.001)
    y = np.clip(v * (GH - 1), 0, GH - 1.001)
    x0, y0 = int(x), int(y)
    tx, ty = x - x0, y - y0
    return float((HF[y0, x0] * (1 - tx) + HF[y0, x0 + 1] * tx) * (1 - ty) + (HF[y0 + 1, x0] * (1 - tx) + HF[y0 + 1, x0 + 1] * tx) * ty)


# --- השטח
X = (U - 0.5) * MAP_W
Y = (V - 0.5) * MAP_D
verts = np.stack([X.ravel(), Y.ravel(), HF.ravel()], axis=1)
idx = np.arange(GW * GH).reshape(GH, GW)
faces = np.stack([idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()], axis=1)
uvs = np.stack([U.ravel(), V.ravel()], axis=1)
terrain = mesh_obj("Terrain", verts, faces, material("M_Terrain", image=tex_img, rough=0.9), uvs)
smooth(terrain)
# דילול עדין: שומר את הרכסים, מפשט את השפלה
mod = terrain.modifiers.new("dec", "DECIMATE")
mod.ratio = 0.45
bpy.context.view_layer.objects.active = terrain
bpy.ops.object.modifier_apply(modifier="dec")

# --- המים: מישור בגובה הים, שקוף מעט
wv = [(-MAP_W / 2, -MAP_D / 2, SEA), (MAP_W / 2, -MAP_D / 2, SEA), (MAP_W / 2, MAP_D / 2, SEA), (-MAP_W / 2, MAP_D / 2, SEA)]
water = mesh_obj("Water", wv, [(0, 1, 2, 3)], material("M_Water", color=(0.16, 0.55, 0.68, 1), rough=0.15, alpha=0.55))

# --- הלוח: מתומן מעוגל, עבה; וקצה זוהר דק
def octagon(hw, hd, c, z):
    return [(-hw + c, -hd, z), (hw - c, -hd, z), (hw, -hd + c, z), (hw, hd - c, z),
            (hw - c, hd, z), (-hw + c, hd, z), (-hw, hd - c, z), (-hw, -hd + c, z)]


bw, bd, ch = MAP_W / 2 + 0.06, MAP_D / 2 + 0.06, 0.24
top = octagon(bw, bd, ch, 0.0)
bot = octagon(bw, bd, ch, -BOARD_T)
bverts = top + bot
bfaces = [tuple(range(8))[::-1], tuple(range(8, 16))]
for i in range(8):
    j = (i + 1) % 8
    bfaces.append((i, j, 8 + j, 8 + i))
board = mesh_obj("Board", bverts, bfaces, material("M_Board", color=(0.10, 0.14, 0.19, 1), rough=0.45, metal=0.35))
# קצה: פס דק מעט מעל שפת הלוח
e_out = octagon(bw, bd, ch, 0.004)
e_in = octagon(bw - 0.012, bd - 0.012, ch - 0.008, 0.004)
everts = e_out + e_in
efaces = [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)]
mesh_obj("BoardEdge", everts, efaces, material("M_Edge", color=(0.25, 0.65, 0.72, 1), emission=(0.25, 0.75, 0.85, 1), rough=0.4))

# --- אזורי מידע: מצולעים הצמודים לשטח, מעט מעליו
def zone(name, pts, color, alpha=0.38, lift=0.008):
    # מרכז + היקף → משולשים; הגובה נדגם מן השטח
    cu = sum(p[0] for p in pts) / len(pts)
    cv = sum(p[1] for p in pts) / len(pts)
    ring = catmull(pts + [pts[0]], 10)[:-1]
    vs = [(*uv_xy(cu, cv), height_at(cu, cv) + lift)]
    for u, v in ring:
        vs.append((*uv_xy(u, v), max(height_at(u, v), SEA) + lift))
    n = len(ring)
    fs = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    # חלוקה פנימית כדי שהמצולע ייצמד להרים: טבעת אמצעית
    mid = []
    for u, v in ring:
        mu, mv = cu + (u - cu) * 0.5, cv + (v - cv) * 0.5
        mid.append((*uv_xy(mu, mv), max(height_at(mu, mv), SEA) + lift))
    base_i = len(vs)
    vs += mid
    fs = []
    for i in range(n):
        j = (i + 1) % n
        fs.append((0, base_i + i, base_i + j))
        fs.append((base_i + i, 1 + i, 1 + j))
        fs.append((base_i + i, 1 + j, base_i + j))
    rgba = (*hexc(color), 1)
    o = mesh_obj(name, vs, fs, material("M_" + name, color=rgba, emission=rgba, alpha=alpha, rough=0.8))
    smooth(o)
    return o


zone("Zone_Activity", [(0.63, 0.53), (0.75, 0.52), (0.80, 0.60), (0.76, 0.69), (0.65, 0.68)], "#d8b25a", 0.42)
zone("Zone_Interest_North", [(0.36, 0.73), (0.50, 0.73), (0.56, 0.82), (0.47, 0.90), (0.37, 0.85)], "#4fc0cf", 0.34)
zone("Zone_Interest_South", [(0.18, 0.23), (0.33, 0.22), (0.37, 0.33), (0.28, 0.40), (0.17, 0.35)], "#4fc0cf", 0.34)
zone("Zone_Collection_Coast", [(0.56, 0.21), (0.70, 0.19), (0.73, 0.31), (0.62, 0.36), (0.55, 0.30)], "#4fc0cf", 0.30)
zone("Zone_Change_Harbor", [(0.74, 0.55), (0.84, 0.55), (0.86, 0.66), (0.78, 0.68)], "#e2c070", 0.46)

# --- מסלול תנועה: סרט דק לאורך הציר הראשי, מעט מעל הכביש
path = catmull(ROAD_MAIN, 24)
rv, rf = [], []
for i, (u, v) in enumerate(path):
    if i + 1 < len(path):
        du, dv = path[i + 1] - path[i]
    else:
        du, dv = path[i] - path[i - 1]
    L = math.hypot(du * MAP_W, dv * MAP_D) + 1e-9
    nx, ny = -dv * MAP_D / L * 0.011, du * MAP_W / L * 0.011
    x, y = uv_xy(u, v)
    z = height_at(u, v) + 0.006
    rv += [(x + nx, y + ny, z), (x - nx, y - ny, z)]
    if i:
        k = 2 * i
        rf.append((k - 2, k - 1, k + 1, k))
route = mesh_obj("Route_Main", rv, rf, material("M_Route", color=(0.35, 0.85, 0.9, 1), emission=(0.3, 0.9, 1.0, 1), alpha=0.9))

# --- תבניות: סמן וטבעת (בראשית; הקוד משכפל וצובע)
def cyl(name, r, h, z0, mat, n=28):
    vs = [(0, 0, z0), (0, 0, z0 + h)]
    for i in range(n):
        a = i / n * 2 * math.pi
        vs += [(r * math.cos(a), r * math.sin(a), z0), (r * math.cos(a), r * math.sin(a), z0 + h)]
    fs = []
    for i in range(n):
        j = (i + 1) % n
        fs += [(0, 2 + 2 * j, 2 + 2 * i), (1, 3 + 2 * i, 3 + 2 * j), (2 + 2 * i, 2 + 2 * j, 3 + 2 * j, 3 + 2 * i)]
    return mesh_obj(name, vs, fs, mat)


m_marker = material("M_Marker", color=(0.06, 0.16, 0.26, 1), rough=0.35, metal=0.2)
base = cyl("tmp_base", 0.026, 0.006, 0.0, m_marker)
stem = cyl("tmp_stem", 0.006, 0.075, 0.006, m_marker, 16)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, segments=24, ring_count=14, location=(0, 0, 0.092))
head = bpy.context.active_object
head.name = "tmp_head"
head.data.materials.append(m_marker)
for o in (base, stem, head):
    o.select_set(True)
bpy.context.view_layer.objects.active = base
bpy.ops.object.join()
marker = bpy.context.active_object
marker.name = "MarkerTemplate"
smooth(marker)
marker.select_set(False)

rin, rout, n = 0.052, 0.062, 48
rv = []
for i in range(n):
    a = i / n * 2 * math.pi
    rv += [(rin * math.cos(a), rin * math.sin(a), 0.0), (rout * math.cos(a), rout * math.sin(a), 0.0)]
rf = [(2 * i, 2 * ((i + 1) % n), 2 * ((i + 1) % n) + 1, 2 * i + 1) for i in range(n)]
ring = mesh_obj("RingTemplate", rv, rf, material("M_Ring", color=(0.85, 0.7, 0.35, 1), emission=(1.0, 0.8, 0.4, 1), alpha=0.9))

# --- בניינים: גושים נמוכים בעיר ובעיירה, ומזחים בנמל
rng = np.random.default_rng(42)
m_bld = material("M_Buildings", color=(0.70, 0.68, 0.64, 1), rough=0.75)
m_pier = material("M_Pier", color=(0.42, 0.40, 0.37, 1), rough=0.7)


def box(name, cx, cy, w, d, z0, h, mat, rot=0.0):
    c, sn = math.cos(rot), math.sin(rot)
    pts = []
    for dx, dy in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)):
        pts.append((cx + dx * c - dy * sn, cy + dx * sn + dy * c))
    vs = [(x, y, z0) for x, y in pts] + [(x, y, z0 + h) for x, y in pts]
    fs = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
    return mesh_obj(name, vs, fs, mat)


blds = []
for i in range(2600):
    u, v = rng.random(), rng.random()
    cm = float(1 - smoothstep(0.85, 1.05, math.hypot((u - 0.69) / 0.135, (v - 0.60) / 0.115)))
    tm = float(1 - smoothstep(0.8, 1.1, math.hypot((u - POIS[1][0]) / 0.05, (v - POIS[1][1]) / 0.045)))
    if max(cm, tm) < 0.55 or sea_mask(np.array([[u]]), np.array([[v]]))[0, 0] > 0.3:
        continue
    x, y = uv_xy(u, v)
    z = height_at(u, v)
    big = cm > 0.9 and rng.random() < 0.35
    w = rng.uniform(0.012, 0.026) if big else rng.uniform(0.008, 0.016)
    h = rng.uniform(0.028, 0.06) if big else rng.uniform(0.008, 0.02)
    blds.append(box(f"tmp_b{i}", x, y, w, w * rng.uniform(0.7, 1.4), z - 0.002, h, m_bld, rng.uniform(0, 0.4)))
    if len(blds) >= 170:
        break
bpy.ops.object.select_all(action="DESELECT")
for o in blds:
    o.select_set(True)
bpy.context.view_layer.objects.active = blds[0]
bpy.ops.object.join()
bpy.context.active_object.name = "Buildings"
bpy.ops.object.select_all(action="DESELECT")

piers = []
for k, (pu, pv, ang, ln) in enumerate(((0.805, 0.615, 0.0, 0.09), (0.80, 0.585, -0.25, 0.075), (0.81, 0.645, 0.2, 0.065))):
    x, y = uv_xy(pu, pv)
    piers.append(box(f"tmp_p{k}", x + math.cos(ang) * ln * 0.5, y + math.sin(ang) * ln * 0.5, ln, 0.014, SEA - 0.004, 0.012, m_pier, ang))
for o in piers:
    o.select_set(True)
bpy.context.view_layer.objects.active = piers[0]
bpy.ops.object.join()
bpy.context.active_object.name = "Piers"
bpy.ops.object.select_all(action="DESELECT")

# --- נקודות עיגון למוקדים
for k, (u, v) in POIS.items():
    e = bpy.data.objects.new(f"Anchor_POI_{k}", None)
    e.empty_display_size = 0.02
    x, y = uv_xy(u, v)
    e.location = (x, y, max(height_at(u, v), SEA))
    scene.collection.objects.link(e)

# ---------------------------------------------------------------- ייצוא
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_image_format="JPEG",
    export_image_quality=86,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_extras=False,
    use_visible=False,
)
print("EXPORTED", OUT, os.path.getsize(OUT) // 1024, "KB")

# המפה במבט על (המרקם עצמו), להצגה בלי WebGL
small = TEX_RGB[::1, ::1]
save_image("terrain_map_2d", small, "WEBP", OUT_2D, 80)
print("EXPORTED", OUT_2D, os.path.getsize(OUT_2D) // 1024, "KB")
