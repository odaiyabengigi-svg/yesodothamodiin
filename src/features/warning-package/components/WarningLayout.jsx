import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../../components/Icons/Icons'
import useMediaQuery from '../../../hooks/useMediaQuery'
import { siteRoutes } from '../../../shell/siteRoutes'
import { chapters, COURSE_TITLE } from '../data/course'
import { chapterStatus, useProgress } from '../progress/progress'
import { warningRoutes } from '../routes'
import { ui } from '../data/ui'

/* מעל הרוחב הזה התפריט הוא עמודה דביקה בצד ימין; מתחתיו — מגירה */
const DESKTOP = '(min-width: 1080px)'
/* הקו שקובע איזה נושא "נוכחי": שליש מגובה החלון */
const ACTIVE_LINE = 0.32

/* איתור הנושא הנוכחי בזמן גלילה: האחרון שראשו עבר את הקו */
function useActiveTopic(topics) {
  const [activeId, setActiveId] = useState(topics[0]?.id)

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * ACTIVE_LINE
      let current = topics[0]?.id
      for (const t of topics) {
        const el = document.getElementById(t.id)
        if (el && el.getBoundingClientRect().top <= line) current = t.id
      }
      const doc = document.documentElement
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) current = topics[topics.length - 1]?.id ?? current
      setActiveId(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [topics])

  return activeId
}

/**
 * שלד עמוד הפרק של "מארז התרעה": תפריט צד ימני מתקפל ואזור התוכן.
 *
 * התפריט: שם הלומדה (קישור לעמוד הפרקים), הפרק הפעיל בלבד עם מצב
 * ההתקדמות שלו, נושאיו עם סימון הנושא שבו נמצאים בזמן הגלילה, וקישור
 * חזרה למסך בחירת הלומדה. הפרקים האחרים אינם מוצגים בתפריט.
 *
 * דסקטופ — עמודה דביקה שאפשר לצמצם לפס צר עם כפתור פתיחה בלבד; אזור
 * התוכן מתרחב אליה, ולכן התפריט אינו מסתיר תוכן. מסך צר — פס דביק עם
 * כפתור, והתפריט נפתח כמגירה שנסגרת בכפתור, ב-Escape ובלחיצה מחוצה לה.
 *
 * topics: [{ id, label }] — נושאי הפרק הפעיל, לפי סדר המקטעים בעמוד.
 */
export default function WarningLayout({ chapter, topics, children }) {
  const isDesktop = useMediaQuery(DESKTOP)
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const toggleRef = useRef(null)
  const closeRef = useRef(null)
  const listRef = useRef(null)
  const progress = useProgress()
  const activeId = useActiveTopic(topics)
  const activeTopic = topics.find((t) => t.id === activeId) ?? topics[0]

  useEffect(() => {
    if (isDesktop) setOpen(false)
  }, [isDesktop])

  /* מגירה פתוחה: Escape סוגר, העמוד שמאחוריה אינו נגלל, והמיקוד עובר
     לכפתור הסגירה וחוזר לכפתור הפתיחה כשהיא נסגרת */
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const prev = document.body.style.overflow
    const toggle = toggleRef.current
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      toggle?.focus()
    }
  }, [open])

  /* הנושא הפעיל נגלל אל תוך התפריט — רק כשלתפריט עצמו יש גלילה */
  useEffect(() => {
    const list = listRef.current
    if (!list || list.scrollHeight <= list.clientHeight) return
    const item = list.querySelector('[aria-current="location"]')
    if (!item) return
    const box = list.getBoundingClientRect()
    const r = item.getBoundingClientRect()
    if (r.top < box.top) list.scrollTop -= box.top - r.top + 12
    else if (r.bottom > box.bottom) list.scrollTop += r.bottom - box.bottom + 12
  }, [activeId])

  const hidden = isDesktop && collapsed

  return (
    <div className={`wrn-layout${collapsed ? ' is-collapsed' : ''}`}>
      <nav className="wrn-nav" aria-label={ui.navLabel}>
        {/* מסך צר: פס דביק מתחת ל-Header */}
        <div className="wrn-nav__bar">
          <button type="button" className="wrn-nav__toggle" ref={toggleRef} aria-expanded={open} aria-controls={panelId} aria-label={ui.navOpen} onClick={() => setOpen(true)}>
            <Icon name="menu" size={20} className="wrn-nav__toggleIcon" />
            <span className="wrn-nav__toggleText" aria-hidden="true">
              <span className="wrn-nav__toggleKicker">{`${ui.chapterLabel(chapter.n)} · ${chapter.title}`}</span>
              <span className="wrn-nav__toggleCurrent">{activeTopic?.label}</span>
            </span>
          </button>
        </div>

        <div className={`wrn-nav__scrim${open ? ' is-open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

        {/* דסקטופ מצומצם: רק כפתור פתיחה ברור */}
        {hidden ? (
          <button type="button" className="wrn-nav__expand" aria-expanded="false" aria-controls={panelId} aria-label={ui.navExpand} title={ui.navExpand} onClick={() => setCollapsed(false)}>
            <Icon name="menu" size={20} />
          </button>
        ) : null}

        <div className={`wrn-nav__panel${open ? ' is-open' : ''}`} id={panelId} hidden={hidden}>
          <div className="wrn-nav__head">
            <Link className="wrn-nav__course" to={warningRoutes.home} onClick={() => setOpen(false)}>
              {COURSE_TITLE}
            </Link>
            <button type="button" className="wrn-nav__iconBtn wrn-nav__collapse" aria-expanded="true" aria-controls={panelId} aria-label={ui.navCollapse} title={ui.navCollapse} onClick={() => setCollapsed(true)}>
              <Icon name="chevron" size={18} />
            </button>
            <button type="button" className="wrn-nav__iconBtn wrn-nav__close" ref={closeRef} aria-label={ui.navClose} onClick={() => setOpen(false)}>
              <Icon name="close" size={20} />
            </button>
          </div>

          <ol className="wrn-nav__chapters" ref={listRef}>
            {/* רק הפרק הפעיל: שאר הפרקים אינם מוצגים בתפריט, והמעבר אליהם
                נעשה ממסך הפרקים של הלומדה (הקישור שבראש התפריט) */}
            {chapters.filter((c) => c.n === chapter.n).map((c) => {
              const current = c.n === chapter.n
              const status = chapterStatus(progress, c)
              return (
                <li key={c.id} className={`wrn-nav__chapter${current ? ' is-current' : ''} is-${status}`}>
                  <Link className="wrn-nav__chapterLink" to={warningRoutes.chapter(c.slug)} aria-current={current ? 'page' : undefined} onClick={() => setOpen(false)}>
                    <span className="wrn-nav__num" aria-hidden="true">
                      {status === 'done' ? <Icon name="check" size={16} /> : c.n}
                    </span>
                    <span className="wrn-nav__chapterText">
                      <span className="wrn-nav__chapterTitle">{c.title}</span>
                      <span className="wrn-nav__status">{ui.status[status]}</span>
                    </span>
                  </Link>
                  {current ? (
                    <ol className="wrn-nav__topics" aria-label={ui.navTopics}>
                      {topics.map((t) => {
                        const on = t.id === activeId
                        return (
                          <li key={t.id}>
                            <a className={`wrn-nav__topic${on ? ' is-active' : ''}`} href={`#${t.id}`} aria-current={on ? 'location' : undefined} onClick={() => setOpen(false)}>
                              <span className="wrn-nav__dot" aria-hidden="true" />
                              <span>{t.label}</span>
                            </a>
                          </li>
                        )
                      })}
                    </ol>
                  ) : null}
                </li>
              )
            })}
          </ol>

          <Link className="wrn-nav__back" to={siteRoutes.select} onClick={() => setOpen(false)}>
            <Icon name="grid" size={18} />
            {ui.backToSelect}
          </Link>
        </div>
      </nav>

      <div className="wrn-layout__main">{children}</div>
    </div>
  )
}
