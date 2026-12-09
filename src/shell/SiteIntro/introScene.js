/* הגאומטריה וציר הזמן של פתיח האתר.

   כל מה שאינו תלוי ב-React נמצא כאן: ציר הזמן של שתי הגרסאות, קווי המפה
   הטופוגרפית, נקודות המידע וסמליהן, ומעגל המודיעין. הכול נבנה בקוד, כ-SVG,
   בלי תמונה ובלי קובץ וידאו — חד בכל גודל מסך ושוקל קילובייטים בודדים. */

const rad = (deg) => (deg * Math.PI) / 180
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const r1 = (v) => Math.round(v * 10) / 10

/* ---------- ציר הזמן ----------
   כל ערך הוא [התחלה, משך] בשניות מתחילת הפתיח. הערכים הופכים למשתני CSS
   (‎--name-d, ‎--name-l) על שכבת הפתיח, וה-CSS קורא מהם — כך שהתזמון כולו
   כתוב במקום אחד. נקודות המידע, הקווים והסמלים מתוזמנים לכל נקודה בנפרד
   (buildField), לפי הרגע שבו אלומת הסריקה עוברת עליה. */

export const FULL = {
  // שלב 1 (0–1) — הופעת המערכת: נקודת אור, שלוש טבעות ומפה טופוגרפית
  topo: [0.1, 1.4],
  drift: [0, 7.0], // תזוזה איטית מאוד של המפה לאורך כל הפתיח
  core: [0.15, 0.5],
  ring1: [0.3, 0.9],
  ring2: [0.45, 0.9],
  ring3: [0.6, 0.9],
  // שלב 2 (1–3) — איסוף המידע: אלומת סריקה, נקודות, קווים וסמלים
  beam: [0.85, 1.9],
  linksOut: [2.5, 0.35],
  // שלב 3 (3–4.5) — עיבוד: הנקודות מתקרבות, ומעגל המודיעין נוצר ומסתובב פעם אחת
  gather: [2.75, 2.35], // שני צעדים: התקרבות חלקית עכשיו, והתכנסות מלאה בסוף
  ringsOut: [2.95, 0.6],
  spin: [2.8, 1.15],
  sectors: [2.85, 0.75],
  fill: [3.2, 0.6],
  arrows: [3.4, 0.5],
  labels: [3.4, 0.42],
  motto: [3.6, 0.45],
  // שלב 4 — הכול מתכנס למרכז (4.5–5.1), והכותרת מופיעה ונשארת כשנייה
  textOut: [4.5, 0.3],
  collapse: [4.5, 0.6],
  ripple: [4.95, 0.9],
  pulse: [5.0, 0.7],
  coreOut: [5.05, 0.3],
  rule: [5.05, 0.45],
  title: [5.12, 0.45],
}

/* ביקור חוזר — אותה שפה בקיצור: טבעות, נקודות שנאספות פנימה, כותרת */
export const SHORT = {
  topo: [0, 0.45],
  drift: [0, 2.0],
  core: [0.05, 0.35],
  ring1: [0.05, 0.5],
  ring2: [0.1, 0.5],
  ring3: [0.15, 0.5],
  dart: [0.08, 0.55],
  collapse: [0.5, 0.38],
  ripple: [0.72, 0.8],
  pulse: [0.75, 0.6],
  coreOut: [0.78, 0.25],
  rule: [0.78, 0.35],
  title: [0.82, 0.42],
}

/* רגע תחילת ההחלקה מעלה, ומשכה. בגרסה המלאה הכותרת נשארת כשנייה לפני
   שהמסך מחליק, והכול נגמר בדיוק בשנייה השביעית; בדילוג ההחלקה מתחילה
   מיד וקצרה מעט יותר. */
export const EXIT = {
  full: { at: 6.38, l: 0.62 },
  short: { at: 1.4, l: 0.6 },
  skip: 0.55,
  enter: 0.6, // הפעלה חוזרת: מסך הפתיח יורד מלמעלה לפני שמתחיל
}

export function timelineVars(timeline) {
  const vars = {}
  for (const [name, [d, l]] of Object.entries(timeline)) {
    vars[`--${name}-d`] = `${d}s`
    vars[`--${name}-l`] = `${l}s`
  }
  return vars
}

/* ---------- הרכב המרכז ----------
   ביחידות תכנון: 1 = פיקסל אחד במסך 1920×1080. בגדלים אחרים כולו מוכפל
   ב-k (ראו compositionScale), כך שהמעגל והטבעות שומרים על אותו יחס. */

export const CYCLE = {
  r1: 64, // הטבעת הפנימית — לימים השפה הפנימית של המעגל
  r2: 150, // הטבעת האמצעית — השפה החיצונית שלו
  r3: 236, // הטבעת החיצונית
  ri: 64,
  ro: 150,
  rm: 107, // מרכז רצועת השלבים, שם יושבים השמות
  ra: 176, // קשתות החץ, מחוץ למעגל
}

/* ארבעת שלבי מעגל המודיעין, בסדר שבו הם מוצגים באתר: הראשון ברבע הימני
   העליון, ומשם עם כיוון השעון. השמות — כפי שנמסרו לפתיח. */
export const STAGES = [
  { key: 'direction', lines: ['הכוונה'], from: -90 },
  { key: 'collection', lines: ['איסוף'], from: 0 },
  { key: 'research', lines: ['מחקר', 'והערכה'], from: 90 },
  { key: 'dissemination', lines: ['הפצה'], from: 180 },
]

export function compositionScale(w, h) {
  return clamp(Math.min(w / 1920, h / 1080), 0.72, 1.25)
}

const polar = (r, deg, ox = 0, oy = 0) => [r1(ox + r * Math.cos(rad(deg))), r1(oy + r * Math.sin(rad(deg)))]

/* רבע טבעת, מוזז מעט החוצה לאורך החוצה שלו — כך נשאר מרווח דק בין הרבעים */
export function sectorPath(from, push = 3.5) {
  const { ri, ro } = CYCLE
  const ox = push * Math.cos(rad(from + 45))
  const oy = push * Math.sin(rad(from + 45))
  const [x1, y1] = polar(ro, from, ox, oy)
  const [x2, y2] = polar(ro, from + 90, ox, oy)
  const [x3, y3] = polar(ri, from + 90, ox, oy)
  const [x4, y4] = polar(ri, from, ox, oy)
  return `M${x1} ${y1}A${ro} ${ro} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${ri} ${ri} 0 0 0 ${x4} ${y4}Z`
}

/* קשת חץ לכל שלב, עם כיוון השעון, וראש חץ בקצה */
export function arrowPath(from) {
  const { ra } = CYCLE
  const [x1, y1] = polar(ra, from + 14)
  const [x2, y2] = polar(ra, from + 74)
  return `M${x1} ${y1}A${ra} ${ra} 0 0 1 ${x2} ${y2}`
}

export function chevronPath(from) {
  const a = rad(from + 74)
  const ex = CYCLE.ra * Math.cos(a)
  const ey = CYCLE.ra * Math.sin(a)
  // כיוון ההתקדמות עם כיוון השעון הוא המשיק (-sin, cos); הזרועות פונות לאחור
  const bx = Math.sin(a)
  const by = -Math.cos(a)
  const arm = (s) => [r1(ex + 7 * (bx * Math.cos(s) - by * Math.sin(s))), r1(ey + 7 * (bx * Math.sin(s) + by * Math.cos(s)))]
  const [ax, ay] = arm(rad(40))
  const [cx, cy] = arm(rad(-40))
  return `M${ax} ${ay}L${r1(ex)} ${r1(ey)}L${cx} ${cy}`
}

export function labelPoint(from) {
  return polar(CYCLE.rm, from + 45)
}

/* ---------- נקודות המידע ----------
   מפוזרות בכל המסך בדגימת "המועמד הטוב ביותר" (Mitchell): פיזור אורגני
   שאינו מתקבץ, עם מחולל אקראי קבוע — אותה תמונה בכל טעינה באותו גודל.
   לא בתוך הטבעת החיצונית, ולא מתחת לכפתור הדילוג. */

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* רוחב האלומה כשבריר מרוחב המסך: הקצה המוביל חוצה את המסך כולו ב-1/1.3
   מזמן התנועה, והשאר הוא הזנב שיוצא משמאל. */
export const BEAM_WIDTH = 0.3

/* ארבעת הסמלים — כל אחד ליד נקודה אחת, באזור אחר של המסך */
const ICON_TARGETS = [
  { type: 'document', fx: 0.22, fy: 0.3 },
  { type: 'satellite', fx: 0.66, fy: 0.15 },
  { type: 'location', fx: 0.82, fy: 0.66 },
  { type: 'observation', fx: 0.3, fy: 0.76 },
]

/* בשלב העיבוד כל נקודה עוברת GATHER מן הדרך אל המרכז וממתינה שם (אותו
   ערך כמו ב-keyframes של sintro-gather ו-sintro-retract ב-SiteIntro.css) */
const GATHER = 0.42

export function buildField(w, h, k) {
  const rand = mulberry32(20261209)
  const cx = w / 2
  const cy = h / 2
  const count = Math.round(clamp((w * h) / 66000, 12, 30))
  // רחוק מספיק כדי שגם אחרי ההתקרבות הנקודה תמתין מחוץ לקשתות החץ
  const clearR = 340 * k
  const keep = 1 - GATHER
  const mx = Math.max(24, w * 0.045)
  const my = Math.max(24, h * 0.06)
  const raw = []

  for (let i = 0; i < count; i += 1) {
    let best = null
    let bestD = -1
    for (let c = 0; c < 30; c += 1) {
      const x = mx + rand() * (w - 2 * mx)
      const y = my + rand() * (h - 2 * my)
      if (Math.hypot(x - cx, y - cy) < clearR) continue
      if (x < 300 && y > h - 120) continue
      // ולא במקום שבו תמתין מתחת למשפט "מידע הופך לידע" שמעל המעגל
      const wx = (x - cx) * keep
      const wy = (y - cy) * keep
      if (Math.abs(wx) < 180 * k && wy > -340 * k && wy < -244 * k) continue
      let near = Infinity
      for (const p of raw) near = Math.min(near, Math.hypot(x - p.x, y - p.y))
      if (near > bestD) {
        bestD = near
        best = { x, y }
      }
    }
    if (best) raw.push(best)
  }

  const [beamD, beamL] = FULL.beam
  const gatherD = FULL.gather[0]
  const points = raw.map((p, i) => {
    const fx = p.x / w
    const fy = p.y / h
    // הנקודה נדלקת ברגע שהקצה המוביל של האלומה עובר עליה (מימין לשמאל)
    const t = beamD + (beamL * (1 - fx)) / (1 + BEAM_WIDTH) + 0.03
    const lineD = t + 0.08
    return {
      id: i,
      fx,
      fy,
      t,
      gold: i % 3 === 0,
      line: i % 2 === 0,
      lineD,
      lineL: clamp(gatherD - 0.04 - lineD, 0.25, 0.6),
      jitter: r1(rand() * 0.12 * 100) / 100,
      icon: null,
    }
  })

  // סמלים: הנקודה הקרובה ביותר לכל יעד, שנדלקת מוקדם מספיק כדי שהסמל ייראה
  const taken = new Set()
  for (const target of ICON_TARGETS) {
    let pick = null
    let pickD = Infinity
    for (const p of points) {
      if (taken.has(p.id) || p.t > 2.15) continue
      if (p.fx < 0.1 || p.fx > 0.92 || p.fy < 0.12 || p.fy > 0.88) continue
      const d = Math.hypot((p.fx - target.fx) * w, (p.fy - target.fy) * h)
      if (d < pickD) {
        pickD = d
        pick = p
      }
    }
    if (!pick) continue
    taken.add(pick.id)
    // הסמל יושב בצד הרחוק מן המרכז, כדי שלא יסתיר את הקו אל המרכז
    const vx = pick.fx * w - cx
    const vy = pick.fy * h - cy
    const len = Math.hypot(vx, vy) || 1
    const iconD = pick.t + 0.15
    pick.icon = {
      type: target.type,
      ox: r1((vx / len) * 30),
      oy: r1((vy / len) * 30 - 6),
      d: iconD,
      l: clamp(3.2 - iconD, 0.8, 1.35),
    }
  }

  // כמה קווי רשת דקים בין שכנות — רק בין נקודות שנדלקות מוקדם
  const links = []
  const linked = new Set()
  for (const p of points) {
    if (p.id % 4 !== 1 || p.t > 1.9) continue
    let near = null
    let nearD = Infinity
    for (const q of points) {
      if (q.id === p.id || q.t > 1.9) continue
      const d = Math.hypot((p.fx - q.fx) * w, (p.fy - q.fy) * h)
      if (d < nearD) {
        nearD = d
        near = q
      }
    }
    if (!near || nearD > 0.34 * Math.min(w, h)) continue
    const key = [p.id, near.id].sort((a, b) => a - b).join('-')
    if (linked.has(key)) continue
    linked.add(key)
    links.push({ key, a: p.id, b: near.id, d: Math.max(p.t, near.t) + 0.12, l: 0.45 })
  }

  return { points, links }
}

/* הגרסה הקצרה: עשר נקודות סביב המרכז שנאספות פנימה */
export function buildDarts(w, h) {
  const rand = mulberry32(1209)
  const darts = []
  for (let i = 0; i < 10; i += 1) {
    const a = rad(i * 36 + 8 + rand() * 18)
    const u = 0.72 + rand() * 0.28
    darts.push({
      id: i,
      fx: 0.5 + Math.cos(a) * 0.42 * u,
      fy: 0.5 + Math.sin(a) * 0.4 * u,
      gold: i % 3 === 0,
      jitter: r1(rand() * 0.1 * 100) / 100,
    })
  }
  return darts.filter((d) => !(d.fx * w < 300 && d.fy * h > h - 120))
}

/* ---------- המפה הטופוגרפית ----------
   שדה גבהים חלק (כמה גבעות גאוסיאניות ואדוות עדינות), וקווי גובה שמחולצים
   ממנו ב-marching squares ומוחלקים לעקומות. כך הקווים אינם נחתכים זה בזה,
   כמו במפה אמיתית. המפה נבנית פעם אחת לכל טעינת דף, במרחב 1600×900, ונפרסת
   על המסך ב-slice. */

export const TOPO = { w: 1600, h: 900, step: 12 }

const HILLS = [
  // x, y, רוחב, גובה, עוצמה
  [250, 215, 240, 175, 1.0],
  [1365, 165, 270, 205, 0.86],
  [1215, 720, 255, 190, 1.05],
  [330, 735, 235, 172, 0.82],
  [830, 455, 390, 260, 0.4],
  [965, 85, 175, 125, 0.56],
  [55, 470, 150, 195, 0.52],
  [1585, 455, 175, 205, 0.66],
  [640, 885, 195, 125, 0.5],
]

function heightAt(x, y) {
  let v = 0
  for (const [hx, hy, sx, sy, a] of HILLS) {
    const dx = (x - hx) / sx
    const dy = (y - hy) / sy
    v += a * Math.exp(-(dx * dx + dy * dy))
  }
  return v + 0.05 * Math.sin(x / 130 + 1.3) * Math.cos(y / 97 - 0.7) + 0.025 * Math.sin((x + y) / 61)
}

/* זוגות הצלעות שבהן קו הגובה חוצה תא, לכל אחד מ-16 המקרים.
   צלעות: 0 עליונה, 1 ימנית, 2 תחתונה, 3 שמאלית. בתאי אוכף — הפינות
   הגבוהות מבודדות. */
const CASES = [
  [], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[0, 1], [3, 2]], [[0, 2]], [[3, 0]],
  [[3, 0]], [[0, 2]], [[3, 0], [2, 1]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], [],
]

function isolines(grid, cols, rows, level) {
  const segs = []
  const vOffset = cols * rows
  for (let j = 0; j < rows - 1; j += 1) {
    for (let i = 0; i < cols - 1; i += 1) {
      const a = grid[j * cols + i]
      const b = grid[j * cols + i + 1]
      const c = grid[(j + 1) * cols + i + 1]
      const d = grid[(j + 1) * cols + i]
      const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)
      const pairs = CASES[idx]
      if (!pairs.length) continue
      const edge = (e) => {
        if (e === 0) return { key: j * cols + i, x: i + (level - a) / (b - a), y: j }
        if (e === 1) return { key: vOffset + j * cols + i + 1, x: i + 1, y: j + (level - b) / (c - b) }
        if (e === 2) return { key: (j + 1) * cols + i, x: i + (level - d) / (c - d), y: j + 1 }
        return { key: vOffset + j * cols + i, x: i, y: j + (level - a) / (d - a) }
      }
      for (const [e1, e2] of pairs) segs.push([edge(e1), edge(e2)])
    }
  }

  const byKey = new Map()
  const add = (key, s) => {
    const list = byKey.get(key)
    if (list) list.push(s)
    else byKey.set(key, [s])
  }
  segs.forEach(([p, q], s) => {
    add(p.key, s)
    add(q.key, s)
  })

  // קווים פתוחים (שנחתכים בשולי המפה) מתחילים מקצה; לולאות — מכל מקום
  const order = []
  for (const list of byKey.values()) if (list.length === 1) order.push(list[0])
  for (let s = 0; s < segs.length; s += 1) order.push(s)

  const used = new Uint8Array(segs.length)
  const lines = []
  for (const s0 of order) {
    if (used[s0]) continue
    used[s0] = 1
    let [p, q] = segs[s0]
    if (byKey.get(q.key).length === 1 && byKey.get(p.key).length !== 1) [p, q] = [q, p]
    const pts = [p, q]
    let tail = q
    for (;;) {
      const next = byKey.get(tail.key).find((s) => !used[s])
      if (next === undefined) break
      used[next] = 1
      const [u, v] = segs[next]
      tail = u.key === tail.key ? v : u
      pts.push(tail)
    }
    const closed = pts.length > 3 && pts[pts.length - 1].key === pts[0].key
    if (closed) pts.pop()
    lines.push({ pts, closed })
  }
  return lines
}

/* עקומה חלקה דרך הנקודות: קטעי Q שעוברים בנקודות האמצע */
function smoothPath(points, closed, step) {
  const pts = []
  for (const p of points) {
    const x = p.x * step
    const y = p.y * step
    const last = pts[pts.length - 1]
    if (last && Math.hypot(x - last[0], y - last[1]) < 6) continue
    pts.push([x, y])
  }
  if (pts.length < 3) return null
  const f = ([x, y]) => `${r1(x)} ${r1(y)}`
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  if (closed) {
    let d = `M${f(mid(pts[pts.length - 1], pts[0]))}`
    for (let i = 0; i < pts.length; i += 1) d += `Q${f(pts[i])} ${f(mid(pts[i], pts[(i + 1) % pts.length]))}`
    return `${d}Z`
  }
  let d = `M${f(pts[0])}`
  for (let i = 1; i < pts.length - 1; i += 1) d += `Q${f(pts[i])} ${f(mid(pts[i], pts[i + 1]))}`
  return `${d}L${f(pts[pts.length - 1])}`
}

const LEVELS = 13
let topoCache = null
let topoPromise = null

/* החישוב מחולק לפרוסות של כמה מילישניות (קו גובה אחד או שניים בכל פעם),
   כדי שלא ייווצר "משימה ארוכה" שעוצרת את האנימציה בתחילתה. התוצאה נשמרת,
   והפעלה חוזרת של הפתיח משתמשת בה מיד. */
export function loadTopo() {
  if (topoCache) return Promise.resolve(topoCache)
  if (topoPromise) return topoPromise
  topoPromise = new Promise((resolve) => {
    const { w, h, step } = TOPO
    const cols = Math.floor(w / step) + 1
    const rows = Math.floor(h / step) + 1
    const grid = new Float32Array(cols * rows)
    let min = Infinity
    let max = -Infinity
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        const v = heightAt(i * step, j * step)
        grid[j * cols + i] = v
        if (v < min) min = v
        if (v > max) max = v
      }
    }
    const out = []
    let n = 1
    const slice = () => {
      const start = performance.now()
      while (n <= LEVELS && performance.now() - start < 6) {
        const level = min + ((max - min) * n) / (LEVELS + 1)
        for (const { pts, closed } of isolines(grid, cols, rows, level)) {
          if (closed && pts.length < 6) continue
          const d = smoothPath(pts, closed, step)
          // קו גובה ראשי בכל רביעי, כמו במפה מודפסת
          if (d) out.push({ d, major: n % 4 === 0 })
        }
        n += 1
      }
      if (n <= LEVELS) {
        setTimeout(slice, 0)
      } else {
        topoCache = out
        resolve(out)
      }
    }
    slice()
  })
  return topoPromise
}
