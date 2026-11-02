import { useLayoutEffect, useRef } from 'react'
import useDocumentTitle from '../../../hooks/useDocumentTitle'
import { motifs } from '../../../data/backgrounds'
import ChapterCard from '../components/ChapterCard'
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

/* השלב במעגל של כל פרק: קובע את תמונת הכרטיס ואת הרבע המודגש בסמן המעגל */
const CARD_STAGE = { 1: 'planning', 2: 'collection', 3: 'research', 4: 'dissemination' }

/* תמונת הפרק בכל כרטיס, לפי השלב (public/images/intelligence-cycle) */
const IMAGE_DIR = `${import.meta.env.BASE_URL}images/intelligence-cycle/`
const chapterImages = {
  planning: `${IMAGE_DIR}chapter-1-cycle.webp`,
  collection: `${IMAGE_DIR}chapter-2-collection.webp`,
  research: `${IMAGE_DIR}chapter-3-research.webp`,
  dissemination: `${IMAGE_DIR}chapter-4-dissemination.webp`,
}

/* object-position לתמונה שהנושא שלה נחתך במרכז — הלוויין בראש תמונת האיסוף.
   השאר במרכז (ברירת המחדל של הכרטיס) */
const imagePositions = { collection: 'center 22%' }

/* מזהי המסכים בכל פרק, בלי מסך הפתיחה — הבסיס להתקדמות שבתווית הכרטיס.
   נספרים רק מסכים שעדיין בפרק: מסך שנצפה ואחר כך הוסר (כמו שקף 4) אינו נספר */
const SCREEN_IDS = Object.fromEntries(
  [chapter1, chapter2, chapter3, chapter4].map((list, i) => [
    i + 1,
    new Set(list.filter((s) => s.kind !== 'hero').map((s) => s.id)),
  ]),
)

/* הכרטיסים: מערך אחד מן הנתונים הקיימים — המספר, השם והקישור של כל פרק */
const CARDS = chapters.map((c) => ({
  chapterNumber: c.n,
  title: c.title,
  stage: CARD_STAGE[c.n],
  image: chapterImages[CARD_STAGE[c.n]],
  imagePosition: imagePositions[CARD_STAGE[c.n]],
  href: cycleRoutes.chapter(c.n),
}))

const CHOOSE_KICKER = 'ארבעה שלבים. מעגל אחד.'
const CHOOSE_TITLE = COURSE_TITLE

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
 * הלומדה), ומתחתיו מסך נפרד לבחירת פרק — כותרת, מעגל גדול ועדין ברקע,
 * וארבעה כרטיסים אופקיים בגריד 2×2 (ChapterCard), כל אחד עם תמונת הפרק.
 */
export default function CycleHomePage() {
  useDocumentTitle(`${COURSE_TITLE} — ${chapters.length} פרקים`)
  const progress = useProgress()
  const page = useRef(null)
  const chooser = useRef(null)

  /* הגובה האמיתי של ה-Header (sticky, כולל קו הגבול שלו) — נמדד ולא מנוחש,
     ונמסר ל-CSS כ--icy-header-h: ממנו נגזרים גובה מסך הבחירה ונקודת העצירה
     של הגלילה, כך ששום פס מן הפתיח לא נשאר גלוי מתחת ל-Header */
  useLayoutEffect(() => {
    const header = document.querySelector('.hdr')
    if (!header || !page.current) return
    const sync = () => page.current?.style.setProperty('--icy-header-h', `${header.getBoundingClientRect().height}px`)
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  /* חץ הגלילה בפתיח: גלילה חלקה אל מסך הבחירה (מיידית, כשהתנועה מופחתת) */
  const toChooser = (e) => {
    e.preventDefault()
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    chooser.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    chooser.current?.focus({ preventScroll: true })
  }

  return (
    <main ref={page} id="main" dir="rtl" className="icy icy-home hasMotif" style={{ '--page-motif': `url("${motifs[2]}")` }}>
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
          <a className="icy-homeHero__scrollLink" href="#chapters-screen" aria-label="גלילה לאזור הפרקים" onClick={toChooser}>
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="M6 6.5l6 6 6-6" />
              <path d="M6 12.5l6 6 6-6" />
            </svg>
          </a>
        </div>
      </section>

      {/* מסך בחירת הפרק — נפרד מן הפתיח, בגובה החלון */}
      <section className="icy-chapters" id="chapters-screen" ref={chooser} tabIndex={-1} aria-labelledby="icy-choose-title">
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
        <ul className="icy-chapters__grid">
          {CARDS.map((card) => {
            const ids = SCREEN_IDS[card.chapterNumber]
            const seen = (progress.seen[card.chapterNumber] ?? []).filter((id) => ids.has(id)).length
            return (
              <li key={card.chapterNumber}>
                <ChapterCard {...card} progressLabel={ui.progressLabel(seen, ids.size)} />
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
