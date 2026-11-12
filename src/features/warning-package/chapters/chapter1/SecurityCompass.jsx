import { useState } from 'react'
import { Paras } from './base'

/* ---------- ארבעת עקרונות הביטחון — "מצפן ביטחוני" ----------
   ארבעה מקטעים מעוגלים סביב מרכז כחול כהה, ב-SVG. המצפן הוא רכיב ניווט
   בצד ימין, והתוכן של העיקרון הנבחר מוצג בצד שמאל (בטלפון — מתחתיו).
   בכניסה העיקרון הראשון נבחר; לחיצה על מקטע (או Enter / רווח) מעבירה
   אליו את ההדגשה ומחליפה את התוכן. התוכן — שמות העקרונות, הפסקאות והדוגמה — בא מן הנתונים
   כמות שהוא; רק המספור שבראש השם ("1. הרתעה") אינו מוצג.

   הסדר במסך קבוע בכל רוחב: ימין-עליון הרתעה, שמאל-עליון התרעה,
   ימין-תחתון הכרעה, שמאל-תחתון התגוננות — וזה גם סדר ה-Tab. */

const KEYS = ['deterrence', 'warning', 'decision', 'defense']

/* כיוון כל מקטע: sx — ימין (+1) או שמאל (-1); sy — מעלה (-1) או מטה (+1) */
const QUADRANTS = [
  { sx: 1, sy: -1 },
  { sx: -1, sy: -1 },
  { sx: 1, sy: 1 },
  { sx: -1, sy: 1 },
]

/* ---------- גאומטריה (viewBox 600×600) ---------- */
const C = 300
const R_RING = 284 // הטבעת החיצונית
const R_OUT = 262 // קצה המקטעים
const R_IN = 120 // תחילת המקטעים
const GAP = 5 // חצי הרווח בין מקטעים (10px בסך הכול)
const ROUND = 14 // רדיוס עיגול הפינות
const R_CENTER = 98

const f = (n) => n.toFixed(2)

/* מקטע אחד: אזור הטבעת שבין שני הצירים, בהיסט GAP מכל ציר, עם פינות
   מעוגלות. החישוב ברביע מקומי (u ימינה, v מעלה) ומשם אל המסך לפי sx/sy. */
function segmentPath({ sx, sy }) {
  const g = (u, v) => `${f(C + sx * u)} ${f(C + sy * v)}`
  const onLine = (a, b, d) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len]
  }
  const polar = (r, t) => [r * Math.cos(t), r * Math.sin(t)]

  const A = [GAP, Math.sqrt(R_IN ** 2 - GAP ** 2)] // פנימי, ליד הציר האנכי
  const B = [GAP, Math.sqrt(R_OUT ** 2 - GAP ** 2)] // חיצוני, ליד הציר האנכי
  const Cc = [Math.sqrt(R_OUT ** 2 - GAP ** 2), GAP] // חיצוני, ליד הציר האופקי
  const D = [Math.sqrt(R_IN ** 2 - GAP ** 2), GAP] // פנימי, ליד הציר האופקי
  const tB = Math.atan2(B[1], B[0])
  const tC = Math.atan2(Cc[1], Cc[0])
  const tD = Math.atan2(D[1], D[0])
  const tA = Math.atan2(A[1], A[0])
  const dOut = ROUND / R_OUT
  const dIn = ROUND / R_IN

  const arc = (r, from, to) => {
    const pts = []
    const n = Math.max(4, Math.ceil(Math.abs(to - from) / 0.03))
    for (let k = 1; k <= n; k++) pts.push(g(...polar(r, from + ((to - from) * k) / n)))
    return pts.map((p) => `L${p}`).join('')
  }

  const a1 = onLine(A, B, ROUND)
  const b1 = onLine(B, A, ROUND)
  const b2 = polar(R_OUT, tB - dOut)
  const c1 = polar(R_OUT, tC + dOut)
  const c2 = onLine(Cc, D, ROUND)
  const d1 = onLine(D, Cc, ROUND)
  const d2 = polar(R_IN, tD + dIn)
  const a0 = polar(R_IN, tA - dIn)

  return [
    `M${g(...a1)}`,
    `L${g(...b1)}`,
    `Q${g(...B)} ${g(...b2)}`,
    arc(R_OUT, tB - dOut, tC + dOut).replace(/^L/, 'L'),
    `L${g(...c1)}`,
    `Q${g(...Cc)} ${g(...c2)}`,
    `L${g(...d1)}`,
    `Q${g(...D)} ${g(...d2)}`,
    arc(R_IN, tD + dIn, tA - dIn),
    `L${g(...a0)}`,
    `Q${g(...A)} ${g(...a1)}`,
    'Z',
  ].join('')
}

/* פס הזהב שלאורך הקצה החיצוני של המקטע הנבחר */
function rimPath({ sx, sy }) {
  const r = R_OUT - 7
  const t0 = Math.atan2(Math.sqrt(r ** 2 - (GAP + 26) ** 2), GAP + 26)
  const t1 = Math.atan2(GAP + 26, Math.sqrt(r ** 2 - (GAP + 26) ** 2))
  const pts = []
  for (let k = 0; k <= 24; k++) {
    const t = t0 + ((t1 - t0) * k) / 24
    pts.push(`${f(C + sx * r * Math.cos(t))} ${f(C + sy * r * Math.sin(t))}`)
  }
  return `M${pts.join('L')}`
}

/* מרכז התוכן של המקטע (אייקון ושם), על האלכסון שלו */
function labelPoint({ sx, sy }) {
  const r = (R_IN + R_OUT) / 2 + 4
  const u = r * Math.SQRT1_2
  return [C + sx * u, C + sy * u]
}

const SEGMENTS = QUADRANTS.map((q) => ({ d: segmentPath(q), rim: rimPath(q), at: labelPoint(q) }))

/* ---------- אייקוני קו (רשת 24×24, עובי קו אחיד) ---------- */
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
const ICONS = {
  /* הרתעה — מגן וגלי הרתעה שיוצאים ממנו */
  deterrence: (
    <>
      <path {...S} d="M12 3.5 18.5 6v5.2c0 4.2-2.7 7.6-6.5 9.3-3.8-1.7-6.5-5.1-6.5-9.3V6z" />
      <path {...S} d="M9 11.5h6" />
      <path {...S} d="M2.6 8.5c-.8 1.9-.8 4.1 0 6M21.4 8.5c.8 1.9.8 4.1 0 6" />
    </>
  ),
  /* התרעה — עין בתוך קשתות מכ"ם */
  warning: (
    <>
      <path {...S} d="M3.5 12.5S6.8 7.5 12 7.5s8.5 5 8.5 5-3.3 5-8.5 5-8.5-5-8.5-5z" />
      <circle {...S} cx="12" cy="12.5" r="2.3" />
      <path {...S} d="M7.5 4.4a10 10 0 0 1 9 0M5.2 2.6a13.5 13.5 0 0 1 13.6 0" />
    </>
  ),
  /* הכרעה — מטרה וחץ שמגיע למרכזה */
  decision: (
    <>
      <circle {...S} cx="11" cy="13" r="7.5" />
      <circle {...S} cx="11" cy="13" r="3.6" />
      <path {...S} d="M11 13 20.5 3.5" />
      <path {...S} d="M17 3.5h3.5V7" />
    </>
  ),
  /* התגוננות — מגן רב-שכבתי */
  defense: (
    <>
      <path {...S} d="M12 2.8 19.5 5.6v5.8c0 4.7-3.1 8.4-7.5 10.3-4.4-1.9-7.5-5.6-7.5-10.3V5.6z" />
      <path {...S} d="M12 6.4 16.4 8v3.5c0 2.8-1.8 5-4.4 6.2-2.6-1.2-4.4-3.4-4.4-6.2V8z" />
      <path {...S} d="M12 10.2v4" />
    </>
  ),
}

const ICON = 44

/* "1. הרתעה" ← "הרתעה": המספור אינו מוצג באזור הזה */
const plainTitle = (title) => title.replace(/^\s*\d+\.\s*/, '')

export default function SecurityCompass({ title, hint, center, items }) {
  const [activePrinciple, setActivePrinciple] = useState(KEYS[0])
  const principles = items.map((item, i) => ({ ...item, key: KEYS[i], name: plainTitle(item.title) }))
  const active = principles.find((p) => p.key === activePrinciple) ?? null
  const centerLines = center.split(' ')

  const onKeyDown = (e, key) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setActivePrinciple(key)
    }
  }

  return (
    <div className="security-principles">
      <header className="security-principles-heading">
        <h2 id="c1-principles-content-title">{title}</h2>
        <p>{hint}</p>
      </header>

      <svg viewBox="0 0 600 600" className={`security-compass${active ? ' has-active' : ''}`} role="group" aria-label={title}>
        <defs>
          <radialGradient id="c1-compass-center" cx="35%" cy="28%">
            <stop offset="0%" stopColor="#24556c" />
            <stop offset="70%" stopColor="#0d334a" />
            <stop offset="100%" stopColor="#071f33" />
          </radialGradient>
        </defs>

        {/* טבעת חיצונית וארבעה סימוני כיוון */}
        <circle className="security-compass__ring" cx={C} cy={C} r={R_RING} />
        <g className="security-compass__ticks" aria-hidden="true">
          <path d={`M${C} ${C - R_RING - 9}V${C - R_RING + 9}M${C} ${C + R_RING - 9}V${C + R_RING + 9}M${C - R_RING - 9} ${C}H${C - R_RING + 9}M${C + R_RING - 9} ${C}H${C + R_RING + 9}`} />
        </g>

        {/* ארבעת המקטעים */}
        {principles.map((p, i) => {
          const seg = SEGMENTS[i]
          const on = p.key === activePrinciple
          return (
            <g
              key={p.key}
              className={`security-compass__segment segment-${p.key}${on ? ' is-active' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={p.name}
              aria-pressed={on}
              onClick={() => setActivePrinciple(p.key)}
              onKeyDown={(e) => onKeyDown(e, p.key)}
            >
              <path className="security-compass__shape" d={seg.d} />
              <path className="security-compass__rim" d={seg.rim} aria-hidden="true" />
              <svg className="security-compass__icon" x={seg.at[0] - ICON / 2} y={seg.at[1] - ICON / 2 - 16} width={ICON} height={ICON} viewBox="0 0 24 24" aria-hidden="true">
                {ICONS[p.key]}
              </svg>
              <text className="security-compass__label" x={seg.at[0]} y={seg.at[1] + 30} textAnchor="middle" aria-hidden="true">
                {p.name}
              </text>
            </g>
          )
        })}

        {/* טבעת שנהב, טבעת זהב ומרכז כחול כהה */}
        <circle className="security-compass__ivory" cx={C} cy={C} r={R_CENTER + 7} />
        <circle className="security-compass__center" cx={C} cy={C} r={R_CENTER} />
        <text className="security-compass__centerText" x={C} y={C - (centerLines.length - 1) * 14} textAnchor="middle" aria-hidden="true">
          {centerLines.map((line, i) => (
            <tspan key={i} x={C} dy={i === 0 ? 8 : 28}>
              {line}
            </tspan>
          ))}
        </text>
      </svg>

      {/* תוכן העיקרון הנבחר — בצד שמאל. ארבעת הלוחות יושבים באותו תא, ורק
          הנבחר גלוי: גובה האזור הוא גובה הלוח הארוך ביותר, ולכן החלפה אינה
          משנה את גובה המסך והמצפן אינו זז */}
      <div className="security-principle-details" aria-live="polite">
        {principles.map((p) => {
          const on = p.key === active?.key
          return (
            <div key={p.key} className={`security-principle-details__body${on ? ' is-visible' : ''}`} aria-hidden={!on}>
              <h3>{p.name}</h3>
              <span className="security-principle-details__rule" aria-hidden="true" />
              <Paras paras={p.paras} />
              <p className="c1-example">{p.example}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
