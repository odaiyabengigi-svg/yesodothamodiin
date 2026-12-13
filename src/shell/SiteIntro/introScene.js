/* הגאומטריה וציר הזמן של פתיח האתר.

   כל מה שאינו תלוי ב-React נמצא כאן: ציר הזמן של שתי הגרסאות, קווי המפה
   הטופוגרפית, פריטי המידע, מעגל המודיעין, מערך ההתרעה והסמל המשותף. הכול
   נבנה בקוד, כ-SVG, בלי תמונה ובלי קובץ וידאו.

   מהלך הפתיח המלא (כעשר שניות), שלושת המארזים בזמן ובנוכחות דומים, וכל
   מקטע ממשיך מן הקודם:
     0–1    כניסה: נקודת זהב, שלוש טבעות סריקה, מפה טופוגרפית
     1–3.2   יסודות המודיעין: פריטי מידע מתחברים למרכז → שכבות מידע
     3.2–5.6 מעגל המודיעין: הנקודות מסתדרות למעגל, חצי סיבוב איטי
     5.6–7.7 מארז ההתרעה: המעגל מצטמצם לנקודת מכ"ם, שלושה מקורות, נקודה חשודה
     7.7–9.4 סיום: שלושת הסמלים מתאחדים לסמל אחד, הכותרת
     9.4–10  המסך מחליק מעלה וחושף את מסך הבית (נגמר ב-9.96) */

const rad = (deg) => (deg * Math.PI) / 180
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const r1 = (v) => Math.round(v * 10) / 10

/* ---------- ציר הזמן ----------
   כל ערך הוא [התחלה, משך] בשניות מתחילת הפתיח. הערכים הופכים למשתני CSS
   (‎--name-d, ‎--name-l) על שכבת הפתיח, וה-CSS קורא מהם — כך שהתזמון כולו
   כתוב במקום אחד. פריטי המידע והנקודות מתוזמנים כל אחד בנפרד (buildField),
   לפי הרגע שבו אלומת הסריקה עוברת עליו. */

export const FULL = {
  // 0–1 — כניסה לעולם המודיעין
  topo: [0.1, 1.4],
  drift: [0, 10], // תזוזה איטית מאוד של המפה לאורך כל הפתיח
  core: [0.15, 0.5],
  ring1: [0.3, 0.9],
  ring2: [0.45, 0.9],
  ring3: [0.6, 0.9],
  // 1–3 — יסודות המודיעין: פריטים, אלומה, קווים אל המרכז, שכבות מידע
  beam: [0.9, 1.7],
  ring1Out: [2.0, 0.35],
  gather: [2.12, 0.5], // הנקודות הפזורות נאספות אל קווי השכבות
  linesIn: [2.2, 0.45], // הקווים זורמים אל המרכז
  layers: [2.2, 0.55],
  itemsDim: [2.6, 0.4],
  itemsOut: [3.0, 0.35],
  // 3–5.6 — מעגל המודיעין: הנקודות מסתדרות במעגל, חצי סיבוב ועצירה
  layersOut: [3.15, 0.3],
  arrange: [3.12, 0.45],
  arrangeOut: [3.6, 0.35],
  ring2Out: [3.35, 0.45],
  spin: [3.4, 1.55],
  sectors: [3.45, 0.7],
  fill: [3.8, 0.55],
  arrows: [4.0, 0.45],
  labels: [4.05, 0.4],
  cycleOut: [5.55, 0.25], // שמות השלבים נמוגים
  collapse: [5.6, 0.45], // המעגל מצטמצם לנקודת מכ"ם
  // 5.6–7.7 — מארז ההתרעה: מכ"ם, שלושה מקורות, אותות, נקודה חשודה, ציר זמן
  radar: [5.9, 0.5],
  sweep: [6.0, 1.75],
  sources: [6.05, 0.35],
  beams: [6.2, 0.35],
  signals: [6.4, 0.55],
  target: [6.95, 0.3],
  alert: [7.05, 1.1],
  clock: [6.55, 0.35],
  clockRun: [6.95, 0.75],
  warnOut: [7.72, 0.3],
  // 7.7–9.4 — סיום משותף: שלושת הסמלים בשורה, מתאחדים לסמל אחד, נקודת
  // הזהב נמתחת לקו, והכותרת
  ring3Out: [7.72, 0.35],
  symbols: [7.72, 0.28],
  unite: [8.22, 0.3],
  pulse: [8.44, 0.7],
  rise: [8.5, 0.32],
  coreOut: [8.5, 0.22],
  rule: [8.5, 0.38],
  title: [8.52, 0.32],
}

/* המשפטים — כל מקטע: משפט קצר ואחריו שם המארז, באותו מקום מתחת להרכב.
   לא כרטיס ולא כותרת גדולה: כיתוב שמשתלב באנימציה. in — תחילת ההופעה
   (CAPTION_IN שניות), out — תחילת ההיעלמות (CAPTION_OUT שניות). */
export const CAPTION_IN = 0.3
export const CAPTION_OUT = 0.25
export const CAPTIONS = [
  { key: 'f-motto', kind: 'motto', text: 'מידע הופך לידע', in: 1.8, out: 2.55 },
  { key: 'f-name', kind: 'name', text: 'יסודות המודיעין', in: 2.8, out: 3.5 },
  { key: 'c-motto', kind: 'motto', text: 'מידע הופך לידע — וידע חוזר לפעולה', in: 3.9, out: 4.65 },
  { key: 'c-name', kind: 'name', text: 'מעגל המודיעין', in: 4.9, out: 5.65 },
  { key: 'w-motto', kind: 'motto', text: 'מזהים. מעריכים. מתריעים.', in: 6.3, out: 6.95 },
  { key: 'w-name', kind: 'name', text: 'מארז ההתרעה', in: 7.2, out: 8.0 },
]

/* ביקור חוזר — שלושת הסמלים בקצרה, איחוד למרכז, כותרת */
export const SHORT = {
  topo: [0, 0.4],
  drift: [0, 2.0],
  core: [0.04, 0.3],
  symbols: [0.08, 0.3],
  dart: [0.12, 0.36],
  unite: [0.5, 0.32],
  pulse: [0.72, 0.6],
  rise: [0.82, 0.32],
  coreOut: [0.82, 0.22],
  rule: [0.82, 0.32],
  title: [0.86, 0.34],
}

/* רגע תחילת ההחלקה מעלה, ומשכה. בגרסה המלאה הכותרת נשארת כשנייה, והכול
   נגמר לפני השנייה העשירית; בדילוג ההחלקה מתחילה מיד וקצרה מעט יותר. */
export const EXIT = {
  full: { at: 9.36, l: 0.6 },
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
   ב-k (ראו compositionScale), כך שהיחסים נשמרים. */

export const CYCLE = {
  r1: 64, // הטבעת הפנימית
  r2: 150, // הטבעת האמצעית — השפה החיצונית של המעגל
  r3: 236, // הטבעת החיצונית — לימים הטבעת החיצונית של המכ"ם
  ri: 64,
  ro: 150,
  rm: 107, // מרכז רצועת השלבים, שם יושבים השמות
  ra: 176, // קשתות החץ, מחוץ למעגל
}

/* מקום הכיתובים — מתחת להרכב, זהה בשלושת המקטעים */
export const CAPTION_Y = 292

/* ארבעת שלבי מעגל המודיעין, בסדר שבו הם מוצגים באתר: הראשון ברבע הימני
   העליון, ומשם עם כיוון השעון. */
export const STAGES = [
  { key: 'direction', lines: ['הכוונה'], from: -90 },
  { key: 'collection', lines: ['איסוף'], from: 0 },
  { key: 'research', lines: ['מחקר', 'והערכה'], from: 90 },
  { key: 'dissemination', lines: ['הפצה'], from: 180 },
]

/* k: לפי גודל המסך, עם רצפה כדי שהטקסט יישאר קריא — אבל במסך נמוך במיוחד
   (טלפון לרוחב) ההרכב כולו, עד הכיתובים שמתחתיו, חייב להיכנס לגובה */
export function compositionScale(w, h) {
  const fitHeight = (h / 2 - 40) / (CAPTION_Y + 24)
  return Math.min(clamp(Math.min(w / 1920, h / 1080), 0.72, 1.25), fitHeight)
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

export function chevronPath(from, r = CYCLE.ra, at = 74, size = 7) {
  const a = rad(from + at)
  const ex = r * Math.cos(a)
  const ey = r * Math.sin(a)
  // כיוון ההתקדמות עם כיוון השעון הוא המשיק (-sin, cos); הזרועות פונות לאחור
  const bx = Math.sin(a)
  const by = -Math.cos(a)
  const arm = (s) => [r1(ex + size * (bx * Math.cos(s) - by * Math.sin(s))), r1(ey + size * (bx * Math.sin(s) + by * Math.cos(s)))]
  const [ax, ay] = arm(rad(40))
  const [cx, cy] = arm(rad(-40))
  return `M${ax} ${ay}L${r1(ex)} ${r1(ey)}L${cx} ${cy}`
}

export function labelPoint(from) {
  return polar(CYCLE.rm, from + 45)
}

/* ---------- יסודות המודיעין: שכבות המידע ----------
   שלושה מעוינים איזומטריים זה מעל זה — "התמונה הברורה" שנוצרת במרכז מן
   המידע הפזור. העליונה בזהב. */

export const LAYER = { hw: 96, hh: 38, gap: 34 }

export function layerPath(i, { hw, hh, gap } = LAYER) {
  const y = (i - 1) * gap
  return `M${-hw} ${y}L0 ${y - hh}L${hw} ${y}L0 ${y + hh}Z`
}

/* 24 נקודות על קווי השכבות: קודקודים ואמצעי צלעות */
export function layerPoints() {
  const { hw, hh, gap } = LAYER
  const pts = []
  for (let i = 0; i < 3; i += 1) {
    const y = (i - 1) * gap
    pts.push([-hw, y], [0, y - hh], [hw, y], [0, y + hh])
    pts.push([-hw / 2, y - hh / 2], [hw / 2, y - hh / 2], [hw / 2, y + hh / 2], [-hw / 2, y + hh / 2])
  }
  return pts
}

/* שתים-עשרה נקודות שעוברות מן השכבות אל רצועת המעגל — "הנקודות שנאספו
   מסתדרות למעגל בן ארבעה חלקים" */
export function arrangeDots() {
  const from = layerPoints()
  return Array.from({ length: 12 }, (_, i) => {
    const [fx, fy] = from[(i * 2 + 1) % from.length]
    const [tx, ty] = polar(CYCLE.rm, i * 30 + 15)
    return { id: i, x: fx, y: fy, dx: r1(tx - fx), dy: r1(ty - fy), gold: i % 4 === 0 }
  })
}

/* ---------- מארז ההתרעה ----------
   נקודת מכ"ם במרכז, שלוש טבעות מכ"ם, שלושה מקורות מידע מסביב שאלומותיהם
   ואותותיהם מתכנסים אל נקודה חשודה אחת, וציר זמן שמתקצר מעל. */

export const WARN = {
  radar: [70, 140, 210],
  target: [-104, -78],
  clockY: -268,
  clockW: 240,
  clockKeep: 0.25, // החלק שנשאר מציר הזמן כשמגיעים לאירוע
}

/* המקורות — שמאלה, ימינה-למעלה, ימינה-למטה; צמודים לשולי המסך הצר */
export function warnLayout(w, h, k) {
  const maxX = (w / 2 - 40) / k
  const maxY = (h / 2 - 70) / k
  const [tx, ty] = WARN.target
  const sources = [
    [-390, 40],
    [300, -250],
    [270, 230],
  ].map(([x, y], i) => {
    const sx = r1(clamp(x, -maxX, maxX))
    const sy = r1(clamp(y, -maxY, maxY))
    const dx = tx - sx
    const dy = ty - sy
    const len = Math.hypot(dx, dy) || 1
    // אלומה צרה מן המקור אל הנקודה החשודה
    const ux = dx / len
    const uy = dy / len
    const spread = rad(2.6)
    const reach = len * 1.02
    const p1 = [r1(sx + reach * (ux * Math.cos(spread) - uy * Math.sin(spread))), r1(sy + reach * (ux * Math.sin(spread) + uy * Math.cos(spread)))]
    const p2 = [r1(sx + reach * (ux * Math.cos(-spread) - uy * Math.sin(-spread))), r1(sy + reach * (ux * Math.sin(-spread) + uy * Math.cos(-spread)))]
    return { id: i, x: sx, y: sy, dx: r1(dx), dy: r1(dy), beam: `M${sx} ${sy}L${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}Z` }
  })
  // אלומת המכ"ם עוברת על הנקודה החשודה בדיוק כשהאותות מגיעים אליה.
  // זווית ב-conic-gradient: מן השעה 12, עם כיוון השעון.
  const targetAngle = (Math.atan2(tx, -ty) * 180) / Math.PI
  const [sweepD, sweepL] = FULL.sweep
  const hitAt = FULL.target[0] - 0.12
  const sweepFrom = r1(targetAngle - (360 * (hitAt - sweepD)) / sweepL)
  return { sources, sweepFrom }
}

/* ---------- הסמל המשותף ----------
   שלושה סמלים, אחד לכל מארז, שמתאחדים לסמל אחד: שכבות מידע (יסודות
   המודיעין) בתוך מעגל בן ארבעה חלקים (מעגל המודיעין) בתוך טבעת מכ"ם עם
   קשת ונקודה זהובות (מארז ההתרעה). spread — הגודל של כל סמל כשהוא עומד
   לבדו, לפני האיחוד, כך ששלושתם נראים בגודל דומה. */

export const EMBLEM = {
  box: 80,
  layers: { hw: 17, hh: 6.8, gap: 7, spread: 4.1 },
  cycle: { r: 34, spread: 1.75 },
  radar: { r: 58, inner: 46, spread: 0.98 },
}

export function emblemCyclePaths() {
  const { r } = EMBLEM.cycle
  return [-90, 0, 90, 180].map((from) => {
    const [x1, y1] = polar(r, from + 8)
    const [x2, y2] = polar(r, from + 82)
    return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`
  })
}

export function emblemRadarArc() {
  const { r } = EMBLEM.radar
  const [x1, y1] = polar(r, -62)
  const [x2, y2] = polar(r, -18)
  return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`
}

/* ---------- נקודות ופריטי מידע (יסודות המודיעין) ----------
   חמישה פריטים סביב המרכז — מסמך, מיקום, תצלום, אות תקשורת ותצפית — ועוד
   נקודות מידע קטנות פזורות. כולם נדלקים כשאלומת הסריקה עוברת עליהם. */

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

const beamTime = (fx) => FULL.beam[0] + (FULL.beam[1] * (1 - fx)) / (1 + BEAM_WIDTH) + 0.03

const ITEM_ANGLES = {
  landscape: { document: -150, location: -90, photo: -30, signal: 30, observation: 150 },
  portrait: { document: -125, location: -90, photo: -55, signal: 60, observation: 120 },
}

export function buildField(w, h, k) {
  const rand = mulberry32(20261213)
  const cx = w / 2
  const cy = h / 2
  const portrait = w < h * 0.85
  const rx = portrait ? w * 0.34 : Math.min(w * 0.36, 470 * k)
  const ry = portrait ? h * 0.4 : Math.min(h * 0.33, 310 * k)
  const linesEnd = FULL.linesIn[0] - 0.03

  const items = Object.entries(ITEM_ANGLES[portrait ? 'portrait' : 'landscape']).map(([type, deg], i) => {
    const x = clamp(Math.cos(rad(deg)) * rx, -(cx - 46), cx - 46)
    const y = clamp(Math.sin(rad(deg)) * ry, -(cy - 54), cy - 54)
    const t = beamTime((x + cx) / w)
    const lineD = t + 0.1
    return { id: i, type, x: r1(x), y: r1(y), t, lineD, lineL: clamp(linesEnd - lineD, 0.22, 0.55) }
  })

  // נקודות קטנות פזורות — לא במרכז, לא מתחת לכיתובים ולא ליד הפריטים
  const count = Math.round(clamp((w * h) / 115000, 10, 18))
  const clearR = 300 * k
  const mx = Math.max(24, w * 0.045)
  const my = Math.max(24, h * 0.06)
  const raw = []
  for (let i = 0; i < count; i += 1) {
    let best = null
    let bestD = -1
    for (let c = 0; c < 30; c += 1) {
      const px = mx + rand() * (w - 2 * mx)
      const py = my + rand() * (h - 2 * my)
      const x = px - cx
      const y = py - cy
      if (Math.hypot(x, y) < clearR) continue
      if (px < 300 && py > h - 120) continue // כפתור הדילוג
      if (Math.abs(x) < 230 * k && y > (CAPTION_Y - 40) * k && y < (CAPTION_Y + 40) * k) continue
      if (items.some((it) => Math.hypot(it.x - x, it.y - y) < 70)) continue
      let near = Infinity
      for (const p of raw) near = Math.min(near, Math.hypot(x - p.x, y - p.y))
      if (near > bestD) {
        bestD = near
        best = { x, y }
      }
    }
    if (best) raw.push(best)
  }
  const targets = layerPoints()
  const dots = raw.map((p, i) => {
    const [tx, ty] = targets[(i * 7) % targets.length]
    return {
      id: i,
      x: r1(p.x),
      y: r1(p.y),
      t: beamTime((p.x + cx) / w),
      gold: i % 3 === 0,
      // נאספת אל נקודה על קווי השכבות
      dx: r1(tx * k - p.x),
      dy: r1(ty * k - p.y),
      jitter: r1(rand() * 0.1 * 100) / 100,
    }
  })
  return { items, dots }
}

/* הגרסה הקצרה: כמה נקודות שנאספות אל סמל השכבות ("מידע שמתחבר") */
export function buildDarts(w, h, k, target) {
  const rand = mulberry32(1209)
  const darts = []
  for (let i = 0; i < 7; i += 1) {
    const a = rad(i * 51 + 10 + rand() * 18)
    const u = 0.72 + rand() * 0.28
    const x = Math.cos(a) * w * 0.4 * u
    const y = Math.sin(a) * h * 0.38 * u
    if (x + w / 2 < 300 && y + h / 2 > h - 120) continue
    darts.push({
      id: i,
      x: r1(x),
      y: r1(y),
      dx: r1(target[0] * k - x),
      dy: r1(target[1] * k - y),
      gold: i % 3 === 0,
      jitter: r1(rand() * 0.1 * 100) / 100,
    })
  }
  return darts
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
