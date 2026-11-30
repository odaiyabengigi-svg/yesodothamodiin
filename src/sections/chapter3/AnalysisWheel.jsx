import { useCallback, useLayoutEffect, useRef, useState } from 'react'

/* "ניתוח מקיף של האויב" — תרשים עגול בן חמישה מקטעים שווים ולצדו רשימת
   חמשת רכיבי הניתוח. זהו תוכן מידע בלבד: אין לחיצה, אין מצב בחירה,
   ואף מקטע או שורה אינם מודגשים יותר מהאחרים.

   אין כאן מספרים: ההתאמה בין מקטע לשורה נמסרת באייקון המשותף ובקו
   המחבר. הרכיבים עצמם (שם ומזהה) מגיעים מן הנתונים כמות שהם.

   נגישות: הרשימה היא רשימה רגילה שקורא המסך מקריא. התרשים הוא כפילות
   חזותית שלה, ולכן הוא מוסתר מקורא המסך (aria-hidden). */

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

/* אייקוני קו, רשת 24×24. אותו אייקון מוצג במקטע ובשורה שלו. */
const GLYPHS = {
  /* משקפת */
  h1: (
    <>
      <circle {...S} cx="7" cy="15.5" r="3.5" />
      <circle {...S} cx="17" cy="15.5" r="3.5" />
      <path {...S} d="M4.2 13.4 6.3 6h3.2l.6 6.6M19.8 13.4 17.7 6h-3.2l-.6 6.6" />
      <path {...S} d="M10.5 14.5h3" />
    </>
  ),
  /* כלי שחמט */
  h2: (
    <>
      <circle {...S} cx="12" cy="6.8" r="2.6" />
      <path {...S} d="M9.8 11.5h4.4" />
      <path {...S} d="M10.7 11.5c.5 2.6.1 4.6-1.6 6.8M13.3 11.5c-.5 2.6-.1 4.6 1.6 6.8" />
      <path {...S} d="M8.3 18.3h7.4M7.2 20.6h9.6" />
    </>
  ),
  /* שכבות */
  h3: (
    <>
      <path {...S} d="M12 4 20 8.5 12 13 4 8.5z" />
      <path {...S} d="m4 12.2 8 4.5 8-4.5" />
      <path {...S} d="m4 15.9 8 4.5 8-4.5" />
    </>
  ),
  /* חצים מתפצלים — מימין לשמאל, ככיוון הקריאה */
  h4: (
    <>
      <path {...S} d="M20 12H4.5" />
      <path {...S} d="M14 12c-3 0-3-5.5-6-5.5H4.5M14 12c-3 0-3 5.5-6 5.5H4.5" />
      <path {...S} d="m6.5 4.5-2 2 2 2M6.5 10l-2 2 2 2M6.5 15.5l-2 2 2 2" />
    </>
  ),
  /* גרף כשירות */
  h5: (
    <>
      <path {...S} d="M4 4.5v15h16" />
      <path {...S} d="m7 15 3.5-4 3 2.5L19 7.5" />
      <path {...S} d="M15.8 7.5H19v3.2" />
    </>
  ),
}

/* ---------- גאומטריית התרשים (viewBox 400×400) ---------- */
const C = 200
const R_OUT = 176
const R_IN = 108
const R_ICON = (R_OUT + R_IN) / 2
const PAD = 1.3 // מעלות רווח מכל צד של מקטע
const ICON = 34

/* מרכזי המקטעים, במעלות עם כיוון השעון מן השעה 12. הסדר נפתח בצד
   שמאל-עליון ומתקדם עם כיוון השעון, כך שחמשת המקטעים יורדים מלמעלה
   למטה באותו סדר של השורות — והקווים המחברים אינם נחתכים. */
const CENTERS = [306, 18, 90, 162, 234]

/* קווי החיבור. כל קו נפתח בנקודה חלולה על המקטע שלו (בזווית `from`,
   בחלק החיצוני של הטבעת — הרחק מן האייקון), יוצא מן התרשים ומסתיים
   בנקודה מלאה לפני השורה המתאימה. שני המקטעים שבצד הרחוק מן הרשימה
   (המשקפת והגרף) עוקפים את התרשים בקשת צמודה מעליו או מתחתיו עד
   הזווית `to`, ומשם אל השורה — כך הקווים קצרים ואינם נחתכים. */
const LINK = [
  { from: 326, to: 12, cw: true },
  { from: 40 },
  { from: 90 },
  { from: 140 },
  { from: 214, to: 168, cw: false },
]
const R_DOT = R_OUT - 11
const R_ARC = R_OUT + 13

/* הצבע של כל מקטע משמש גם את קו החיבור שלו ואת הסימון בשורה */
const SEG_COLORS = [
  { fill: '#071f33', ink: '#f7f3ea' }, // כחול כהה — הבנה של יכולותיו
  { fill: '#7894a4', ink: '#071f33' }, // כחול־אפור — הגיון פעולותיו
  { fill: '#5ba3ae', ink: '#071f33' }, // טורקיז מעודן — היערכותו
  { fill: '#c5a044', ink: '#071f33' }, // זהב — דרכי הפעולה האפשריות שלו
  { fill: '#a3b3a6', ink: '#071f33' }, // ירוק־אפור בהיר — מצב הכשירות שלו
]

const rad = (deg) => (deg * Math.PI) / 180
const polar = (deg, r) => [C + r * Math.sin(rad(deg)), C - r * Math.cos(rad(deg))]
const f = (n) => n.toFixed(2)

function sectorPath(center) {
  const a0 = center - 36 + PAD
  const a1 = center + 36 - PAD
  const [x0, y0] = polar(a0, R_OUT)
  const [x1, y1] = polar(a1, R_OUT)
  const [x2, y2] = polar(a1, R_IN)
  const [x3, y3] = polar(a0, R_IN)
  return `M${f(x0)} ${f(y0)}A${R_OUT} ${R_OUT} 0 0 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${R_IN} ${R_IN} 0 0 0 ${f(x3)} ${f(y3)}Z`
}

const SEGMENTS = CENTERS.map((center, i) => {
  const [ix, iy] = polar(center, R_ICON)
  return {
    d: sectorPath(center),
    ix: ix - ICON / 2,
    iy: iy - ICON / 2,
    ...SEG_COLORS[i],
  }
})

/* קווי הגובה של המפה שבמרכז: משפחה אחת של עקומות סגורות סביב פסגה
   שאינה במרכז. כל עקומה היא הגדלה של אותה צורה, ולכן הקווים אינם
   נחתכים זה בזה — כמו במפה טופוגרפית. */
const CONTOURS = Array.from({ length: 10 }, (_, k) => {
  const r = 13 + k * 16
  const ox = 176 + k * 3.4
  const oy = 184 + k * 2.2
  const pts = []
  for (let t = 0; t < 360; t += 5) {
    const a = rad(t)
    const g = 1 + 0.17 * Math.sin(2 * a + 0.6) + 0.09 * Math.sin(3 * a + 1.9) + 0.045 * Math.sin(5 * a + 0.3)
    pts.push(`${f(ox + r * g * Math.cos(a))} ${f(oy + r * g * Math.sin(a))}`)
  }
  return { d: `M${pts.join('L')}Z`, index: k % 3 === 2 }
})

export default function AnalysisWheel({ items, children }) {
  const [links, setLinks] = useState([])
  const layoutRef = useRef(null)
  const chartRef = useRef(null)
  const rowRefs = useRef([])

  /* הקווים המחברים מחושבים מן המידות בפועל של התרשים ושל השורות,
     ולכן הם נשארים מדויקים בכל רוחב ובכל גודל גופן. */
  const measure = useCallback(() => {
    const layout = layoutRef.current
    const chart = chartRef.current
    if (!layout || !chart) return
    const box = layout.getBoundingClientRect()
    const cb = chart.getBoundingClientRect()
    const k = cb.width / 400
    if (!k) return
    const px = (deg, r) => {
      const [x, y] = polar(deg, r)
      return [cb.left - box.left + x * k, cb.top - box.top + y * k]
    }
    const next = LINK.map((ln, i) => {
      const row = rowRefs.current[i]
      if (!row) return null
      const rb = row.getBoundingClientRect()
      /* הקו נעצר לפני הקצה השמאלי של השורה — הרחק מן הטקסט, שמיושר לימין */
      const ex = rb.left - box.left - 10
      const ey = rb.top - box.top + rb.height / 2
      const [sx, sy] = px(ln.from, R_DOT)
      let d
      if (ln.to === undefined) {
        /* מקטע שפונה אל הרשימה: הקו יוצא אופקית מן הנקודה ומתעקל בעדינות
           אל גובה השורה — בלי לולאה ובלי לחזור לאחור */
        const reach = Math.max(12, (ex - sx) * 0.5)
        d = `M${f(sx)} ${f(sy)}C${f(sx + reach)} ${f(sy)} ${f(ex - reach)} ${f(ey)} ${f(ex)} ${f(ey)}`
      } else {
        /* עוקף: יוצא מן המקטע, נצמד לתרשים בקשת, ומשם אל השורה */
        const { cw } = ln
        const [ax, ay] = px(ln.from, R_ARC)
        const [bx, by] = px(ln.to, R_ARC)
        const dir = cw ? 1 : -1
        const tx = dir * Math.cos(rad(ln.to))
        const ty = dir * Math.sin(rad(ln.to))
        const reach = Math.max(12, (ex - bx) * 0.45)
        const ra = f(R_ARC * k)
        d = `M${f(sx)} ${f(sy)}L${f(ax)} ${f(ay)}A${ra} ${ra} 0 0 ${cw ? 1 : 0} ${f(bx)} ${f(by)}C${f(bx + tx * reach)} ${f(by + ty * reach)} ${f(ex - reach)} ${f(ey)} ${f(ex)} ${f(ey)}`
      }
      return { d, sx: f(sx), sy: f(sy), ex: f(ex), ey: f(ey) }
    })
    const key = (list) => list.map((l) => (l ? l.d : '')).join('|')
    setLinks((prev) => (key(prev) === key(next) ? prev : next))
  }, [])

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(layoutRef.current)
    ro.observe(chartRef.current)
    rowRefs.current.forEach((el) => el && ro.observe(el))
    return () => ro.disconnect()
  }, [measure])

  return (
    <div className="anl" ref={layoutRef}>
      {/* קווי החיבור — קו אחד לכל מקטע, בצבע המקטע, בלי חצים ובלי אנימציה */}
      <svg className="anl__links" aria-hidden="true" focusable="false">
        {links.map((ln, i) =>
          ln ? (
            <g key={items[i].id} className="anl__link" style={{ '--c': SEG_COLORS[i].fill }}>
              <path d={ln.d} />
              <circle className="anl__linkStart" cx={ln.sx} cy={ln.sy} r="4" />
              <circle className="anl__linkEnd" cx={ln.ex} cy={ln.ey} r="3.5" />
            </g>
          ) : null,
        )}
      </svg>

      {/* הכותרת והפתיח — ראשונים במקור, ולכן ראשונים גם בפריסה הצרה */}
      <div className="anl__head">{children}</div>

      <div className="anl__chart">
        <svg ref={chartRef} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="anl-core">
              <circle cx={C} cy={C} r="97" />
            </clipPath>
          </defs>

          {/* המפה הטופוגרפית שבמרכז */}
          <circle className="anl__core" cx={C} cy={C} r="97" />
          <g clipPath="url(#anl-core)">
            {CONTOURS.map((c, i) => (
              <path key={i} className={c.index ? 'anl__contour anl__contour--index' : 'anl__contour'} d={c.d} />
            ))}
          </g>
          <circle className="anl__coreRing" cx={C} cy={C} r="97" />
          <g className="anl__target">
            <circle cx={C} cy={C} r="11" />
            <path d={`M${C} ${C - 21}v8M${C} ${C + 13}v8M${C - 21} ${C}h8M${C + 13} ${C}h8`} />
            <circle className="anl__targetDot" cx={C} cy={C} r="2" />
          </g>

          {/* חמשת המקטעים */}
          {SEGMENTS.map((seg, i) => {
            const id = items[i].id
            return (
              <g key={id} className="anl__seg">
                <path className="anl__segFill" d={seg.d} fill={seg.fill} />
                <svg x={seg.ix} y={seg.iy} width={ICON} height={ICON} viewBox="0 0 24 24" color={seg.ink}>
                  {GLYPHS[id]}
                </svg>
              </g>
            )
          })}
        </svg>
      </div>

      <ul className="anl__list">
        {items.map((item, i) => (
          <li
            key={item.id}
            className="anl__row"
            style={{ '--c': SEG_COLORS[i].fill }}
            ref={(el) => {
              rowRefs.current[i] = el
            }}
          >
            {/* מימין לשמאל: האייקון, סימון הצבע של המקטע, הכותרת */}
            <svg className="anl__rowIcon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              {GLYPHS[item.id]}
            </svg>
            <span className="anl__rowMark" aria-hidden="true" />
            <span className="anl__rowTitle">{item.title}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
