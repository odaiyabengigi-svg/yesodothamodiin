"""
חדר המחקר — בניית המודל התלת־ממדי ב-Blender (מצב רקע, בלי ממשק).

    node tools/research-table/build-model.mjs

הסקריפט בונה את כל החדר מאפס: רצפה ושטיח, קיר וחלונות, ספרייה, השולחן
העגול, שלוש התחנות (כדור הזכוכית, שולחן האור ותיק המנהיג), תיק המחקר
המרכזי והחפצים שסביבם. כל הטקסטורות נוצרות כאן ב-numpy — עץ, עור, נייר,
מפה, תצלומי אוויר מסוגננים, ומפת כדור הארץ שנגזרת מנתוני Natural Earth
(world-atlas, land-50m). אין שימוש בתמונות ה-reference.

התוצר: public/models/research-table.glb.

שמות האובייקטים הם החוזה עם הקוד (src/features/research-table): אובייקטים
שהקוד מחליף להם חומר, מזיז או מאזין ללחיצה עליהם, ונקודות עיגון (Empty)
שמהן נגזרים מיקומי התוויות, אזורי השחרור ונקודות המצלמה. שינוי שם כאן
מחייב שינוי שם בקוד.

צירים: ב-Blender ‏Z למעלה; המצלמה של מצב הסקירה עומדת בצד ‎-Y ומביטה אל
‎+Y, ולכן ‎+X הוא ימין המסך. בייצוא ל-glTF ‏Z הופך ל-Y.
"""

import bpy
import bmesh
import json
import math
import os
import sys
import tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(PROJECT, "public", "models", "research-table.glb")
LAND = os.path.join(PROJECT, "node_modules", "world-atlas", "land-50m.json")
TEX = tempfile.mkdtemp(prefix="research-table-")

TOP = 0.76  # גובה משטח השולחן
R_TABLE = 1.55

# ============================================================
# ניקוי
# ============================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ============================================================
# טקסטורות (numpy) — מערכים בגודל (H, W, 3) בטווח 0..1, השורה הראשונה למעלה
# ============================================================
def smooth(t):
    return t * t * (3 - 2 * t)


def bilinear(grid, W, H):
    gh, gw = grid.shape
    ys = np.linspace(0, gh - 1.001, H)
    xs = np.linspace(0, gw - 1.001, W)
    y0 = np.floor(ys).astype(int)
    x0 = np.floor(xs).astype(int)
    fy = smooth(ys - y0)[:, None]
    fx = smooth(xs - x0)[None, :]
    a = grid[y0][:, x0]
    b = grid[y0][:, x0 + 1]
    c = grid[y0 + 1][:, x0]
    d = grid[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(W, H, base=4, octaves=5, seed=0):
    r = np.random.default_rng(seed)
    out = np.zeros((H, W))
    amp, total = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        g = r.random((max(2, int(n * H / W)) + 2, n + 2))
        out += amp * bilinear(g, W, H)
        total += amp
        amp *= 0.5
    return out / total


def mix(c0, c1, t):
    c0 = np.asarray(c0, dtype=float)
    c1 = np.asarray(c1, dtype=float)
    return c0 + (c1 - c0) * t[..., None]


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])


def save_image(name, rgb):
    """שומר מערך כתמונת PNG ומחזיר את התמונה של Blender"""
    H, W = rgb.shape[:2]
    img = bpy.data.images.new(name, W, H, alpha=False)
    rgba = np.ones((H, W, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb[::-1], 0, 1)  # ב-Blender השורה הראשונה למטה
    img.pixels.foreach_set(rgba.ravel())
    path = os.path.join(TEX, name + ".png")
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    return img


def tex_wood(W=1536, H=1536, dark="#2a160a", light="#6e4221", planks=7, seed=1):
    """עץ אגוז: סיבים ארוכים ודקים לאורך כל קרש, דמות טבעות רכה ונקבוביות"""
    y, x = np.mgrid[0:H, 0:W] / W
    rng = np.random.default_rng(seed)
    warp = fbm(W, H, base=3, octaves=4, seed=seed)
    py = y * planks
    pid = np.floor(py)
    v = py % 1
    shift = (np.sin(pid * 12.9898) * 43758.5453) % 1
    # סיבים: רעש חד־ממדי לרוחב הקרש, שנמתח לאורכו ומתעקם מעט
    line = rng.random(8192)
    u = v * 1100 + shift * 3000 + warp * 18
    i0 = np.floor(u).astype(int)
    f = smooth(u - i0)
    streak = line[i0 % 8192] * (1 - f) + line[(i0 + 1) % 8192] * f
    # דמות הטבעות — קשתות רחבות ורכות, לא מערבולות
    figure = 0.5 + 0.5 * np.sin((v * 1.8 + x * (0.5 + shift * 0.6) + warp * 0.7 + shift * 5) * math.pi * 4)
    figure = figure ** 2.4
    pores = fbm(W, H, base=320, octaves=1, seed=seed + 2)
    t = 0.36 + 0.2 * figure + 0.42 * (streak - 0.5) + 0.1 * (pores - 0.5) + (shift - 0.5) * 0.14
    col = mix(hexc(dark), hexc(light), np.clip(t, 0, 1))
    seam = np.clip(np.minimum(v, 1 - v) * planks * 90, 0, 1)
    col *= (0.6 + 0.4 * seam)[..., None]
    return col


def tex_window(W=512, H=1024, seed=31):
    """חלון גבוה ביום: שמיים בהירים, קו רקיע עמום של העיר, ומסגרות השמשות"""
    y, x = np.mgrid[0:H, 0:W]
    u, v = x / W, y / H
    sky = mix(hexc("#fff3dd"), hexc("#f2d3a6"), np.clip(v * 1.2, 0, 1))
    rng = np.random.default_rng(seed)
    # בניינים: גבהים אקראיים בעמודות רחבות, בגוון אובך חם
    cols = np.zeros(W)
    xpos = 0
    while xpos < W:
        w = int(rng.integers(18, 60))
        cols[xpos : xpos + w] = rng.uniform(0.62, 0.82)
        xpos += w
    city = v > cols[None, :]
    haze = mix(hexc("#e3c7a0"), hexc("#c9a882"), np.clip((v - 0.6) * 2.5, 0, 1))
    col = np.where(city[..., None], haze, sky)
    # מסגרות: מסגרת חיצונית, עמוד אמצעי ושלושה קורות רוחב
    frame = (np.minimum(u, 1 - u) < 0.035) | (np.minimum(v, 1 - v) < 0.02) | (np.abs(u - 0.5) < 0.012)
    for k in (0.3, 0.55, 0.8):
        frame |= np.abs(v - k) < 0.007
    col = np.where(frame[..., None], hexc("#3a2616"), col)
    return col


def tex_noise_color(base, var=0.08, W=512, H=512, seed=3, scale=24):
    n = fbm(W, H, base=scale, octaves=4, seed=seed)
    col = np.ones((H, W, 3)) * hexc(base)
    return col * (1 - var + 2 * var * n)[..., None]


def tex_paper(W=512, H=512, base="#efe6d2", seed=4, lines=0):
    col = tex_noise_color(base, 0.045, W, H, seed, 48)
    if lines:
        y = np.arange(H)[:, None] / H
        ruled = (np.abs(((y * lines) % 1) - 0.5) > 0.47) & (y > 0.08) & (y < 0.95)
        col = np.where(ruled[..., None], col * 0.86, col)
    return col


def land_mask(W, H, lon0=-180, lon1=180, lat0=-90, lat1=90):
    """מסכת היבשות מ-world-atlas (TopoJSON) — מילוי זוגי-אי-זוגי שורה אחרי שורה"""
    topo = json.load(open(LAND, encoding="utf8"))
    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        a = np.cumsum(np.asarray(arc, dtype=float), axis=0)
        arcs.append(np.stack([a[:, 0] * sx + tx, a[:, 1] * sy + ty], axis=1))

    def ring(idx):
        parts = []
        for k, i in enumerate(idx):
            pts = arcs[i] if i >= 0 else arcs[~i][::-1]
            parts.append(pts if k == 0 else pts[1:])
        return np.concatenate(parts)

    edges = []
    for geom in topo["objects"]["land"]["geometries"]:
        polys = geom["arcs"] if geom["type"] == "MultiPolygon" else [geom["arcs"]]
        for poly in polys:
            for r in poly:
                p = ring(r)
                px = (p[:, 0] - lon0) / (lon1 - lon0) * W
                py = (lat1 - p[:, 1]) / (lat1 - lat0) * H
                edges.append(np.stack([px[:-1], py[:-1], px[1:], py[1:]], axis=1))
    e = np.concatenate(edges)
    x0, y0, x1, y1 = e.T
    mask = np.zeros((H, W), dtype=bool)
    cols = np.arange(W) + 0.5
    for row in range(H):
        yc = row + 0.5
        hit = ((y0 <= yc) & (y1 > yc)) | ((y1 <= yc) & (y0 > yc))
        if not hit.any():
            continue
        xs = x0[hit] + (yc - y0[hit]) * (x1[hit] - x0[hit]) / (y1[hit] - y0[hit])
        xs.sort()
        inside = np.searchsorted(xs, cols) % 2 == 1
        mask[row] = inside
    return mask


def tex_earth(W=2048, H=1024):
    land = land_mask(W, H).astype(float)
    n = fbm(W, H, base=24, octaves=4, seed=11)
    ocean = mix(hexc("#0c2b3b"), hexc("#14485a"), n)
    ground = mix(hexc("#8f8364"), hexc("#c9b98c"), n)
    col = ocean * (1 - land[..., None]) + ground * land[..., None]
    # קווי רשת דקים כל 15 מעלות
    y, x = np.mgrid[0:H, 0:W]
    lon = x / W * 360
    lat = y / H * 180
    grid = (np.minimum(lon % 15, 15 - lon % 15) < 0.18) | (np.minimum(lat % 15, 15 - lat % 15) < 0.18)
    col = np.where(grid[..., None], col * 0.75 + hexc("#7fd6d6") * 0.25, col)
    return col


def tex_map_sheet(W=1280, H=960):
    """מפת נייר של האזור (מזרח הים התיכון) לתיק המחקר"""
    land = land_mask(W, H, 24, 64, 12, 42)
    n = fbm(W, H, base=20, octaves=4, seed=21)
    paper = mix(hexc("#e8dcc0"), hexc("#f3ead6"), n)
    sea = mix(hexc("#9fbcc6"), hexc("#b7d0d6"), n)
    col = np.where(land[..., None], paper, sea)
    # קווי קואורדינטות
    y, x = np.mgrid[0:H, 0:W]
    grid = ((x % 96) < 1.5) | ((y % 96) < 1.5)
    col = np.where(grid[..., None], col * 0.88, col)
    # קו חוף כהה מעט
    edge = land ^ np.roll(land, 1, axis=0) | land ^ np.roll(land, 1, axis=1)
    col = np.where(edge[..., None], col * 0.6, col)
    # מסלולים אדומים ונקודות
    rng = np.random.default_rng(5)
    for _ in range(5):
        p = rng.random(2) * [W, H]
        q = rng.random(2) * [W, H]
        t = np.linspace(0, 1, 900)
        c = (p[None] * (1 - t)[:, None] + q[None] * t[:, None] + np.sin(t * 6.3)[:, None] * rng.normal(0, 40, 2))
        for px, py in c.astype(int):
            if 2 <= px < W - 2 and 2 <= py < H - 2:
                col[py - 1 : py + 2, px - 1 : px + 2] = hexc("#9a3a2c")
    for _ in range(9):
        px, py = (rng.random(2) * [W - 20, H - 20] + 10).astype(int)
        col[(y - py) ** 2 + (x - px) ** 2 < 49] = hexc("#7c6426")
    return col


def aerial(kind, W=640, H=480, seed=0):
    """תצלום אוויר מסוגנן בגווני אפור — עיר, מתחם או נמל"""
    rng = np.random.default_rng(seed)
    n = fbm(W, H, base=16, octaves=5, seed=seed)
    img = 0.42 + 0.25 * n
    y, x = np.mgrid[0:H, 0:W]
    if kind == "port":
        water = x > W * (0.42 + 0.06 * np.sin(y / H * 5))
        img = np.where(water, 0.18 + 0.06 * n, img)
        for i in range(6):  # מזחים
            yy = int(H * (0.12 + i * 0.14))
            img[yy : yy + 10, int(W * 0.42) : int(W * (0.62 + 0.05 * (i % 3)))] = 0.82
            for s in range(rng.integers(1, 4)):  # ספינות
                sx = int(W * (0.5 + 0.1 * s))
                img[yy + 14 : yy + 28, sx : sx + 46] = 0.7 + 0.1 * rng.random()
    blocks = {"city": 26, "compound": 10, "port": 14}[kind]
    for _ in range(blocks * 6):
        bw, bh = rng.integers(10, 46, 2)
        bx, by = rng.integers(0, W - bw), rng.integers(0, H - bh)
        if kind == "port" and bx > W * 0.4:
            continue
        img[by : by + bh, bx : bx + bw] = 0.55 + 0.35 * rng.random()
        img[by + bh : by + bh + 4, bx + 3 : bx + bw + 3] *= 0.6  # צל
    for k in range(0, W, 64 if kind == "city" else 120):  # כבישים
        img[:, k : k + 5] = 0.72
    for k in range(0, H, 64 if kind == "city" else 140):
        img[k : k + 5, :] = 0.72
    if kind == "compound":
        cx, cy, rw, rh = W // 2, H // 2, 150, 105
        wall = (np.abs(np.abs(x - cx) - rw) < 4) & (np.abs(y - cy) < rh) | (np.abs(np.abs(y - cy) - rh) < 4) & (np.abs(x - cx) < rw)
        img = np.where(wall, 0.9, img)
        inner = (np.abs(x - cx) < rw - 10) & (np.abs(y - cy) < rh - 10)
        img = np.where(inner, 0.5 + 0.2 * n, img)
        for bx, by, bw, bh in [(-90, -60, 70, 40), (20, -60, 60, 50), (-90, 20, 50, 50), (10, 20, 90, 45)]:
            img[cy + by : cy + by + bh, cx + bx : cx + bx + bw] = 0.83
    img = np.clip(img + rng.normal(0, 0.03, img.shape), 0, 1)
    v = 1 - 0.35 * (((x / W - 0.5) ** 2 + (y / H - 0.5) ** 2) * 2.2)
    img = img * v
    col = np.repeat(img[..., None], 3, axis=2) * hexc("#f2ecdf")
    b = 14  # שוליים לבנים של הדפסה
    col[:b], col[-b:], col[:, :b], col[:, -b:] = 0.95, 0.95, 0.95, 0.95
    return col


def tex_silhouette(W=480, H=600):
    """צללית גנרית של ראש וכתפיים — לא אדם אמיתי"""
    xs = np.mgrid[0:H, 0:W][1] / W
    ys = np.mgrid[0:H, 0:W][0] / H
    bg = 0.62 + 0.22 * (1 - ys) + 0.04 * fbm(W, H, 8, 3, 31)
    head = ((xs - 0.5) / 0.17) ** 2 + ((ys - 0.38) / 0.2) ** 2 < 1
    neck = (np.abs(xs - 0.5) < 0.085) & (ys > 0.5) & (ys < 0.66)
    shoulders = ((xs - 0.5) / 0.46) ** 2 + ((ys - 1.02) / 0.4) ** 2 < 1
    fig = head | neck | shoulders
    img = np.where(fig, 0.13, bg)
    col = np.repeat(img[..., None], 3, axis=2)
    b = 16
    col[:b], col[-b:], col[:, :b], col[:, -b:] = 0.94, 0.94, 0.94, 0.94
    return col


def tex_notebook(W=512, H=640, seed=9):
    col = tex_paper(W, H, "#f1e9d6", seed, lines=22)
    rng = np.random.default_rng(seed)
    ink = hexc("#23365a")
    for row in range(3, 20):
        yy = int(H * (0.08 + row * (0.87 / 22))) - 4
        x = int(W * 0.08)
        end = int(W * (0.55 + 0.38 * rng.random()))
        while x < end:
            wlen = rng.integers(14, 48)
            t = np.arange(wlen)
            amp = rng.uniform(2, 5)
            ys = (yy - np.abs(np.sin(t * rng.uniform(0.4, 0.9))) * amp).astype(int)
            col[ys, x + t] = ink
            col[ys - 1, x + t] = ink * 1.2
            x += wlen + rng.integers(6, 14)
    return col


def tex_rug(W=1024, H=768):
    y, x = np.mgrid[0:H, 0:W]
    u, v = x / W, y / H
    n = fbm(W, H, 32, 4, 41)
    col = mix(hexc("#16233a"), hexc("#1f3150"), n)
    d = np.minimum(np.minimum(u, 1 - u) * W / H, np.minimum(v, 1 - v))
    col = np.where(((d > 0.03) & (d < 0.07))[..., None], mix(hexc("#7a2b22"), hexc("#94402e"), n), col)
    col = np.where(((d > 0.075) & (d < 0.085))[..., None], hexc("#b8964f") * (0.8 + 0.3 * n)[..., None], col)
    cx, cy = u - 0.5, (v - 0.5) * H / W
    r = np.sqrt(cx ** 2 + cy ** 2)
    ang = np.arctan2(cy, cx)
    medal = r < 0.16 + 0.025 * np.cos(ang * 8)
    col = np.where(medal[..., None], mix(hexc("#6f2a22"), hexc("#a3522f"), n), col)
    col = np.where(((r > 0.1) & (r < 0.108))[..., None], hexc("#c4a347"), col)
    return col * (0.85 + 0.15 * fbm(W, H, 200, 1, 42))[..., None]


def tex_wall(W=512, H=512):
    return tex_noise_color("#cbb89a", 0.06, W, H, 51, 16)


def tex_book(color, W=128, H=256, seed=60):
    col = tex_noise_color(color, 0.08, W, H, seed, 12)
    col[int(H * 0.12) : int(H * 0.15)] = hexc("#b8964f")
    col[int(H * 0.85) : int(H * 0.88)] = hexc("#b8964f")
    return col


# ============================================================
# חומרים
# ============================================================
def material(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, image=None, emission=None,
             strength=1.0, transmission=0.0, alpha=None, coat=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["IOR"].default_value = ior
    if transmission:
        p.inputs["Transmission Weight"].default_value = transmission
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.08
    if emission is not None:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = strength
    if alpha is not None:
        p.inputs["Alpha"].default_value = alpha
    if image is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if emission is not None:
            # משטח מאיר שהאור שלו הוא התמונה עצמה (החלונות)
            nt.links.new(t.outputs["Color"], p.inputs["Emission Color"])
    return m


def img_mat(name, rgb, rough=0.6, metal=0.0, coat=0.0):
    return material(name, rough=rough, metal=metal, image=save_image(name, rgb), coat=coat)


# ============================================================
# גאומטריה
# ============================================================
def link(obj):
    if obj.name not in scene.collection.objects:
        scene.collection.objects.link(obj)
    return obj


def finish(obj, name, mat=None, bevel=0.0, segments=3, smooth=True):
    obj.name = name
    obj.data.name = name
    if mat is not None:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    if bevel:
        m = obj.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = segments
        m.limit_method = "ANGLE"
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
        if bevel:
            try:
                obj.modifiers.new("smooth", "WEIGHTED_NORMAL")
            except Exception:
                pass
    return obj


def apply_scale(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.select_set(False)


def box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.004, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    apply_scale(o)
    return finish(o, name, mat, bevel, 2, smooth)


def cyl(name, r, depth, loc, rot=(0, 0, 0), mat=None, verts=64, bevel=0.0, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.active_object
    o = finish(o, name, mat, bevel, 3, smooth)
    flat_caps(o)
    return o


def flat_caps(o):
    """מכסים שטוחים בצילינדר מוחלק — בלי זה ההחלקה מעגלת את פני השולחן"""
    for poly in o.data.polygons:
        if abs(poly.normal.z) > 0.9:
            poly.use_smooth = False


def sphere(name, r, loc, mat=None, seg=64, rings=32):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=rings)
    return finish(bpy.context.active_object, name, mat)


def torus(name, R, r, loc, rot=(0, 0, 0), mat=None, major=96, minor=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot,
                                     major_segments=major, minor_segments=minor)
    return finish(bpy.context.active_object, name, mat)


def plane(name, w, h, loc, rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = (w, h, 1)
    apply_scale(o)
    return finish(o, name, mat, smooth=False)


def sheet(name, w, h, loc, rot_z=0.0, mat=None, t=0.0015, tilt=(0, 0)):
    """דף או תצלום: קופסה דקה, UV של הצד העליון ממלא את כל הטקסטורה"""
    o = box(name, (w, h, t), loc, (tilt[0], tilt[1], rot_z), mat, bevel=0)
    planar_uv(o, w, h)
    return o


def planar_uv(o, w=None, h=None):
    """UV מישורי מלמעלה (XY מקומי) — מתאים לפני שולחן, דפים ותצלומים"""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    for f in bm.faces:
        for l in f.loops:
            co = l.vert.co
            if abs(f.normal.z) > 0.5:
                l[uv].uv = ((co.x - minx) / (maxx - minx), (co.y - miny) / (maxy - miny))
            else:
                ang = math.atan2(co.y, co.x)
                l[uv].uv = (ang / math.tau % 1, (co.z % 0.2) * 0.2)
    bm.to_mesh(me)
    bm.free()


def empty(name, loc):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    o.empty_display_size = 0.05
    return link(o)


def deg(a):
    return math.radians(a)


# ============================================================
# חומרים משותפים
# ============================================================
M = {}
M["wood"] = img_mat("wood_table", tex_wood(), rough=0.48, coat=0.3)
M["wood_dark"] = img_mat("wood_dark", tex_wood(512, 512, "#24150b", "#4a2e18", 5, 7), rough=0.5)
M["floor"] = img_mat("floor_parquet", tex_wood(1024, 1024, "#2b1a0f", "#5a3a22", 10, 13), rough=0.55)
M["rug"] = img_mat("rug", tex_rug(), rough=0.95)
M["wall"] = img_mat("wall", tex_wall(), rough=0.9)
M["leather"] = img_mat("leather_brown", tex_noise_color("#4a2a18", 0.14, 512, 512, 71, 40), rough=0.62)
M["leather_dark"] = img_mat("leather_dark", tex_noise_color("#2e1a10", 0.12, 512, 512, 72, 40), rough=0.6)
M["paper"] = img_mat("paper", tex_paper(), rough=0.85)
M["paper_ruled"] = img_mat("paper_ruled", tex_paper(512, 640, "#f2eadb", 5, lines=26), rough=0.85)
M["notebook"] = img_mat("notebook", tex_notebook(), rough=0.85)
M["map"] = img_mat("map_sheet", tex_map_sheet(), rough=0.8)
M["earth"] = material("earth", image=save_image("earth", tex_earth()), rough=0.55)
M["photo_city"] = img_mat("photo_city", aerial("city", seed=81), rough=0.35)
M["photo_compound"] = img_mat("photo_compound", aerial("compound", seed=82), rough=0.35)
M["photo_port"] = img_mat("photo_port", aerial("port", seed=83), rough=0.35)
M["photo_misc1"] = img_mat("photo_misc1", aerial("city", seed=84), rough=0.35)
M["photo_misc2"] = img_mat("photo_misc2", aerial("compound", seed=85), rough=0.35)
M["silhouette"] = img_mat("silhouette", tex_silhouette(), rough=0.4)
M["brass"] = material("brass", (0.78, 0.6, 0.3), rough=0.28, metal=1.0)
M["brass_dark"] = material("brass_dark", (0.55, 0.4, 0.2), rough=0.35, metal=1.0)
M["aluminum"] = material("aluminum", (0.78, 0.79, 0.8), rough=0.32, metal=1.0)
M["glass"] = material("glass", (0.95, 0.98, 1.0), rough=0.04, transmission=1.0, ior=1.3)
M["lightpanel"] = material("light_panel", (1, 1, 1), rough=0.4, emission=(1.0, 0.97, 0.92), strength=1.6)
M["teal_glow"] = material("teal_glow", (0.09, 0.6, 0.6), emission=(0.09, 0.6, 0.6), strength=3.0)
M["window"] = material("window_light", rough=0.9, image=save_image("window_light", tex_window()), emission=(1, 1, 1), strength=1.6)
M["ink"] = material("ink_black", (0.03, 0.03, 0.035), rough=0.3)
M["ceramic"] = material("ceramic", (0.92, 0.9, 0.85), rough=0.25)
M["stone"] = material("stone_pot", (0.62, 0.6, 0.55), rough=0.8)
M["leaf"] = material("leaf", (0.16, 0.25, 0.12), rough=0.6)
M["tag"] = material("tag_paper", (0.96, 0.9, 0.7), rough=0.8)
M["tab"] = material("tab_paper", (0.93, 0.89, 0.8), rough=0.8)
M["highlight_y"] = material("marker_yellow", (0.9, 0.75, 0.15), rough=0.4)
M["highlight_g"] = material("marker_green", (0.35, 0.6, 0.25), rough=0.4)
books = ["#4a2318", "#1f3a4a", "#3d3a2a", "#5a4a2a", "#2a2f3a", "#6b2b20"]
M["books"] = [img_mat(f"book_{i}", tex_book(c, seed=60 + i), rough=0.6) for i, c in enumerate(books)]


# ============================================================
# החדר
# ============================================================
floor = plane("Room_Floor", 14, 14, (0, 1.5, 0), mat=M["floor"])
planar_uv(floor)
rug = sheet("Room_Rug", 4.6, 3.6, (0, 0.2, 0.004), mat=M["rug"], t=0.008)
wall = plane("Room_WallBack", 14, 5, (0, 5.2, 2.5), (deg(90), 0, 0), M["wall"])
wall_r = plane("Room_WallRight", 12, 5, (5.6, 0, 2.5), (deg(90), 0, deg(90)), M["wall"])
# חלונות גבוהים — מקור האור החם של החדר
for i, x in enumerate([0.6, 2.2, 3.8]):
    plane(f"Room_Window_{i}", 1.3, 3.0, (x, 5.18, 1.9), (deg(90), 0, 0), M["window"])
    box(f"Room_WindowFrame_{i}", (1.42, 0.06, 0.08), (x, 5.15, 0.38), mat=M["wood_dark"])
for i, y in enumerate([3.6, 1.8, 0.0]):
    plane(f"Room_WindowSide_{i}", 1.3, 3.0, (5.58, y, 1.9), (deg(90), 0, deg(90)), M["window"])
# ספרייה בצד שמאל מאחור
shelf_x, shelf_y = -2.6, 4.7
box("Room_Shelf", (2.4, 0.45, 2.6), (shelf_x, shelf_y, 1.3), mat=M["wood_dark"], bevel=0.01)
rng = np.random.default_rng(91)
for s in range(5):
    z = 0.32 + s * 0.48
    x = shelf_x - 1.08
    while x < shelf_x + 1.05:
        w = rng.uniform(0.03, 0.06)
        h = rng.uniform(0.26, 0.38)
        box(f"Room_ShelfBook_{s}_{int(x*1000)}", (w, 0.3, h), (x + w / 2, shelf_y - 0.2, z + h / 2),
            mat=M["books"][rng.integers(0, len(books))], bevel=0)
        x += w + 0.004
# עציצים גדולים בחדר
for i, (px, py, s) in enumerate([(-1.6, 4.6, 1.0), (3.0, 4.5, 1.15), (-3.6, 2.2, 0.9)]):
    cyl(f"Room_Pot_{i}", 0.26 * s, 0.5 * s, (px, py, 0.25 * s), mat=M["stone"], bevel=0.02)
    for k in range(26):
        a = k * 2.399
        h = (0.55 + 0.9 * (k / 26)) * s
        r = 0.08 + 0.32 * (1 - k / 26) * s
        leaf = sphere(f"Room_Leaf_{i}_{k}", 0.1 * s, (px + math.cos(a) * r, py + math.sin(a) * r, 0.5 * s + h),
                      M["leaf"], 10, 6)
        leaf.scale = (1.0, 0.35, 0.12)
        leaf.rotation_euler = (deg(rng.uniform(-40, 40)), deg(rng.uniform(-30, 30)), a)

# ============================================================
# השולחן
# ============================================================
top = cyl("Table_Top", R_TABLE, 0.06, (0, 0, TOP - 0.03), mat=M["wood"], verts=160, bevel=0.012)
planar_uv(top)
cyl("Table_Apron", R_TABLE - 0.12, 0.1, (0, 0, TOP - 0.11), mat=M["wood_dark"], verts=96)
cyl("Table_Pedestal", 0.16, 0.62, (0, 0, 0.37), mat=M["wood_dark"], verts=48, bevel=0.01)
cyl("Table_Foot", 0.62, 0.05, (0, 0, 0.03), mat=M["wood_dark"], verts=64, bevel=0.012)

# כיסאות סביב השולחן
for i, a in enumerate([62, 118, 212, 248, 292, 328]):
    r = R_TABLE + 0.42
    cx, cy = math.cos(deg(a)) * r, math.sin(deg(a)) * r
    face = deg(a) + deg(90)
    box(f"Chair_Seat_{i}", (0.5, 0.48, 0.1), (cx, cy, 0.48), (0, 0, face), M["leather"], 0.045, True)
    bx, by = math.cos(deg(a)) * (r + 0.22), math.sin(deg(a)) * (r + 0.22)
    box(f"Chair_Back_{i}", (0.52, 0.1, 0.6), (bx, by, 0.86), (deg(-8) if a < 180 else deg(8), 0, face),
        M["leather"], 0.05, True)
    # מסגרת עץ דקה סביב הגב — מבדילה את הכיסא מקופסה
    box(f"Chair_Frame_{i}", (0.56, 0.06, 0.05), (bx, by, 1.17), (deg(-8) if a < 180 else deg(8), 0, face),
        M["wood_dark"], 0.02, True)

# ============================================================
# תחנה 1 — הגישה המערכתית: כדור זכוכית על בסיס פליז
# ============================================================
GX, GY = 0.0, 0.58
base_z = TOP
cyl("Globe_Base1", 0.21, 0.035, (GX, GY, base_z + 0.0175), mat=M["brass"], bevel=0.008)
cyl("Globe_Base2", 0.18, 0.04, (GX, GY, base_z + 0.055), mat=M["brass_dark"], bevel=0.006)
cyl("Globe_Base3", 0.14, 0.03, (GX, GY, base_z + 0.09), mat=M["brass"], bevel=0.006)
torus("Globe_Collar", 0.12, 0.012, (GX, GY, base_z + 0.108), mat=M["brass"])
GZ = base_z + 0.1 + 0.33
sphere("Globe_Earth", 0.235, (GX, GY, GZ), M["earth"], 72, 36)
sphere("Globe_Glass", 0.33, (GX, GY, GZ), M["glass"], 72, 36)
torus("Globe_Ring", 0.3, 0.005, (GX, GY, base_z + 0.002), mat=M["teal_glow"], major=128, minor=8)
empty("Anchor_Systemic", (GX, GY, GZ))
empty("Anchor_Systemic_Hotspot", (GX, GY - 0.32, base_z + 0.02))

# ============================================================
# תחנה 2 — הגישה המדעית: שולחן אור עם שלוש השערות
# ============================================================
LX, LY, LROT = 0.86, -0.12, deg(-16)
ltop = TOP + 0.03
tray = box("LightTable_Tray", (0.86, 0.62, 0.03), (LX, LY, TOP + 0.015), (0, 0, LROT), M["aluminum"], 0.012, True)
panel = sheet("LightTable_Panel", 0.8, 0.56, (LX, LY, ltop + 0.0005), LROT, M["lightpanel"], t=0.001)


def on_tray(dx, dy, dz=0.0):
    """נקודה על שולחן האור במערכת הצירים שלו (מסובבת)"""
    c, s = math.cos(LROT), math.sin(LROT)
    return (LX + dx * c - dy * s, LY + dx * s + dy * c, ltop + 0.002 + dz)


for k, (key, photo) in enumerate([("A", "photo_city"), ("B", "photo_compound"), ("C", "photo_port")]):
    # ב-RTL אפשרות א' בימין: ‎+X הוא ימין המסך
    dx = 0.25 - k * 0.25
    loc = on_tray(dx, 0.1, 0.002)
    card = sheet(f"Hyp_Card_{key}", 0.2, 0.15, loc, LROT + deg((k - 1) * 2), M[photo], t=0.0015)
    sheet(f"Hyp_Tag_{key}", 0.13, 0.035, on_tray(dx, 0.195, 0.004), LROT + deg((k - 1) * -3), M["tag"], t=0.001)
    sphere(f"Hyp_Pin_{key}", 0.008, on_tray(dx + 0.07, 0.205, 0.008), M["brass"], 16, 8)
    empty(f"Anchor_Hyp_{key}", on_tray(dx, 0.1, 0.004))
    empty(f"Anchor_HypTag_{key}", on_tray(dx, 0.195, 0.006))
# אזור הידיעות — חזית שולחן האור (הפתקים נוצרים בקוד)
empty("Anchor_Notes", on_tray(0, -0.15, 0.004))
# קישוטים על השוליים
for i, (dx, dy, rot) in enumerate([(-0.33, -0.22, 20), (0.34, -0.25, -12)]):
    sheet(f"LightTable_Paper_{i}", 0.12, 0.16, on_tray(dx, dy, 0.001), LROT + deg(rot), M["paper_ruled"], t=0.001)
for i, (mat, dx) in enumerate([("highlight_y", 0.36), ("highlight_g", 0.39)]):
    cyl(f"LightTable_Marker_{i}", 0.008, 0.12, on_tray(dx, -0.06 + i * 0.03, 0.009), (deg(90), 0, LROT + deg(70)), M[mat], 16)
empty("Anchor_Scientific", on_tray(0, 0, 0))
empty("Anchor_Scientific_Hotspot", on_tray(0.05, -0.36, -0.01))
# כוס עטים ליד שולחן האור
cyl("Prop_PenCupR", 0.04, 0.11, (1.36, 0.28, TOP + 0.055), mat=M["leather_dark"])
for i in range(4):
    cyl(f"Prop_PenR_{i}", 0.005, 0.16, (1.36 + (i - 1.5) * 0.012, 0.28 + (i % 2) * 0.01, TOP + 0.12),
        (deg(8 * (i - 1.5)), deg(5), 0), M["ink"], 12)

# ============================================================
# תחנה 3 — הגישה ההומנית: תיק המנהיג
# ============================================================
DX, DY, DROT = -0.86, -0.1, deg(14)
dtop = TOP + 0.012


def on_dossier(dx, dy, dz=0.0):
    c, s = math.cos(DROT), math.sin(DROT)
    return (DX + dx * c - dy * s, DY + dx * s + dy * c, dtop + dz)


box("Dossier_Cover", (0.8, 0.56, 0.012), (DX, DY, TOP + 0.006), (0, 0, DROT), M["leather"], 0.006, True)
box("Dossier_Spine", (0.03, 0.56, 0.02), on_dossier(0, 0, 0.004), (0, 0, DROT), M["leather_dark"], 0.006, True)
# ערימות דפים משני צדי השדרה
box("Dossier_StackL", (0.36, 0.5, 0.016), on_dossier(-0.19, 0, 0.008), (0, 0, DROT), M["paper"], 0.003)
box("Dossier_StackR", (0.36, 0.5, 0.016), on_dossier(0.19, 0, 0.008), (0, 0, DROT), M["paper"], 0.003)
sheet("Dossier_PageLeft", 0.35, 0.49, on_dossier(-0.19, 0, 0.0172), DROT, M["paper_ruled"], t=0.0008)
sheet("Dossier_PageRight", 0.35, 0.49, on_dossier(0.19, 0, 0.0172), DROT, M["paper_ruled"], t=0.0008)
sheet("Dossier_Photo", 0.14, 0.175, on_dossier(-0.24, 0.12, 0.019), DROT + deg(-3), M["silhouette"], t=0.0012)
torus("Dossier_Clip", 0.012, 0.0018, on_dossier(-0.19, 0.205, 0.02), (deg(90), 0, DROT), M["aluminum"], 32, 8)
# ארבע לשוניות השכבות בשולי הדף הימני — הקוד מזיז ומאיר אותן
for k, key in enumerate(["culture", "worldview", "relations", "experience"]):
    loc = on_dossier(0.385, 0.17 - k * 0.115, 0.009 + k * 0.0012)
    box(f"Dossier_Tab_{key}", (0.075, 0.1, 0.003), loc, (0, 0, DROT), M["tab"], 0.003, True)
    empty(f"Anchor_Tab_{key}", (loc[0], loc[1], loc[2] + 0.004))
empty("Anchor_PageLeft", on_dossier(-0.19, -0.07, 0.019))
empty("Anchor_PageRight", on_dossier(0.19, 0.0, 0.019))
empty("Anchor_Humanistic", on_dossier(0, 0, 0))
empty("Anchor_Humanistic_Hotspot", on_dossier(-0.08, -0.36, -0.01))
# מחברת ועט מול התיק, כוס קפה ומגדלת קטנה
nb = sheet("Prop_Notebook", 0.24, 0.3, (-0.62, -0.62, TOP + 0.006), deg(-22), M["notebook"], t=0.01)
cyl("Prop_NotebookPen", 0.006, 0.15, (-0.58, -0.6, TOP + 0.016), (deg(90), 0, deg(40)), M["ink"], 16)
cyl("Prop_Cup", 0.045, 0.09, (-1.18, -0.42, TOP + 0.045), mat=M["ceramic"])
cyl("Prop_Coffee", 0.04, 0.002, (-1.18, -0.42, TOP + 0.082), mat=material("coffee", (0.12, 0.06, 0.03), rough=0.1))
torus("Prop_CupHandle", 0.024, 0.006, (-1.23, -0.42, TOP + 0.05), (deg(90), 0, 0), M["ceramic"], 32, 8)

# ============================================================
# תיק המחקר המרכזי
# ============================================================
CX, CY = 0.0, -0.18
box("CaseFile_Folder", (0.74, 0.52, 0.01), (CX, CY, TOP + 0.005), (0, 0, deg(-2)), M["leather"], 0.006, True)
sheet("CaseFile_Map", 0.68, 0.48, (CX, CY, TOP + 0.0115), deg(-2), M["map"], t=0.0008)
for i, (dx, dy, rot, mat) in enumerate([(-0.24, 0.14, 6, "photo_misc1"), (0.22, 0.15, -5, "photo_misc2"),
                                         (-0.2, -0.12, -4, "photo_city"), (0.26, -0.1, 7, "photo_port")]):
    sheet(f"CaseFile_Photo_{i}", 0.15, 0.11, (CX + dx, CY + dy, TOP + 0.0135 + i * 0.0006), deg(rot), M[mat], t=0.0012)
# זכוכית מגדלת ומצפן על המפה
mg = (CX + 0.06, CY - 0.07, TOP + 0.03)
torus("CaseFile_LensRim", 0.06, 0.007, mg, (0, 0, 0), M["brass"], 64, 12)
cyl("CaseFile_Lens", 0.058, 0.004, mg, mat=M["glass"], verts=48)
cyl("CaseFile_LensHandle", 0.012, 0.16, (CX + 0.17, CY - 0.17, TOP + 0.02), (deg(90), 0, deg(48)), M["ink"], 24, 0.003)
cyl("CaseFile_Compass", 0.035, 0.012, (CX + 0.2, CY + 0.02, TOP + 0.02), mat=M["brass"], bevel=0.003)
cyl("CaseFile_Pen", 0.006, 0.17, (CX + 0.12, CY - 0.33, TOP + 0.006), (deg(90), 0, deg(-62)), M["brass_dark"], 16)
empty("Anchor_CaseFile", (CX, CY, TOP + 0.02))

# ============================================================
# חפצים ברקע השולחן
# ============================================================
for i, (h, c) in enumerate([(0.05, 0), (0.04, 1), (0.045, 2)]):
    box(f"Prop_Book_{i}", (0.3 - i * 0.02, 0.22, h), (-0.86, 0.62, TOP + 0.025 + i * 0.047),
        (0, 0, deg(-10 + i * 7)), M["books"][c], 0.004)
cyl("Prop_PenCupL", 0.04, 0.11, (-0.52, 0.66, TOP + 0.055), mat=M["brass"])
for i in range(5):
    cyl(f"Prop_PenL_{i}", 0.005, 0.17, (-0.52 + (i - 2) * 0.012, 0.66 + (i % 2) * 0.01, TOP + 0.13),
        (deg(6 * (i - 2)), deg(-4), 0), M["ink"], 12)
# כדור ארמילרי
AX, AY = -0.32, 0.86
cyl("Prop_ArmBase", 0.06, 0.02, (AX, AY, TOP + 0.01), mat=M["brass"])
cyl("Prop_ArmStem", 0.008, 0.16, (AX, AY, TOP + 0.09), mat=M["brass"], verts=16)
for i, rot in enumerate([(0, 0, 0), (deg(90), 0, 0), (deg(90), 0, deg(90)), (deg(23), 0, deg(30))]):
    torus(f"Prop_ArmRing_{i}", 0.09, 0.004, (AX, AY, TOP + 0.26), rot, M["brass"], 64, 8)
# עציץ קטן על השולחן
cyl("Prop_PlantPot", 0.07, 0.12, (-1.12, 0.38, TOP + 0.06), mat=M["stone"], bevel=0.006)
for k in range(18):
    a = k * 2.399
    r = 0.02 + 0.07 * (k / 18)
    lf = sphere(f"Prop_PlantLeaf_{k}", 0.035, (-1.12 + math.cos(a) * r, 0.38 + math.sin(a) * r, TOP + 0.16 + 0.12 * (1 - k / 18)), M["leaf"], 10, 6)
    lf.scale = (1, 0.35, 0.1)
    lf.rotation_euler = (0, deg(20), a)

# ============================================================
# איחוד: חפצים סטטיים (חדר, כיסאות, חפצי רקע) מתאחדים לרשת אחת לכל חומר.
# כך הדפדפן מצייר עשרות אובייקטים ולא מאות. אובייקטי התחנות ותיק המחקר
# נשארים נפרדים — הקוד ניגש אליהם בשמם.
# ============================================================
STATIC = ('Room', 'Prop', 'Chair', 'Table')
groups = {}
for o in list(scene.objects):
    if o.type != 'MESH' or o.name.split('_')[0] not in STATIC or o.name == 'Table_Top':
        continue
    key = (o.name.split('_')[0], o.data.materials[0].name if o.data.materials else '')
    groups.setdefault(key, []).append(o)
for (prefix, mat), objs in groups.items():
    if len(objs) < 2:
        continue
    for o in scene.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = f'{prefix}_Merged_{mat}'
    joined.data.name = joined.name

# ============================================================
# ייצוא
# ============================================================
for o in scene.objects:
    o.select_set(False)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_image_format="JPEG",
    export_jpeg_quality=82,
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
