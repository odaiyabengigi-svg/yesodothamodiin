"""
שולחן תכנון המערכה — בניית המודל ב-Blender (מצב רקע, בלי ממשק).

    node scripts/campaign-table/build-model.mjs             # GLB + מפה דו־ממדית
    node scripts/campaign-table/build-model.mjs --preview   # רק טקסטורת המפה, לבדיקה מהירה

הסקריפט בונה מאפס שולחן עץ, ועליו מפה תלת־ממדית של אזור בדיוני — הרים,
נהר ואגם, דרכים, שלושה מוקדים וצומת מקשר — וארבעת כלי העבודה של
"בנו את המערכה": סמן המטרה, טבעת הגבולות, זכוכית המגדלת ושכבות המידע,
והמסלול. כל הטקסטורות נוצרות כאן ב-numpy. אין במפה שמות מקומות, סמלים
לאומיים או מפה של מדינה אמיתית.

מקור הפריסה: src/features/campaign-table/layout.json — אותו קובץ שממנו
הסצנה והמפה הדו־ממדית קוראות את מיקומי המוקדים, המסלולים והשכבות.

התוצרים:
  public/models/campaign-planning-table.glb  — המודל (Draco, טקסטורות JPEG עד 2K)
  public/models/campaign-planning-map.jpg    — המפה במבט על, לתצוגה ללא WebGL

שמות האובייקטים הם החוזה עם הקוד (src/features/campaign-table/three):
CampaignTable, TerrainMap, ObjectiveMarker, BoundaryRing, IntelLens,
CapabilityLayer, ConnectionLayer, WeaknessLayer, WeakPoint, ConceptRoute,
Location_A, Location_B, Location_C — ונקודות עיגון (Empty) בשם Anchor_*.

צירים: ב-Blender ‏Z למעלה; המצלמה עומדת בצד ‎-Y ומביטה אל ‎+Y, ולכן ‎+X הוא
ימין המסך והצד הרחוק של המפה הוא ‎+Y. בייצוא ל-glTF ‏Z הופך ל-Y.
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
LAYOUT_PATH = os.path.join(PROJECT, "src", "features", "campaign-table", "layout.json")
OUT = os.path.join(PROJECT, "public", "models", "campaign-planning-table.glb")
OUT_2D = os.path.join(PROJECT, "public", "models", "campaign-planning-map.jpg")
ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
PREVIEW = "--preview" in ARGS
TEX = tempfile.mkdtemp(prefix="campaign-table-")

with open(LAYOUT_PATH, encoding="utf8") as f:
    L = json.load(f)

MAP_W = L["map"]["width"]
MAP_D = L["map"]["depth"]
MARGIN = L["map"]["margin"]
RELIEF = L["map"]["relief"]
PAPER_Z = 0.0016  # פני הנייר של המפה מעל משטח השולחן (z=0)

# טקסטורת המפה (בדיוק ביחס המפה) ורשת הקודקודים של התבליט
TW, TH = 2048, 1422
GW, GH = 241, 168


def uv_to_xy(u, v):
    """נקודה במפה (u משמאל לימין, v מן הצד הרחוק לקרוב) אל העולם של Blender"""
    return (u - 0.5) * MAP_W, (0.5 - v) * MAP_D


def uv_np(p):
    return np.array([p[0] * MAP_W, p[1] * MAP_D])  # מרחק בעולם, מקור בפינה הרחוקה-שמאלית


# ============================================================
# ניקוי
# ============================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ============================================================
# רעש ועזרי טקסטורה (numpy) — מערכים (H, W) או (H, W, 3), השורה הראשונה למעלה
# ============================================================
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def bilinear(grid, W, H):
    gh, gw = grid.shape
    ys = np.linspace(0, gh - 1.001, H)
    xs = np.linspace(0, gw - 1.001, W)
    y0 = np.floor(ys).astype(int)
    x0 = np.floor(xs).astype(int)
    fy = ys - y0
    fx = xs - x0
    fy = (fy * fy * (3 - 2 * fy))[:, None]
    fx = (fx * fx * (3 - 2 * fx))[None, :]
    a = grid[y0][:, x0]
    b = grid[y0][:, x0 + 1]
    c = grid[y0 + 1][:, x0]
    d = grid[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(W, H, base=4, octaves=5, seed=0, gain=0.5):
    """רעש רב־קנה־מידה, מנורמל ל-0..1"""
    r = np.random.default_rng(seed)
    out = np.zeros((H, W))
    amp = 1.0
    for o in range(octaves):
        n = int(base * 2 ** o)
        g = r.random((max(2, int(n * H / W)) + 2, n + 2))
        out += amp * bilinear(g, W, H)
        amp *= gain
    lo, hi = out.min(), out.max()
    return (out - lo) / (hi - lo)


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])


def mix(c0, c1, t):
    c0 = np.asarray(c0, dtype=float)
    c1 = np.asarray(c1, dtype=float)
    return c0 + (c1 - c0) * np.asarray(t)[..., None]


def ramp(t, stops):
    """צבע לפי ערך: stops = [(t, "#hex"), ...] בסדר עולה"""
    out = np.zeros(t.shape + (3,))
    out[...] = hexc(stops[0][1])
    for (t0, c0), (t1, c1) in zip(stops[:-1], stops[1:]):
        k = np.clip((t - t0) / (t1 - t0), 0, 1)
        sel = t >= t0
        out[sel] = mix(hexc(c0), hexc(c1), k[sel])
    return out


def catmull(points, per=24):
    """Catmull-Rom אחיד דרך כל הנקודות (ובקצוות — נקודת רפאים משוכפלת).
    אותה נוסחה בדיוק משמשת את המפה הדו־ממדית (ui/MapFallback.jsx)."""
    P = [np.asarray(p, dtype=float) for p in points]
    P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(per):
            t = k / per
            t2, t3 = t * t, t * t * t
            out.append(
                0.5
                * (
                    (2 * p1)
                    + (-p0 + p2) * t
                    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                    + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
                )
            )
    out.append(P[-2])
    return np.array(out)


def resample(path, step):
    """נקודות במרווחים שווים (במטרים) לאורך קו שבור"""
    seg = np.linalg.norm(np.diff(path, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    n = max(2, int(s[-1] / step) + 1)
    t = np.linspace(0, s[-1], n)
    x = np.interp(t, s, path[:, 0])
    y = np.interp(t, s, path[:, 1])
    return np.stack([x, y], axis=1)


def dist_to_path(XX, YY, path):
    """מרחק מכל פיקסל אל קו שבור (במטרים). XX, YY ב-1 רזולוציה כלשהי"""
    d = np.full(XX.shape, 1e9)
    for a, b in zip(path[:-1], path[1:]):
        ab = b - a
        L2 = max(float(ab @ ab), 1e-12)
        t = np.clip(((XX - a[0]) * ab[0] + (YY - a[1]) * ab[1]) / L2, 0, 1)
        px = a[0] + t * ab[0]
        py = a[1] + t * ab[1]
        d = np.minimum(d, np.hypot(XX - px, YY - py))
    return d


def upsample(a, W, H):
    """הגדלה דו־ליניארית (בלי החלקה של smoothstep)"""
    gh, gw = a.shape
    ys = np.linspace(0, gh - 1, H)
    xs = np.linspace(0, gw - 1, W)
    y0 = np.clip(np.floor(ys).astype(int), 0, gh - 2)
    x0 = np.clip(np.floor(xs).astype(int), 0, gw - 2)
    fy = (ys - y0)[:, None]
    fx = (xs - x0)[None, :]
    A = a[y0][:, x0]
    B = a[y0][:, x0 + 1]
    C = a[y0 + 1][:, x0]
    D = a[y0 + 1][:, x0 + 1]
    return (A * (1 - fx) + B * fx) * (1 - fy) + (C * (1 - fx) + D * fx) * fy


def grid_xy(W, H):
    """קואורדינטות העולם (מן הפינה הרחוקה-שמאלית) של מרכזי הפיקסלים"""
    X = (np.arange(W) + 0.5) / W * MAP_W
    Y = (np.arange(H) + 0.5) / H * MAP_D
    return np.meshgrid(X, Y)


# ============================================================
# המפה — גובה, מים ודרכים
# ============================================================
def path_m(points, per=24):
    """נתיב ב-(u, v) → נקודות בעולם (מטרים מן הפינה הרחוקה-שמאלית)"""
    return np.array([uv_np(p) for p in catmull(points, per)])


def meander(path, amp, seed):
    """פיתול טבעי: היסט קטן לאורך הנורמל, שמשתנה ברכות לאורך הנתיב"""
    p = resample(path, 0.002)
    t = np.diff(p, axis=0, append=p[-1:] + (p[-1:] - p[-2:-1]))
    t = t / np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    nrm = np.stack([-t[:, 1], t[:, 0]], axis=1)
    r = np.random.default_rng(seed)
    k = np.arange(len(p))
    off = sum(a * np.sin(k * f + r.uniform(0, 6.28)) for a, f in [(1.0, 0.021), (0.55, 0.047), (0.3, 0.11)])
    off *= amp / 1.85
    off[:20] *= np.linspace(0, 1, 20)
    off[-20:] *= np.linspace(1, 0, 20)
    return p + nrm * off[:, None]


RIVER = meander(path_m(L["river"], 32), 0.0055, 5)
OUTFLOW = meander(path_m([L["river"][-1]] + L["outflow"], 32), 0.003, 6)
# יובלים — פלגים דקים שיורדים מן ההרים אל הנהר
STREAMS = [
    meander(path_m([[0.66, 0.12], [0.62, 0.2], [0.575, 0.26], [0.548, 0.28]], 24), 0.003, 7),
    meander(path_m([[0.84, 0.5], [0.74, 0.53], [0.66, 0.58], [0.6, 0.575]], 24), 0.003, 8),
    meander(path_m([[0.47, 0.06], [0.5, 0.16], [0.535, 0.24], [0.543, 0.25]], 24), 0.0025, 9),
]
LAKE_C = uv_np(L["lake"]["center"])
LAKE_R = np.array(L["lake"]["radius"]) * np.array([MAP_W, MAP_D])

# דרכים: דרך ראשית אחת בין המוקדים דרך הצומת והגשר, ודרכים משניות אל שולי המפה
loc = {k: v for k, v in L["locations"].items()}
J = L["junction"]
ROADS_MAIN = [
    [loc["B"], [0.37, 0.39], J],
    [J, [0.49, 0.468], L["bridge"], [0.64, 0.432], loc["A"]],
    [loc["C"], [0.44, 0.58], J],
]
ROADS_MINOR = [
    [loc["A"], [0.82, 0.3], [0.9, 0.22], [1.02, 0.19]],
    [loc["A"], [0.8, 0.52], [0.88, 0.63], [1.02, 0.69]],
    [loc["B"], [0.24, 0.26], [0.1, 0.31], [-0.02, 0.33]],
    [loc["B"], [0.4, 0.17], [0.43, 0.05], [0.44, -0.02]],
    [loc["C"], [0.41, 0.8], [0.37, 0.92], [0.36, 1.02]],
    [loc["C"], [0.56, 0.72], [0.63, 0.84], [0.66, 0.95], [0.67, 1.02]],
    [J, [0.3, 0.5], [0.16, 0.55], [-0.02, 0.57]],
]
TRACKS = [
    [[0.12, 0.08], [0.2, 0.14], [0.27, 0.27]],
    [[0.62, 0.05], [0.66, 0.16], [0.7, 0.3]],
    [[0.18, 0.95], [0.24, 0.84], [0.31, 0.76]],
    [[0.87, 0.95], [0.9, 0.8], [0.95, 0.62]],
]


def location_targets():
    """רמות (פלטו) שמיושרות לגובה נמוך: המוקדים, הצומת, הגשר ומקומות המנוחה
    של הכלים. (מרכז, רדיוס פנימי, רדיוס חיצוני, גובה מנורמל)"""
    t = []
    for k in "ABC":
        t.append((uv_np(loc[k]), 0.058, 0.11, 0.12))
    t.append((uv_np(J), 0.03, 0.07, 0.1))
    t.append((uv_np(L["bridge"]), 0.012, 0.03, 0.04))
    t.append((uv_np(L["objectiveRest"]), 0.05, 0.1, 0.1))
    tool = np.mean([uv_np(p) for p in L["routeTool"]], axis=0)
    t.append((tool, 0.06, 0.11, 0.06))
    return t


def heightfield(W, H):
    """גובה מנורמל (0..1) בכל פיקסל, ומסכת המים"""
    XX, YY = grid_xy(W, H)
    n_base = fbm(W, H, base=5, octaves=6, seed=3)
    n_ridge = fbm(W, H, base=7, octaves=7, seed=7, gain=0.52)
    n_fine = fbm(W, H, base=26, octaves=4, seed=11)
    ridged = (1 - np.abs(2 * n_ridge - 1)) ** 2.4
    ridged_fine = (1 - np.abs(2 * n_fine - 1)) ** 3

    # רכסי ההרים — כתמים גאוסיים (מרכז ב-u,v, סטיית תקן במטרים, עוצמה)
    blobs = [
        ((0.17, 0.19), (0.11, 0.1), 1.0),
        ((0.36, 0.07), (0.15, 0.055), 0.55),
        ((0.79, 0.15), (0.14, 0.085), 0.9),
        ((0.94, 0.47), (0.07, 0.14), 0.72),
        ((0.12, 0.42), (0.08, 0.09), 0.62),
        ((0.2, 0.84), (0.13, 0.075), 0.85),
        ((0.57, 0.95), (0.12, 0.04), 0.5),
        ((0.27, 0.43), (0.06, 0.05), 0.38),
        ((0.645, 0.31), (0.055, 0.055), 0.45),
        ((0.87, 0.71), (0.07, 0.06), 0.55),
        ((0.53, 0.6), (0.05, 0.045), 0.3),
    ]
    mask = np.zeros_like(XX)
    for (cu, cv), (sx, sy), a in blobs:
        cx, cy = cu * MAP_W, cv * MAP_D
        mask = np.maximum(mask, a * np.exp(-0.5 * (((XX - cx) / sx) ** 2 + ((YY - cy) / sy) ** 2)))
    mount = mask * (0.3 + 0.7 * ridged) * (0.78 + 0.44 * n_base) + 0.08 * mask * ridged_fine
    h = 0.07 + 0.09 * n_base + 0.03 * n_fine + mount

    # רמות
    for c, r0, r1, target in location_targets():
        d = np.hypot(XX - c[0], YY - c[1])
        w = 1 - smoothstep(r0, r1, d)
        h = h * (1 - w) + target * w

    # הטבעת מונחת על הרכסים בשני מקומותיה — שם הגובה מוגבל ברכות
    for cuv, R, cap in [(L["area"]["center"], L["area"]["radius"], 0.34), (L["ringRest"]["center"], L["ringRest"]["radius"], 0.5)]:
        c = uv_np(cuv)
        d = np.abs(np.hypot(XX - c[0], YY - c[1]) - R)
        w = 1 - smoothstep(0.012, 0.06, d)
        h = h * (1 - w) + np.minimum(h, cap + 0.25 * (h - cap).clip(0)) * w

    # מתחת לשכבות המידע: קרחת שטוחה בגובה הנייר, כדי שהזכוכיות יונחו ישר
    c = uv_np(L["sheets"])
    d = np.hypot((XX - c[0]) * 0.8, YY - c[1])
    w = 1 - smoothstep(0.12, 0.2, d)
    h = h * (1 - w)

    # הנהר, הנחל היוצא והאגם (מחושבים ברבע רזולוציה ומוגדלים)
    sw, sh = W // 4, H // 4
    sX, sY = grid_xy(sw, sh)
    d_r = upsample(dist_to_path(sX, sY, RIVER), W, H)
    d_o = upsample(dist_to_path(sX, sY, OUTFLOW), W, H)
    ex = (XX - LAKE_C[0]) / LAKE_R[0]
    ey = (YY - LAKE_C[1]) / LAKE_R[1]
    ang = np.arctan2(ey, ex)
    lake_r = 1 + 0.16 * np.sin(ang * 3 + 0.6) + 0.1 * np.sin(ang * 5 + 2.1) + 0.12 * (n_fine - 0.5)
    lake_d = np.hypot(ex, ey) / lake_r  # < 1 בתוך האגם

    d_s = upsample(np.minimum.reduce([dist_to_path(sX, sY, s) for s in STREAMS]), W, H)

    # רוחב הנהר גדל לאורכו (מ-5 מ"מ ל-9 מ"מ), עם קצה אורגני
    along = YY / MAP_D
    rw = 0.005 + 0.004 * np.clip(along, 0, 1) + 0.0022 * (n_fine - 0.5)
    ow = 0.0042 + 0.0012 * (n_fine - 0.5)
    sw_ = 0.0011 + 0.0004 * (n_fine - 0.5)
    valley = (
        smoothstep(0.0, 0.075, d_r - rw)
        * smoothstep(0.0, 0.05, d_o - ow)
        * smoothstep(1.0, 1.75, lake_d)
        * (0.55 + 0.45 * smoothstep(0.0, 0.03, d_s - sw_))
    )
    h = 0.035 + (h - 0.035) * valley
    water = np.maximum.reduce([
        1 - smoothstep(rw - 0.0011, rw + 0.0011, d_r),
        1 - smoothstep(ow - 0.0011, ow + 0.0011, d_o),
        1 - smoothstep(0.97, 1.03, lake_d),
        (1 - smoothstep(sw_ - 0.0007, sw_ + 0.0007, d_s)) * 0.85,
    ])
    h = h * (1 - water) + 0.012 * water

    # שולי הנייר: התבליט נמוג אל השוליים (מכפלת ארבעה צדדים — בלי קפלים
    # באלכסון של הפינות), והשוליים עצמם שטוחים
    def fade(e):
        return smoothstep(MARGIN + 0.004, MARGIN + 0.075, e)

    edge = fade(XX) * fade(MAP_W - XX) * fade(YY) * fade(MAP_D - YY)
    h = h * edge
    e = np.minimum.reduce([XX, MAP_W - XX, YY, MAP_D - YY])
    water = water * smoothstep(MARGIN - 0.002, MARGIN + 0.004, e)
    return h, water, (XX, YY, n_base, n_fine, ridged)


def draw_roads(col, XX, YY, roads, width, color, edge_color=None, dash=None):
    """קווים רכים (anti-aliased) לאורך נתיבים. width במטרים"""
    for r in roads:
        p = path_m(r, 24)
        lo = p.min(axis=0) - 0.02
        hi = p.max(axis=0) + 0.02
        H, W = XX.shape
        j0 = max(0, int(lo[1] / MAP_D * H))
        j1 = min(H, int(hi[1] / MAP_D * H) + 1)
        i0 = max(0, int(lo[0] / MAP_W * W))
        i1 = min(W, int(hi[0] / MAP_W * W) + 1)
        if j1 <= j0 or i1 <= i0:
            continue
        sx = XX[j0:j1, i0:i1]
        sy = YY[j0:j1, i0:i1]
        d = dist_to_path(sx, sy, p)
        if edge_color is not None:
            e = 1 - smoothstep(width * 0.5 + 0.0006, width * 0.5 + 0.0014, d)
            col[j0:j1, i0:i1] = mix(col[j0:j1, i0:i1], hexc(edge_color), e * 0.55)
        a = 1 - smoothstep(width * 0.5 - 0.0004, width * 0.5 + 0.0004, d)
        if dash:
            # מקווקו: לפי המרחק לאורך הנתיב (קירוב — לפי המיקום על הנתיב)
            seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
            s = np.concatenate([[0], np.cumsum(seg)])
            # המרחק לאורך = של הנקודה הקרובה ביותר מבין דגימות הנתיב
            k = np.zeros(sx.shape, dtype=int)
            best = np.full(sx.shape, 1e9)
            for idx in range(0, len(p), 2):
                dd = (sx - p[idx, 0]) ** 2 + (sy - p[idx, 1]) ** 2
                m = dd < best
                best[m] = dd[m]
                k[m] = idx
            a = a * (((s[k] / dash) % 1.0) < 0.55)
        col[j0:j1, i0:i1] = mix(col[j0:j1, i0:i1], hexc(color), a)
    return col


def map_texture(W, H):
    h, water, (XX, YY, n_base, n_fine, ridged) = heightfield(W, H)
    Hm = PAPER_Z + h * RELIEF

    # הצללת תבליט מן הכיוון של חלונות החדר (מאחור-מימין), כמו האור בסצנה
    px = MAP_W / W
    gy, gx = np.gradient(Hm * 2.6, px)  # השורות יורדות דרומה: ‎+row = ‎-Y
    nx, ny, nz = -gx, gy, np.ones_like(gx)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    Ld = np.array([0.42, 0.52, 0.74])
    Ld = Ld / np.linalg.norm(Ld)
    shade = np.clip((nx * Ld[0] + ny * Ld[1] + nz * Ld[2]) / nl, 0, 1)
    # צל רך של עמקים: כמה הנקודה נמוכה מסביבתה הרחבה (ולא עקמומיות מקומית,
    # שמציירת טבעות סביב כל רמה)
    def blur(a, k):
        sm = downscale(a[..., None], max(8, a.shape[1] // k), max(8, a.shape[0] // k))[..., 0]
        return upsample(sm, a.shape[1], a.shape[0])

    ao = np.clip(1 - np.clip(blur(Hm, 48) - Hm, 0, None) * 9.0, 0.78, 1)
    inner = np.minimum.reduce([XX, MAP_W - XX, YY, MAP_D - YY])
    ao = 1 - (1 - ao) * smoothstep(MARGIN + 0.05, MARGIN + 0.12, inner)

    # צבע לפי גובה: שפלה בזית מעומעם, מדרונות חאקי וחום, פסגות אבן בהירה
    t = h + 0.05 * (n_fine - 0.5)
    col = ramp(t, [
        (0.0, "#7f8a55"),
        (0.12, "#8b955c"),
        (0.22, "#a09e68"),
        (0.33, "#ad9b72"),
        (0.48, "#a08767"),
        (0.66, "#b29c7c"),
        (0.84, "#d2c4a6"),
        (1.0, "#e6dcc4"),
    ])
    # גוון חם-קר מתחלף לאורך השפלה, כמו בצילום של מודל תבליט
    lowland = 1 - smoothstep(0.18, 0.32, h)
    tint = fbm(W, H, base=4, octaves=3, seed=21)
    col = mix(col, hexc("#9c9a68"), (tint - 0.5).clip(0) * 0.7 * lowland)
    col = mix(col, hexc("#7f8a5c"), (0.5 - tint).clip(0) * 0.6 * lowland)
    # חורש: כתמים קטנים בשולי ההרים ולאורך הנחלים, עם מרקם של צמרות
    clump = fbm(W, H, base=24, octaves=4, seed=24)
    trees = fbm(W, H, base=150, octaves=2, seed=23)
    slope_band = smoothstep(0.1, 0.18, h) * (1 - smoothstep(0.3, 0.45, h))
    forest = smoothstep(0.58, 0.64, clump) * slope_band * smoothstep(0.35, 0.7, trees)
    col = mix(col, hexc("#56623c"), forest * 0.55)

    # קווי גובה עדינים
    step = 0.075
    f = (h / step) % 1.0
    contour = (1 - smoothstep(0.0, 0.06, np.minimum(f, 1 - f))) * smoothstep(0.1, 0.2, h)
    col = col * (1 - 0.08 * contour[..., None])

    light = 0.62 + 0.5 * shade
    col = col * (light * ao)[..., None]

    # מים: כחול-אפור עמוק במרכז, בהיר ועכור בגדה
    depth = smoothstep(0.0, 1.0, water)
    wcol = mix(hexc("#6f8f98"), hexc("#3f6577"), depth)
    wcol = wcol * (0.93 + 0.1 * fbm(W, H, base=30, octaves=2, seed=31))[..., None]
    col = mix(col, wcol, water)
    bank = np.clip(water * (1 - water) * 4, 0, 1)
    col = mix(col, hexc("#cfc6a8"), bank * 0.22)

    # מעט פחות רוויה — צבעי הדפסה ולא צבעי מסך
    lum = (col @ np.array([0.3, 0.59, 0.11]))[..., None]
    col = col * 0.88 + lum * 0.12

    # דרכים
    col = draw_roads(col, XX, YY, TRACKS, 0.0018, "#e9dfc4", dash=0.012)
    col = draw_roads(col, XX, YY, ROADS_MINOR, 0.0026, "#efe6cd", edge_color="#6e5f45")
    col = draw_roads(col, XX, YY, ROADS_MAIN, 0.0036, "#f6efdc", edge_color="#5b4c35")

    # מתחת למוקדים: רחבה עירונית בהירה (הבניינים עצמם הם גאומטריה)
    for k in "ABC":
        c = uv_np(loc[k])
        d = np.hypot(XX - c[0], YY - c[1])
        col = mix(col, hexc("#cfc6b0"), (1 - smoothstep(0.05, 0.062, d)) * 0.7)
    # הגשר: קורה בהירה מעל הנהר
    c = uv_np(L["bridge"])
    d = np.hypot((XX - c[0]) * 1.0, (YY - c[1]) * 1.0)
    col = mix(col, hexc("#d8ccb0"), (1 - smoothstep(0.009, 0.011, d)) * 0.0)

    # רשת המפה — קווים דקים מאוד כל עשירית
    gu = (XX / MAP_W * 10) % 1.0
    gv = (YY / MAP_D * 10) % 1.0
    gridl = (np.minimum(gu, 1 - gu) < 0.0035) | (np.minimum(gv, 1 - gv) < 0.005)
    col = np.where(gridl[..., None], col * 0.93, col)

    # נייר: מרקם, שוליים בהירים ומסגרת כפולה
    paper = fbm(W, H, base=60, octaves=3, seed=41)
    e = np.minimum.reduce([XX, MAP_W - XX, YY, MAP_D - YY])
    border = 1 - smoothstep(MARGIN - 0.001, MARGIN + 0.001, e)
    pcol = mix(hexc("#e6dcc2"), hexc("#efe7d3"), paper)
    col = mix(col, pcol, border)
    frame = (np.abs(e - (MARGIN - 0.006)) < 0.0011) | (np.abs(e - (MARGIN - 0.0115)) < 0.0005)
    col = np.where(frame[..., None], hexc("#5f5340"), col)
    # שנתות קואורדינטה בשוליים
    tick_u = (np.abs(((XX / MAP_W) * 20) % 1.0 - 0.5) > 0.49) & (e < MARGIN - 0.012) & (e > MARGIN - 0.022)
    tick_v = (np.abs(((YY / MAP_D) * 14) % 1.0 - 0.5) > 0.49) & (e < MARGIN - 0.012) & (e > MARGIN - 0.022)
    col = np.where((tick_u | tick_v)[..., None], hexc("#7a6c55"), col)
    col = col * (0.965 + 0.05 * paper)[..., None]
    return np.clip(col, 0, 1), h, water


# ============================================================
# שמירת תמונות
# ============================================================
def save_image(name, rgb, fmt="PNG", path=None, quality=88):
    H, W = rgb.shape[:2]
    img = bpy.data.images.new(name, W, H, alpha=False)
    rgba = np.ones((H, W, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb[::-1], 0, 1)  # ב-Blender השורה הראשונה למטה
    img.pixels.foreach_set(rgba.ravel())
    path = path or os.path.join(TEX, name + (".png" if fmt == "PNG" else ".jpg"))
    img.filepath_raw = path
    img.file_format = fmt
    if fmt == "JPEG":
        img.save(filepath=path, quality=quality)
    else:
        img.save()
    return img


def downscale(rgb, W, H):
    """הקטנה בממוצע תיבות (box filter) — לתמונת המפה הדו־ממדית"""
    sh, sw = rgb.shape[:2]
    ys = (np.arange(H + 1) * sh / H).astype(int)
    xs = (np.arange(W + 1) * sw / W).astype(int)
    c = np.cumsum(np.cumsum(np.pad(rgb, ((1, 0), (1, 0), (0, 0))), axis=0), axis=1)
    tot = c[ys[1:]][:, xs[1:]] - c[ys[:-1]][:, xs[1:]] - c[ys[1:]][:, xs[:-1]] + c[ys[:-1]][:, xs[:-1]]
    area = ((ys[1:] - ys[:-1])[:, None] * (xs[1:] - xs[:-1])[None, :])[..., None]
    return tot / area


MAP_RGB, H_TEX, WATER_TEX = map_texture(TW, TH)

if PREVIEW:
    p = os.path.join(PROJECT, ".playwright-mcp", "campaign", "map-preview.png")
    os.makedirs(os.path.dirname(p), exist_ok=True)
    save_image("map_preview", downscale(MAP_RGB, 1440, 1000), "PNG", p)
    print("PREVIEW", p)
    sys.exit(0)


# ============================================================
# גובה על רשת התבליט — המקור לגובה של כל מה שמונח על המפה
# ============================================================
def sample_tex(arr, u, v):
    """דגימה דו־ליניארית של מערך בגודל הטקסטורה, בנקודות (u, v)"""
    H, W = arr.shape
    x = np.clip(np.asarray(u, dtype=float) * W - 0.5, 0, W - 1.001)
    y = np.clip(np.asarray(v, dtype=float) * H - 0.5, 0, H - 1.001)
    x0 = np.floor(x).astype(int)
    y0 = np.floor(y).astype(int)
    fx = x - x0
    fy = y - y0
    a = arr[y0, x0]
    b = arr[y0, x0 + 1]
    c = arr[y0 + 1, x0]
    d = arr[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


GU = np.linspace(0, 1, GW)
GV = np.linspace(0, 1, GH)
_UU, _VV = np.meshgrid(GU, GV)
HGRID = PAPER_Z + sample_tex(H_TEX, _UU, _VV) * RELIEF  # (GH, GW) — z בעולם


def ground_uv(u, v):
    """גובה פני המפה בנקודה — דו־ליניארי על רשת הקודקודים, כמו המשטח עצמו"""
    x = np.clip(np.asarray(u, dtype=float) * (GW - 1), 0, GW - 1.0001)
    y = np.clip(np.asarray(v, dtype=float) * (GH - 1), 0, GH - 1.0001)
    x0 = np.floor(x).astype(int)
    y0 = np.floor(y).astype(int)
    fx = x - x0
    fy = y - y0
    a = HGRID[y0, x0]
    b = HGRID[y0, x0 + 1]
    c = HGRID[y0 + 1, x0]
    d = HGRID[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def ground_xy(x, y):
    """אותו גובה, לפי קואורדינטות העולם של Blender"""
    return ground_uv(np.asarray(x) / MAP_W + 0.5, 0.5 - np.asarray(y) / MAP_D)


def W3(p, lift=0.0):
    """נקודה במפה (u, v) → נקודה בעולם, על פני המפה"""
    x, y = uv_to_xy(p[0], p[1])
    return (x, y, float(ground_uv(p[0], p[1])) + lift)


def to_world(path):
    """נתיב במטרים מן הפינה הרחוקה-שמאלית → XY של העולם"""
    return np.stack([path[:, 0] - MAP_W / 2, MAP_D / 2 - path[:, 1]], axis=1)


# ============================================================
# טקסטורות נוספות
# ============================================================
def tex_wood(W=2048, H=1024, dark="#2a170c", light="#6b4021", planks=9, seed=1):
    """עץ אגוז: סיבים ארוכים לאורך כל קרש, דמות טבעות רכה ונקבוביות"""
    y, x = np.mgrid[0:H, 0:W] / W
    rng = np.random.default_rng(seed)
    warp = fbm(W, H, base=3, octaves=4, seed=seed)
    py = y * planks * W / H
    pid = np.floor(py)
    v = py % 1
    shift = (np.sin(pid * 12.9898) * 43758.5453) % 1
    line = rng.random(8192)
    u = v * 1100 + shift * 3000 + warp * 18
    i0 = np.floor(u).astype(int)
    f = u - i0
    f = f * f * (3 - 2 * f)
    streak = line[i0 % 8192] * (1 - f) + line[(i0 + 1) % 8192] * f
    figure = 0.5 + 0.5 * np.sin((v * 1.8 + x * (0.5 + shift * 0.6) + warp * 0.7 + shift * 5) * math.pi * 4)
    figure = figure ** 2.4
    pores = fbm(W, H, base=320, octaves=1, seed=seed + 2)
    t = 0.36 + 0.2 * figure + 0.42 * (streak - 0.5) + 0.1 * (pores - 0.5) + (shift - 0.5) * 0.14
    col = mix(hexc(dark), hexc(light), np.clip(t, 0, 1))
    seam = np.clip(np.minimum(v, 1 - v) * planks * 90, 0, 1)
    col *= (0.62 + 0.38 * seam)[..., None]
    return col


def tex_noise_color(base, var=0.08, W=512, H=512, seed=3, scale=24):
    n = fbm(W, H, base=scale, octaves=4, seed=seed)
    col = np.ones((H, W, 3)) * hexc(base)
    return col * (1 - var + 2 * var * n)[..., None]


def tex_paper(W=512, H=512, base="#efe6d2", seed=4, lines=0, grid=0):
    col = tex_noise_color(base, 0.04, W, H, seed, 48)
    y, x = np.mgrid[0:H, 0:W]
    if lines:
        yy = y / H
        ruled = (np.abs(((yy * lines) % 1) - 0.5) > 0.47) & (yy > 0.08) & (yy < 0.95)
        col = np.where(ruled[..., None], col * 0.86, col)
    if grid:
        g = ((x % grid) < 1.2) | ((y % grid) < 1.2)
        col = np.where(g[..., None], col * 0.9, col)
    return col


def tex_handwriting(W=512, H=704, seed=9, lines=22):
    col = tex_paper(W, H, "#f1e9d6", seed, lines=lines)
    rng = np.random.default_rng(seed)
    ink = hexc("#23365a")
    for row in range(3, lines - 2):
        yy = int(H * (0.08 + row * (0.87 / lines))) - 4
        x = int(W * 0.1)
        end = int(W * (0.5 + 0.4 * rng.random()))
        while x < end:
            wlen = int(rng.integers(14, 46))
            t = np.arange(wlen)
            amp = rng.uniform(2, 5)
            ys = (yy - np.abs(np.sin(t * rng.uniform(0.4, 0.9))) * amp).astype(int)
            col[ys, np.minimum(x + t, W - 1)] = ink
            col[ys - 1, np.minimum(x + t, W - 1)] = ink * 1.2
            x += wlen + int(rng.integers(6, 14))
    return col


def tex_book(color, W=128, H=256, seed=60):
    col = tex_noise_color(color, 0.08, W, H, seed, 12)
    col[int(H * 0.1) : int(H * 0.13)] = hexc("#b8964f")
    col[int(H * 0.87) : int(H * 0.9)] = hexc("#b8964f")
    return col


def tex_compass(W=512, H=512):
    """לוח מצפן: שנתות ומחוג — בלי אותיות ובלי סמלים"""
    y, x = (np.mgrid[0:H, 0:W] + 0.5) / W - 0.5
    r = np.hypot(x, y)
    a = np.arctan2(y, x)
    col = np.ones((H, W, 3)) * hexc("#efe6cf")
    ticks = (np.abs(((a / (2 * np.pi)) * 72) % 1 - 0.5) > 0.45) & (r > 0.4) & (r < 0.46)
    big = (np.abs(((a / (2 * np.pi)) * 8) % 1 - 0.5) > 0.48) & (r > 0.33) & (r < 0.46)
    col[ticks | big] = hexc("#3b3326")
    ring = np.abs(r - 0.47) < 0.006
    col[ring] = hexc("#7c6426")
    # ורד רוחות: ארבעה משולשים דקים
    for k in range(4):
        ang = k * np.pi / 2
        dx, dy = np.cos(ang), np.sin(ang)
        along = x * dx + y * dy
        across = np.abs(-x * dy + y * dx)
        tri = (along > 0) & (along < 0.3) & (across < 0.045 * (1 - along / 0.3))
        col[tri] = hexc("#7a2f24") if k == 3 else hexc("#1d2c3f")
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
        p.inputs["Coat Roughness"].default_value = 0.12
    if emission is not None:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = strength
    if alpha is not None:
        p.inputs["Alpha"].default_value = alpha
    if image is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    return m


def img_mat(name, rgb, rough=0.6, metal=0.0, coat=0.0):
    return material(name, rough=rough, metal=metal, image=save_image(name, rgb), coat=coat)


M = {}
M["map"] = material("terrain_map", rough=0.88, image=save_image("terrain_map", MAP_RGB))
M["wood"] = img_mat("desk_wood", tex_wood(), rough=0.5, coat=0.25)
M["paper_under"] = img_mat("map_sheet_paper", tex_paper(1024, 768, "#e9e0c9", 5, grid=96), rough=0.85)
M["handwriting"] = img_mat("handwritten_notes", tex_handwriting(), rough=0.85)
M["stone_base"] = material("city_base", (0.78, 0.75, 0.68), rough=0.82)
M["concrete"] = material("city_blocks", (0.87, 0.85, 0.8), rough=0.72)
M["brass"] = material("brass", (0.78, 0.6, 0.3), rough=0.3, metal=1.0)
M["brass_dark"] = material("brass_dark", (0.55, 0.4, 0.2), rough=0.36, metal=1.0)
M["gold_glow"] = material("objective_gold", (0.95, 0.78, 0.36), rough=0.35, metal=0.6, emission=(1.0, 0.78, 0.32), strength=1.5)
M["weak"] = material("weak_coral", (0.86, 0.45, 0.4), rough=0.5, emission=(0.9, 0.42, 0.36), strength=1.0)
M["glass"] = material("lens_glass", (0.95, 0.98, 1.0), rough=0.04, transmission=1.0, ior=1.3)
M["sheet"] = material("layer_glass", (0.9, 0.96, 0.97), rough=0.08, alpha=0.3)
M["overlay_gold"] = material("overlay_capability", (0.95, 0.76, 0.3), emission=(0.95, 0.76, 0.3), strength=1.0)
M["overlay_teal"] = material("overlay_connection", (0.27, 0.89, 0.87), emission=(0.27, 0.89, 0.87), strength=1.0)
M["overlay_coral"] = material("overlay_weakness", (0.93, 0.48, 0.42), emission=(0.93, 0.48, 0.42), strength=1.0)
M["overlay_route"] = material("overlay_route", (0.96, 0.92, 0.82), emission=(0.96, 0.92, 0.82), strength=1.0)
M["hit"] = material("hit_area", (1, 1, 1), alpha=0.0)
M["wood_dark"] = img_mat("wood_dark", tex_wood(512, 512, "#24150b", "#4a2e18", 5, 7), rough=0.5)
M["leather_dark"] = img_mat("leather_dark", tex_noise_color("#2a1a12", 0.12, 512, 512, 72, 40), rough=0.6)
M["pages"] = material("page_edges", (0.9, 0.86, 0.76), rough=0.9)
M["ink"] = material("ink_black", (0.03, 0.03, 0.035), rough=0.32)
M["rubber"] = material("rubber_black", (0.05, 0.05, 0.05), rough=0.75)
M["ceramic"] = material("ceramic_navy", (0.06, 0.13, 0.22), rough=0.28)
M["coffee"] = material("coffee", (0.12, 0.06, 0.03), rough=0.1)
M["compass_face"] = img_mat("compass_face", tex_compass(), rough=0.5)
M["books"] = [img_mat(f"book_{i}", tex_book(c, seed=60 + i), rough=0.6) for i, c in enumerate(["#4a2318", "#1f3a4a", "#3d3a2a"])]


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


def box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.002, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    apply_scale(o)
    return finish(o, name, mat, bevel, 2, smooth)


def flat_caps(o):
    for poly in o.data.polygons:
        if abs(poly.normal.z) > 0.9:
            poly.use_smooth = False


def cyl(name, r, depth, loc, rot=(0, 0, 0), mat=None, verts=48, bevel=0.0, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = finish(bpy.context.active_object, name, mat, bevel, 3, smooth)
    flat_caps(o)
    return o


def sphere(name, r, loc, mat=None, seg=32, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=rings)
    return finish(bpy.context.active_object, name, mat)


def torus(name, R, r, loc, rot=(0, 0, 0), mat=None, major=96, minor=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot,
                                     major_segments=major, minor_segments=minor)
    return finish(bpy.context.active_object, name, mat)


def planar_uv(o):
    """UV מישורי מלמעלה (XY מקומי) — לפני שולחן, דפים ותצלומים"""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    for f in bm.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[uv].uv = ((co.x - minx) / (maxx - minx), (co.y - miny) / (maxy - miny))
    bm.to_mesh(me)
    bm.free()


def sheet(name, w, h, loc, rot_z=0.0, mat=None, t=0.0015):
    o = box(name, (w, h, t), loc, (0, 0, rot_z), mat, bevel=0)
    planar_uv(o)
    return o


def empty(name, loc):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    o.empty_display_size = 0.03
    return link(o)


def deg(a):
    return math.radians(a)


def deselect():
    for o in scene.objects:
        o.select_set(False)


def set_origin(obj, point):
    scene.cursor.location = point
    deselect()
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    obj.select_set(False)


def apply_mods(o):
    deselect()
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    o.select_set(False)


def join(objs, name, origin=None):
    for o in objs:
        apply_mods(o)
    deselect()
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    j = bpy.context.active_object
    j.name = name
    j.data.name = name
    if origin is not None:
        set_origin(j, origin)
    deselect()
    return j


def parent_to(child, parent):
    child.parent = parent
    return child


def mesh_obj(name, verts, faces, uvs=None, mat=None, smooth=True, origin=None):
    """רשת מתוך מערכים: קודקודים בעולם, פאות, ו-UV לכל קודקוד"""
    verts = np.asarray(verts, dtype=float)
    o = np.zeros(3) if origin is None else np.asarray(origin, dtype=float)
    me = bpy.data.meshes.new(name)
    me.from_pydata((verts - o).tolist(), [], [list(map(int, f)) for f in faces])
    me.update()
    if uvs is not None:
        layer = me.uv_layers.new(name="UVMap")
        vi = np.zeros(len(me.loops), dtype=np.int32)
        me.loops.foreach_get("vertex_index", vi)
        layer.data.foreach_set("uv", np.asarray(uvs, dtype=np.float32)[vi].ravel())
    if mat is not None:
        me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    ob.location = tuple(o)
    return link(ob)


# ============================================================
# שכבות על פני המפה — רצועות ודיסקים שנצמדים לתבליט
# ============================================================
def ribbon_geom(path_xy, width, lift, head=None, step=0.0025, trim=(0.0, 0.0), closed=False):
    """רצועה שטוחה לאורך נתיב (XY בעולם), צמודה לפני המפה.
    UV.x — המרחק היחסי לאורך הנתיב (0..1), UV.y — צד ימין (0) או שמאל (1).
    head=(אורך, חצי רוחב) — ראש חץ בסוף הנתיב."""
    p = resample(path_xy, step)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    keep = (s >= trim[0] - 1e-9) & (s <= s[-1] - trim[1] + 1e-9)
    p, s = p[keep], s[keep] - trim[0]
    total = s[-1]
    T = np.gradient(p, axis=0)
    if closed:
        T[0] = T[-1] = p[1] - p[-2]
    T = T / np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
    N = np.stack([-T[:, 1], T[:, 0]], axis=1)
    half = np.full(len(p), width / 2)
    if head:
        hl, hw = head
        tip = s > total - hl
        half[tip] = hw * (total - s[tip]) / hl
    Lp = p + N * half[:, None]
    Rp = p - N * half[:, None]
    zl = ground_xy(Lp[:, 0], Lp[:, 1]) + lift
    zr = ground_xy(Rp[:, 0], Rp[:, 1]) + lift
    n = len(p)
    verts = np.zeros((2 * n, 3))
    verts[0::2] = np.column_stack([Lp, zl])
    verts[1::2] = np.column_stack([Rp, zr])
    t = s / max(total, 1e-9)
    uvs = np.zeros((2 * n, 2))
    uvs[0::2] = np.column_stack([t, np.ones(n)])
    uvs[1::2] = np.column_stack([t, np.zeros(n)])
    faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]
    return verts, faces, uvs, total


def merge_geoms(geoms):
    V, F, U = [], [], []
    off = 0
    for verts, faces, uvs in geoms:
        V.append(verts)
        U.append(uvs)
        F += [tuple(i + off for i in f) for f in faces]
        off += len(verts)
    return np.concatenate(V), F, np.concatenate(U)


def disc_geom(center_xy, R, lift, rings=8, segs=64, r0=0.0):
    """דיסק (או טבעת, אם r0 > 0) צמוד לתבליט. UV רדיאלי סביב המרכז"""
    cx, cy = center_xy
    verts, uvs, faces = [], [], []
    radii = [r0 + (R - r0) * k / rings for k in range(0, rings + 1)]
    ring_start = []
    for r in radii:
        ring_start.append(len(verts))
        if r == 0:
            verts.append((cx, cy, float(ground_xy(cx, cy)) + lift))
            uvs.append((0.5, 0.5))
            continue
        for sidx in range(segs):
            a = 2 * math.pi * sidx / segs
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            verts.append((x, y, float(ground_xy(x, y)) + lift))
            uvs.append((0.5 + 0.5 * math.cos(a) * r / R, 0.5 + 0.5 * math.sin(a) * r / R))
    for k in range(len(radii) - 1):
        a0, a1 = ring_start[k], ring_start[k + 1]
        if radii[k] == 0:
            for sidx in range(segs):
                faces.append((a0, a1 + sidx, a1 + (sidx + 1) % segs))
        else:
            for sidx in range(segs):
                s1 = (sidx + 1) % segs
                faces.append((a0 + sidx, a1 + sidx, a1 + s1, a0 + s1))
    return np.array(verts), faces, np.array(uvs)


def uvpath(points, per=24):
    """נקודות (u, v) → נתיב XY בעולם, דרך Catmull-Rom"""
    return to_world(path_m(points, per))


# ============================================================
# השולחן והמפה
# ============================================================
desk = box("CampaignTable", (3.6, 3.0, 0.05), (0, 0.1, -0.025), mat=M["wood"], bevel=0.006)
planar_uv(desk)

sheet("MapSheet_Under", 1.53, 1.08, (0.035, 0.03, 0.00045), deg(-3.2), M["paper_under"], t=0.0006)

# התבליט: רשת קודקודים אחת, UV של המפה, ו"חצאית" קצרה של עובי הנייר בשוליים
xs = (GU - 0.5) * MAP_W
ys = (0.5 - GV) * MAP_D
X, Y = np.meshgrid(xs, ys)
tv = np.stack([X, Y, HGRID], axis=-1).reshape(-1, 3)
idx = np.arange(GW * GH).reshape(GH, GW)
tf = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], axis=-1).reshape(-1, 4).tolist()
tuv = np.stack([_UU, 1 - _VV], axis=-1).reshape(-1, 2)
rim = np.concatenate([idx[0, :], idx[1:, -1], idx[-1, -2::-1], idx[-2:0:-1, 0]])
low = np.arange(len(rim)) + len(tv)
lv = tv[rim].copy()
lv[:, 2] = 0.0002
tv = np.concatenate([tv, lv])
tuv = np.concatenate([tuv, tuv[rim]])
for k in range(len(rim)):
    k2 = (k + 1) % len(rim)
    tf.append((int(rim[k]), int(rim[k2]), int(low[k2]), int(low[k])))
terrain = mesh_obj("TerrainMap", tv, tf, tuv, M["map"], smooth=True)
# כיוון הפאות של החצאית — החוצה. רק פאות החצאית עצמן (אלה שיש בהן קודקוד
# מן העותק המונמך); מדרון תלול בתוך המפה אינו נבדק כאן
bm = bmesh.new()
bm.from_mesh(terrain.data)
n_grid = GW * GH
for f in bm.faces:
    if not any(v.index >= n_grid for v in f.verts):
        continue
    nrm = f.normal
    c = f.calc_center_median()
    if nrm.x * c.x / MAP_W + nrm.y * c.y / MAP_D < 0:
        f.normal_flip()
bm.to_mesh(terrain.data)
bm.free()
print("terrain verts", len(tv))

# ============================================================
# שלושת המוקדים — גושי בניינים על בסיס עגול
# ============================================================
for key, seed in [("A", 101), ("B", 102), ("C", 103)]:
    u, v = loc[key]
    x, y = uv_to_xy(u, v)
    z0 = float(ground_uv(u, v))
    parts = [cyl(f"tmp_base_{key}", 0.052, 0.008, (x, y, z0 + 0.002), mat=M["stone_base"], verts=72, bevel=0.0022)]
    rng = np.random.default_rng(seed)
    placed = []
    tries = 0
    while len(placed) < 16 and tries < 600:
        tries += 1
        r = rng.uniform(0.019, 0.043)
        a = rng.uniform(0, 2 * math.pi)
        w, d = rng.uniform(0.0075, 0.0145, 2)
        bx, by = x + r * math.cos(a), y + r * math.sin(a)
        if any(math.hypot(bx - px, by - py) < (max(w, d) + pw) * 0.62 for px, py, pw in placed):
            continue
        placed.append((bx, by, max(w, d)))
        hgt = rng.uniform(0.006, 0.026) * (1.3 - r / 0.06)
        parts.append(box(f"tmp_b_{key}_{len(placed)}", (w, d, hgt), (bx, by, z0 + 0.006 + hgt / 2),
                         (0, 0, a + rng.uniform(-0.25, 0.25)), M["concrete"], bevel=0.0009))
    join(parts, f"Location_{key}", origin=(x, y, z0))
    empty(f"Anchor_Location_{key}", (x, y, z0 + 0.006))

# ============================================================
# הצומת המקשר — נקודת התורפה
# ============================================================
jx, jy, jz = W3(J)
join([cyl("tmp_wd", 0.0135, 0.003, (jx, jy, jz + 0.0035), mat=M["weak"], verts=48),
      torus("tmp_wr", 0.022, 0.0021, (jx, jy, jz + 0.0052), mat=M["weak"], major=64, minor=8)],
     "WeakPoint", origin=(jx, jy, jz))
empty("Anchor_Junction", (jx, jy, jz))

# ============================================================
# 1. סמן המטרה המוזהב — ממתין בפינת המפה, ועובר אל מוקד A
# ============================================================
orx, ory, orz = W3(L["objectiveRest"])
pin = join([
    cyl("tmp_stem", 0.0032, 0.112, (0, 0, 0.06), mat=M["brass"], verts=24),
    sphere("tmp_head", 0.0105, (0, 0, 0.122), M["brass"]),
    torus("tmp_collar", 0.0056, 0.0017, (0, 0, 0.105), mat=M["brass"], major=24, minor=8),
], "ObjectiveMarker_Pin", origin=(0, 0, 0))
rings = join([
    torus("tmp_r1", 0.068, 0.0024, (0, 0, 0.0075), mat=M["gold_glow"], major=128, minor=8),
    torus("tmp_r2", 0.057, 0.0015, (0, 0, 0.0075), mat=M["gold_glow"], major=112, minor=6),
    torus("tmp_r3", 0.022, 0.0016, (0, 0, 0.0075), mat=M["gold_glow"], major=64, minor=6),
], "ObjectiveMarker_Rings", origin=(0, 0, 0))
obj_root = empty("ObjectiveMarker", (orx, ory, orz))
parent_to(pin, obj_root)
parent_to(rings, obj_root)
empty("Anchor_ObjectiveRest", (orx, ory, orz))
empty("Anchor_ObjectiveTarget", W3(loc[L["objective"]]))

# ============================================================
# 2. טבעת הגבולות מפליז — מונחת על הרכס הצפון-מערבי, ונסגרת סביב המרחב
# ============================================================
BASE_R = L["ringBaseRadius"]  # רדיוס הבסיס של הגאומטריה; הקוד מזיז אותו ברכות לכל רדיוס


def band_height(center_uv, R):
    """גובה הטבעת: מעט מעל הנקודה הגבוהה ביותר שמתחתיה"""
    cx, cy = uv_to_xy(*center_uv)
    a = np.linspace(0, 2 * np.pi, 360)
    return float(ground_xy(cx + R * np.cos(a), cy + R * np.sin(a)).max()) + 0.014


band = torus("BoundaryRing_Band", BASE_R, 0.0062, (0, 0, 0), mat=M["brass"], major=256, minor=12)
posts = []
for k in range(8):
    a = deg(22.5 + 45 * k)
    p = (BASE_R * math.cos(a), BASE_R * math.sin(a))
    post = cyl(f"BoundaryRing_Post_{k}", 0.0105, 0.152, (p[0], p[1], -0.066), mat=M["brass"], verts=24, bevel=0.002)
    apply_mods(post)
    set_origin(post, (p[0], p[1], 0))
    posts.append(post)
rr = L["ringRest"]
rx, ry = uv_to_xy(*rr["center"])
rz = band_height(rr["center"], rr["radius"])
ring_root = empty("BoundaryRing", (rx, ry, rz))
parent_to(band, ring_root)
for post in posts:
    parent_to(post, ring_root)
empty("Anchor_RingRest", (rx, ry, rz))
ar = L["area"]
arx, ary = uv_to_xy(*ar["center"])
empty("Anchor_RingArea", (arx, ary, band_height(ar["center"], ar["radius"])))
empty("Anchor_Area", (arx, ary, float(ground_uv(*ar["center"]))))
print("ring heights rest", round(rz, 4), "area", round(band_height(ar["center"], ar["radius"]), 4))

# קו המרחב — עיגול מקווקו על פני המפה, שמסמן את המרחב הרלוונטי לפני הבחירה
a = np.linspace(0, 2 * np.pi, 721)
circle = np.stack([arx + (ar["radius"] - 0.012) * np.cos(a), ary + (ar["radius"] - 0.012) * np.sin(a)], axis=1)
v_, f_, u_, _ = ribbon_geom(circle, 0.0075, 0.0032, step=0.002, closed=True)
mesh_obj("AreaOutline", v_, f_, u_, M["overlay_gold"])

# ============================================================
# 3. שכבות המידע השקופות וזכוכית המגדלת
# ============================================================
shx, shy = uv_to_xy(*L["sheets"])
for k, (key, dx, dy, rot) in enumerate([("Weakness", 0.0, 0.0, -7), ("Connection", 0.016, 0.012, -3), ("Capability", 0.032, 0.024, 2)]):
    sheet(f"LayerSheet_{key}", 0.2, 0.15, (shx + dx, shy + dy, PAPER_Z + 0.0012 + k * 0.0026), deg(rot), M["sheet"], t=0.0022)
top_z = PAPER_Z + 0.0012 + 2 * 0.0026 + 0.0011
empty("Anchor_Sheets", (shx + 0.032, shy + 0.024, top_z))

lens_rest = (shx + 0.024, shy + 0.03, top_z + 0.0066)
hd = deg(215)
hx, hy = math.cos(hd), math.sin(hd)
lens_parts = {
    "IntelLens_Rim": [torus("tmp_lr", 0.07, 0.0065, (0, 0, 0), mat=M["brass"], major=96, minor=12)],
    "IntelLens_Glass": [cyl("tmp_lg", 0.0685, 0.0024, (0, 0, 0), mat=M["glass"], verts=64)],
    "IntelLens_Ferrule": [cyl("tmp_lf", 0.0112, 0.03, (hx * 0.087, hy * 0.087, 0), (0, deg(90), hd), M["brass"], 24, 0.0015)],
    "IntelLens_Handle": [
        cyl("tmp_lh", 0.0102, 0.13, (hx * 0.167, hy * 0.167, 0), (0, deg(90), hd), M["wood_dark"], 24, 0.002),
        sphere("tmp_le", 0.0102, (hx * 0.232, hy * 0.232, 0), M["wood_dark"], 24, 12),
    ],
}
lens_objs = [join(objs, name, origin=(0, 0, 0)) for name, objs in lens_parts.items()]
lens_root = empty("IntelLens", lens_rest)
for o in lens_objs:
    parent_to(o, lens_root)
empty("Anchor_LensRest", lens_rest)
empty("Anchor_LensJunction", (jx, jy, jz + 0.075))

# יכולות: אזורים מוזהבים סביב שלושת המוקדים
geoms = [disc_geom(uv_to_xy(*loc[k]), L["zones"]["radius"], 0.0024, rings=10, segs=72) for k in "ABC"]
mesh_obj("CapabilityLayer", *merge_geoms(geoms), M["overlay_gold"])

# קשרים: קווי הרשת בין המוקדים, דרך הצומת המקשר
nodes = L["network"]["nodes"]
NODE_R = {"A": 0.056, "B": 0.056, "C": 0.056, "J": 0.018}
lines = []
for e in L["network"]["edges"]:
    a_, b_ = e[0], e[1]
    pts = [nodes[a_]] + (e[2] if len(e) > 2 else []) + [nodes[b_]]
    path = uvpath(pts, 24) if len(pts) > 2 else to_world(np.array([uv_np(nodes[a_]), uv_np(nodes[b_])]))
    v_, f_, u_, _ = ribbon_geom(path, 0.0078, 0.0028, trim=(NODE_R.get(a_, 0.013), NODE_R.get(b_, 0.013)))
    lines.append((v_, f_, u_))
con_lines = mesh_obj("ConnectionLayer_Lines", *merge_geoms(lines), M["overlay_teal"])
dots = []
for k, p in nodes.items():
    c = uv_to_xy(*p)
    if k in "ABC":
        dots.append(disc_geom(c, 0.0605, 0.0026, rings=1, segs=72, r0=0.0555))
    elif k == "J":
        dots.append(disc_geom(c, 0.018, 0.0029, rings=3, segs=40))
    else:
        dots.append(disc_geom(c, 0.013, 0.0029, rings=3, segs=32))
con_nodes = mesh_obj("ConnectionLayer_Nodes", *merge_geoms(dots), M["overlay_teal"])
con_root = empty("ConnectionLayer", (0, 0, 0))
parent_to(con_lines, con_root)
parent_to(con_nodes, con_root)

# תורפות: הדגשה בקורל סביב הצומת
mesh_obj("WeaknessLayer", *disc_geom((jx, jy), L["weakZone"]["radius"], 0.0031, rings=10, segs=72), M["overlay_coral"])

# ============================================================
# 4. עיצוב הרעיון — שלוש דרכי פעולה מנקודת המוצא אל המטרה
# ============================================================
route_objs = []
for rid, pts in L["routes"].items():
    name = "ConceptRoute_" + rid.capitalize()
    path = uvpath(pts, 28)
    v_, f_, u_, _ = ribbon_geom(path, 0.011, 0.0045, head=(0.036, 0.017), trim=(0.02, 0.0))
    route_objs.append(mesh_obj(name, v_, f_, u_, M["overlay_route"]))
    # אזור הפגיעה: רצועה רחבה ושקופה, בלי תחילת הדרך המשותפת ובלי הסוף שליד המטרה
    v_, f_, u_, _ = ribbon_geom(path, 0.05, 0.008, trim=(0.075, 0.06))
    route_objs.append(mesh_obj(name + "_Hit", v_, f_, u_, M["hit"]))
    pr = resample(path, 0.002)
    q = pr[int(len(pr) * 0.3)]
    empty(f"Anchor_RouteLabel_{rid}", (q[0], q[1], float(ground_xy(q[0], q[1])) + 0.012))
sx_, sy_, sz_ = W3(L["start"])
start = merge_geoms([disc_geom((sx_, sy_), 0.013, 0.0046, rings=3, segs=40),
                     disc_geom((sx_, sy_), 0.024, 0.0046, rings=1, segs=56, r0=0.019)])
route_objs.append(mesh_obj("ConceptRoute_Start", *start, M["overlay_route"]))
empty("Anchor_Start", (sx_, sy_, sz_))
# הכלי במנוחה: מסלול קצר עם שתי נקודות, בפינה הדרומית-מזרחית של המפה
v_, f_, u_, _ = ribbon_geom(uvpath(L["routeTool"], 24), 0.009, 0.0032, head=(0.026, 0.0135), trim=(0.012, 0.0))
route_objs.append(mesh_obj("ConceptRoute_Tool", v_, f_, u_, M["overlay_route"]))
tool_nodes = [disc_geom(uv_to_xy(*p), 0.011, 0.0035, rings=2, segs=32) for p in L["routeTool"][:3]]
route_objs.append(mesh_obj("ConceptRoute_ToolNodes", *merge_geoms(tool_nodes), M["overlay_route"]))
route_root = empty("ConceptRoute", (0, 0, 0))
for o in route_objs:
    parent_to(o, route_root)
tc = np.mean([uv_np(p) for p in L["routeTool"]], axis=0)
empty("Anchor_RouteTool", (tc[0] - MAP_W / 2, MAP_D / 2 - tc[1], PAPER_Z + 0.01))

# ============================================================
# חפצים על השולחן (רקע) — מאוחדים לפי חומר בסוף
# ============================================================
# מצפן פליז, מימין למעלה
cx_, cy_ = MAP_W / 2 + 0.13, MAP_D / 2 - 0.1
cyl("Prop_CompassBody", 0.058, 0.02, (cx_, cy_, 0.01), mat=M["brass"], verts=64, bevel=0.003)
face = cyl("Prop_CompassFace", 0.05, 0.001, (cx_, cy_, 0.0205), mat=M["compass_face"], verts=64)
planar_uv(face)
torus("Prop_CompassBezel", 0.054, 0.004, (cx_, cy_, 0.021), mat=M["brass_dark"], major=64, minor=8)
torus("Prop_CompassBow", 0.014, 0.003, (cx_, cy_ + 0.066, 0.012), (deg(90), 0, 0), M["brass"], 32, 8)
# מחברת עור ועט, מימין
nbx, nby, nbr = MAP_W / 2 + 0.2, -0.08, deg(-8)
box("Prop_Notebook", (0.24, 0.32, 0.018), (nbx, nby, 0.009), (0, 0, nbr), M["leather_dark"], 0.004, True)
box("Prop_NotebookPages", (0.232, 0.31, 0.012), (nbx + 0.006, nby, 0.009), (0, 0, nbr), M["pages"], 0.001)
box("Prop_NotebookBand", (0.012, 0.322, 0.0185), (nbx - 0.07, nby + 0.01, 0.0092), (0, 0, nbr), M["ink"], 0.001)
cyl("Prop_Pen", 0.0055, 0.15, (nbx + 0.02, nby + 0.02, 0.0245), (deg(90), 0, deg(64)), M["ink"], 20, 0.0015)
cyl("Prop_PenClip", 0.006, 0.02, (nbx + 0.052, nby + 0.084, 0.0248), (deg(90), 0, deg(64)), M["brass"], 20)
# ערימת ספרים, משמאל למעלה
heights = [0.045, 0.038, 0.042]
for i, h in enumerate(heights):
    zb = sum(heights[:i])
    box(f"Prop_Book_{i}", (0.3 - i * 0.02, 0.22, h), (-MAP_W / 2 - 0.2, MAP_D / 2 - 0.02, zb + h / 2),
        (0, 0, deg(-8 + i * 6)), M["books"][i], 0.004)
    box(f"Prop_BookPages_{i}", (0.29 - i * 0.02, 0.212, h * 0.82), (-MAP_W / 2 - 0.198, MAP_D / 2 - 0.022, zb + h / 2),
        (0, 0, deg(-8 + i * 6)), M["pages"], 0.001)
# ספל קפה, מאחור משמאל
mgx, mgy = -MAP_W / 2 - 0.06, MAP_D / 2 + 0.22
cyl("Prop_Mug", 0.045, 0.095, (mgx, mgy, 0.0475), mat=M["ceramic"], verts=48, bevel=0.003)
cyl("Prop_Coffee", 0.04, 0.002, (mgx, mgy, 0.088), mat=M["coffee"], verts=48)
torus("Prop_MugHandle", 0.024, 0.006, (mgx + 0.05, mgy, 0.05), (deg(90), 0, 0), M["ceramic"], 32, 8)
# משקפת, משמאל למטה
bix, biy, bia = -MAP_W / 2 - 0.13, -MAP_D / 2 - 0.08, deg(28)
for side in (-1, 1):
    ox, oy = math.cos(bia) * 0.042 * side, math.sin(bia) * 0.042 * side
    cyl(f"Prop_BinoBarrel_{side + 1}", 0.033, 0.13, (bix + ox, biy + oy, 0.033), (deg(90), 0, bia), M["rubber"], 32, 0.004)
    cyl(f"Prop_BinoEye_{side + 1}", 0.021, 0.04, (bix + ox - math.sin(bia) * 0.075, biy + oy + math.cos(bia) * 0.075, 0.033),
        (deg(90), 0, bia), M["ink"], 24, 0.002)
box("Prop_BinoBridge", (0.05, 0.05, 0.02), (bix, biy, 0.05), (0, 0, bia), M["ink"], 0.004)
# דפי עבודה ועיפרון, למטה
sheet("Prop_Note_0", 0.21, 0.28, (-0.32, -MAP_D / 2 - 0.2, 0.0006), deg(5), M["handwriting"], t=0.0006)
sheet("Prop_Note_1", 0.21, 0.28, (0.16, -MAP_D / 2 - 0.23, 0.0006), deg(-4), M["handwriting"], t=0.0006)
cyl("Prop_Pencil", 0.004, 0.16, (0.03, -MAP_D / 2 - 0.12, 0.004), (deg(90), 0, deg(-20)), M["brass_dark"], 12)

# איחוד: החפצים הסטטיים לרשת אחת לכל חומר
groups = {}
for o in list(scene.objects):
    if o.type != "MESH" or not o.name.startswith("Prop_"):
        continue
    groups.setdefault(o.data.materials[0].name if o.data.materials else "", []).append(o)
for matname, objs in groups.items():
    j = join(objs, f"Prop_Merged_{matname}")
    deselect()
    j.select_set(True)
    bpy.context.view_layer.objects.active = j
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    deselect()

# ============================================================
# ייצוא
# ============================================================
for o in list(scene.objects):
    if o.name.startswith("tmp_"):
        print("WARNING leftover", o.name)
deselect()
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_image_format="JPEG",
    export_image_quality=85,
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

save_image("campaign_map_2d", downscale(MAP_RGB, 1440, 1000), "JPEG", OUT_2D, quality=82)
print("EXPORTED", OUT_2D, os.path.getsize(OUT_2D) // 1024, "KB")
