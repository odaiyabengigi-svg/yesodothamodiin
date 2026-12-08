import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import ScrollIndicator from '../../../components/ScrollIndicator/ScrollIndicator'
import Icon from '../../../components/Icons/Icons'
import { chapters, COURSE_TITLE } from '../data/course'
import { chapterStatus, markSeen, useProgress } from '../progress/progress'
import { warningRoutes } from '../routes'
import { ui } from '../data/ui'
import '../styles/wrn-chapter-hero.css'

/**
 * מסך הפתיחה של פרק — תבנית אחת לשלושת הפרקים (‎wrn-chapter-hero.css):
 * Grid של שתי עמודות בגובה המסך שמתחת לסרגל העליון — הכותרת מימין (42%)
 * והתמונה משמאל (58%). לכל פרק מועברים רק:
 * n — מספר הלומדה (לשורה "מארז התרעה • לומדה n") · title — שם הלומדה ·
 * image / imageAlt — התמונה והתיאור שלה · focus — ה-object-position שלה.
 * scrollTo — מזהה המקטע הראשון: רמז הגלילה המשותף (ScrollIndicator) בתחתית,
 * באותה פעולת גלילה כמו קודם.
 */
export function ChapterHero({ id, slide, n, title, image, imageAlt, focus, scrollTo }) {
  return (
    <section className={`wrn-chero wrn-chero--${n}`} id={id} data-source-slides={slide} aria-labelledby={`${id}-title`}>
      <div className="wrn-chero__layout">
        <div className="wrn-chero__content">
          <p className="wrn-chero__eyebrow">{ui.heroEyebrow(COURSE_TITLE, n)}</p>
          <h1 className="wrn-chero__title" id={`${id}-title`}>
            {title}
          </h1>
          <span className="wrn-chero__line" aria-hidden="true" />
        </div>
        <div className="wrn-chero__visual">
          <img className="wrn-chero__image" src={image} alt={imageAlt} style={focus ? { objectPosition: focus } : undefined} loading="eager" decoding="async" fetchpriority="high" draggable="false" />
        </div>
      </div>
      <ScrollIndicator targetId={scrollTo} ariaLabel={ui.scrollToContent} className="wrn-chero__scroll" />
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
