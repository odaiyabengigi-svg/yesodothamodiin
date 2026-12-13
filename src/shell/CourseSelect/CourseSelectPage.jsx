import { Link } from 'react-router-dom'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { siteRoutes } from '../siteRoutes'
import { IntroReplayButton } from '../SiteIntro/SiteIntro'
import mapArt from './assets/landing-map.svg'
import foundationsArt from './assets/folder-foundations.webp'
import cycleArt from './assets/folder-cycle.webp'
import warningArt from './assets/folder-warning.webp'
import aerialPhoto from '../../assets/images/level-operational.webp'
import './CourseSelect.css'

/* מסך בחירת הלומדה — הכניסה לאתר: "שולחן מחקר מודיעיני" בהיר.

   הרקע: מפה טופוגרפית בהירה (assets/landing-map.svg — נוצרה ב-
   tools/landing-map/build.mjs), מרקם נייר, אור חלון רך בשתי פינות, ובשוליים
   בלבד — קצה של תצלום אוויר, עט וסרגל. מעל: הכותרת מימין, לוח סריקה
   אקרילי משמאל, ובתחתית שלוש תיקיות זהות — כל תיקייה קישור אחד.

   הכול HTML/CSS/SVG. תמונה אחת בכל תיקייה; צורת התיקייה (גב עם לשונית,
   דפים מאחור, כיסוי קדמי עם מדרגה) היא שני נתיבי SVG בקנה מידה של 490×320,
   כך שכל התיקיות — ובכל רוחב מסך — זהות בדיוק. */
const COURSES = [
  { id: 'foundations', title: 'יסודות המודיעין', count: '3 פרקים', to: siteRoutes.foundations, art: foundationsArt },
  { id: 'cycle', title: 'מעגל המודיעין', count: '4 פרקים', to: siteRoutes.cycle, art: cycleArt },
  { id: 'warning', title: 'מארז התרעה', count: '3 פרקים', to: siteRoutes.warning, art: warningArt },
]

/* גב התיקייה: לשונית בצד שמאל, ומימין לה הגב נמוך מעט — שם מציצים הדפים */
const BACK = 'M4 18Q4 6 16 6H214Q224 6 230 12L238 18Q242 22 250 22H470Q482 22 482 34V302Q482 314 470 314H16Q4 314 4 302Z'
/* הכיסוי הקדמי: גבוה יותר בצד ימין (שם מתחיל הטקסט), נמוך משמאל */
const FRONT = 'M10 198Q10 186 22 186H246Q254 186 258 180L262 176Q266 172 274 172H474Q486 172 486 184V306Q486 318 474 318H22Q10 318 10 306Z'

function FolderShape({ d, className }) {
  return (
    <svg className={className} viewBox="0 0 490 320" preserveAspectRatio="none" focusable="false">
      <path className="lnd-folder__fill" d={d} />
      <path className="lnd-folder__grain" d={d} />
      <path className="lnd-folder__edge" d={d} />
    </svg>
  )
}

function Folder({ course }) {
  return (
    <Link className="lnd-folder" to={course.to}>
      <span className="lnd-folder__art" aria-hidden="true">
        <span className="lnd-folder__sheets">
          <span />
          <span />
          <span />
        </span>
        <FolderShape className="lnd-folder__back" d={BACK} />
        <span className="lnd-folder__tab" />
        <img className="lnd-folder__img" src={course.art} alt="" width="426" height="155" decoding="async" />
        <FolderShape className="lnd-folder__front" d={FRONT} />
      </span>
      <span className="lnd-folder__body">
        <span className="lnd-folder__name">{course.title}</span>
        <span className="lnd-folder__count">{course.count}</span>
      </span>
      <svg className="lnd-folder__arrow" viewBox="0 0 32 16" aria-hidden="true" focusable="false">
        <path d="M31 8H2M8.5 1.5 2 8l6.5 6.5" />
      </svg>
    </Link>
  )
}

/* לוח סריקה אקרילי: זכוכית שקופה, ארבעה מחברי מתכת, ובתוכו קווי גובה,
   שלוש טבעות, סקטור סריקה ונקודה במרכז. בלי טקסט ובלי סמלים. */
function ScanPlate() {
  return (
    <div className="lnd-scan" aria-hidden="true">
      <div className="lnd-scan__plate">
        <svg className="lnd-scan__art" viewBox="0 0 320 210" focusable="false">
          <g className="lnd-scan__topo">
            <path d="M-6 58C40 40 78 66 118 52S196 20 236 34s70 6 92-6" />
            <path d="M-6 92c34-8 58 10 96 2s62-30 104-18 66 22 132 4" />
            <path d="M-6 150c42-14 74 6 112-6s54-28 98-16 70 30 122 12" />
            <path d="M-6 184c40-6 70-22 108-14s78 20 120 8 62-16 104-10" />
            <path d="M206 92c18-10 40-4 46 10s-10 28-30 26-34-26-16-36z" />
          </g>
          <path className="lnd-scan__axis" d="M76 105H244M160 26V184" />
          <circle className="lnd-scan__ring" cx="160" cy="105" r="28" />
          <circle className="lnd-scan__ring" cx="160" cy="105" r="50" />
          <circle className="lnd-scan__ring" cx="160" cy="105" r="72" />
          <defs>
            <linearGradient id="lnd-sector" x1="160" y1="105" x2="214" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#2d9295" stopOpacity="0.62" />
              <stop offset="1" stopColor="#2d9295" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path className="lnd-scan__sector" d="M160 105 195.7 37.9A76 76 0 0 1 225.8 67Z" />
          <circle className="lnd-scan__dot" cx="160" cy="105" r="3.5" />
        </svg>
      </div>
      <span className="lnd-scan__bolt lnd-scan__bolt--tl" />
      <span className="lnd-scan__bolt lnd-scan__bolt--tr" />
      <span className="lnd-scan__bolt lnd-scan__bolt--bl" />
      <span className="lnd-scan__bolt lnd-scan__bolt--br" />
    </div>
  )
}

export default function CourseSelectPage() {
  useDocumentTitle('יסודות המודיעין — בחירת לומדה')

  return (
    <main id="main" className="lnd">
      {/* שכבות הרקע — כולן דקורטיביות */}
      <div className="lnd__bg" aria-hidden="true">
        <img className="lnd__map" src={mapArt} alt="" decoding="async" />
        <span className="lnd__light lnd__light--tl" />
        <span className="lnd__light lnd__light--br" />
        <img className="lnd__photo" src={aerialPhoto} alt="" decoding="async" />
        <svg className="lnd__pen" viewBox="0 0 300 26" focusable="false">
          <defs>
            <linearGradient id="lnd-metal" x1="0" y1="6" x2="0" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#aeb5b9" />
              <stop offset="0.3" stopColor="#f4f6f7" />
              <stop offset="0.55" stopColor="#cdd2d5" />
              <stop offset="1" stopColor="#959ea3" />
            </linearGradient>
          </defs>
          <path className="lnd__penBody" d="M16 6h250v14H16a7 7 0 0 1 0-14z" />
          <path className="lnd__penTip" d="M266 6l30 7-30 7z" />
          <path className="lnd__penRing" d="M226 6h10v14h-10z" />
        </svg>
        <svg className="lnd__ruler" viewBox="0 0 340 60" focusable="false">
          <rect className="lnd__rulerBody" x="0.5" y="0.5" width="339" height="59" rx="3" />
          <path
            className="lnd__rulerTicks"
            d={Array.from({ length: 41 }, (_, i) => `M${10 + i * 8} 1v${i % 5 === 0 ? 16 : 9}`).join('')}
          />
        </svg>
      </div>

      {/* הגדרות משותפות לתיקיות: מרקם הנייר */}
      <svg className="lnd__defs" aria-hidden="true" focusable="false">
        <filter id="lnd-paper" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.37  0 0 0 0 0.29  0 0 0 0.16 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </svg>

      <div className="lnd__inner">
        <header className="lnd__head">
          <h1 className="lnd__title">בחירת לומדה</h1>
          <span className="lnd__rule" aria-hidden="true" />
          {/* הפעלה חוזרת של פתיח האתר */}
          <IntroReplayButton className="lnd__replay" />
        </header>

        <ScanPlate />

        <ul className="lnd-folders">
          {COURSES.map((course) => (
            <li className="lnd-folders__item" key={course.id}>
              <Folder course={course} />
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
