"""
שולחן תכנון המערכה — בניית המודל ב-Blender (מצב רקע, בלי ממשק).

    node scripts/campaign-table/build-model.mjs             # GLB + מפה דו־ממדית
    node scripts/campaign-table/build-model.mjs --preview   # רק טקסטורת המפה, לבדיקה מהירה

הסקריפט בונה מאפס שולחן עבודה מעץ אגוז, ועליו מפת תבליט של אזור בדיוני —
רכסים חדים שעברו סחיפה, נהר ואגם, דרכים, שלושה מוקדים וצומת מקשר — וארבעת
כלי העבודה של "בנו את המערכה": סמן המטרה, טבעת הגבולות, זכוכית המגדלת
ושכבות המידע, והמסלול. סביב המפה חפצי עבודה: ספרים, ספל, מצפן פליז,
מחברות עור ועטים, משקפת ודף רשימות. כל הטקסטורות נוצרות כאן ב-numpy. אין
במפה שמות מקומות, סמלים לאומיים או מפה של מדינה אמיתית.

מקור הפריסה: src/features/campaign-table/layout.json — אותו קובץ שממנו
הסצנה והמפה הדו־ממדית קוראות את מיקומי המוקדים, המסלולים והשכבות.

התוצרים:
  public/models/campaign-planning-table.glb  — המודל (Draco, טקסטורות JPEG עד 2K)
  public/models/campaign-planning-map.jpg    — המפה במבט על, לתצוגה ללא WebGL

שמות האובייקטים הם החוזה עם הקוד (src/features/campaign-table/three):
CampaignTable, TerrainMap, ObjectiveMarker, BoundaryRing, IntelLens,
CapabilityLayer, ConnectionLayer, WeaknessLayer, WeakPoint, ConceptRoute,
Location_A, Location_B, Location_C — ונקודות עיגון (Empty) בשם Anchor_*.

צירים: ב-Blender ‏Z למעלה, ‎+X ימין המפה והצד הרחוק שלה ‎+Y. בייצוא ל-glTF
‏Z הופך ל-Y והצד הרחוק הופך ל-‎-Z.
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
PREVIEW_DIR = os.path.join(PROJECT, ".playwright-mcp", "campaign")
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

# טקסטורת המפה (בדיוק ביחס המפה), ורשת הגובה של התבליט: 2 מ"מ בין קודקוד
# לקודקוד, ואחר כך דילול — הפרטים נשמרים ברכסים, והשפלה השטוחה מתפשטת
TW, TH = 2048, 1422
GW, GH = 721, 501
DECIMATE = 0.2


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
# עזרים (numpy) — מערכים (H, W) או (H, W, 3), השורה הראשונה היא הצד הרחוק
# ============================================================
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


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
    """מרחק מכל פיקסל אל קו שבור (במטרים)"""
    d = np.full(XX.shape, 1e9)
    for a, b in zip(path[:-1], path[1:]):
        ab = b - a
        L2 = max(float(ab @ ab), 1e-12)
        t = np.clip(((XX - a[0]) * ab[0] + (YY - a[1]) * ab[1]) / L2, 0, 1)
        d = np.minimum(d, np.hypot(XX - (a[0] + t * ab[0]), YY - (a[1] + t * ab[1])))
    return d


def dist_local(XX, YY, path, band):
    """מרחק מדויק אל נתיב, רק ברצועה ברוחב band סביבו (ומחוץ לה — band).
    מהיר גם ברזולוציה מלאה: כל מקטע מעדכן רק את המלבן הקטן שסביבו"""
    H, W = XX.shape
    d = np.full(XX.shape, band)
    x0, sx_ = XX[0, 0], XX[0, 1] - XX[0, 0]
    y0, sy_ = YY[0, 0], YY[1, 0] - YY[0, 0]
    for a, b in zip(path[:-1], path[1:]):
        lo = np.minimum(a, b) - band
        hi = np.maximum(a, b) + band
        i0 = max(0, int((lo[0] - x0) / sx_))
        i1 = min(W, int((hi[0] - x0) / sx_) + 2)
        j0 = max(0, int((lo[1] - y0) / sy_))
        j1 = min(H, int((hi[1] - y0) / sy_) + 2)
        if i1 <= i0 or j1 <= j0:
            continue
        px_ = XX[j0:j1, i0:i1]
        py_ = YY[j0:j1, i0:i1]
        ab = b - a
        L2 = max(float(ab @ ab), 1e-12)
        t = np.clip(((px_ - a[0]) * ab[0] + (py_ - a[1]) * ab[1]) / L2, 0, 1)
        dd = np.hypot(px_ - (a[0] + t * ab[0]), py_ - (a[1] + t * ab[1]))
        d[j0:j1, i0:i1] = np.minimum(d[j0:j1, i0:i1], dd)
    return d


def upsample(a, W, H):
    """הגדלה דו־ליניארית"""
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


def downscale(rgb, W, H):
    """הקטנה בממוצע תיבות (box filter)"""
    sh, sw = rgb.shape[:2]
    ys = (np.arange(H + 1) * sh / H).astype(int)
    xs = (np.arange(W + 1) * sw / W).astype(int)
    c = np.cumsum(np.cumsum(np.pad(rgb, ((1, 0), (1, 0), (0, 0))), axis=0), axis=1)
    tot = c[ys[1:]][:, xs[1:]] - c[ys[:-1]][:, xs[1:]] - c[ys[1:]][:, xs[:-1]] + c[ys[:-1]][:, xs[:-1]]
    area = ((ys[1:] - ys[:-1])[:, None] * (xs[1:] - xs[:-1])[None, :])[..., None]
    return tot / area


def box1(a, r, axis):
    """ממוצע נע בחלון ‎[-r, r] לאורך ציר (ריפוד בערכי הקצה)"""
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return (hi - lo) / (2 * r + 1)


def gauss(a, r):
    """טשטוש קרוב לגאוסי: שלושה מעברים של ממוצע נע בכל ציר"""
    for _ in range(3):
        a = box1(box1(a, r, 0), r, 1)
    return a


def grid_xy(W, H):
    """קואורדינטות העולם (מן הפינה הרחוקה-שמאלית) של מרכזי הפיקסלים"""
    X = (np.arange(W) + 0.5) / W * MAP_W
    Y = (np.arange(H) + 0.5) / H * MAP_D
    return np.meshgrid(X, Y)


def img_noise(W, H, base=4, octaves=5, seed=0, gain=0.5):
    """רעש לטקסטורות (על רשת הפיקסלים), מנורמל ל-0..1"""
    r = np.random.default_rng(seed)
    out = np.zeros((H, W))
    amp = 1.0
    for o in range(octaves):
        n = int(base * 2**o)
        g = r.random((max(2, int(n * H / W)) + 2, n + 2))
        out += amp * upsample(g, W, H)
        amp *= gain
    lo, hi = out.min(), out.max()
    return (out - lo) / (hi - lo)


# ============================================================
# רעש בנקודות כלשהן — גרדיאנט (Perlin) וערכים עם נגזרות
# ============================================================
class Noise:
    """רעש על סריג מחזורי 256×256, עם seed"""

    def __init__(self, seed):
        r = np.random.default_rng(seed)
        a = r.random((256, 256)) * 2 * np.pi
        self.gx = np.cos(a)
        self.gy = np.sin(a)
        self.val = r.random((256, 256)) * 2 - 1

    @staticmethod
    def _cell(x, y):
        xf = np.floor(x)
        yf = np.floor(y)
        fx = x - xf
        fy = y - yf
        xi = xf.astype(np.int64) & 255
        yi = yf.astype(np.int64) & 255
        return xi, yi, (xi + 1) & 255, (yi + 1) & 255, fx, fy

    def grad(self, x, y):
        """רעש גרדיאנט, בערך ‎-1..1"""
        xi, yi, x1, y1, fx, fy = self._cell(x, y)
        gx, gy = self.gx, self.gy
        n00 = gx[yi, xi] * fx + gy[yi, xi] * fy
        n10 = gx[yi, x1] * (fx - 1) + gy[yi, x1] * fy
        n01 = gx[y1, xi] * fx + gy[y1, xi] * (fy - 1)
        n11 = gx[y1, x1] * (fx - 1) + gy[y1, x1] * (fy - 1)
        u = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
        v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
        a = n00 + (n10 - n00) * u
        b = n01 + (n11 - n01) * u
        return (a + (b - a) * v) * 1.41

    def value_d(self, x, y):
        """רעש ערכים (‎-1..1) ושתי הנגזרות שלו"""
        xi, yi, x1, y1, fx, fy = self._cell(x, y)
        t = self.val
        a, b, c, d = t[yi, xi], t[yi, x1], t[y1, xi], t[y1, x1]
        u = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
        v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
        du = 30 * fx * fx * (fx * (fx - 2) + 1)
        dv = 30 * fy * fy * (fy * (fy - 2) + 1)
        k1 = b - a
        k2 = c - a
        k4 = a - b - c + d
        return a + k1 * u + k2 * v + k4 * u * v, du * (k1 + k4 * v), dv * (k2 + k4 * u)


def _octave(x, y, lac):
    """המעבר לאוקטבה הבאה: סיבוב (כדי שהרכסים לא יתיישרו לסריג) והגדלה"""
    return (0.8 * x - 0.6 * y) * lac + 3.17, (0.6 * x + 0.8 * y) * lac + 1.71


def fbm(x, y, octaves, seed, lac=2.0, gain=0.5):
    """רעש רב־קנה־מידה, בערך ‎-1..1"""
    N = Noise(seed)
    out = np.zeros_like(x)
    amp, norm = 1.0, 0.0
    for _ in range(octaves):
        out += amp * N.grad(x, y)
        norm += amp
        amp *= gain
        x, y = _octave(x, y, lac)
    return out / norm


def ridged(x, y, octaves, seed, lac=2.0, gain=2.2, H=0.92):
    """רכסים חדים (Musgrave): כל אוקטבה משוקללת לפי הקודמת — הפרטים
    מצטברים על הרכסים, והעמקים נשארים רכים"""
    N = Noise(seed)
    out = np.zeros_like(x)
    w = np.ones_like(x)
    f, norm = 1.0, 0.0
    for _ in range(octaves):
        s = 1.0 - np.abs(N.grad(x, y))
        s = s * s * w
        w = np.clip(s * gain, 0, 1)
        amp = f**-H
        out += s * amp
        norm += amp
        f *= lac
        x, y = _octave(x, y, lac)
    return out / norm


def eroded(x, y, octaves, seed):
    """fBm שבו כל אוקטבה נחלשת במדרונות התלולים של קודמותיה (I. Quilez) —
    מראה של נוף שעבר סחיפה: ערוצים מסתעפים ומדרונות רכים"""
    N = Noise(seed)
    out = np.zeros_like(x)
    dx = np.zeros_like(x)
    dy = np.zeros_like(x)
    b = 1.0
    for _ in range(octaves):
        n, nx, ny = N.value_d(x, y)
        dx += nx
        dy += ny
        out += b * n / (1 + dx * dx + dy * dy)
        b *= 0.5
        x, y = 1.6 * x - 1.2 * y + 0.37, 1.2 * x + 1.6 * y + 0.91
    return out


def norm01(a, lo=1.0, hi=99.5):
    p0, p1 = np.percentile(a, lo), np.percentile(a, hi)
    return np.clip((a - p0) / (p1 - p0), 0, 1)


def erode(h, cell, iters=14, K=0.018, m=0.5):
    """סחיפה הידראולית (stream power, פתרון מובלע של Braun & Willett 2013):
    בכל סבב המים זורמים מכל תא אל השכן התלול ביותר, שטח הניקוז מצטבר
    במורד, וכל תא נשחק אל עבר התא שאליו הוא מתנקז — לפי שטח הניקוז. כך
    נוצרים ערוצים מסתעפים ורכסים חדים ביניהם, כמו בהרים אמיתיים.
    cell — גודל התא במטרים. השוליים הם בסיס הסחיפה ואינם זזים."""
    H, W = h.shape
    N = H * W
    hf = h.ravel().copy()
    idx = np.arange(N).reshape(H, W)
    ip = np.pad(idx, 1, mode="edge")
    border = np.zeros((H, W), dtype=bool)
    border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    offs = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    dists = [cell * (math.sqrt(2) if dy and dx else 1.0) for dy, dx in offs]
    for _ in range(iters):
        h2 = hf.reshape(H, W)
        hp = np.pad(h2, 1, mode="edge")
        best = np.zeros((H, W))
        rcv = idx.copy()
        rd = np.full((H, W), cell)
        for (dy, dx), dd in zip(offs, dists):
            s = (h2 - hp[1 + dy : 1 + dy + H, 1 + dx : 1 + dx + W]) / dd
            better = s > best
            best = np.where(better, s, best)
            rcv = np.where(better, ip[1 + dy : 1 + dy + H, 1 + dx : 1 + dx + W], rcv)
            rd = np.where(better, dd, rd)
        rcv[border] = idx[border]
        order = np.argsort(hf, kind="stable").tolist()
        rl = rcv.ravel().tolist()
        A = [cell * cell] * N
        for i in reversed(order):
            r = rl[i]
            if r != i:
                A[r] += A[i]
        F = (K * np.asarray(A) ** m / rd.ravel()).tolist()
        hl = hf.tolist()
        for i in order:
            r = rl[i]
            if r != i:
                hl[i] = (hl[i] + F[i] * hl[r]) / (1 + F[i])
        hf = np.asarray(hl)
    return hf.reshape(H, W)


# ============================================================
# הפריסה — רכסים, נהר, דרכים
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


# רכסי ההרים: קו שדרה ב-(u, v), רוחב במטרים, עוצמה. ההרים מכסים את רוב
# המפה, כמו במודל תבליט; השפלה נשארת לאורך הנהר, סביב המוקדים ובצומת
RANGES = [
    ([(0.02, 0.05), (0.1, 0.1), (0.19, 0.16), (0.27, 0.23), (0.31, 0.3)], 0.12, 1.0),  # הצפון-מערב (מקום הטבעת)
    ([(0.24, 0.02), (0.33, 0.055), (0.42, 0.045), (0.49, 0.01)], 0.075, 0.8),  # הצפון
    ([(0.61, 0.03), (0.69, 0.1), (0.77, 0.12), (0.87, 0.085), (0.98, 0.13)], 0.105, 0.95),  # הצפון-מזרח
    ([(0.98, 0.24), (0.95, 0.4), (0.97, 0.55), (0.95, 0.63)], 0.085, 0.85),  # המזרח
    ([(0.01, 0.35), (0.09, 0.41), (0.19, 0.42), (0.25, 0.39)], 0.07, 0.7),  # המערב
    ([(0.02, 0.92), (0.1, 0.85), (0.2, 0.86), (0.28, 0.91), (0.38, 0.97)], 0.11, 1.0),  # הדרום-מערב
    ([(0.44, 0.56), (0.48, 0.62), (0.46, 0.7), (0.42, 0.75)], 0.055, 0.62),  # גבעות בין הצומת לנהר
    ([(0.45, 0.15), (0.475, 0.2), (0.485, 0.24)], 0.04, 0.5),  # מזרחית ל-B
    ([(0.6, 0.27), (0.635, 0.33)], 0.04, 0.5),  # צפונית-מערבית ל-A
    ([(0.88, 0.87), (0.95, 0.93), (1.01, 0.97)], 0.075, 0.75),  # הדרום-מזרח
    ([(0.58, 0.95), (0.69, 0.98), (0.8, 0.96)], 0.06, 0.6),  # הדרום
    ([(0.77, 0.47), (0.82, 0.53)], 0.035, 0.45),  # גבעה בין A לאגם
    ([(0.45, 0.33), (0.5, 0.38), (0.52, 0.43)], 0.045, 0.55),  # בין B לנהר
    ([(0.63, 0.52), (0.67, 0.565), (0.73, 0.585)], 0.045, 0.55),  # בין הנהר לאגם
    ([(0.2, 0.49), (0.26, 0.47)], 0.04, 0.45),  # מערבית לצומת
    ([(0.4, 0.84), (0.47, 0.82)], 0.035, 0.45),  # מדרום ל-C
    ([(0.8, 0.22), (0.9, 0.24)], 0.04, 0.5),  # מאחורי מקום המנוחה של סמן המטרה
]

RIVER = meander(path_m(L["river"], 32), 0.0065, 5)
OUTFLOW = meander(path_m([L["river"][-1]] + L["outflow"], 32), 0.0035, 6)
# יובלים — פלגים דקים שיורדים מן ההרים אל הנהר ואל האגם
STREAMS = [
    meander(path_m([[0.72, 0.1], [0.66, 0.15], [0.6, 0.19], [0.545, 0.21]], 24), 0.003, 7),
    meander(path_m([[0.93, 0.47], [0.88, 0.53], [0.84, 0.59], [0.8, 0.63]], 24), 0.003, 8),
    meander(path_m([[0.44, 0.03], [0.48, 0.07], [0.515, 0.1], [0.548, 0.11]], 24), 0.0025, 9),
    meander(path_m([[0.52, 0.96], [0.59, 0.88], [0.645, 0.79], [0.665, 0.72], [0.675, 0.655]], 24), 0.003, 10),
]
LAKE_C = uv_np(L["lake"]["center"])
LAKE_R = np.array(L["lake"]["radius"]) * np.array([MAP_W, MAP_D])

loc = {k: v for k, v in L["locations"].items()}
J = L["junction"]
# דרכים: דרך ראשית בין המוקדים דרך הצומת והגשר, ודרכים משניות אל שולי המפה
ROADS_MAIN = [
    [loc["B"], [0.37, 0.41], J],
    [J, [0.43, 0.52], [0.51, 0.495], L["bridge"], [0.64, 0.43], loc["A"]],
    [loc["C"], [0.45, 0.6], J],
]
ROADS_MINOR = [
    [loc["A"], [0.8, 0.37], [0.9, 0.39], [1.02, 0.37]],
    [loc["A"], [0.75, 0.31], L["objectiveRest"], [0.88, 0.2], [0.93, 0.14]],
    [loc["B"], [0.28, 0.31], [0.15, 0.36], [-0.02, 0.38]],
    [loc["B"], [0.43, 0.18], [0.44, 0.08], [0.45, -0.02]],
    [loc["C"], [0.5, 0.78], [0.47, 0.9], [0.46, 1.02]],
    [loc["C"], [0.62, 0.76], [0.73, 0.8], [0.88, 0.8], [1.02, 0.83]],
    [J, [0.22, 0.56], [0.1, 0.6], [-0.02, 0.62]],
    [J, [0.35, 0.68], L["start"], [0.33, 0.92], [0.32, 1.02]],
]
TRACKS = [
    [[0.08, 0.06], [0.15, 0.13], [0.24, 0.27], [0.3, 0.3]],
    [[0.63, 0.04], [0.67, 0.15], [0.68, 0.3]],
    [[0.12, 0.95], [0.2, 0.83], [0.3, 0.78]],
    [[0.87, 0.97], [0.9, 0.84], [0.95, 0.66]],
    [[0.78, 0.13], [0.82, 0.2], [0.83, 0.27]],
]


def mountain_mask(X, Y):
    """מסכת הרכסים (0..1): קווי שדרה עם שוליים לא סדירים"""
    wx = fbm(X * 7, Y * 7, 3, 13) * 0.045
    wy = fbm(X * 7 + 4.1, Y * 7 + 2.3, 3, 14) * 0.045
    M = np.zeros_like(X)
    for pts, w, a in RANGES:
        d = dist_to_path(X + wx, Y + wy, path_m(pts, 8))
        M = np.maximum(M, a * np.exp(-0.5 * (d / (0.55 * w)) ** 2))
    return M


def plateaus():
    """רמות שמיושרות לגובה נמוך: המוקדים, הצומת, הגשר, נקודת המוצא ומקום
    המנוחה של סמן המטרה. (מרכז, רדיוס פנימי, רדיוס חיצוני, גובה מנורמל)"""
    t = [(uv_np(loc[k]), 0.058, 0.1, 0.085) for k in "ABC"]
    t.append((uv_np(J), 0.026, 0.06, 0.07))
    t.append((uv_np(L["bridge"]), 0.012, 0.03, 0.04))
    t.append((uv_np(L["objectiveRest"]), 0.046, 0.085, 0.095))
    t.append((uv_np(L["start"]), 0.02, 0.05, 0.075))
    return t


def compose(XX, YY, M, octaves, norm=None):
    """הגובה לפני הסחיפה: שפלה גלית, גבעות, ורכסים חדים בתוך מסכת ההרים.
    אותן פונקציות ברבע רזולוציה (לסחיפה) ובמלאה — ולכן השתיים מתיישרות"""
    S = 1 / 0.12  # יחידות רעש למטר: רכס ראשי כל כ-12 ס"מ
    nx, ny = XX * S, YY * S
    wx = fbm(nx * 0.4, ny * 0.4, 3, 11)
    wy = fbm(nx * 0.4 + 7.3, ny * 0.4 + 3.1, 3, 12)
    rid = ridged(nx + 0.3 * wx, ny + 0.3 * wy, octaves, 21)
    if norm is None:
        norm = (np.percentile(rid, 0.5), np.percentile(rid, 99.7))
    rid = np.clip((rid - norm[0]) / (norm[1] - norm[0]), 0, 1.05)
    hill = fbm(nx * 0.75 + 3.0, ny * 0.75 + 1.0, max(3, octaves - 2), 31) * 0.5 + 0.5
    low = fbm(nx * 0.2, ny * 0.2, 4, 41) * 0.5 + 0.5
    plains = 0.035 + 0.04 * low
    hills = (0.05 + 0.11 * smoothstep(0.02, 0.35, M)) * hill
    mtn = M**1.1 * (0.1 + 0.9 * rid**1.3)
    return plains + hills + 0.95 * mtn, norm, low


def heightfield(W, H):
    """גובה מנורמל (0..1) בכל פיקסל, מסכת המים, ומסכות לצביעה"""
    XX, YY = grid_xy(W, H)
    qw, qh = W // 4, H // 4
    qX, qY = grid_xy(qw, qh)
    Mq = mountain_mask(qX, qY)
    # סחיפה ברבע רזולוציה — רק בהרים; הפרטים הדקים נוספים מעליה ברזולוציה מלאה
    hq, norm, _ = compose(qX, qY, Mq, 6)
    dq = (erode(hq, MAP_W / qw) - hq) * smoothstep(0.04, 0.3, Mq)
    M = upsample(Mq, W, H)
    h, _, low = compose(XX, YY, M, 7, norm)
    h = h + upsample(dq, W, H)
    fine = fbm(XX * 50, YY * 50, 3, 51)

    for c, r0, r1, target in plateaus():
        d = np.hypot(XX - c[0], YY - c[1])
        w = 1 - smoothstep(r0, r1, d)
        h = h * (1 - w) + target * w

    # הטבעת מונחת על הרכסים בשני מקומותיה — לאורך המעגל הגובה מוגבל ברכות
    for cuv, R, cap in [(L["area"]["center"], L["area"]["radius"], 0.24), (L["ringRest"]["center"], L["ringRest"]["radius"], 0.42)]:
        c = uv_np(cuv)
        d = np.abs(np.hypot(XX - c[0], YY - c[1]) - R)
        w = 1 - smoothstep(0.01, 0.05, d)
        h = h * (1 - w) + np.minimum(h, cap + 0.3 * np.clip(h - cap, 0, None)) * w

    # מתחת לשכבות המידע: קרחת שטוחה, כדי שהזכוכיות יונחו ישר
    c = uv_np(L["sheets"])
    d = np.hypot((XX - c[0]) * 0.85, YY - c[1])
    w = 1 - smoothstep(0.12, 0.2, d)
    h = h * (1 - w) + (0.03 + 0.012 * low) * w

    # הנהר, הנחל היוצא, היובלים והאגם. העמק — ממרחקים ברבע רזולוציה;
    # המים עצמם — ממרחק מדויק ברזולוציה מלאה (פלג דק לא נקטע לקווקוו)
    def water_dist(path):
        coarse = upsample(dist_to_path(qX, qY, path), W, H)
        exact = dist_local(XX, YY, path, 0.02)
        return np.where(exact < 0.0199, exact, np.maximum(coarse, 0.0199))

    d_r = water_dist(RIVER)
    d_o = water_dist(OUTFLOW)
    d_s = np.minimum.reduce([water_dist(s) for s in STREAMS])
    ex = (XX - LAKE_C[0]) / LAKE_R[0]
    ey = (YY - LAKE_C[1]) / LAKE_R[1]
    ang = np.arctan2(ey, ex)
    lake_r = 1 + 0.13 * np.sin(ang * 3 + 0.6) + 0.08 * np.sin(ang * 5 + 2.1) + 0.05 * fine
    lake_d = np.hypot(ex, ey) / lake_r  # < 1 בתוך האגם

    along = np.clip(YY / MAP_D, 0, 1)
    rw = 0.0052 + 0.0042 * along + 0.0012 * fine  # חצי רוחב הנהר
    ow = 0.0042 + 0.0008 * fine
    sw_ = 0.0013 + 0.0004 * fine
    valley = (
        smoothstep(0.0, 0.085, d_r - rw)
        * smoothstep(0.0, 0.05, d_o - ow)
        * smoothstep(1.0, 1.8, lake_d)
        * (0.5 + 0.5 * smoothstep(0.0, 0.035, d_s - sw_))
    )
    h = 0.03 + (h - 0.03) * valley
    water = np.maximum.reduce([
        1 - smoothstep(rw - 0.001, rw + 0.001, d_r),
        1 - smoothstep(ow - 0.001, ow + 0.001, d_o),
        1 - smoothstep(0.975, 1.025, lake_d),
        (1 - smoothstep(sw_ - 0.0006, sw_ + 0.0006, d_s)) * 0.9,
    ])
    h = h * (1 - water) + 0.008 * water
    wet = np.maximum.reduce([
        1 - smoothstep(rw, rw + 0.04, d_r),
        1 - smoothstep(ow, ow + 0.03, d_o),
        1 - smoothstep(1.0, 1.55, lake_d),
        (1 - smoothstep(sw_, sw_ + 0.022, d_s)) * 0.75,
    ])

    # שולי הנייר: התבליט מגיע כמעט עד המסגרת, ושם נקטע בשיפוע קצר
    def fade(e):
        return smoothstep(MARGIN + 0.002, MARGIN + 0.028, e)

    e = np.minimum.reduce([XX, MAP_W - XX, YY, MAP_D - YY])
    h = h * fade(XX) * fade(MAP_W - XX) * fade(YY) * fade(MAP_D - YY)
    water = water * smoothstep(MARGIN - 0.002, MARGIN + 0.004, e)
    return {"h": h, "water": water, "wet": wet, "M": M, "low": low, "fine": fine, "XX": XX, "YY": YY, "e": e}


def draw_roads(col, XX, YY, roads, width, color, edge_color=None, dash=None, alpha=1.0):
    """קווים רכים לאורך נתיבים. width במטרים"""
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
            e = 1 - smoothstep(width * 0.5 + 0.0005, width * 0.5 + 0.0013, d)
            col[j0:j1, i0:i1] = mix(col[j0:j1, i0:i1], hexc(edge_color), e * 0.5 * alpha)
        a = 1 - smoothstep(width * 0.5 - 0.0004, width * 0.5 + 0.0004, d)
        if dash:
            seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
            s = np.concatenate([[0], np.cumsum(seg)])
            k = np.zeros(sx.shape, dtype=int)
            best = np.full(sx.shape, 1e9)
            for idx in range(0, len(p), 2):
                dd = (sx - p[idx, 0]) ** 2 + (sy - p[idx, 1]) ** 2
                m = dd < best
                best[m] = dd[m]
                k[m] = idx
            a = a * (((s[k] / dash) % 1.0) < 0.55)
        col[j0:j1, i0:i1] = mix(col[j0:j1, i0:i1], hexc(color), a * alpha)
    return col


# כיוון האור של הסצנה (Blender): החלון מאחור-מימין, השמש נמוכה
SUN = np.array([0.78, 0.5, 0.62])
SUN = SUN / np.linalg.norm(SUN)


def map_texture(W, H):
    F = heightfield(W, H)
    h, water, wet, M = F["h"], F["water"], F["wet"], F["M"]
    XX, YY, e = F["XX"], F["YY"], F["e"]
    Hm = PAPER_Z + h * RELIEF
    px = MAP_W / W
    gr, gc = np.gradient(Hm, px)  # gr לאורך השורות (אל הצד הקרוב), gc לאורך העמודות
    slope = np.hypot(gr, gc)  # tan של זווית המדרון
    inv = 1 / np.sqrt(gr * gr + gc * gc + 1)
    lam = np.clip((-gc * SUN[0] + gr * SUN[1] + SUN[2]) * inv, 0, 1)
    shade = lam / SUN[2]  # 1 על משטח שטוח

    # חללים ורכסים זעירים (cavity) וצל של עמקים (AO)
    cav = gauss(Hm, 2) - Hm
    cav = np.clip(cav / (2.5 * cav.std() + 1e-12), -1, 1)
    ao = 1 - np.clip((gauss(Hm, 30) - Hm) / 0.006, 0, 1) * 0.28

    n_tint = img_noise(W, H, base=5, octaves=4, seed=61)
    n_patch = img_noise(W, H, base=18, octaves=4, seed=62)
    n_tree = img_noise(W, H, base=180, octaves=2, seed=63)
    n_grain = img_noise(W, H, base=90, octaves=3, seed=64)

    # צבע לפי גובה: שפלה בזית-חאקי, מדרונות חום ואוכרה, רכסים באבן בהירה
    t = h + 0.035 * (n_grain - 0.5)
    col = ramp(t, [
        (0.0, "#a8a275"),
        (0.07, "#a39d70"),
        (0.15, "#a09267"),
        (0.26, "#978060"),
        (0.4, "#937a5c"),
        (0.55, "#a58e70"),
        (0.7, "#c1af90"),
        (0.85, "#d8cbad"),
        (1.0, "#eae1cb"),
    ])
    low = 1 - smoothstep(0.1, 0.22, h)
    # השפלה: כתמים מתחלפים של זית וחאקי, וגוון ירקרק עדין ליד המים
    col = mix(col, hexc("#9b9a69"), np.clip(n_tint - 0.45, 0, 1) * 1.2 * low)
    col = mix(col, hexc("#b9ad86"), np.clip(0.5 - n_tint, 0, 1) * 1.0 * low)
    col = mix(col, hexc("#8f9762"), wet * 0.5 * (1 - water))
    # שדות סביב המוקדים: טלאים מלבניים בגוונים קרובים, בשפלה בלבד
    near = np.zeros_like(h)
    for k in "ABC":
        c = uv_np(loc[k])
        near = np.maximum(near, 1 - smoothstep(0.1, 0.24, np.hypot(XX - c[0], YY - c[1])))
    ca, sa = math.cos(0.5), math.sin(0.5)
    fu = (XX * ca - YY * sa) / 0.024
    fv = (XX * sa + YY * ca) / 0.017
    cell = np.floor(fu) * 57.0 + np.floor(fv) * 131.0
    tone = (np.sin(cell) * 43758.5453) % 1.0
    edge = np.minimum(np.minimum(fu % 1, 1 - fu % 1), np.minimum(fv % 1, 1 - fv % 1))
    # חורש: כתמים בשולי ההרים ולאורך הנחלים, עם מרקם של צמרות
    band = smoothstep(0.05, 0.12, h) * (1 - smoothstep(0.3, 0.45, h))
    forest = smoothstep(0.6, 0.7, n_patch) * np.maximum(band, wet * 0.7) * (1 - water)
    forest = forest * (0.55 + 0.45 * smoothstep(0.3, 0.7, n_tree))
    fields = near * low * (1 - water) * (1 - smoothstep(0.1, 0.3, forest))
    col = col * (1 + 0.09 * (tone - 0.5) * fields)[..., None]
    col = col * (1 - 0.05 * (1 - smoothstep(0.0, 0.05, edge)) * fields)[..., None]
    # מדרונות תלולים: סלע חום-אפור
    steep = smoothstep(0.35, 1.1, slope)
    col = mix(col, hexc("#7f6a52"), steep * 0.5 * smoothstep(0.08, 0.2, h))
    col = mix(col, hexc("#5d6440"), forest * 0.7)

    # פרטי התבליט: רכסים מוארים, ערוצים כהים, עמקים מוצלים
    col = col * (1 - 0.22 * np.clip(cav, 0, 1) + 0.14 * np.clip(-cav, 0, 1))[..., None]
    col = col * ao[..., None]
    col = col * (0.84 + 0.16 * np.clip(shade, 0, 1.4))[..., None]

    # קווי גובה עדינים, רק בהרים
    step = 0.09
    fc = (h / step) % 1.0
    contour = (1 - smoothstep(0.0, 0.05, np.minimum(fc, 1 - fc))) * smoothstep(0.15, 0.25, h)
    col = col * (1 - 0.05 * contour[..., None])

    # מים: כחול-ירקרק עמוק במרכז, בהיר בגדה
    depth = smoothstep(0.0, 1.0, water)
    wcol = mix(hexc("#5e8a90"), hexc("#2c596c"), depth**0.7)
    wcol = wcol * (0.94 + 0.1 * n_grain)[..., None]
    col = mix(col, wcol, water)
    bank = np.clip(water * (1 - water) * 4, 0, 1)
    col = mix(col, hexc("#c7c09f"), bank * 0.25)

    # דרכים
    col = draw_roads(col, XX, YY, TRACKS, 0.0016, "#e7ddc2", dash=0.011, alpha=0.85)
    col = draw_roads(col, XX, YY, ROADS_MINOR, 0.0024, "#ece3c9", edge_color="#6a5b43")
    col = draw_roads(col, XX, YY, ROADS_MAIN, 0.0034, "#f4ecd7", edge_color="#56472f")

    # רשת המפה — קווים דקים מאוד
    gu = (XX / MAP_W * 12) % 1.0
    gv = (YY / MAP_D * 8) % 1.0
    gridl = (np.minimum(gu, 1 - gu) < 0.0028) | (np.minimum(gv, 1 - gv) < 0.004)
    col = np.where(gridl[..., None], col * 0.94, col)

    # נייר: מרקם, שוליים בהירים, מסגרת כפולה ושנתות קואורדינטה
    paper = img_noise(W, H, base=60, octaves=3, seed=41)
    border = 1 - smoothstep(MARGIN - 0.001, MARGIN + 0.001, e)
    pcol = mix(hexc("#e7ddc4"), hexc("#f0e8d4"), paper)
    col = mix(col, pcol, border)
    frame = (np.abs(e - (MARGIN - 0.005)) < 0.001) | (np.abs(e - (MARGIN - 0.0105)) < 0.0005)
    col = np.where(frame[..., None], hexc("#5d5140"), col)
    tick_u = (np.abs(((XX / MAP_W) * 24) % 1.0 - 0.5) > 0.49) & (e < MARGIN - 0.0115) & (e > MARGIN - 0.02)
    tick_v = (np.abs(((YY / MAP_D) * 16) % 1.0 - 0.5) > 0.49) & (e < MARGIN - 0.0115) & (e > MARGIN - 0.02)
    col = np.where((tick_u | tick_v)[..., None], hexc("#77694f"), col)
    col = col * (0.97 + 0.045 * paper)[..., None]

    # חספוס: מים מבריקים, נייר ושטח מט
    rough = 0.88 - 0.72 * water
    rough = np.where(border > 0.5, 0.9, rough)
    return np.clip(col, 0, 1), h, water, np.clip(rough, 0, 1), shade


# ============================================================
# שמירת תמונות
# ============================================================
def save_image(name, rgb, fmt="PNG", path=None, quality=88, non_color=False):
    if rgb.ndim == 2:
        rgb = np.repeat(rgb[..., None], 3, axis=2)
    H, W = rgb.shape[:2]
    img = bpy.data.images.new(name, W, H, alpha=False, is_data=non_color)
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
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    return img


MAP_RGB, H_TEX, WATER_TEX, ROUGH_TEX, SHADE_TEX = map_texture(TW, TH)
# המפה במבט על (ללא WebGL): הצבע עם הצללת התבליט מאותו כיוון של האור
MAP_2D = MAP_RGB * (0.58 + 0.48 * np.clip(SHADE_TEX, 0, 1.4))[..., None]

if PREVIEW:
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    save_image("map_preview", downscale(MAP_RGB, 1440, 1000), "PNG", os.path.join(PREVIEW_DIR, "map-preview.png"))
    save_image("map_preview_lit", downscale(MAP_2D, 1440, 1000), "PNG", os.path.join(PREVIEW_DIR, "map-preview-lit.png"))
    save_image("map_preview_crop", MAP_2D[0:700, 0:1000], "PNG", os.path.join(PREVIEW_DIR, "map-preview-crop.png"))
    print("PREVIEW", PREVIEW_DIR)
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
    """גובה פני המפה בנקודה — דו־ליניארי על רשת הקודקודים"""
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


def ground_max(x, y, r):
    """הגובה המרבי בעיגול קטן — כדי שחפץ לא ישקע בתבליט"""
    a = np.linspace(0, 2 * np.pi, 24)
    pts = [(x, y)] + [(x + rr * math.cos(t), y + rr * math.sin(t)) for rr in (r * 0.5, r) for t in a]
    return float(max(ground_xy(px_, py_) for px_, py_ in pts))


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
def tex_wood(W=2048, H=1024, dark="#22130a", light="#6a3f20", planks=7, seed=1):
    """אגוז מלוטש: סיבים ארוכים לאורך כל קרש, דמות "להבות" רכה ונקבוביות"""
    y, x = np.mgrid[0:H, 0:W] / W
    rng = np.random.default_rng(seed)
    warp = img_noise(W, H, base=3, octaves=4, seed=seed)
    py = y * planks * W / H
    pid = np.floor(py)
    v = py % 1
    shift = (np.sin(pid * 12.9898) * 43758.5453) % 1
    line = rng.random(8192)
    u = v * 1300 + shift * 3000 + warp * 22
    i0 = np.floor(u).astype(int)
    f = u - i0
    f = f * f * (3 - 2 * f)
    streak = line[i0 % 8192] * (1 - f) + line[(i0 + 1) % 8192] * f
    figure = 0.5 + 0.5 * np.sin((v * 2.2 + x * (0.45 + shift * 0.5) + warp * 0.9 + shift * 5) * math.pi * 3.2)
    figure = figure**2.2
    pores = img_noise(W, H, base=380, octaves=1, seed=seed + 2)
    t = 0.34 + 0.24 * figure + 0.36 * (streak - 0.5) + 0.12 * (pores - 0.5) + (shift - 0.5) * 0.16
    col = mix(hexc(dark), hexc(light), np.clip(t, 0, 1))
    seam = np.clip(np.minimum(v, 1 - v) * planks * 110, 0, 1)
    col *= (0.55 + 0.45 * seam)[..., None]
    return col


def tex_noise_color(base, var=0.08, W=512, H=512, seed=3, scale=24):
    n = img_noise(W, H, base=scale, octaves=4, seed=seed)
    col = np.ones((H, W, 3)) * hexc(base)
    return col * (1 - var + 2 * var * n)[..., None]


def tex_leather(base, W=512, H=512, seed=70):
    """עור: כתמים רכים, גרגר עדין ושריטות קלות"""
    mottle = img_noise(W, H, base=6, octaves=4, seed=seed)
    grain = img_noise(W, H, base=160, octaves=2, seed=seed + 1)
    wear = img_noise(W, H, base=24, octaves=3, seed=seed + 2)
    col = np.ones((H, W, 3)) * hexc(base)
    col = col * (0.82 + 0.3 * mottle)[..., None] * (0.9 + 0.16 * grain)[..., None]
    col = mix(col, col * 1.35, smoothstep(0.68, 0.8, wear) * 0.35)
    return np.clip(col, 0, 1)


def tex_paper(W=512, H=512, base="#efe6d2", seed=4, lines=0, grid=0):
    col = tex_noise_color(base, 0.035, W, H, seed, 48)
    y, x = np.mgrid[0:H, 0:W]
    if lines:
        yy = y / H
        ruled = (np.abs(((yy * lines) % 1) - 0.5) > 0.47) & (yy > 0.08) & (yy < 0.95)
        col = np.where(ruled[..., None], col * 0.86, col)
    if grid:
        g = ((x % grid) < 1.2) | ((y % grid) < 1.2)
        col = np.where(g[..., None], col * 0.91, col)
    return col


def tex_notes(W=768, H=1086, seed=9):
    """דף עבודה: נייר משבצות, שורות כתב יד, וסקיצה קטנה של מפה וחצים"""
    col = tex_paper(W, H, "#f2ead8", seed, grid=24)
    rng = np.random.default_rng(seed)
    ink = hexc("#22324f")

    def stroke(xs, ys, w=1.4):
        for x0_, y0_ in zip(xs, ys):
            xi, yi = int(x0_), int(y0_)
            r = int(math.ceil(w))
            col[max(0, yi - r) : yi + r, max(0, xi - r) : xi + r] = ink

    # כתב יד: מילים כקווים גליים
    for row in range(26):
        yy = 80 + row * 38
        if 470 < yy < 760:
            continue
        x = 60
        end = int(W * (0.55 + 0.38 * rng.random()))
        while x < end:
            wlen = int(rng.integers(26, 90))
            t = np.arange(0, wlen, 0.5)
            amp = rng.uniform(4, 9)
            ys = yy - np.abs(np.sin(t * rng.uniform(0.25, 0.5))) * amp
            stroke(x + t, ys, 1.1)
            x += wlen + int(rng.integers(12, 26))
    # סקיצה: קו חוף, שני עיגולים וחץ
    t = np.linspace(0, 1, 600)
    stroke(90 + 560 * t, 520 + 60 * np.sin(t * 7) + 30 * t, 1.3)
    for cx_, cy_, rr in [(250, 640, 46), (520, 600, 34)]:
        a = np.linspace(0, 2 * np.pi, 400)
        stroke(cx_ + rr * np.cos(a), cy_ + rr * np.sin(a), 1.3)
    stroke(300 + 190 * t, 650 - 40 * t - 30 * np.sin(t * 3), 1.4)
    stroke(490 - 18 * t[:80], 610 - 6 * t[:80], 1.4)
    stroke(490 - 14 * t[:80], 610 + 14 * t[:80], 1.4)
    return col


def tex_compass(W=512, H=512):
    """לוח מצפן: שנתות, ורד רוחות ומחוג — בלי אותיות"""
    y, x = (np.mgrid[0:H, 0:W] + 0.5) / W - 0.5
    r = np.hypot(x, y)
    a = np.arctan2(y, x)
    col = np.ones((H, W, 3)) * hexc("#ece2c8")
    col *= (0.96 + 0.06 * img_noise(W, H, 24, 3, 77))[..., None]
    ticks = (np.abs(((a / (2 * np.pi)) * 72) % 1 - 0.5) > 0.44) & (r > 0.4) & (r < 0.46)
    big = (np.abs(((a / (2 * np.pi)) * 8) % 1 - 0.5) > 0.47) & (r > 0.33) & (r < 0.46)
    col[ticks | big] = hexc("#2f281e")
    for rr, w in [(0.47, 0.007), (0.32, 0.004)]:
        col[np.abs(r - rr) < w] = hexc("#7c6426")
    for k in range(8):
        ang = k * np.pi / 4
        dx, dy = np.cos(ang), np.sin(ang)
        along = x * dx + y * dy
        across = np.abs(-x * dy + y * dx)
        ln = 0.29 if k % 2 == 0 else 0.18
        tri = (along > 0) & (along < ln) & (across < 0.04 * (1 - along / ln))
        col[tri] = hexc("#7a2f24") if k == 6 else hexc("#1d2c3f") if k % 2 == 0 else hexc("#8a7650")
    return col


def tex_band(W=1024, H=64):
    """רצועת הטבעת: שוליים מפליז, ובמרכז ערוץ כהה עם קווקוו בהיר"""
    y, x = (np.mgrid[0:H, 0:W] + 0.5) / np.array([H, W])[:, None, None]
    col = np.ones((H, W, 3)) * hexc("#d8ad57")
    brushed = img_noise(W, H, base=2, octaves=2, seed=81)
    col *= (0.92 + 0.14 * brushed)[..., None]
    mid = (y > 0.36) & (y < 0.64)
    col[mid] = hexc("#5a4020")
    edge = (np.abs(y - 0.36) < 0.02) | (np.abs(y - 0.64) < 0.02)
    col[edge] = hexc("#9c7838")
    dash = mid & (np.abs(y - 0.5) < 0.055) & (((x * 24) % 1.0) < 0.55)
    col[dash] = hexc("#fbeec9")
    return col


def tex_backpaper(W=1024, H=768):
    """הנייר שמתחת למפה: גיליון מפה ישן, רק קווי רשת ושוליים"""
    return tex_paper(W, H, "#e3d8bd", 5, grid=64)


# ============================================================
# חומרים
# ============================================================
def material(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, image=None, emission=None,
             strength=1.0, transmission=0.0, alpha=None, coat=0.0, coat_rough=0.12, ior=1.45,
             rough_image=None):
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
        p.inputs["Coat Roughness"].default_value = coat_rough
    if emission is not None:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = strength
    if alpha is not None:
        p.inputs["Alpha"].default_value = alpha
    if image is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    if rough_image is not None:
        # glTF: החספוס נקרא מן הערוץ הירוק של טקסטורה (metallicRoughness)
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = rough_image
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(t.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs["Green"], p.inputs["Roughness"])
    return m


def img_mat(name, rgb, rough=0.6, metal=0.0, coat=0.0):
    return material(name, rough=rough, metal=metal, image=save_image(name, rgb), coat=coat)


def rgb(h):
    return tuple(hexc(h))


M = {}
M["map"] = material("terrain_map", rough=0.88, image=save_image("terrain_map", MAP_RGB),
                    rough_image=save_image("terrain_rough", ROUGH_TEX, non_color=True))
M["wood"] = img_mat("desk_wood", tex_wood(), rough=0.42, coat=0.35)
M["paper_under"] = img_mat("map_sheet_paper", tex_backpaper(), rough=0.88)
M["paper_edge"] = material("map_paper_edge", rgb("#e2d7bd"), rough=0.9)
M["notes"] = img_mat("handwritten_notes", tex_notes(), rough=0.86)
M["notes_plain"] = img_mat("notes_plain", tex_paper(512, 724, "#ede4cf", 12, grid=18), rough=0.88)
M["stone_base"] = material("city_base", rgb("#d3cdbf"), rough=0.8)
M["stone_edge"] = material("city_base_edge", rgb("#b9b1a1"), rough=0.82)
M["concrete"] = material("city_blocks", rgb("#e6e1d6"), rough=0.7)
M["concrete2"] = material("city_blocks_shade", rgb("#cbc4b6"), rough=0.74)
M["roof"] = material("city_roofs", rgb("#a39a8b"), rough=0.7)
M["brass"] = material("brass", (0.8, 0.6, 0.31), rough=0.28, metal=1.0)
M["brass_dark"] = material("brass_dark", (0.56, 0.41, 0.2), rough=0.34, metal=1.0)
M["band"] = img_mat("ring_band", tex_band(), rough=0.32, metal=0.85)
M["gold_glow"] = material("objective_gold", (0.96, 0.78, 0.38), rough=0.3, metal=0.6, emission=(1.0, 0.78, 0.32), strength=1.5)
M["weak"] = material("weak_coral", (0.86, 0.45, 0.4), rough=0.5, emission=(0.9, 0.42, 0.36), strength=1.0)
M["glass"] = material("lens_glass", (0.95, 0.98, 1.0), rough=0.04, transmission=1.0, ior=1.3)
M["sheet"] = material("layer_glass", (0.9, 0.96, 0.97), rough=0.08, alpha=0.3)
M["overlay_gold"] = material("overlay_capability", (0.95, 0.76, 0.3), emission=(0.95, 0.76, 0.3), strength=1.0)
M["overlay_teal"] = material("overlay_connection", (0.27, 0.89, 0.87), emission=(0.27, 0.89, 0.87), strength=1.0)
M["overlay_coral"] = material("overlay_weakness", (0.93, 0.48, 0.42), emission=(0.93, 0.48, 0.42), strength=1.0)
M["overlay_route"] = material("overlay_route", (0.96, 0.92, 0.82), emission=(0.96, 0.92, 0.82), strength=1.0)
M["hit"] = material("hit_area", (1, 1, 1), alpha=0.0)
M["wood_dark"] = img_mat("wood_dark", tex_wood(512, 512, "#1e1108", "#4a2b16", 4, 7), rough=0.4, coat=0.3)
M["leather_brown"] = img_mat("leather_brown", tex_leather("#4a2c1b", seed=71), rough=0.55)
M["leather_dark"] = img_mat("leather_dark", tex_leather("#2c1a12", seed=72), rough=0.58)
M["leather_navy"] = img_mat("leather_navy", tex_leather("#1c2a38", seed=73), rough=0.55)
M["leather_red"] = img_mat("leather_red", tex_leather("#4d1f18", seed=74), rough=0.55)
M["leather_green"] = img_mat("leather_green", tex_leather("#26301f", seed=75), rough=0.56)
M["pages"] = img_mat("page_edges", tex_noise_color("#e6dcc4", 0.05, 256, 256, 76, 64), rough=0.9)
M["ink"] = material("ink_black", (0.025, 0.025, 0.03), rough=0.25, coat=0.6)
M["rubber"] = img_mat("rubber_black", tex_noise_color("#151515", 0.12, 256, 256, 78, 90), rough=0.72)
M["metal_black"] = material("metal_black", (0.04, 0.04, 0.045), rough=0.32, metal=0.8)
M["lens_blue"] = material("optic_glass", (0.08, 0.12, 0.16), rough=0.05, metal=0.2, coat=1.0)
M["ceramic"] = material("ceramic_dark", rgb("#2a2e33"), rough=0.22, coat=0.4)
M["coffee"] = material("coffee", (0.09, 0.045, 0.02), rough=0.08)
M["compass_face"] = img_mat("compass_face", tex_compass(), rough=0.5)
M["needle_red"] = material("needle_red", rgb("#8c2a22"), rough=0.4)
M["pencil"] = material("pencil_ochre", rgb("#b9893a"), rough=0.55)
M["graphite"] = material("graphite", rgb("#2d2a26"), rough=0.4, metal=0.3)
M["wood_raw"] = material("wood_raw", rgb("#d8b98c"), rough=0.7)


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


def box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.002, smooth=False, segments=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    apply_scale(o)
    return finish(o, name, mat, bevel, segments, smooth)


def flat_caps(o):
    for poly in o.data.polygons:
        if abs(poly.normal.z) > 0.9:
            poly.use_smooth = False


def cyl(name, r, depth, loc, rot=(0, 0, 0), mat=None, verts=48, bevel=0.0, smooth=True, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = finish(bpy.context.active_object, name, mat, bevel, 3, smooth)
    flat_caps(o)
    return o


def sphere(name, r, loc, mat=None, seg=32, rings=16, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=rings)
    o = bpy.context.active_object
    if scale != (1, 1, 1):
        o.scale = scale
        apply_scale(o)
    return finish(o, name, mat)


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


def grid_mesh(name, verts, quads, uvs, mat):
    """רשת גדולה (מאות אלפי פאות) בלי לולאות פייתון: foreach_set ישיר"""
    me = bpy.data.meshes.new(name)
    nv, nf = len(verts), len(quads)
    me.vertices.add(nv)
    me.vertices.foreach_set("co", np.asarray(verts, dtype=np.float32).ravel())
    me.loops.add(nf * 4)
    me.loops.foreach_set("vertex_index", np.asarray(quads, dtype=np.int32).ravel())
    me.polygons.add(nf)
    me.polygons.foreach_set("loop_start", np.arange(0, nf * 4, 4, dtype=np.int32))
    try:
        me.polygons.foreach_set("loop_total", np.full(nf, 4, dtype=np.int32))
    except Exception:
        pass  # Blender 4+: נגזר מ-loop_start
    me.update(calc_edges=True)
    layer = me.uv_layers.new(name="UVMap")
    layer.data.foreach_set("uv", np.asarray(uvs, dtype=np.float32)[np.asarray(quads).ravel()].ravel())
    me.polygons.foreach_set("use_smooth", np.ones(nf, dtype=bool))
    me.validate()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    return link(ob)


def revolve(name, profile, N, mat, uv_v, repeat=1.0, origin=(0, 0, 0)):
    """גוף סיבוב סביב Z: profile = [(r, z), ...] (קו פתוח). כל מקטע של הפרופיל
    הוא רצועה נפרדת — הפינות נשארות חדות, וההיקף חלק. uv_v — ערך V לכל
    נקודת פרופיל; U לאורך ההיקף (repeat פעמים)"""
    verts, uvs, faces = [], [], []
    a = np.linspace(0, 2 * np.pi, N + 1)
    for k in range(len(profile) - 1):
        (r0, z0), (r1, z1) = profile[k], profile[k + 1]
        base = len(verts)
        for i in range(N + 1):
            c, s = math.cos(a[i]), math.sin(a[i])
            verts.append((r0 * c, r0 * s, z0))
            verts.append((r1 * c, r1 * s, z1))
            u = i / N * repeat
            uvs.append((u, uv_v[k]))
            uvs.append((u, uv_v[k + 1]))
        for i in range(N):
            p0 = base + 2 * i
            faces.append((p0, p0 + 2, p0 + 3, p0 + 1))
    verts = np.array(verts) + np.array(origin)
    return mesh_obj(name, verts, faces, uvs, mat, smooth=True, origin=origin)


def local_pt(cx, cy, rot, lx, ly):
    c, s = math.cos(rot), math.sin(rot)
    return cx + lx * c - ly * s, cy + lx * s + ly * c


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
    zc = ground_xy(p[:, 0], p[:, 1]) + lift
    zl = np.maximum(zl, zc)
    zr = np.maximum(zr, zc)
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
# השולחן: הקצה הרחוק שלו קרוב — מאחוריו הקיר והחלון (בקוד, Backdrop.jsx)
desk = box("CampaignTable", (4.6, 2.67, 0.05), (0, -0.315, -0.025), mat=M["wood"], bevel=0.006)
planar_uv(desk)

# גיליון ישן מתחת למפה, מעט מסובב — ונייר המפה עצמו, בעוביו
sheet("MapSheet_Under", 1.54, 1.09, (0.03, 0.035, 0.0004), deg(-2.6), M["paper_under"], t=0.0006)
box("MapSheet_Base", (MAP_W, MAP_D, PAPER_Z - 0.0003), (0, 0, (PAPER_Z - 0.0003) / 2), mat=M["paper_edge"], bevel=0)

# התבליט: רשת של 2 מ"מ, ואחר כך דילול שמשאיר את הפרטים ברכסים
xs = (GU - 0.5) * MAP_W
ys = (0.5 - GV) * MAP_D
X, Y = np.meshgrid(xs, ys)
tv = np.stack([X, Y, HGRID], axis=-1).reshape(-1, 3)
idx = np.arange(GW * GH).reshape(GH, GW)
tf = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], axis=-1).reshape(-1, 4)
tuv = np.stack([_UU, 1 - _VV], axis=-1).reshape(-1, 2)
terrain = grid_mesh("TerrainMap", tv, tf, tuv, M["map"])
dec = terrain.modifiers.new("decimate", "DECIMATE")
dec.decimate_type = "COLLAPSE"
dec.ratio = DECIMATE
dec.use_collapse_triangulate = True
apply_mods(terrain)
print("terrain faces", len(terrain.data.polygons), "verts", len(terrain.data.vertices))

# ============================================================
# שלושת המוקדים — גושי בניינים צפופים על רמה עגולה
# ============================================================
for key, seed in [("A", 101), ("B", 102), ("C", 103)]:
    u, v = loc[key]
    x, y = uv_to_xy(u, v)
    z0 = float(ground_uv(u, v))
    R0 = 0.054
    parts = [
        cyl(f"tmp_base_{key}", R0, 0.0055, (x, y, z0 + 0.0012), mat=M["stone_base"], verts=96, bevel=0.0018),
        cyl(f"tmp_rim_{key}", R0 + 0.003, 0.0035, (x, y, z0 - 0.0002), mat=M["stone_edge"], verts=96, bevel=0.0012),
    ]
    top = z0 + 0.004
    rng = np.random.default_rng(seed)
    rot0 = rng.uniform(0, math.pi)
    pitch = 0.0108
    n = 0
    for gi in range(-5, 6):
        for gj in range(-5, 6):
            lx = gi * pitch + rng.uniform(-0.0016, 0.0016)
            ly = gj * pitch + rng.uniform(-0.0016, 0.0016)
            r = math.hypot(lx, ly)
            if r > R0 - 0.009 or rng.random() < 0.1:
                continue
            bx, by = local_pt(x, y, rot0, lx, ly)
            w, d = rng.uniform(0.0055, 0.0088, 2)
            core = 1 - r / R0
            hgt = rng.uniform(0.004, 0.011) + core**1.6 * rng.uniform(0.006, 0.03)
            mat = M["concrete"] if rng.random() < 0.7 else M["concrete2"]
            n += 1
            parts.append(box(f"tmp_b_{key}_{n}", (w, d, hgt), (bx, by, top + hgt / 2), (0, 0, rot0 + rng.uniform(-0.08, 0.08)),
                             mat, bevel=0.0005, segments=1))
            if hgt < 0.012 and rng.random() < 0.35:
                # גג משופע — מנסרה קטנה
                parts.append(box(f"tmp_r_{key}_{n}", (w * 0.72, d * 0.98, 0.003), (bx, by, top + hgt + 0.0012),
                                 (0, deg(0), rot0), M["roof"], bevel=0.0009, segments=1))
            elif hgt > 0.02 and rng.random() < 0.6:
                # מגדל מדורג
                parts.append(box(f"tmp_t_{key}_{n}", (w * 0.6, d * 0.6, 0.006), (bx, by, top + hgt + 0.003),
                                 (0, 0, rot0), M["concrete"], bevel=0.0005, segments=1))
    join(parts, f"Location_{key}", origin=(x, y, z0))
    empty(f"Anchor_Location_{key}", (x, y, z0 + 0.006))
    print("city", key, "buildings", n)

# ============================================================
# הצומת המקשר — נקודת התורפה
# ============================================================
jx, jy, jz = W3(J)
join([
    cyl("tmp_wd", 0.013, 0.002, (jx, jy, jz + 0.004), mat=M["weak"], verts=48),
    torus("tmp_wr", 0.023, 0.0019, (jx, jy, jz + 0.0048), mat=M["weak"], major=72, minor=8),
    torus("tmp_wr2", 0.036, 0.0011, (jx, jy, jz + 0.0042), mat=M["weak"], major=96, minor=6),
], "WeakPoint", origin=(jx, jy, jz))
empty("Anchor_Junction", (jx, jy, jz))

# ============================================================
# 1. סמן המטרה המוזהב — ממתין על רמה ליד מוקד A, ועובר אליו
# ============================================================
orx, ory, orz = W3(L["objectiveRest"])
pin = join([
    cyl("tmp_stem", 0.0026, 0.098, (0, 0, 0.057), mat=M["brass"], verts=24),
    cyl("tmp_foot", 0.0062, 0.004, (0, 0, 0.009), mat=M["brass"], verts=32, bevel=0.0012),
    torus("tmp_collar", 0.0048, 0.0014, (0, 0, 0.1), mat=M["brass"], major=24, minor=8),
], "ObjectiveMarker_Pin", origin=(0, 0, 0))
head = join([
    sphere("tmp_head", 0.0105, (0, 0, 0.114), M["gold_glow"], 32, 16),
    torus("tmp_halo", 0.016, 0.0011, (0, 0, 0.114), (deg(90), 0, 0), M["gold_glow"], 48, 6),
], "ObjectiveMarker_Head", origin=(0, 0, 0))
ring_parts = [
    torus("tmp_r1", 0.07, 0.0021, (0, 0, 0.0062), mat=M["gold_glow"], major=160, minor=8),
    torus("tmp_r2", 0.053, 0.0016, (0, 0, 0.0062), mat=M["gold_glow"], major=128, minor=6),
    torus("tmp_r3", 0.032, 0.0019, (0, 0, 0.0066), mat=M["gold_glow"], major=96, minor=6),
    cyl("tmp_rc", 0.012, 0.0022, (0, 0, 0.0058), mat=M["gold_glow"], verts=48),
]
for k in range(48):
    a = 2 * math.pi * k / 48
    ln = 0.007 if k % 4 == 0 else 0.0035
    rr = 0.061
    ring_parts.append(box(f"tmp_tick_{k}", (ln, 0.0013, 0.0016), (rr * math.cos(a), rr * math.sin(a), 0.006), (0, 0, a),
                          M["gold_glow"], bevel=0, smooth=False))
rings = join(ring_parts, "ObjectiveMarker_Rings", origin=(0, 0, 0))
obj_root = empty("ObjectiveMarker", (orx, ory, orz))
for o in (pin, head, rings):
    parent_to(o, obj_root)
empty("Anchor_ObjectiveRest", (orx, ory, orz))
empty("Anchor_ObjectiveTarget", W3(loc[L["objective"]]))

# ============================================================
# 2. טבעת הגבולות מפליז — רצועה אנכית עם עמודים, מונחת על הרכס הצפון-מערבי
# ============================================================
BASE_R = L["ringBaseRadius"]  # רדיוס הבסיס של הגאומטריה; הקוד מזיז אותו ברכות לכל רדיוס
BAND_H = 0.02
BAND_T = 0.0024


def band_height(center_uv, R):
    """גובה תחתית הטבעת: מעט מעל הנקודה הגבוהה ביותר שמתחתיה"""
    cx, cy = uv_to_xy(*center_uv)
    a = np.linspace(0, 2 * np.pi, 360)
    return float(ground_xy(cx + R * np.cos(a), cy + R * np.sin(a)).max()) + 0.004


Rb = BASE_R
band_profile = [
    (Rb - BAND_T, 0.0),
    (Rb + BAND_T, 0.0),
    (Rb + BAND_T, BAND_H),
    (Rb + BAND_T + 0.0016, BAND_H + 0.0006),
    (Rb + BAND_T + 0.0016, BAND_H + 0.0034),
    (Rb - BAND_T - 0.0016, BAND_H + 0.0034),
    (Rb - BAND_T - 0.0016, BAND_H + 0.0006),
    (Rb - BAND_T, BAND_H),
    (Rb - BAND_T, 0.0),
]
# V בטקסטורה: הדופן החיצונית מקבלת את כל גובה הרצועה (הערוץ והקווקוו);
# השפה והדופן הפנימית — את פס הפליז שבקצה
band = revolve("BoundaryRing_Band", band_profile, 360, M["band"], [0.06, 0.06, 0.94, 0.97, 0.97, 0.97, 0.97, 0.94, 0.06], repeat=1.0)
posts = []
NPOST = 10
for k in range(NPOST):
    a = deg(18 + 360 / NPOST * k)
    px_, py_ = BASE_R * math.cos(a), BASE_R * math.sin(a)
    parts = [
        cyl(f"tmp_pb_{k}", 0.0072, 0.17, (px_, py_, -0.085 + BAND_H + 0.008), mat=M["brass"], verts=24),
        cyl(f"tmp_pc_{k}", 0.0094, 0.0065, (px_, py_, BAND_H + 0.011), mat=M["brass"], verts=32, bevel=0.0018),
        torus(f"tmp_pr_{k}", 0.0078, 0.0016, (px_, py_, BAND_H * 0.5), mat=M["brass_dark"], major=24, minor=6),
        cyl(f"tmp_pt_{k}", 0.0042, 0.004, (px_, py_, BAND_H + 0.0158), mat=M["brass"], verts=24, bevel=0.0012),
    ]
    post = join(parts, f"BoundaryRing_Post_{k}", origin=(px_, py_, 0))
    posts.append(post)
rr_ = L["ringRest"]
rx, ry = uv_to_xy(*rr_["center"])
rz = band_height(rr_["center"], rr_["radius"])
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

# קו המרחב — עיגול נקודות על פני המפה, צמוד לטבעת מבפנים
a = np.linspace(0, 2 * np.pi, 1441)
circle = np.stack([arx + (ar["radius"] - 0.022) * np.cos(a), ary + (ar["radius"] - 0.022) * np.sin(a)], axis=1)
v_, f_, u_, _ = ribbon_geom(circle, 0.0062, 0.0034, step=0.0015, closed=True)
mesh_obj("AreaOutline", v_, f_, u_, M["overlay_gold"])

# ============================================================
# 3. שכבות המידע השקופות וזכוכית המגדלת
# ============================================================
shx, shy = uv_to_xy(*L["sheets"])
sheet_z = ground_max(shx, shy, 0.13)
SHEETS = [("Weakness", 0.0, 0.0, -7), ("Connection", 0.02, 0.014, -2.5), ("Capability", 0.04, 0.028, 2.5)]
for k, (key, dx, dy, rot) in enumerate(SHEETS):
    sheet(f"LayerSheet_{key}", 0.25, 0.185, (shx + dx, shy + dy, sheet_z + 0.0016 + k * 0.0032), deg(rot), M["sheet"], t=0.0024)
top_z = sheet_z + 0.0016 + 2 * 0.0032 + 0.0012
empty("Anchor_Sheets", (shx + 0.04, shy + 0.028, top_z))

lens_rest = (shx + 0.035, shy + 0.03, top_z + 0.011)
hd = deg(212)
hx, hy = math.cos(hd), math.sin(hd)
LR = 0.083
lens_parts = {
    "IntelLens_Rim": [
        torus("tmp_lr", LR, 0.0066, (0, 0, 0), mat=M["brass"], major=128, minor=14),
        torus("tmp_lr2", LR - 0.0055, 0.0018, (0, 0, -0.002), mat=M["brass_dark"], major=128, minor=8),
    ],
    "IntelLens_Glass": [cyl("tmp_lg", LR - 0.002, 0.0026, (0, 0, 0), mat=M["glass"], verts=96)],
    "IntelLens_Ferrule": [
        cyl("tmp_lf", 0.0102, 0.034, (hx * (LR + 0.019), hy * (LR + 0.019), 0), (0, deg(90), hd), M["brass"], 32, 0.0015),
        torus("tmp_lf2", 0.0112, 0.0018, (hx * (LR + 0.036), hy * (LR + 0.036), 0), (0, deg(90), hd), M["brass_dark"], 32, 8),
    ],
    "IntelLens_Handle": [
        cyl("tmp_lh", 0.0112, 0.15, (hx * (LR + 0.112), hy * (LR + 0.112), 0), (0, deg(90), hd), M["wood_dark"], 32, 0.002, r2=None),
        sphere("tmp_le", 0.0112, (hx * (LR + 0.187), hy * (LR + 0.187), 0), M["wood_dark"], 32, 14),
        torus("tmp_lh2", 0.0114, 0.0016, (hx * (LR + 0.17), hy * (LR + 0.17), 0), (0, deg(90), hd), M["brass"], 32, 8),
    ],
}
lens_objs = [join(objs, name, origin=(0, 0, 0)) for name, objs in lens_parts.items()]
lens_root = empty("IntelLens", lens_rest)
for o in lens_objs:
    parent_to(o, lens_root)
empty("Anchor_LensRest", lens_rest)
empty("Anchor_LensJunction", (jx, jy, jz + 0.062))

# יכולות: אזורים מוזהבים סביב שלושת המוקדים
geoms = [disc_geom(uv_to_xy(*loc[k]), L["zones"]["radius"], 0.0026, rings=10, segs=96) for k in "ABC"]
mesh_obj("CapabilityLayer", *merge_geoms(geoms), M["overlay_gold"])

# קשרים: קווי הרשת בין המוקדים, דרך הצומת המקשר
nodes = L["network"]["nodes"]
NODE_R = {"A": 0.062, "B": 0.062, "C": 0.062, "J": 0.02}
lines = []
for e in L["network"]["edges"]:
    a_, b_ = e[0], e[1]
    pts = [nodes[a_]] + (e[2] if len(e) > 2 else []) + [nodes[b_]]
    path = uvpath(pts, 24) if len(pts) > 2 else to_world(np.array([uv_np(nodes[a_]), uv_np(nodes[b_])]))
    v_, f_, u_, _ = ribbon_geom(path, 0.0072, 0.003, trim=(NODE_R.get(a_, 0.015), NODE_R.get(b_, 0.015)))
    lines.append((v_, f_, u_))
con_lines = mesh_obj("ConnectionLayer_Lines", *merge_geoms(lines), M["overlay_teal"])
dots = []
for k, p in nodes.items():
    c = uv_to_xy(*p)
    if k in "ABC":
        dots.append(disc_geom(c, 0.0625, 0.0028, rings=1, segs=96, r0=0.0575))
    elif k == "J":
        dots.append(disc_geom(c, 0.02, 0.0031, rings=3, segs=48))
    else:
        dots.append(disc_geom(c, 0.0145, 0.0031, rings=1, segs=40, r0=0.0092))
        dots.append(disc_geom(c, 0.0052, 0.0031, rings=2, segs=24))
con_nodes = mesh_obj("ConnectionLayer_Nodes", *merge_geoms(dots), M["overlay_teal"])
con_root = empty("ConnectionLayer", (0, 0, 0))
parent_to(con_lines, con_root)
parent_to(con_nodes, con_root)

# תורפות: הדגשה בקורל סביב הצומת
mesh_obj("WeaknessLayer", *disc_geom((jx, jy), L["weakZone"]["radius"], 0.0033, rings=10, segs=96), M["overlay_coral"])

# ============================================================
# 4. עיצוב הרעיון — שלוש דרכי פעולה מנקודת המוצא אל המטרה
# ============================================================
route_objs = []
for rid, pts in L["routes"].items():
    name = "ConceptRoute_" + rid.capitalize()
    path = uvpath(pts, 28)
    v_, f_, u_, _ = ribbon_geom(path, 0.02, 0.0048, head=(0.042, 0.024), trim=(0.022, 0.0))
    route_objs.append(mesh_obj(name, v_, f_, u_, M["overlay_route"]))
    # אזור הפגיעה: רצועה רחבה ושקופה, בלי תחילת הדרך המשותפת ובלי הסוף שליד המטרה
    v_, f_, u_, _ = ribbon_geom(path, 0.05, 0.008, trim=(0.075, 0.06))
    route_objs.append(mesh_obj(name + "_Hit", v_, f_, u_, M["hit"]))
    pr = resample(path, 0.002)
    q = pr[int(len(pr) * 0.3)]
    empty(f"Anchor_RouteLabel_{rid}", (q[0], q[1], float(ground_xy(q[0], q[1])) + 0.012))
sx_, sy_, sz_ = W3(L["start"])
start = merge_geoms([disc_geom((sx_, sy_), 0.0085, 0.0052, rings=3, segs=40),
                     disc_geom((sx_, sy_), 0.019, 0.0052, rings=1, segs=56, r0=0.0135)])
route_objs.append(mesh_obj("ConceptRoute_Start", *start, M["overlay_route"]))
empty("Anchor_Start", (sx_, sy_, sz_))
# הכלי במנוחה: מסלול קצר עם שלוש נקודות, בפינה הקרובה-ימנית של המפה
tool_path = uvpath(L["routeTool"], 24)
v_, f_, u_, _ = ribbon_geom(tool_path, 0.0085, 0.0036, head=(0.03, 0.016), trim=(0.015, 0.012))
route_objs.append(mesh_obj("ConceptRoute_Tool", v_, f_, u_, M["overlay_route"]))
tool_nodes = []
for p in (L["routeTool"][0], L["routeTool"][2], L["routeTool"][-1]):
    c = uv_to_xy(*p)
    tool_nodes.append(disc_geom(c, 0.0145, 0.004, rings=1, segs=40, r0=0.0095))
    tool_nodes.append(disc_geom(c, 0.0055, 0.004, rings=2, segs=24))
route_objs.append(mesh_obj("ConceptRoute_ToolNodes", *merge_geoms(tool_nodes), M["overlay_route"]))
route_root = empty("ConceptRoute", (0, 0, 0))
for o in route_objs:
    parent_to(o, route_root)
tc = np.mean([uv_np(p) for p in L["routeTool"]], axis=0)
empty("Anchor_RouteTool", (tc[0] - MAP_W / 2, MAP_D / 2 - tc[1], PAPER_Z + 0.01))
te = uv_to_xy(*L["routeTool"][-2])
empty("Anchor_RouteToolEnd", (te[0], te[1], float(ground_uv(*L["routeTool"][-2])) + 0.01))

# ============================================================
# חפצים על השולחן — מאוחדים לפי חומר בסוף
# ============================================================
# ערימת ספרים בכריכות עור, מאחור משמאל
BOOKS = [  # (רוחב, עומק, גובה, חומר, סיבוב)
    (0.31, 0.225, 0.044, "leather_brown", 9),
    (0.29, 0.21, 0.036, "leather_navy", 3),
    (0.3, 0.215, 0.047, "leather_red", 12),
    (0.27, 0.2, 0.032, "leather_green", 6),
]
bkx, bky = -0.97, 0.62
zb = 0.0
for i, (w, d, hb, mname, rot) in enumerate(BOOKS):
    r = deg(rot)
    cx, cy = local_pt(bkx, bky, r, (i % 2) * 0.012, -i * 0.006)
    box(f"Prop_Book_{i}", (w, d, hb), (cx, cy, zb + hb / 2), (0, 0, r), M[mname], 0.0045, True, 3)
    px_, py_ = local_pt(cx, cy, r, 0.004, 0.0)
    box(f"Prop_BookPages_{i}", (w - 0.012, d - 0.01, hb * 0.8), (px_, py_, zb + hb / 2), (0, 0, r), M["pages"], 0.001)
    for bz in (0.28, 0.72):
        gx_, gy_ = local_pt(cx, cy, r, -w / 2 - 0.0005, 0.0)
        box(f"Prop_BookBand_{i}_{bz}", (0.002, d * 0.96, hb * 0.08), (gx_, gy_, zb + hb * bz), (0, 0, r), M["brass_dark"], 0.0004)
    zb += hb

# ספל קרמיקה כהה, מאחור
mgx, mgy = -0.6, 0.83
cyl("Prop_Mug", 0.044, 0.1, (mgx, mgy, 0.05), mat=M["ceramic"], verts=64, bevel=0.003)
cyl("Prop_MugInside", 0.039, 0.004, (mgx, mgy, 0.094), mat=M["ink"], verts=64)
cyl("Prop_Coffee", 0.038, 0.002, (mgx, mgy, 0.088), mat=M["coffee"], verts=64)
torus("Prop_MugHandle", 0.026, 0.0068, (mgx + 0.05, mgy, 0.052), (deg(90), 0, 0), M["ceramic"], 40, 12)

# מצפן פליז פתוח, מימין למעלה — בפינה הרחוקה של המפה
cpx, cpy, CR = 0.47, 0.66, 0.064
cyl("Prop_CompassCase", CR, 0.018, (cpx, cpy, 0.009), mat=M["brass"], verts=96, bevel=0.0035)
face = cyl("Prop_CompassFace", CR - 0.008, 0.001, (cpx, cpy, 0.0182), mat=M["compass_face"], verts=96)
planar_uv(face)
torus("Prop_CompassBezel", CR - 0.0045, 0.0036, (cpx, cpy, 0.0188), mat=M["brass_dark"], major=96, minor=10)
needle = box("Prop_CompassNeedle", (0.07, 0.0048, 0.0012), (cpx, cpy, 0.0202), (0, 0, deg(35)), M["needle_red"], 0, False)
cyl("Prop_CompassPivot", 0.003, 0.003, (cpx, cpy, 0.021), mat=M["brass"], verts=24)
# טבעת התלייה וצווארה, בצד הרחוק
cyl("Prop_CompassStem", 0.0052, 0.012, (cpx, cpy + CR + 0.004, 0.009), (deg(90), 0, 0), M["brass"], 24, 0.001)
torus("Prop_CompassBow", 0.0125, 0.0028, (cpx, cpy + CR + 0.022, 0.009), (0, 0, 0), M["brass"], 40, 10)

# מחברת עור ועט נובע, מימין למעלה — מעבר לפינה הרחוקה
nbx, nby, nbr = 0.76, 0.7, deg(-8)
box("Prop_Notebook", (0.215, 0.295, 0.02), (nbx, nby, 0.01), (0, 0, nbr), M["leather_brown"], 0.004, True, 3)
px_, py_ = local_pt(nbx, nby, nbr, 0.004, 0)
box("Prop_NotebookPages", (0.205, 0.285, 0.0135), (px_, py_, 0.01), (0, 0, nbr), M["pages"], 0.001)
bx_, by_ = local_pt(nbx, nby, nbr, 0.075, 0)
box("Prop_NotebookBand", (0.009, 0.299, 0.0205), (bx_, by_, 0.0102), (0, 0, nbr), M["ink"], 0.001)
pen_r = nbr + deg(58)
pcx, pcy = local_pt(nbx, nby, nbr, -0.02, 0.02)
cyl("Prop_Pen", 0.0058, 0.13, (pcx, pcy, 0.026), (deg(90), 0, pen_r - deg(90)), M["ink"], 24, 0.0015)
ex_, ey_ = pcx + 0.065 * math.cos(pen_r), pcy + 0.065 * math.sin(pen_r)
cyl("Prop_PenNib", 0.0058, 0.03, (ex_ + 0.014 * math.cos(pen_r), ey_ + 0.014 * math.sin(pen_r), 0.026),
    (deg(90), 0, pen_r - deg(90)), M["brass"], 24, 0, r2=0.0012)
cyl("Prop_PenClip", 0.0062, 0.012, (pcx - 0.05 * math.cos(pen_r), pcy - 0.05 * math.sin(pen_r), 0.026),
    (deg(90), 0, pen_r - deg(90)), M["brass"], 24, 0.001)

# משקפת, משמאל למטה — קרובה למצלמה
bix, biy, bia = -0.67, -0.56, deg(26)
for side in (-1, 1):
    ox, oy = local_pt(0, 0, bia, 0, 0.044 * side)
    cx, cy = bix + ox, biy + oy
    cyl(f"Prop_BinoBarrel_{side + 1}", 0.035, 0.13, (cx, cy, 0.035), (0, deg(90), bia), M["rubber"], 40, 0.004)
    fx_, fy_ = local_pt(cx, cy, bia, 0.074, 0)
    cyl(f"Prop_BinoRim_{side + 1}", 0.037, 0.018, (fx_, fy_, 0.036), (0, deg(90), bia), M["metal_black"], 40, 0.002)
    lx_, ly_ = local_pt(cx, cy, bia, 0.0835, 0)
    cyl(f"Prop_BinoLens_{side + 1}", 0.03, 0.002, (lx_, ly_, 0.036), (0, deg(90), bia), M["lens_blue"], 40)
    ex_, ey_ = local_pt(cx, cy, bia, -0.088, 0)
    cyl(f"Prop_BinoEye_{side + 1}", 0.022, 0.05, (ex_, ey_, 0.035), (0, deg(90), bia), M["rubber"], 32, 0.003)
box("Prop_BinoBridge", (0.06, 0.05, 0.022), (bix - 0.02 * math.cos(bia), biy - 0.02 * math.sin(bia), 0.052), (0, 0, bia), M["metal_black"], 0.005)
wx_, wy_ = local_pt(bix, biy, bia, -0.045, 0)
cyl("Prop_BinoWheel", 0.011, 0.03, (wx_, wy_, 0.06), (deg(90), 0, bia), M["rubber"], 24, 0.002)

# דף רשימות ועיפרון, למטה במרכז
sheet("Prop_Notes_Under", 0.21, 0.297, (-0.27, -0.71, 0.0004), deg(-5), M["notes_plain"], t=0.0005)
sheet("Prop_Notes", 0.21, 0.297, (-0.31, -0.68, 0.0011), deg(6), M["notes"], t=0.0005)
pr_ = deg(-24)
pcx, pcy = -0.06, -0.66
cyl("Prop_Pencil", 0.0042, 0.16, (pcx, pcy, 0.0045), (0, deg(90), pr_), M["pencil"], 6, 0.0006)
tx_, ty_ = local_pt(pcx, pcy, pr_, 0.088, 0)
cyl("Prop_PencilWood", 0.0042, 0.016, (tx_, ty_, 0.0045), (0, deg(90), pr_), M["wood_raw"], 6, 0, r2=0.0012)
gx_, gy_ = local_pt(pcx, pcy, pr_, 0.0985, 0)
cyl("Prop_PencilTip", 0.0013, 0.004, (gx_, gy_, 0.0045), (0, deg(90), pr_), M["graphite"], 8, 0, r2=0.0002)

# מחברת עור ועט, מימין למטה — קרובה למצלמה
nbx, nby, nbr = 0.4, -0.585, deg(16)
box("Prop_Journal", (0.205, 0.285, 0.022), (nbx, nby, 0.011), (0, 0, nbr), M["leather_dark"], 0.0045, True, 3)
px_, py_ = local_pt(nbx, nby, nbr, 0.004, 0)
box("Prop_JournalPages", (0.195, 0.275, 0.015), (px_, py_, 0.011), (0, 0, nbr), M["pages"], 0.001)
bx_, by_ = local_pt(nbx, nby, nbr, -0.07, 0)
box("Prop_JournalBand", (0.008, 0.289, 0.0225), (bx_, by_, 0.0112), (0, 0, nbr), M["ink"], 0.001)
pen_r = nbr + deg(62)
pcx, pcy = local_pt(nbx, nby, nbr, 0.025, -0.01)
cyl("Prop_Pen2", 0.0056, 0.135, (pcx, pcy, 0.0282), (deg(90), 0, pen_r - deg(90)), M["ink"], 24, 0.0015)
cyl("Prop_Pen2Clip", 0.006, 0.012, (pcx - 0.052 * math.cos(pen_r), pcy - 0.052 * math.sin(pen_r), 0.0282),
    (deg(90), 0, pen_r - deg(90)), M["brass"], 24, 0.001)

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

save_image("campaign_map_2d", downscale(MAP_2D, 1440, 1000), "JPEG", OUT_2D, quality=82)
print("EXPORTED", OUT_2D, os.path.getsize(OUT_2D) // 1024, "KB")
