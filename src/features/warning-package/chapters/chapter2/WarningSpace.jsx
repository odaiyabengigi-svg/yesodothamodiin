import { useId, useLayoutEffect, useRef, useState } from 'react'
import '../../styles/c2-space.css'

/* ---------- "מרחב ההתרעה" (שקף 35) — קומפוזיציה אלכסונית ----------
   שלושה מעגלים בגווני כחול, מן השמאלי-התחתון אל הימני-העליון:
   מרחב לא ידוע (תכלת חיוור ומטושטש, נקודות מפוזרות וסימן שאלה) ←
   התרעה כללית (כחול ביניים שקוף, אלומת סריקה רחבה) ← התרעה ממוקדת (כחול
   עמוק עם מסגרת חדה, נקודת מטרה בכוונת). מסלול מעוגל של נקודות קטנות
   מחבר ביניהם — מתכלת חלש אל כחול עמוק — ומסתיים במטרה, בלי להמשיך הלאה.

   הכותרת והפסקה של כל מצב ליד המעגל שלו: הכותרות (ui.spaceKinds) והפסקאות
   מן השקף כפי שהן, בסדר שלהן ב-DOM (ממוקדת · כללית · לא ידוע). המעגלים
   והמסלול קישוט בלבד (aria-hidden).

   המיקום ב-CSS (c2-space.css): במקטע רחב — רשת שבה המעגלים בשורה העליונה
   והטקסטים בתאים משלהם, כך שאינם חופפים; במקטע צר — שלושת המצבים זה מתחת
   לזה. המסלול מחושב כאן לפי מרכזי המעגלים בפועל, ולכן הוא נכון בכל רוחב. */

const KINDS = ['focused', 'general', 'unknown']

/* ---- המעגלים: viewBox ‏200×200, המעגל במרכז ברדיוס 98 ---- */

function UnknownArt({ uid }) {
  const dots = [
    [62, 46, 2.6],
    [120, 58, 2.2],
    [150, 88, 2.6],
    [38, 96, 2.2],
    [152, 128, 1.8],
    [66, 150, 2.4],
    [130, 154, 2.6],
    [100, 176, 2],
    [44, 132, 1.6],
    [104, 28, 1.8],
  ]
  return (
    <svg viewBox="0 0 200 200" focusable="false">
      <defs>
        <radialGradient id={`${uid}-u`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#dbe8f8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#b8d0ee" stopOpacity="0.62" />
        </radialGradient>
        <filter id={`${uid}-soft`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>
      <circle cx="100" cy="100" r="97" fill={`url(#${uid}-u)`} filter={`url(#${uid}-soft)`} />
      {dots.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} className="c2-sp__dot c2-sp__dot--faint" cx={x} cy={y} r={r} />
      ))}
      {/* סימן שאלה עדין, בקו */}
      <path className="c2-sp__ask" d="M86 68a14 14 0 1 1 21 12c-5 3-7 6-7 12" />
      <circle className="c2-sp__askDot" cx="100" cy="104" r="3.6" />
      {/* נקודת המעבר של המסלול */}
      <circle className="c2-sp__node c2-sp__node--light" cx="93" cy="121" r="5.5" />
    </svg>
  )
}

/* גזרה ממרכז המעגל: זוויות במעלות, 0 = ימינה, עם כיוון השעון */
const pt = (deg, r = 97) => {
  const a = (deg * Math.PI) / 180
  return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`
}

function GeneralArt({ uid }) {
  const dots = [
    [64, 60],
    [86, 48],
    [76, 84],
    [58, 112],
    [92, 142],
    [122, 150],
    [148, 124],
  ]
  return (
    <svg viewBox="0 0 200 200" focusable="false">
      <defs>
        <radialGradient id={`${uid}-beam`} cx="100" cy="100" r="97" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3f6fc4" stopOpacity="0.5" />
          <stop offset="1" stopColor="#3f6fc4" stopOpacity="0.16" />
        </radialGradient>
      </defs>
      <circle className="c2-sp__disc c2-sp__disc--general" cx="100" cy="100" r="97" />
      {/* אלומת סריקה רחבה */}
      <path d={`M100 100L${pt(-42)}A97 97 0 0 1 ${pt(24)}Z`} fill={`url(#${uid}-beam)`} />
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} className="c2-sp__dot" cx={x} cy={y} r="3.2" />
      ))}
      <circle className="c2-sp__node c2-sp__node--mid" cx="100" cy="100" r="6.5" />
    </svg>
  )
}

function FocusedArt({ uid }) {
  return (
    <svg viewBox="0 0 200 200" focusable="false">
      <defs>
        <radialGradient id={`${uid}-f`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#5b80d0" stopOpacity="0.62" />
          <stop offset="1" stopColor="#2f56b0" stopOpacity="0.78" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="97" fill={`url(#${uid}-f)`} />
      <circle className="c2-sp__edge" cx="100" cy="100" r="97" />
      {/* כוונת: קווים שחוצים את המעגל, ופינות סביב המטרה */}
      <path className="c2-sp__cross" d="M-16 100H216M100-16V216" />
      <path className="c2-sp__corners" d="M72 86V72h14M114 72h14v14M128 114v14h-14M86 128H72v-14" />
      <circle className="c2-sp__target" cx="100" cy="100" r="9" />
    </svg>
  )
}

const ART = { focused: FocusedArt, general: GeneralArt, unknown: UnknownArt }

/* עקומה חלקה (Catmull-Rom → Bézier) שעוברת בכל הנקודות */
function smoothPath(p) {
  const f = (v) => Math.round(v * 10) / 10
  let d = `M${f(p[0].x)} ${f(p[0].y)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i]
    const b = p[i]
    const c = p[i + 1]
    const e = p[i + 2] ?? c
    d += ` C${f(b.x + (c.x - a.x) / 6)} ${f(b.y + (c.y - a.y) / 6)} ${f(c.x - (e.x - b.x) / 6)} ${f(c.y - (e.y - b.y) / 6)} ${f(c.x)} ${f(c.y)}`
  }
  return d
}

export default function WarningSpace({ lanes, titles }) {
  const uid = useId().replace(/:/g, '')
  const stage = useRef(null)
  const circles = useRef([])
  const [trail, setTrail] = useState(null)

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return undefined
    const measure = () => {
      const s = el.getBoundingClientRect()
      const [f, g, u] = circles.current.map((c) => {
        const r = c.getBoundingClientRect()
        return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, r: (r.width / 2) * 0.97 }
      })
      /* במקטע רחב המסלול נכנס מן השמאל, עובר בנקודה שבתוך "מרחב לא ידוע"
         ובמרכז "התרעה כללית", ומסתיים במטרה. במקטע צר — קו בין המרכזים. */
      const diagonal = f.x > g.x && g.x > u.x && f.y < u.y
      const nodes = diagonal
        ? [
            { x: Math.max(4, u.x - 1.22 * u.r), y: u.y + 0.42 * u.r },
            { x: u.x - 0.07 * u.r, y: u.y + 0.21 * u.r },
            { x: g.x, y: g.y },
            { x: f.x, y: f.y },
          ]
        : [
            { x: u.x, y: u.y },
            { x: g.x, y: g.y },
            { x: f.x, y: f.y },
          ]
      setTrail({ w: s.width, h: s.height, d: smoothPath(nodes), from: nodes[0], to: nodes[nodes.length - 1] })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="c2-sp" ref={stage}>
      {trail ? (
        <svg className="c2-sp__trail" width={trail.w} height={trail.h} viewBox={`0 0 ${trail.w} ${trail.h}`} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={`${uid}-trail`} gradientUnits="userSpaceOnUse" x1={trail.from.x} y1={trail.from.y} x2={trail.to.x} y2={trail.to.y}>
              <stop offset="0" stopColor="#bcd3ef" />
              <stop offset="0.5" stopColor="#6593d8" />
              <stop offset="1" stopColor="#1c3d96" />
            </linearGradient>
          </defs>
          <path d={trail.d} stroke={`url(#${uid}-trail)`} />
        </svg>
      ) : null}

      {KINDS.map((kind, i) => {
        const Art = ART[kind]
        return (
          <div key={kind} className={`c2-sp__kind c2-sp__kind--${kind}`}>
            <div
              className="c2-sp__circle"
              aria-hidden="true"
              ref={(el) => {
                circles.current[i] = el
              }}
            >
              <Art uid={`${uid}-${kind}`} />
            </div>
            <div className="c2-sp__text">
              <h3 className="c2-sp__title">{titles[i]}</h3>
              <span className="c2-sp__rule" aria-hidden="true" />
              <p className="c2-sp__para">{lanes[i]}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
