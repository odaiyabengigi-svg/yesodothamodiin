import { Link } from 'react-router-dom'
import useDocumentTitle from '../../../hooks/useDocumentTitle'
import { motifs } from '../../../data/backgrounds'
import CycleDiagram from '../components/CycleDiagram'
import { chapters, COURSE_TITLE } from '../data/course'
import { screens as chapter1 } from '../data/chapter-1.js'
import { screens as chapter2 } from '../data/chapter-2.js'
import { screens as chapter3 } from '../data/chapter-3.js'
import { screens as chapter4 } from '../data/chapter-4.js'
import { useProgress } from '../progress/progress'
import { cycleRoutes } from '../routes'
import { siteRoutes } from '../../../shell/siteRoutes'
import { ui } from '../data/ui'
import heroImage from '../assets/intelligence-cycle-hero.webp'
import '../styles/cycle.css'

/* מספר המסכים בכל פרק, בלי מסך הפתיחה — הבסיס לפס ההתקדמות */
const TOTALS = Object.fromEntries(
  [chapter1, chapter2, chapter3, chapter4].map((list, i) => [i + 1, list.filter((s) => s.kind !== 'hero').length]),
)

/**
 * מסך ארבעת הפרקים של "מעגל המודיעין". בראשו פתיח בגובה המסך — תמונת
 * המעגל ושם הלומדה — ומתחתיו כרטיס לכל פרק: התרשים שבו מדגיש את השלב שבו עוסק הפרק, ופס דק
 * מראה כמה ממסכי הפרק כבר נצפו.
 */
export default function CycleHomePage() {
  useDocumentTitle(`${COURSE_TITLE} — ${chapters.length} פרקים`)
  const progress = useProgress()

  return (
    <main id="main" dir="rtl" className="icy icy-home hasMotif" style={{ '--page-motif': `url("${motifs[2]}")` }}>
      {/* הפתיח: תמונת המעגל לכל רוחב המסך, ומעליה — בצד ימין — שם הלומדה
          כטקסט חי. התמונה נטענת בעדיפות גבוהה; היא קישוט בלבד (alt ריק),
          כי שם הלומדה כתוב בכותרת */}
      <section className="icy-homeHero" aria-labelledby="icy-home-title">
        <img
          className="icy-homeHero__img"
          src={heroImage}
          alt=""
          width="1672"
          height="941"
          loading="eager"
          decoding="async"
          fetchpriority="high"
        />
        <span className="icy-homeHero__shade" aria-hidden="true" />
        <div className="icy-homeHero__inner">
          <div className="icy-homeHero__text">
            <Link className="icy-back icy-homeHero__back" to={siteRoutes.select}>
              {ui.backToSelect}
            </Link>
            <h1 className="icy-homeHero__title" id="icy-home-title">
              {COURSE_TITLE}
            </h1>
            <span className="icy-homeHero__rule" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="icy-chapters" aria-label={`${COURSE_TITLE} — פרקים`}>
        <ul className="icy-chapters__grid">
          {chapters.map((c) => {
            const seen = (progress.seen[c.n] ?? []).length
            const total = TOTALS[c.n]
            const pct = Math.min(100, Math.round((seen / total) * 100))
            return (
              <li key={c.n}>
                <Link className="icy-chapterCard" to={cycleRoutes.chapter(c.n)}>
                  <span className="icy-chapterCard__art" aria-hidden="true">
                    <CycleDiagram tone="dark" labels={false} highlight={c.stage} />
                  </span>
                  <span className="icy-chapterCard__body">
                    <span className="icy-chapterCard__kicker">{ui.chapterLabel(c.n)}</span>
                    <span className="icy-chapterCard__title">{c.title}</span>
                  </span>
                  <span
                    className="icy-chapterCard__progress"
                    role="img"
                    aria-label={ui.progressLabel(Math.min(seen, total), total)}
                  >
                    <span style={{ width: `${pct}%` }} />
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
