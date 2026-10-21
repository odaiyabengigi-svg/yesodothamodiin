import { useId } from 'react'
import './CycleDiagram.css'

/* תרשים מעגל המודיעין — שחזור של ה-SmartArt שבקובץ המקור (שקפים 5, 13,
   15–17): עיגול שחולק לארבעה רבעים, ועליהם ארבעת השלבים, וחיצי מעגל
   סביבו. המיקומים הם של השקף עצמו: תכנון והכוונה ברבע הימני-העליון,
   ומשם עם כיוון השעון — איסוף, מחקר והערכה, הפצה. בשקפי השלבים הרבע של
   השלב "נשלף" מן העיגול; כאן זה highlight.

   הכיתובים הם הכיתובים שבתרשים המקור ("הפצה" ולא "הפצה והנגשה"). */
export const STAGES = [
  { key: 'planning', label: 'תכנון והכוונה', lines: ['תכנון', 'והכוונה'], from: -90 },
  { key: 'collection', label: 'איסוף', lines: ['איסוף'], from: 0 },
  { key: 'research', label: 'מחקר והערכה', lines: ['מחקר', 'והערכה'], from: 90 },
  { key: 'dissemination', label: 'הפצה', lines: ['הפצה'], from: 180 },
]

const C = 200
const R = 136
const GAP = 3
const ARROW_R = R + 30
const rad = (deg) => (deg * Math.PI) / 180
const pt = (r, deg) => [C + r * Math.cos(rad(deg)), C + r * Math.sin(rad(deg))]

/* רבע עיגול, מוזז מעט לאורך החוצה שלו — כך נשאר מרווח דק בין הרבעים */
function sector(from, push) {
  const mid = from + 45
  const [dx, dy] = [push * Math.cos(rad(mid)), push * Math.sin(rad(mid))]
  const [x1, y1] = pt(R, from)
  const [x2, y2] = pt(R, from + 90)
  return { d: `M${C} ${C} L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`, dx, dy }
}

/* קשת חץ חיצונית לכל רבע, עם כיוון השעון */
function arrowArc(from) {
  const a1 = from + 12
  const a2 = from + 78
  const [x1, y1] = pt(ARROW_R, a1)
  const [x2, y2] = pt(ARROW_R, a2)
  return `M${x1} ${y1} A${ARROW_R} ${ARROW_R} 0 0 1 ${x2} ${y2}`
}

/**
 * highlight — מפתח השלב המודגש, או null לתרשים שלם ושווה.
 * tone — 'light' על רקע בהיר, 'dark' על רקע כחול-נייבי.
 * labels — הצגת שמות השלבים. בגרסאות הקטנות (כרטיסים) הם יורדים.
 * title — שם נגיש; בלעדיו התרשים דקורטיבי ומוסתר מקוראי מסך.
 */
export default function CycleDiagram({ highlight = null, tone = 'light', labels = true, title, className = '' }) {
  const uid = useId()
  const markerId = `${uid}-head`
  const decorative = !title

  return (
    <svg
      className={`icy-cycle icy-cycle--${tone}${highlight ? ' has-highlight' : ''} ${className}`}
      viewBox="0 0 400 400"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : title}
      focusable="false"
    >
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 L8 5 L1 9" className="icy-cycle__head" />
        </marker>
      </defs>

      {STAGES.map((s) => (
        <path key={`arc-${s.key}`} className="icy-cycle__arrow" d={arrowArc(s.from)} markerEnd={`url(#${markerId})`} />
      ))}

      {STAGES.map((s) => {
        const on = highlight === s.key
        const { d, dx, dy } = sector(s.from, on ? GAP + 16 : GAP)
        const [lx, ly] = pt(R * 0.56, s.from + 45)
        return (
          <g key={s.key} className={`icy-cycle__stage${on ? ' is-on' : ''}`} transform={`translate(${dx} ${dy})`}>
            <path className="icy-cycle__sector" d={d} />
            {labels ? (
              <text className="icy-cycle__label" x={lx} y={ly} textAnchor="middle" direction="rtl">
                {s.lines.map((line, i) => (
                  <tspan key={line} x={lx} dy={i === 0 ? `${-(s.lines.length - 1) * 0.6 + 0.35}em` : '1.2em'}>
                    {line}
                  </tspan>
                ))}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}
