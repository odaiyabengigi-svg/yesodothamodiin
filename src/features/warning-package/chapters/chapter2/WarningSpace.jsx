import { useId } from 'react'
import Icon from '../../../../components/Icons/Icons'
import '../../styles/c2-space.css'

/* ---------- "מרחב ההתרעה" (שקף 35) — שלוש עמודות ----------
   שלושת המצבים שבשקף, מימין לשמאל: פרק זמן מדויק, פרק זמן יחסי, ומרחב
   שאי אפשר לאמוד. בכל עמודה: מכ"ם (SVG), ציר זמן שמסתיים באירוע (הדגל),
   כותרת, קו זהב ופסקת ההסבר — הפסקה עצמה מן המצגת, כטקסט חי.
   המכ"ם וציר הזמן דקורטיביים (aria-hidden): כל המידע נמצא בכותרת ובפסקה. */

const KINDS = ['exact', 'relative', 'unknown']

/* נקודה על היקף מעגל; זווית במעלות, 0 = ימינה, עם כיוון השעון (כמו ב-SVG) */
const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180
  return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)]
}

/* גזרה ממרכז המכ"ם, מזווית from עד זווית to */
const sector = (r, from, to) => {
  const [x1, y1] = pt(r, from)
  const [x2, y2] = pt(r, to)
  return `M0 0L${x1} ${y1}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}Z`
}

const R = 100
const RINGS = [20, 40, 60, 80]

function Rings() {
  return (
    <g className="c2-sp__rings">
      {RINGS.map((r) => (
        <circle key={r} r={r} />
      ))}
    </g>
  )
}

/* התרעה ממוקדת: מכ"ם מלא, ונקודה אחת מדויקת בתוך טבעת זהב */
function RadarExact() {
  return (
    <>
      <Rings />
      <g className="c2-sp__axes">
        <path d={`M${-R - 12} 0H${R + 12}M0 ${-R - 12}V${R + 12}`} />
        <path className="c2-sp__diag" d={`M${pt(R, -135)}L${pt(R, 45)}M${pt(R, -45)}L${pt(R, 135)}`} />
      </g>
      <circle className="c2-sp__outer" r={R} />
      <circle className="c2-sp__center" r="2.6" />
      <circle className="c2-sp__target" cx="34" cy="-27" r="15" />
      <circle className="c2-sp__dot" cx="34" cy="-27" r="5.5" />
    </>
  )
}

/* התרעה כללית: גזרה רחבה ושקופה, והנקודה איפשהו בתוכה */
function RadarRelative({ uid }) {
  return (
    <>
      <defs>
        <radialGradient id={`${uid}-beam`} cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--teal)" stopOpacity="0.08" />
          <stop offset="1" stopColor="var(--teal)" stopOpacity="0.5" />
        </radialGradient>
      </defs>
      <path className="c2-sp__beam" d={sector(R, -60, 46)} fill={`url(#${uid}-beam)`} />
      <Rings />
      <g className="c2-sp__axes">
        <path d={`M${-R - 12} 0H${R + 12}M0 ${-R - 12}V${R + 12}`} />
      </g>
      <circle className="c2-sp__outer" r={R} />
      <circle className="c2-sp__center" r="2.6" />
      <circle className="c2-sp__dot" cx="40" cy="-6" r="5.5" />
    </>
  )
}

/* מרחב לא ידוע: חצי המכ"ם השמאלי דוהה, הקווים בו מקווקווים, וסימן שאלה */
function RadarUnknown({ uid }) {
  return (
    <>
      <defs>
        <radialGradient id={`${uid}-beam`} cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--teal)" stopOpacity="0.1" />
          <stop offset="1" stopColor="var(--teal)" stopOpacity="0.48" />
        </radialGradient>
        <radialGradient id={`${uid}-haze`} cx="-48" cy="-30" r="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-fade`} x1={-R} y1="0" x2="12" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x={-R - 20} y={-R - 20} width={2 * R + 40} height={2 * R + 40}>
          <rect x={-R - 20} y={-R - 20} width={2 * R + 40} height={2 * R + 40} fill={`url(#${uid}-fade)`} />
        </mask>
      </defs>
      <circle className="c2-sp__haze" cx="-48" cy="-30" r="80" fill={`url(#${uid}-haze)`} />
      <g mask={`url(#${uid}-mask)`}>
        <path className="c2-sp__beam" d={sector(R, -62, 140)} fill={`url(#${uid}-beam)`} />
        <Rings />
        <path className="c2-sp__outer" d={`M0 ${-R}A${R} ${R} 0 0 1 0 ${R}`} />
      </g>
      <g className="c2-sp__axes">
        <path d={`M0 0H${R + 12}M0 0V${R + 12}`} />
      </g>
      <g className="c2-sp__dashed">
        <path d={`M0 ${R}A${R} ${R} 0 0 1 0 ${-R}`} />
        <path d={`M0 0V${-R - 12}`} />
        <path className="c2-sp__faint" d={`M0 0H${-R - 12}`} />
      </g>
      <path className="c2-sp__cross" d="M-76 30h16M-68 22v16" />
      <circle className="c2-sp__center" r="2.6" />
      <g className="c2-sp__ask">
        <circle cx="-50" cy="-38" r="15" />
        <text x="-50" y="-38" dy="0.36em" textAnchor="middle">
          ?
        </text>
      </g>
    </>
  )
}

const RADARS = { exact: RadarExact, relative: RadarRelative, unknown: RadarUnknown }

/* lanes — שלוש הפסקאות של השקף; titles — שמות שלושת המצבים (data/ui.js) */
export default function WarningSpace({ lanes, titles }) {
  const uid = `c2sp${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <ul className="c2-sp" role="list">
      {lanes.map((text, i) => {
        const kind = KINDS[i]
        const Radar = RADARS[kind]
        return (
          <li key={kind} className={`c2-sp__col c2-sp__col--${kind}`}>
            <svg className="c2-sp__radar" viewBox="-124 -124 248 248" aria-hidden="true" focusable="false">
              <Radar uid={`${uid}-${kind}`} />
            </svg>
            <span className="c2-sp__time" aria-hidden="true">
              <span className="c2-sp__bar" />
              <span className="c2-sp__event">
                <Icon name="flag" size={17} />
              </span>
            </span>
            <h3 className="c2-sp__title">
              {titles[i]}
            </h3>
            <span className="c2-sp__rule" aria-hidden="true" />
            <p className="c2-sp__text">{text}</p>
          </li>
        )
      })}
    </ul>
  )
}
