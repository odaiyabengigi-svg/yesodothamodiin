"""
טקסטורות הזירה "נתונים → מידע → ידע → תבונה" — נוצרות כאן ב-numpy, בלי
גופנים ובלי מילים: מסמכים (פסי טקסט מופשטים, מיושרים לימין), תצלומי אוויר
(חיתוכים מ-terrain-base.webp של הסימולטור), טבלאות, אות, לוחות מחוונים,
שכבות מפה, רשת קשרים ופני השטח שבתוך כיפת הזכוכית.

הקואורדינטות בפיקסלים, ראשית בפינה השמאלית-עליונה; הצבעים ב-sRGB (0–1).
"""

import numpy as np

NAVY = (0.02, 0.07, 0.12)
INK = (0.04, 0.11, 0.18)
CYAN = (0.42, 0.88, 0.97)
TEAL = (0.31, 0.72, 0.79)
GOLD = (1.0, 0.77, 0.34)
AMBER = (1.0, 0.6, 0.18)
PAPER = (0.92, 0.9, 0.85)
GRAY = (0.55, 0.6, 0.66)
WHITE = (0.94, 0.97, 1.0)


# ------------------------------------------------------------------
# קנבס עם ציור לפי פונקציות מרחק (SDF) והחלקת קצוות
# ------------------------------------------------------------------
class Canvas:
    def __init__(self, w, h, bg=(0, 0, 0, 0)):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.float32)
        self.a[:] = bg if len(bg) == 4 else (*bg, 1.0)

    def _region(self, x0, y0, x1, y1):
        x0 = max(int(np.floor(x0)), 0)
        y0 = max(int(np.floor(y0)), 0)
        x1 = min(int(np.ceil(x1)) + 1, self.w)
        y1 = min(int(np.ceil(y1)) + 1, self.h)
        if x0 >= x1 or y0 >= y1:
            return None
        ys, xs = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
        return x0, y0, x1, y1, xs, ys

    def blend(self, x0, y0, cov, color, alpha=1.0):
        """שכבה מעל (over), בערוץ אלפא ישר"""
        h, w = cov.shape
        reg = self.a[y0 : y0 + h, x0 : x0 + w]
        c = np.array(color[:3], np.float32)
        m = np.clip(cov * (color[3] if len(color) > 3 else 1.0) * alpha, 0, 1)[..., None]
        da = reg[..., 3:4]
        oa = m + da * (1 - m)
        rgb = (c * m + reg[..., :3] * da * (1 - m)) / np.maximum(oa, 1e-6)
        reg[..., :3] = np.where(oa > 0, rgb, reg[..., :3])
        reg[..., 3:4] = oa

    def add(self, x0, y0, cov, color, alpha=1.0):
        """אור מצטבר — זוהר על רקע כהה"""
        h, w = cov.shape
        reg = self.a[y0 : y0 + h, x0 : x0 + w]
        c = np.array(color[:3], np.float32)
        m = np.clip(cov * alpha, 0, 1)[..., None]
        reg[..., :3] = np.clip(reg[..., :3] + c * m, 0, 1)
        reg[..., 3:4] = np.clip(reg[..., 3:4] + m * 0.9, 0, 1)

    # --- צורות ---
    def rect(self, x, y, w, h, color, r=0.0, alpha=1.0, stroke=0.0):
        g = self._region(x - 2, y - 2, x + w + 2, y + h + 2)
        if g is None:
            return
        x0, y0, x1, y1, xs, ys = g
        cx, cy, hw, hh = x + w / 2, y + h / 2, w / 2, h / 2
        qx = np.abs(xs - cx) - hw + r
        qy = np.abs(ys - cy) - hh + r
        d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
        if stroke:
            d = np.abs(d + stroke / 2) - stroke / 2
        self.blend(x0, y0, np.clip(0.5 - d, 0, 1), color, alpha)

    def circle(self, cx, cy, r, color, alpha=1.0, stroke=0.0):
        g = self._region(cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2)
        if g is None:
            return
        x0, y0, x1, y1, xs, ys = g
        d = np.hypot(xs - cx, ys - cy) - r
        if stroke:
            d = np.abs(d + stroke / 2) - stroke / 2
        self.blend(x0, y0, np.clip(0.5 - d, 0, 1), color, alpha)

    def arc(self, cx, cy, r, t, a0, a1, color, alpha=1.0):
        """קשת בעובי t, מזווית a0 עד a1 (רדיאנים, עם כיוון השעון במסך)"""
        g = self._region(cx - r - t, cy - r - t, cx + r + t, cy + r + t)
        if g is None:
            return
        x0, y0, x1, y1, xs, ys = g
        d = np.abs(np.hypot(xs - cx, ys - cy) - r) - t / 2
        ang = np.mod(np.arctan2(ys - cy, xs - cx) - a0, 2 * np.pi)
        inside = ang <= np.mod(a1 - a0, 2 * np.pi)
        self.blend(x0, y0, np.clip(0.5 - d, 0, 1) * inside, color, alpha)

    def glow(self, cx, cy, r, color, alpha=1.0):
        g = self._region(cx - r * 2.2, cy - r * 2.2, cx + r * 2.2, cy + r * 2.2)
        if g is None:
            return
        x0, y0, x1, y1, xs, ys = g
        d = np.hypot(xs - cx, ys - cy) / r
        self.add(x0, y0, np.exp(-d * d * 2.2), color, alpha)

    def line(self, ax, ay, bx, by, t, color, alpha=1.0, glow=False):
        pad = t + 2
        g = self._region(min(ax, bx) - pad, min(ay, by) - pad, max(ax, bx) + pad, max(ay, by) + pad)
        if g is None:
            return
        x0, y0, x1, y1, xs, ys = g
        px, py = xs - ax, ys - ay
        vx, vy = bx - ax, by - ay
        ll = vx * vx + vy * vy
        k = np.clip((px * vx + py * vy) / ll, 0, 1) if ll > 0 else 0
        d = np.hypot(px - vx * k, py - vy * k) - t / 2
        cov = np.clip(0.5 - d, 0, 1)
        if glow:
            self.add(x0, y0, cov, color, alpha)
        else:
            self.blend(x0, y0, cov, color, alpha)

    def polyline(self, pts, t, color, alpha=1.0, glow=False):
        for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
            self.line(ax, ay, bx, by, t, color, alpha, glow)

    def dashed(self, pts, t, color, dash=14, gap=10, alpha=1.0):
        acc, on = 0.0, True
        for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
            seg = np.hypot(bx - ax, by - ay)
            s = 0.0
            while s < seg:
                step = min((dash if on else gap) - acc, seg - s)
                if on:
                    f0, f1 = s / seg, (s + step) / seg
                    self.line(ax + (bx - ax) * f0, ay + (by - ay) * f0, ax + (bx - ax) * f1, ay + (by - ay) * f1, t, color, alpha)
                s += step
                acc += step
                if acc >= (dash if on else gap) - 1e-6:
                    acc, on = 0.0, not on

    def tri(self, pts, color, alpha=1.0):
        (ax, ay), (bx, by), (cx, cy) = pts
        g = self._region(min(ax, bx, cx) - 2, min(ay, by, cy) - 2, max(ax, bx, cx) + 2, max(ay, by, cy) + 2)
        if g is None:
            return
        x0, y0, x1, y1, xs, ys = g

        def edge(px, py, qx, qy):
            ex, ey = qx - px, qy - py
            n = np.hypot(ex, ey)
            return ((xs - px) * ey - (ys - py) * ex) / n

        s = np.sign(edge(ax, ay, bx, by)[0, 0] * 0 + ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)))
        d = np.maximum.reduce([s * edge(ax, ay, bx, by), s * edge(bx, by, cx, cy), s * edge(cx, cy, ax, ay)])
        self.blend(x0, y0, np.clip(0.5 + d, 0, 1), color, alpha)

    def paste(self, img, x, y, w, h, alpha=1.0):
        src = resample(img, int(w), int(h))
        x, y = int(x), int(y)
        hh, ww = src.shape[:2]
        x1, y1 = min(x + ww, self.w), min(y + hh, self.h)
        src = src[: y1 - y, : x1 - x]
        reg = self.a[y:y1, x:x1]
        m = (src[..., 3:4] if src.shape[2] == 4 else 1.0) * alpha
        reg[..., :3] = src[..., :3] * m + reg[..., :3] * (1 - m)
        reg[..., 3:4] = np.maximum(reg[..., 3:4], m)

    def bars_text(self, x, y, w, rows, gap, t, color, rng, alpha=1.0, align="right", short_last=True):
        """שורות "טקסט" מופשטות — פסים מעוגלים, מיושרים לימין כמו עברית"""
        for i in range(rows):
            frac = rng.uniform(0.55, 1.0) if not (short_last and i == rows - 1) else rng.uniform(0.3, 0.55)
            lw = w * frac
            lx = x + w - lw if align == "right" else x
            self.rect(lx, y + i * gap, lw, t, color, r=t / 2, alpha=alpha)

    def mask_alpha(self, m):
        self.a[..., 3] *= m


def resample(img, w, h):
    """שינוי גודל בילינארי"""
    sh, sw = img.shape[:2]
    ys = (np.arange(h) + 0.5) * sh / h - 0.5
    xs = (np.arange(w) + 0.5) * sw / w - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, sh - 1)
    x0 = np.clip(np.floor(xs).astype(int), 0, sw - 1)
    y1 = np.clip(y0 + 1, 0, sh - 1)
    x1 = np.clip(x0 + 1, 0, sw - 1)
    fy = np.clip(ys - y0, 0, 1)[:, None, None]
    fx = np.clip(xs - x0, 0, 1)[None, :, None]
    a = img[y0][:, x0]
    b = img[y0][:, x1]
    c = img[y1][:, x0]
    d = img[y1][:, x1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def value_noise(h, w, cells, rng, octaves=4):
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        c = cells * (2**o)
        grid = rng.random((c + 2, c + 2)).astype(np.float32)[..., None]
        up = resample(grid, w, h)[..., 0]
        out += up * amp
        tot += amp
        amp *= 0.5
    return out / tot


def tone(img, tint, sat=0.0, gain=1.0, lift=0.0):
    """תצלום בגוון אחד: אפור ואז צבע"""
    g = img[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
    g = np.clip((g - 0.08) * 1.25, 0, 1)
    rgb = g[..., None] * np.array(tint, np.float32) * gain + lift
    rgb = rgb * (1 - sat) + img[..., :3] * sat
    out = np.ones(img.shape[:2] + (4,), np.float32)
    out[..., :3] = np.clip(rgb, 0, 1)
    return out


def corners(c, x, y, w, h, L, t, color, alpha=1.0):
    """סוגריים בפינות — מסגרת של צילום מודיעיני"""
    for sx, sy in ((x, y), (x + w, y), (x, y + h), (x + w, y + h)):
        dx = L if sx == x else -L
        dy = L if sy == y else -L
        c.line(sx, sy, sx + dx, sy, t, color, alpha)
        c.line(sx, sy, sx, sy + dy, t, color, alpha)


def frame(c, color, t=4, r=18, alpha=1.0, inset=3):
    c.rect(inset, inset, c.w - inset * 2, c.h - inset * 2, color, r=r, stroke=t, alpha=alpha)


# ------------------------------------------------------------------
# הטקסטורות
# ------------------------------------------------------------------
def make_all(crops, seed=7):
    rng = np.random.default_rng(seed)
    T = {}

    # ---------- נתונים: חומר גלם ----------
    # מסמך — דף נייר, פס כותרת, תצלום קטן ושורות מיושרות לימין
    for name, photo in (("doc_a", "mountains"), ("doc_b", "city")):
        c = Canvas(640, 840, (*PAPER, 1))
        c.rect(0, 0, 640, 840, (0.8, 0.78, 0.72), alpha=0.35, stroke=18)
        c.rect(48, 52, 544, 26, (0.17, 0.22, 0.29), r=4)
        c.rect(300, 104, 292, 14, GRAY, r=7)
        c.paste(tone(crops[photo], (0.95, 0.95, 0.95), gain=1.1), 48, 104, 220, 160)
        c.rect(48, 104, 220, 160, (0.3, 0.33, 0.37), stroke=3)
        c.bars_text(300, 140, 292, 6, 22, 9, (0.45, 0.48, 0.52), rng)
        c.bars_text(48, 300, 544, 9, 24, 9, (0.45, 0.48, 0.52), rng)
        c.bars_text(48, 540, 544, 7, 24, 9, (0.45, 0.48, 0.52), rng)
        c.circle(120, 760, 38, (0.65, 0.18, 0.15), alpha=0.55, stroke=5)
        c.rect(380, 744, 212, 10, (0.45, 0.48, 0.52), r=5)
        T[name] = c

    # תצלומי אוויר — גווני אפור קרים, סוגריים בפינות וכוונת
    for name, photo in (("photo_a", "city"), ("photo_b", "fields"), ("map_scrap", "coast")):
        c = Canvas(900, 660, (*INK, 1))
        tint = (0.82, 0.92, 1.0) if name != "map_scrap" else (0.7, 0.86, 0.9)
        c.paste(tone(crops[photo], tint, gain=1.15), 0, 0, 900, 660)
        corners(c, 40, 40, 820, 580, 70, 6, WHITE, 0.9)
        c.circle(450, 330, 46, WHITE, alpha=0.7, stroke=3)
        c.line(450, 268, 450, 300, 3, WHITE, 0.7)
        c.line(450, 360, 450, 392, 3, WHITE, 0.7)
        c.line(388, 330, 420, 330, 3, WHITE, 0.7)
        c.line(480, 330, 512, 330, 3, WHITE, 0.7)
        c.rect(0, 0, 900, 660, (0.85, 0.9, 0.95), stroke=8, alpha=0.8)
        T[name] = c

    # טבלה — עמודות ושורות, ובתאים פסים באורכים שונים במקום ספרות
    c = Canvas(900, 640, (*INK, 1))
    c.rect(0, 0, 900, 70, (0.08, 0.2, 0.3))
    for j in range(5):
        c.rect(30 + j * 172, 26, 110, 18, GOLD, r=9, alpha=0.9)
    for i in range(1, 10):
        c.line(0, 70 + i * 57, 900, 70 + i * 57, 2, TEAL, 0.35)
    for j in range(1, 5):
        c.line(j * 180, 70, j * 180, 640, 2, TEAL, 0.35)
    for i in range(10):
        for j in range(5):
            w = rng.uniform(40, 130)
            c.rect(j * 180 + 160 - w, 92 + i * 57, w, 12, WHITE, r=6, alpha=0.75)
    c.rect(0, 0, 900, 640, TEAL, stroke=6, alpha=0.7)
    T["table"] = c

    # אות — צורת גל וספקטרום
    c = Canvas(900, 580, (*INK, 1))
    for i in range(1, 6):
        c.line(0, i * 96, 900, i * 96, 1.5, TEAL, 0.25)
    xs = np.linspace(40, 860, 260)
    env = np.exp(-((xs - 470) / 260) ** 2) * 0.8 + 0.2
    ys = 230 + np.sin(xs * 0.09) * 70 * env * (0.6 + 0.4 * np.sin(xs * 0.013)) + rng.normal(0, 9, xs.size) * env
    c.polyline(list(zip(xs, ys)), 4, CYAN)
    c.polyline(list(zip(xs, ys)), 12, CYAN, alpha=0.18, glow=True)
    for i in range(34):
        bh = abs(np.sin(i * 0.5) * 70 + rng.normal(0, 22)) + 10
        c.rect(48 + i * 24, 520 - bh, 14, bh, GOLD, r=3, alpha=0.85)
    c.tri(((44, 60), (44, 108), (84, 84)), WHITE, 0.85)
    c.rect(0, 0, 900, 580, TEAL, stroke=6, alpha=0.7)
    T["signal"] = c

    # ---------- מידע: אותם פריטים, במסגרות ובהקשר ----------
    def holo(w, h, edge=CYAN):
        c = Canvas(w, h, (0.03, 0.12, 0.2, 0.62))
        frame(c, edge, t=5, r=16, alpha=0.95)
        return c

    # לוח מרכזי: מפה עם סמן, אזור מסומן ושורות נתונים בצד
    c = holo(1400, 860)
    c.rect(24, 24, 1352, 44, (0.06, 0.2, 0.3), r=10, alpha=0.9)
    c.rect(1150, 38, 200, 16, CYAN, r=8, alpha=0.8)
    c.rect(40, 38, 120, 16, GOLD, r=8, alpha=0.8)
    c.paste(tone(crops["fields"], (0.55, 0.85, 0.95), gain=1.05), 440, 92, 912, 740, alpha=0.95)
    for i in range(1, 8):
        c.line(440 + i * 114, 92, 440 + i * 114, 832, 1.5, CYAN, 0.25)
    for i in range(1, 7):
        c.line(440, 92 + i * 106, 1352, 92 + i * 106, 1.5, CYAN, 0.25)
    blob = [(900 + 190 * np.cos(a) * (1 + 0.18 * np.sin(3 * a)), 470 + 140 * np.sin(a) * (1 + 0.15 * np.cos(4 * a))) for a in np.linspace(0, 2 * np.pi, 80)]
    c.polyline(blob, 5, CYAN, 0.95)
    c.glow(930, 440, 70, GOLD, 0.6)
    c.circle(930, 420, 30, GOLD)
    c.tri(((904, 434), (956, 434), (930, 490)), GOLD)
    c.circle(930, 420, 11, INK)
    c.circle(930, 470, 64, GOLD, alpha=0.7, stroke=4)
    c.rect(440, 92, 912, 740, CYAN, stroke=3, alpha=0.6)
    for i in range(6):
        y = 104 + i * 118
        c.rect(40, y, 372, 96, (0.05, 0.18, 0.28), r=10, alpha=0.9)
        c.circle(380, y + 30, 11, GOLD if i % 2 == 0 else CYAN)
        c.bars_text(60, y + 22, 290, 2, 26, 10, WHITE, rng, alpha=0.8)
        c.rect(60, y + 74, 300 * rng.uniform(0.35, 0.95), 8, CYAN if i % 2 else GOLD, r=4, alpha=0.85)
    T["dash_main"] = c

    # עמודות
    c = holo(820, 640)
    c.rect(24, 24, 772, 40, (0.06, 0.2, 0.3), r=10, alpha=0.9)
    c.rect(580, 36, 190, 16, CYAN, r=8, alpha=0.8)
    for i in range(5):
        c.line(70, 560 - i * 100, 780, 560 - i * 100, 1.5, CYAN, 0.25)
    vals = [0.32, 0.45, 0.4, 0.58, 0.66, 0.8, 0.93]
    for i, v in enumerate(vals):
        hh = v * 440
        col = GOLD if i == len(vals) - 1 else CYAN
        c.rect(96 + i * 96, 560 - hh, 54, hh, col, r=6, alpha=0.9)
        c.glow(123 + i * 96, 560 - hh, 30, col, 0.25)
    c.line(70, 560, 780, 560, 3, WHITE, 0.7)
    T["dash_bars"] = c

    # טבעת חלוקה ומקרא
    c = holo(820, 640)
    c.rect(24, 24, 772, 40, (0.06, 0.2, 0.3), r=10, alpha=0.9)
    c.rect(40, 36, 170, 16, GOLD, r=8, alpha=0.8)
    c.arc(560, 350, 180, 64, -np.pi / 2, -np.pi / 2 + 2 * np.pi * 0.58, GOLD)
    c.arc(560, 350, 180, 64, -np.pi / 2 + 2 * np.pi * 0.6, -np.pi / 2 + 2 * np.pi * 0.86, CYAN)
    c.arc(560, 350, 180, 64, -np.pi / 2 + 2 * np.pi * 0.88, -np.pi / 2 + 2 * np.pi * 0.98, GRAY)
    c.circle(560, 350, 100, CYAN, alpha=0.35, stroke=2)
    for i, col in enumerate((GOLD, CYAN, GRAY, CYAN)):
        y = 200 + i * 80
        c.circle(300, y + 8, 12, col)
        c.rect(60, y, 210 * rng.uniform(0.5, 1.0), 16, WHITE, r=8, alpha=0.75)
    T["dash_donut"] = c

    # רשימה
    c = holo(640, 820)
    c.rect(24, 24, 592, 40, (0.06, 0.2, 0.3), r=10, alpha=0.9)
    c.rect(400, 36, 190, 16, CYAN, r=8, alpha=0.8)
    for i in range(8):
        y = 96 + i * 88
        c.rect(30, y, 580, 70, (0.05, 0.18, 0.28), r=10, alpha=0.85)
        c.rect(560, y + 18, 34, 34, GOLD if i in (1, 4) else CYAN, r=8, alpha=0.9)
        c.bars_text(140, y + 18, 400, 2, 22, 9, WHITE, rng, alpha=0.75)
        c.rect(46, y + 26, 70 * rng.uniform(0.4, 1.0), 16, CYAN, r=8, alpha=0.6)
    T["dash_list"] = c

    # ---------- ידע: שכבות GIS ורשת קשרים ----------
    W, H = 1100, 860
    # שכבת בסיס — תבליט
    c = Canvas(W, H, (0, 0, 0, 0))
    c.paste(tone(crops["mountains"], (0.42, 0.78, 0.86), gain=1.0, lift=0.02), 0, 0, W, H, alpha=0.92)
    for i in range(1, 11):
        c.line(i * W / 11, 0, i * W / 11, H, 1.5, CYAN, 0.18)
    for i in range(1, 9):
        c.line(0, i * H / 9, W, i * H / 9, 1.5, CYAN, 0.18)
    c.rect(0, 0, W, H, CYAN, stroke=8, alpha=0.9)
    T["layer_base"] = c

    # שכבת אמצע — רשת דרכים ואזור מודגש
    c = Canvas(W, H, (0.03, 0.1, 0.16, 0.35))
    for k in range(16):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        ang = rng.uniform(0, 2 * np.pi)
        pts = [(x, y)]
        for _ in range(40):
            ang += rng.normal(0, 0.25)
            x += np.cos(ang) * 22
            y += np.sin(ang) * 22
            pts.append((x, y))
        c.polyline(pts, 3 if k % 3 else 5, CYAN, 0.55)
    blob = [(560 + 230 * np.cos(a) * (1 + 0.2 * np.sin(3 * a + 1)), 440 + 170 * np.sin(a) * (1 + 0.16 * np.cos(5 * a))) for a in np.linspace(0, 2 * np.pi, 120)]
    c.glow(560, 440, 210, AMBER, 0.55)
    c.glow(560, 440, 90, GOLD, 0.65)
    c.polyline(blob, 8, GOLD)
    c.rect(0, 0, W, H, CYAN, stroke=8, alpha=0.9)
    T["layer_mid"] = c

    # שכבה עליונה — רשת עדינה בלבד (הצמתים והקשרים — גאומטריה)
    c = Canvas(W, H, (0.03, 0.12, 0.2, 0.18))
    for i in range(1, 22):
        c.line(i * W / 22, 0, i * W / 22, H, 1, CYAN, 0.16)
    for i in range(1, 17):
        c.line(0, i * H / 17, W, i * H / 17, 1, CYAN, 0.16)
    c.rect(0, 0, W, H, CYAN, stroke=8, alpha=0.95)
    corners(c, 26, 26, W - 52, H - 52, 60, 6, WHITE, 0.8)
    T["layer_top"] = c

    # ---------- תבונה: תמונת מצב, מוקד והערכה ----------
    # פני השטח שבתוך הכיפה — עיגול, קווי גובה וטבעות סביב המוקד
    c = Canvas(1024, 1024, (0, 0, 0, 0))
    c.paste(tone(crops["coast"], (0.5, 0.78, 0.82), gain=1.0, lift=0.02), 0, 0, 1024, 1024)
    hn = value_noise(1024, 1024, 5, rng, octaves=4)
    band = np.abs(np.mod(hn * 26, 1.0) - 0.5)
    c.add(0, 0, np.clip(1 - band / 0.06, 0, 1) * 0.55, GOLD, 0.6)
    for r in (120, 220, 330):
        c.circle(560, 470, r, GOLD, alpha=0.75, stroke=5)
    c.line(560, 120, 560, 820, 3, GOLD, 0.5)
    c.line(210, 470, 910, 470, 3, GOLD, 0.5)
    c.glow(560, 470, 90, GOLD, 0.9)
    yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32) + 0.5
    disc = np.clip(0.5 - (np.hypot(xx - 512, yy - 512) - 505), 0, 1)
    c.mask_alpha(disc)
    T["dome_disc"] = c

    # הערכה ותחזית: מגמה עולה, ובקצה שלושה כיווני המשך אפשריים. קווים
    # עבים — הלוח קטן בזירה, וקו דק נעלם בו
    c = holo(980, 640, edge=GOLD)
    c.rect(24, 24, 932, 44, (0.12, 0.16, 0.18), r=10, alpha=0.9)
    c.rect(40, 38, 170, 18, GOLD, r=9, alpha=0.85)
    for i in range(4):
        c.line(60, 560 - i * 120, 940, 560 - i * 120, 3, GOLD, 0.22)
    xs = np.linspace(80, 600, 26)
    ys = 540 - ((xs - 80) / 520) ** 1.6 * 300 + np.sin(xs * 0.05) * 12
    pts = list(zip(xs, ys))
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        c.rect(x0, min(y0, y1), x1 - x0 + 1, 560 - min(y0, y1), GOLD, alpha=0.16)
    c.polyline(pts, 34, GOLD, 0.25, glow=True)
    c.polyline(pts, 16, GOLD)
    ex, ey = pts[-1]
    for k, (dx, dy, col) in enumerate(((300, -170, GOLD), (310, -20, CYAN), (290, 120, CYAN))):
        c.dashed([(ex, ey), (ex + dx, ey + dy)], 12 if k == 0 else 9, col, dash=26, gap=16, alpha=1.0 if k == 0 else 0.85)
        c.circle(ex + dx, ey + dy, 22 if k == 0 else 17, col, alpha=1.0, stroke=8)
    c.circle(ex, ey, 22, GOLD)
    c.glow(ex, ey, 60, GOLD, 0.6)
    T["trend"] = c

    # תג מכ"ם
    c = Canvas(512, 512, (0, 0, 0, 0))
    c.circle(256, 256, 236, (0.03, 0.12, 0.2), alpha=0.75)
    c.circle(256, 256, 236, GOLD, stroke=8)
    for r in (70, 130, 190):
        c.circle(256, 256, r, GOLD, alpha=0.45, stroke=3)
    c.arc(256, 256, 120, 220, -np.pi / 2, -np.pi / 2 + 0.9, GOLD, alpha=0.3)
    c.line(256, 256, 256 + np.cos(-np.pi / 2 + 0.9) * 230, 256 + np.sin(-np.pi / 2 + 0.9) * 230, 5, GOLD)
    c.circle(330, 190, 14, GOLD)
    c.glow(330, 190, 30, GOLD, 0.7)
    T["badge"] = c

    # ---------- משטח הבמה ----------
    c = Canvas(1024, 900, (0.02, 0.05, 0.09, 1))
    for i in range(1, 32):
        c.line(i * 1024 / 32, 0, i * 1024 / 32, 900, 1.2, TEAL, 0.08)
    for i in range(1, 28):
        c.line(0, i * 900 / 28, 1024, i * 900 / 28, 1.2, TEAL, 0.08)
    c.rect(40, 40, 944, 820, TEAL, r=60, stroke=3, alpha=0.3)
    c.rect(90, 90, 844, 720, TEAL, r=40, stroke=2, alpha=0.18)
    T["deck"] = c

    return T
