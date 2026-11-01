import { Link } from 'react-router-dom'
import { ui } from '../data/ui'

/* כרטיס פרק במסך בחירת הפרקים — תמונת הפרק ממלאת את כל הכרטיס, ומעליה
   גרדיאנט כחול שמתכהה לימין. שם, מעל הגרדיאנט: קו טורקיז קצר, "פרק N"
   ושם הפרק. בפינה השמאלית התחתונה — סמן קטן של מעגל המודיעין, ובו הרבע
   של השלב מודגש בזהב.
   הכרטיס כולו קישור אחד אל הפרק; אין בו חץ או כפתור.

   stage: 'planning' | 'collection' | 'research' | 'dissemination' — הרבע
   המודגש, בסדר המעגל (עם כיוון השעון, מימין־למעלה):
   planning — ימין־למעלה, collection — ימין־למטה,
   research — שמאל־למטה, dissemination — שמאל־למעלה. */

const C = 50 // מרכז הסמן (viewBox 0 0 100 100)
const R = 38 // רדיוס
const GAP = 11 // חצי הרווח בין רבע לרבע, במעלות (כולל הקצוות המעוגלים)

/* זווית ההתחלה של כל רבע (מעלות, 0 = ימין, עם כיוון השעון במסך) */
const QUARTERS = { planning: -90, collection: 0, research: 90, dissemination: 180 }

const point = (deg) => {
  const a = (deg * Math.PI) / 180
  return `${(C + R * Math.cos(a)).toFixed(3)} ${(C + R * Math.sin(a)).toFixed(3)}`
}

/** קשת של רבע אחד — כל הרבעים באותו אורך, עובי ורדיוס */
const arc = (start) => `M${point(start + GAP)} A${R} ${R} 0 0 1 ${point(start + 90 - GAP)}`

/** סמן המעגל: ארבעה רבעים שווים עם רווחים, והרבע של השלב בזהב מט */
export function CycleIndicator({ stage }) {
  return (
    <svg className="icy-cycleIndicator" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {Object.entries(QUARTERS).map(([key, start]) => (
        <path
          key={key}
          className={key === stage ? 'icy-cycleIndicator__seg icy-cycleIndicator__seg--active' : 'icy-cycleIndicator__seg'}
          d={arc(start)}
        />
      ))}
    </svg>
  )
}

/* imagePosition — object-position של התמונה בכרטיס הזה (ברירת המחדל: מרכז),
   כשהנושא החשוב בתמונה נחתך במסגרת הרחבה והנמוכה של הכרטיס */
export default function ChapterCard({ chapterNumber, title, stage, image, imagePosition, href, progressLabel }) {
  const label = `${ui.chapterLabel(chapterNumber)}: ${title}`
  return (
    <Link
      className="icy-chapterCard"
      to={href}
      aria-label={progressLabel ? `${label}. ${progressLabel}` : label}
      style={imagePosition ? { '--card-img-pos': imagePosition } : undefined}
    >
      {/* התמונה ממלאת את כל הכרטיס — קישוט בלבד (alt ריק): מספר הפרק ושמו
          כתובים בטקסט. מעליה שתי שכבות: גרדיאנט כחול מימין (מאחורי הטקסט)
          והחשכה עדינה בתחתית */}
      <span className="icy-chapterCard__media">
        <img className="icy-chapterCard__img" src={image} alt="" width="1536" height="1024" loading="lazy" decoding="async" />
        <span className="icy-chapterCard__shade" aria-hidden="true" />
      </span>
      <span className="icy-chapterCard__overlay" aria-hidden="true" />
      <CycleIndicator stage={stage} />
      <span className="icy-chapterCard__content">
        <span className="icy-chapterCard__accent" aria-hidden="true" />
        <span className="icy-chapterCard__number">{ui.chapterLabel(chapterNumber)}</span>
        <span className="icy-chapterCard__title">{title}</span>
      </span>
    </Link>
  )
}
