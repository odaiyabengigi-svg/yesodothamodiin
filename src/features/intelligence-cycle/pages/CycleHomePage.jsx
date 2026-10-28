import { useRef } from 'react'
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

/* מספר המסכים בכל פרק, בלי מסך הפתיחה — הבסיס להתקדמות שבתווית הכרטיס */
const TOTALS = Object.fromEntries(
  [chapter1, chapter2, chapter3, chapter4].map((list, i) => [i + 1, list.filter((s) => s.kind !== 'hero').length]),
)

/* הכרטיסים: מערך אחד מן הנתונים הקיימים — המספר, השם והקישור של כל פרק */
const CARDS = chapters.map((c) => ({
  chapterNumber: c.n,
  displayNumber: String(c.n).padStart(2, '0'),
  title: c.title,
  stage: CARD_STAGE[c.n],
  href: cycleRoutes.chapter(c.n),
}))

const CHOOSE_KICKER = COURSE_TITLE
const CHOOSE_TITLE = 'ארבעה שלבים. מעגל אחד.'

/* המעגל הגדול שברקע מסך הבחירה: ארבעה רבעים דקים — קישוט בלבד */
const BG_ARC = (start) => {
  const p = (d) => {
    const a = (d * Math.PI) / 180
    return `${(500 + 470 * Math.cos(a)).toFixed(1)} ${(500 + 470 * Math.sin(a)).toFixed(1)}`
  }
  return `M${p(start + 4)} A470 470 0 0 1 ${p(start + 86)}`
}

/**
 * עמוד "מעגל המודיעין" — שני מסכים בגובה החלון: הפתיח (תמונת המעגל ושם
 * הלומדה), ומתחתיו מסך נפרד לבחירת פרק — כותרת, מעגל גדול ועדין ברקע, קו
 * זהב שמחבר את השלבים, וכרטיס לכל פרק (CycleCard).
 */
export default function CycleHomePage() {
  useDocumentTitle(`${COURSE_TITLE} — ${chapters.length} פרקים`)
  const progress = useProgress()
  const chooser = useRef(null)

  /* חץ הגלילה בפתיח: גלילה חלקה אל מסך הבחירה (מיידית, כשהתנועה מופחתת) */
  const toChooser = (e) => {
    e.preventDefault()
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    chooser.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    chooser.current?.focus({ preventScroll: true })
  }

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
        {/* חץ הגלילה: שני חיצים כלפי מטה, במרכז התחתון — מוביל למסך הבחירה */}
        <div className="icy-homeHero__scroll">
          <a className="icy-homeHero__scrollLink" href="#chapters-section" aria-label="גלילה לאזור הפרקים" onClick={toChooser}>
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M6 6.5l6 6 6-6" />
              <path d="M6 12.5l6 6 6-6" />
            </svg>
          </a>
        </div>
      </section>

      {/* מסך בחירת הפרק — נפרד מן הפתיח, בגובה החלון */}
      <section className="icy-chapters" id="chapters-section" ref={chooser} tabIndex={-1} aria-labelledby="icy-choose-title">
        <svg className="icy-chapters__ring" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
          {[-90, 0, 90, 180].map((s, i) => (
            <path key={s} d={BG_ARC(s)} className={i === 0 ? 'is-gold' : undefined} />
          ))}
        </svg>
        <header className="icy-chapters__head">
          <p className="icy-chapters__kicker">{CHOOSE_KICKER}</p>
          <h2 className="icy-chapters__title" id="icy-choose-title">
            {CHOOSE_TITLE}
          </h2>
        </header>
        <div className="icy-chapters__stage">
          {/* קו הזהב שמחבר בין ארבעת השלבים — מאחורי הכרטיסים */}
          <svg className="icy-chapters__line" viewBox="0 0 1500 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M0 96C120 70 210 128 330 112S520 64 640 94 860 132 980 104 1200 70 1320 98 1440 120 1500 108" />
          </svg>
          <ul className="icy-chapters__grid">
            {CARDS.map((card) => {
              const seen = (progress.seen[card.chapterNumber] ?? []).length
              const total = TOTALS[card.chapterNumber]
              return (
                <li key={card.chapterNumber}>
                  <CycleCard {...card} progressLabel={ui.progressLabel(Math.min(seen, total), total)} />
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </main>
  )
}
