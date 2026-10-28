import useDocumentTitle from '../../../hooks/useDocumentTitle'
import { motifs } from '../../../data/backgrounds'
import CycleCard from '../components/CycleCard'
import { chapters, COURSE_TITLE } from '../data/course'
import { screens as chapter1 } from '../data/chapter-1.js'
import { screens as chapter2 } from '../data/chapter-2.js'
import { screens as chapter3 } from '../data/chapter-3.js'
import { screens as chapter4 } from '../data/chapter-4.js'
import { useProgress } from '../progress/progress'
import { cycleRoutes } from '../routes'
import { ui } from '../data/ui'
import heroImage from '../assets/intelligence-cycle-hero.webp'
import '../styles/cycle.css'

/* הרבע המודגש בטבעת של כל כרטיס — השלב במעגל שבו עוסק הפרק */
const CARD_STAGE = { 1: 'planning', 2: 'collection', 3: 'research', 4: 'dissemination' }

/* מספר המסכים בכל פרק, בלי מסך הפתיחה — הבסיס לפס ההתקדמות */
const TOTALS = Object.fromEntries(
  [chapter1, chapter2, chapter3, chapter4].map((list, i) => [i + 1, list.filter((s) => s.kind !== 'hero').length]),
)

/**
 * מסך ארבעת הפרקים של "מעגל המודיעין". בראשו פתיח בגובה המסך — תמונת
 * המעגל ושם הלומדה — ומתחתיו כרטיס לכל פרק (CycleCard): טבעת המעגל שבה
 * מודגש בזהב הרבע של הפרק, ופס דק שמראה כמה ממסכי הפרק כבר נצפו.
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
            <h1 className="icy-homeHero__title" id="icy-home-title">
              {COURSE_TITLE}
            </h1>
            <span className="icy-homeHero__rule" aria-hidden="true" />
          </div>
        </div>
        {/* חץ הגלילה: שני חיצים כלפי מטה, במרכז התחתון. עוגן רגיל — הגלילה
            החלקה והקיזוז מתחת ל-Header באים מ-scroll-behavior ומ-scroll-padding
            הגלובליים (globals.css), וגם הביטול כשהתנועה מופחתת */}
        <div className="icy-homeHero__scroll">
          <a className="icy-homeHero__scrollLink" href="#chapters-section" aria-label="גלילה לאזור הפרקים">
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M6 6.5l6 6 6-6" />
              <path d="M6 12.5l6 6 6-6" />
            </svg>
          </a>
        </div>
      </section>

      <section className="icy-chapters" id="chapters-section" aria-label={`${COURSE_TITLE} — פרקים`}>
        <ul className="icy-chapters__grid">
          {chapters.map((c) => {
            const seen = (progress.seen[c.n] ?? []).length
            const total = TOTALS[c.n]
            const pct = Math.min(100, Math.round((seen / total) * 100))
            return (
              <li key={c.n}>
                <CycleCard
                  chapterNumber={c.n}
                  title={c.title}
                  stage={CARD_STAGE[c.n]}
                  href={cycleRoutes.chapter(c.n)}
                  progress={{ pct, label: ui.progressLabel(Math.min(seen, total), total) }}
                />
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
