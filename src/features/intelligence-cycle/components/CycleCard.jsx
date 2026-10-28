import { useId } from 'react'
import { Link } from 'react-router-dom'
import { ui } from '../data/ui'

/* כרטיס פרק במסך בחירת הפרקים: מספר גדול ודקורטיבי בפינה, טקסטורת קווי
   גובה, טבעת המעגל ובמרכזה אייקון השלב, ובתחתית — קו טורקיז קצר, מספר
   הפרק ושמו. הכרטיס כולו קישור אחד אל הפרק.

   stage: 'planning' | 'collection' | 'research' | 'dissemination' — הרבע
   המודגש בזהב, בסדר המעגל (עם כיוון השעון, מימין־למעלה):
   planning — ימין־למעלה, collection — ימין־למטה,
   research — שמאל־למטה, dissemination — שמאל־למעלה. */

const C = 100 // מרכז הטבעת (viewBox 0 0 200 200)
const R = 70 // רדיוס
const GAP = 10 // חצי הרווח בין רבע לרבע, במעלות (כולל הקצוות המעוגלים)

/* זווית ההתחלה של כל רבע (מעלות, 0 = ימין, עם כיוון השעון במסך) */
const QUARTERS = { planning: -90, collection: 0, research: 90, dissemination: 180 }

const point = (deg) => {
  const a = (deg * Math.PI) / 180
  return `${(C + R * Math.cos(a)).toFixed(3)} ${(C + R * Math.sin(a)).toFixed(3)}`
}

/** קשת של רבע אחד — כל הרבעים באותו אורך, עובי ורדיוס */
const arc = (start) => `M${point(start + GAP)} A${R} ${R} 0 0 1 ${point(start + 90 - GAP)}`

export function CycleRing({ stage, children }) {
  /* מזהים ייחודיים לגרדיאנטים של כל כרטיס (בלי ":" — לשימוש ב-url()) */
  const id = useId().replace(/:/g, '')
  return (
    <svg className="icy-ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-in`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a6c2d2" />
          <stop offset="1" stopColor="#6d90a6" />
        </linearGradient>
        <linearGradient id={`${id}-au`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6c57e" />
          <stop offset="1" stopColor="#b98c38" />
        </linearGradient>
        <radialGradient id={`${id}-disc`} cx="0.5" cy="0.42" r="0.6">
          <stop offset="0" stopColor="#0f4563" stopOpacity="0.55" />
          <stop offset="1" stopColor="#041a2c" stopOpacity="0.5" />
        </radialGradient>
      </defs>
      <circle className="icy-ring__disc" cx={C} cy={C} r="57" fill={`url(#${id}-disc)`} />
      {Object.entries(QUARTERS).map(([key, start]) =>
        key === stage ? null : <path key={key} className="icy-ring__seg" d={arc(start)} stroke={`url(#${id}-in)`} />,
      )}
      <path className="icy-ring__seg icy-ring__seg--active" d={arc(QUARTERS[stage])} stroke={`url(#${id}-au)`} />
      {/* המיקום בתכונת SVG, והעלייה ב-hover ב-CSS על הקבוצה הפנימית —
          כדי שה-transform של CSS לא יחליף את המיקום */}
      <g transform="translate(62 62)">
        <g className="icy-ring__icon">{children}</g>
      </g>
    </svg>
  )
}

/* ---------- אייקוני השלבים: קו אחיד בתיבה של 76×76, כחול־אפור בהיר עם נגיעות זהב ---------- */
const ICONS = {
  /* מצפן ובו ארבעה צמתים מחוברים */
  planning: (
    <>
      <path className="icy-ico" d="M38 8v15.5M38 52.5V68M8 38h15.5M52.5 38H68" />
      <circle className="icy-ico icy-ico--fill" cx="38" cy="7" r="5.5" />
      <circle className="icy-ico icy-ico--fill" cx="38" cy="69" r="5.5" />
      <circle className="icy-ico icy-ico--fill" cx="7" cy="38" r="5.5" />
      <circle className="icy-ico icy-ico--fill" cx="69" cy="38" r="5.5" />
      <circle className="icy-ico icy-ico--gold" cx="38" cy="38" r="14" />
      <path className="icy-ico-solid" d="M38 26.5 41 35 49.5 38 41 41 38 49.5 35 41 26.5 38 35 35Z" />
    </>
  ),
  /* אנטנת קליטה */
  collection: (
    <>
      <path className="icy-ico" d="M38 37v32M29 69.5h18" />
      <circle className="icy-ico icy-ico--gold" cx="38" cy="32" r="4.5" />
      <path className="icy-ico" d="M29.5 23.5a12 12 0 0 0 0 17M46.5 23.5a12 12 0 0 1 0 17" />
      <path className="icy-ico icy-ico--gold" d="M21.5 15.5a23 23 0 0 0 0 33M54.5 15.5a23 23 0 0 1 0 33" />
    </>
  ),
  /* גרף וזכוכית מגדלת */
  research: (
    <>
      <path className="icy-ico" d="M5 66.5h46" />
      <path className="icy-ico" d="M9 66V50h7v16M21 66V40h7v26M33 66V28h7v38" />
      <circle className="icy-ico icy-ico--gold" cx="53" cy="45" r="11" />
      <path className="icy-ico icy-ico--gold" d="M61 53l9 9" />
    </>
  ),
  /* מסמך וחץ קטן כלפי חוץ */
  dissemination: (
    <>
      <path className="icy-ico" d="M14 6h22l11 11v53H14z" />
      <path className="icy-ico" d="M36 6v11h11M21 28h17M21 37h12M21 46h17M21 55h14" />
      <path className="icy-ico icy-ico--gold" d="M44 42h24M61 35l7 7-7 7" />
    </>
  ),
}

/* טקסטורת קווי גובה עדינה לחלק העליון של הכרטיס — קישוט בלבד */
function Contours() {
  return (
    <svg className="icy-cycleCard__contours" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.1">
        <path d="M-20 60c60-30 120-40 180-18s110 40 170 16 80-36 100-30" />
        <path d="M-20 90c70-34 130-36 190-12s100 36 160 12 90-30 110-26" />
        <path d="M-20 122c60-26 140-30 200-8s110 30 170 6 70-22 90-18" />
        <path d="M60 30c30-22 80-26 110-6s20 46-24 50-104-10-86-44z" />
        <path d="M90 34c18-12 50-14 66-2s10 28-14 30-62-8-52-28z" />
        <path d="M250 150c34-20 90-18 106 6s-18 44-62 40-74-28-44-46z" />
        <path d="M-20 160c80-20 150-14 210 6s120 24 230 0" />
      </g>
    </svg>
  )
}

export default function CycleCard({ chapterNumber, displayNumber, title, stage, href, progressLabel }) {
  const label = `${ui.chapterLabel(chapterNumber)}: ${title}`
  return (
    <Link className="icy-cycleCard" to={href} aria-label={progressLabel ? `${label}. ${progressLabel}` : label}>
      <Contours />
      <span className="icy-cycleCard__bignum" aria-hidden="true">
        {displayNumber}
      </span>
      <span className="icy-cycleCard__art">
        <CycleRing stage={stage}>{ICONS[stage]}</CycleRing>
      </span>
      <span className="icy-cycleCard__text">
        <span className="icy-cycleCard__rule" aria-hidden="true" />
        <span className="icy-cycleCard__number">{ui.chapterLabel(chapterNumber)}</span>
        <span className="icy-cycleCard__title">{title}</span>
      </span>
    </Link>
  )
}
