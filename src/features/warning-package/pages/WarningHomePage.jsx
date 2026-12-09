import { useRef } from 'react'
import { Link } from 'react-router-dom'
import ScrollIndicator from '../../../components/ScrollIndicator/ScrollIndicator'
import useDocumentTitle from '../../../hooks/useDocumentTitle'
import { motifs } from '../../../data/backgrounds'
import { chapters, COURSE_TITLE } from '../data/course'
import { chapterStatus, useProgress } from '../progress/progress'
import { warningRoutes } from '../routes'
import { ui } from '../data/ui'
import heroImage from '../assets/warning-hero-map.webp'
import chapter1 from '../assets/chapter-1.webp'
/* כרטיס פרק 2 — אותה תמונה של מסך הפתיחה של הפרק (WarningChapterPage):
   שלושת רכיבי הזכוכית ונורת ההתרעה, בלי שינוי בקובץ */
import chapter2 from '../assets/chapter-2-warning-foundations.webp'
import chapter3 from '../assets/chapter-3.webp'
import '../styles/warning.css'
import '../styles/wrn-card-c2.css'

const IMAGES = {
  1: { src: chapter1, width: 1920, height: 1072 },
  2: { src: chapter2, width: 1120, height: 801 },
  3: { src: chapter3, width: 1920, height: 1072 },
}

/**
 * עמוד הכניסה ל"מארז התרעה": פתיח בגובה המסך (תמונה, שם הלומדה ורמז
 * הגלילה המשותף לכל הלומדות — ScrollIndicator), ומתחתיו שלושת כרטיסי הפרקים. בכל כרטיס: מספר הפרק (פעם אחת),
 * שמו, תמונה ייעודית ומצב ההתקדמות; הכרטיס כולו קישור אחד אל הפרק.
 * אין כאן טקסט שאינו במצגת — רק שם הלומדה ושמות הפרקים.
 */
export default function WarningHomePage() {
  useDocumentTitle(`${COURSE_TITLE} — ${ui.chaptersCount}`)
  const progress = useProgress()
  const chooser = useRef(null)

  return (
    <main id="main" dir="rtl" className="wrn wrn-home hasMotif" style={{ '--page-motif': `url("${motifs[1]}")` }}>
      <section className="wrn-hero wrn-hero--home" aria-labelledby="wrn-home-title">
        <img className="wrn-hero__bg" src={heroImage} alt="" width="1744" height="902" loading="eager" decoding="async" fetchpriority="high" />
        <span className="wrn-hero__shade" aria-hidden="true" />
        <div className="wrn-hero__inner">
          <div className="wrn-hero__text">
            <h1 className="wrn-hero__title" id="wrn-home-title">
              {COURSE_TITLE}
            </h1>
            <span className="wrn-hero__rule" aria-hidden="true" />
          </div>
        </div>
        <ScrollIndicator targetId="wrn-chapters" ariaLabel="גלילה לתוכן הלומדה" />
      </section>

      <section className="wrn-chapters" id="wrn-chapters" ref={chooser} tabIndex={-1} aria-labelledby="wrn-chapters-title">
        <header className="wrn-chapters__head">
          <h2 className="wrn-chapters__title" id="wrn-chapters-title">
            {COURSE_TITLE}
          </h2>
        </header>
        <ul className="wrn-chapters__grid">
          {chapters.map((c) => {
            const status = chapterStatus(progress, c)
            return (
              <li key={c.id}>
                <Link className={`wrn-card wrn-card--c${c.n} is-${status}`} to={warningRoutes.chapter(c.slug)}>
                  <span className="wrn-card__media" aria-hidden="true">
                    <img src={IMAGES[c.n].src} alt="" width={IMAGES[c.n].width} height={IMAGES[c.n].height} loading="lazy" decoding="async" />
                  </span>
                  <span className="wrn-card__shade" aria-hidden="true" />
                  <span className="wrn-card__body">
                    <span className="wrn-card__number">{ui.chapterLabel(c.n)}</span>
                    <span className="wrn-card__title">{c.title}</span>
                    <span className="wrn-card__status">
                      <span className="wrn-card__statusMark" aria-hidden="true" />
                      {ui.status[status]}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
