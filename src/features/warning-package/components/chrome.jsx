import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import ScrollIndicator from '../../../components/ScrollIndicator/ScrollIndicator'
import Icon from '../../../components/Icons/Icons'
import { chapters, COURSE_TITLE } from '../data/course'
import { chapterStatus, markSeen, useProgress } from '../progress/progress'
import { warningRoutes } from '../routes'
import { ui } from '../data/ui'

/**
 * מסך הפתיחה של פרק — בגובה המסך. הטקסט הוא שקף הכותרת של הלומדה:
 * השורה הקטנה (kicker) והכותרת. התמונה קישוט בלבד (alt ריק).
 * scrollTo — מזהה המקטע הראשון: רמז הגלילה המשותף (ScrollIndicator) בתחתית.
 */
export function ChapterHero({ id, slide, kicker, title, image, scrollTo }) {
  return (
    <section className="wrn-hero" id={id} data-source-slides={slide} aria-labelledby={`${id}-title`}>
      <img className="wrn-hero__bg" src={image} alt="" width="1920" height="1072" loading="eager" decoding="async" fetchpriority="high" />
      <span className="wrn-hero__shade" aria-hidden="true" />
      <div className="wrn-hero__inner">
        <div className="wrn-hero__text">
          {kicker ? <p className="wrn-hero__kicker">{kicker}</p> : null}
          <h1 className="wrn-hero__title" id={`${id}-title`}>
            {title}
          </h1>
          <span className="wrn-hero__rule" aria-hidden="true" />
        </div>
      </div>
      <ScrollIndicator targetId={scrollTo} ariaLabel={ui.scrollToContent} />
    </section>
  )
}

/**
 * סוף הפרק — מעבר לפרק הבא, או חזרה למסך הפרקים אחרי הפרק האחרון.
 * ההגעה לכאן נרשמת ('end'); הפרק מסומן "הושלם" רק כשגם כל התרגולים
 * הנדרשים הושלמו — ואם נותרו, הם מפורטים כאן כקישורים.
 * exercises: [{ id, label, to }] — התרגולים הנדרשים בפרק והמקטע של כל אחד.
 */
export function ChapterEnd({ chapter, exercises }) {
  const ref = useRef(null)
  const progress = useProgress()
  const next = chapters.find((c) => c.n === chapter.n + 1)
  const pending = exercises.filter((e) => !progress.done[e.id])
  const done = chapterStatus(progress, chapter) === 'done'

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) markSeen(chapter.n, 'end')
      },
      { threshold: 0.5 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [chapter.n])

  return (
    <section className="wrn-end" ref={ref} aria-labelledby="wrn-end-title">
      <div className="wrn-end__card">
        <span className="wrn-end__icon" aria-hidden="true">
          <Icon name={next ? 'bookOpen' : 'check'} size={24} />
        </span>
        <p className="wrn-end__kicker">{next ? ui.nextChapter : ui.courseEnd}</p>
        <h2 className="wrn-end__title" id="wrn-end-title">
          {next ? next.title : COURSE_TITLE}
        </h2>
        <span className="gold-rule gold-rule--sm gold-rule--center" aria-hidden="true" />

        <div className="wrn-end__state" aria-live="polite">
          {done ? (
            <p className="wrn-end__done">
              <Icon name="check" size={18} />
              {ui.chapterDone}
            </p>
          ) : pending.length ? (
            <>
              <p className="wrn-end__pendingTitle">{ui.pendingTitle}</p>
              <ul className="wrn-end__pending">
                {pending.map((e) => (
                  <li key={e.id}>
                    <a href={`#${e.to}`}>{e.label}</a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>

        <div className="wrn-end__actions">
          {next ? (
            <Link className="btn" to={warningRoutes.chapter(next.slug)}>
              {ui.toChapter(next.n)}
            </Link>
          ) : null}
          <Link className={next ? 'btn btn--ghost' : 'btn'} to={warningRoutes.home}>
            {ui.toCourse}
          </Link>
        </div>
      </div>
    </section>
  )
}
