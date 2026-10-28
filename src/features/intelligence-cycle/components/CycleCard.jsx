import { Link } from 'react-router-dom'
import { ui } from '../data/ui'

/* כרטיס פרק במסך ארבעת הפרקים: טבעת המעגל ובמרכזה אייקון השלב, ובתחתית
   — מספר הפרק ושמו. הכרטיס כולו קישור אחד אל הפרק.

   stage: 'planning' | 'collection' | 'research' | 'dissemination' — הרבע
   המודגש בזהב, בסדר המעגל (עם כיוון השעון, מימין־למעלה):
   planning — ימין־למעלה, collection — ימין־למטה,
   research — שמאל־למטה, dissemination — שמאל־למעלה. */

const C = 100 // מרכז הטבעת (viewBox 0 0 200 200)
const R = 72 // רדיוס
const GAP = 8 // חצי הרווח בין רבע לרבע, במעלות — הרווחים בראש, בתחתית ובצדדים

/* זווית ההתחלה של כל רבע (מעלות, 0 = ימין, עם כיוון השעון במסך) */
const QUARTERS = { planning: -90, collection: 0, research: 90, dissemination: 180 }

const point = (deg) => {
  const a = (deg * Math.PI) / 180
  return `${(C + R * Math.cos(a)).toFixed(3)} ${(C + R * Math.sin(a)).toFixed(3)}`
}

/** קשת של רבע אחד — כל הרבעים באותו אורך, עובי ורדיוס */
const arc = (start) => `M${point(start + GAP)} A${R} ${R} 0 0 1 ${point(start + 90 - GAP)}`

export function CycleRing({ stage, children }) {
  return (
    <svg className="icy-ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <circle className="icy-ring__disc" cx={C} cy={C} r="61" />
      {Object.entries(QUARTERS).map(([key, start]) =>
        key === stage ? null : <path key={key} className="icy-ring__seg" d={arc(start)} />,
      )}
      <path className="icy-ring__seg icy-ring__seg--active" d={arc(QUARTERS[stage])} pathLength="1" />
      {/* המיקום בתכונת SVG, והעלייה ב-hover ב-CSS על הקבוצה הפנימית —
          כדי שה-transform של CSS לא יחליף את המיקום */}
      <g transform="translate(62 62)">
        <g className="icy-ring__icon">{children}</g>
      </g>
    </svg>
  )
}

/* ---------- אייקוני השלבים: קו 2.4, תיבה של 76×76, כחול־אפור עם נגיעות זהב ---------- */
const ICONS = {
  /* מצפן ובו ארבעה צמתים מחוברים */
  planning: (
    <>
      <path className="icy-ico" d="M38 7.5v16M38 52.5v16M7.5 38h16M52.5 38h16" />
      <circle className="icy-ico icy-ico--fill" cx="38" cy="6.5" r="5.5" />
      <circle className="icy-ico icy-ico--fill" cx="38" cy="69.5" r="5.5" />
      <circle className="icy-ico icy-ico--fill" cx="6.5" cy="38" r="5.5" />
      <circle className="icy-ico icy-ico--fill" cx="69.5" cy="38" r="5.5" />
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

export default function CycleCard({ chapterNumber, title, stage, href, progress }) {
  const label = `${ui.chapterLabel(chapterNumber)}: ${title}`
  return (
    <Link className="icy-cycleCard" to={href} aria-label={progress ? `${label}. ${progress.label}` : label}>
      <span className="icy-cycleCard__art">
        <CycleRing stage={stage}>{ICONS[stage]}</CycleRing>
      </span>
      <span className="icy-cycleCard__text">
        <span className="icy-cycleCard__number">{ui.chapterLabel(chapterNumber)}</span>
        <span className="icy-cycleCard__title">{title}</span>
      </span>
      {progress ? (
        <span className="icy-cycleCard__progress" aria-hidden="true">
          <span style={{ width: `${progress.pct}%` }} />
        </span>
      ) : null}
    </Link>
  )
}
