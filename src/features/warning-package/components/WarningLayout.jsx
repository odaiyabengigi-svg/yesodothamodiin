import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../../components/Icons/Icons'
import useMediaQuery from '../../../hooks/useMediaQuery'
import { siteRoutes } from '../../../shell/siteRoutes'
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
 * התפריט הוא "תוכן הפרק" קומפקטי: כותרת, ורשימה ממוספרת של נושאי הפרק
 * הפעיל בלבד — עיגול מספר ושם לכל נושא, על קו אנכי אחד, והנושא שבו
 * נמצאים בזמן הגלילה מודגש בטורקיז. בלי שם הלומדה, בלי שורת הפרק, בלי
 * מצבי התקדמות ובלי טקסט משני. בתחתית — קישור חזרה למסך בחירת הלומדה.
 *
 * דסקטופ — עמודה דביקה שאפשר לצמצם לפס צר עם כפתור פתיחה בלבד; אזור
 * התוכן מתרחב אליה, ולכן התפריט אינו מסתיר תוכן. מסך צר — פס דביק עם
 * כפתור, והתפריט נפתח כמגירה שנסגרת בכפתור, ב-Escape ובלחיצה מחוצה לה.
 *
 * topics: [{ id, label }] — נושאי הפרק הפעיל, לפי סדר המקטעים בעמוד.
 */
export default function WarningLayout({ topics, children }) {
  const isDesktop = useMediaQuery(DESKTOP)
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const toggleRef = useRef(null)
  const closeRef = useRef(null)
  const listRef = useRef(null)
  const activeId = useActiveTopic(topics)
  const activeTopic = topics.find((t) => t.id === activeId) ?? topics[0]

  useEffect(() => {
    if (isDesktop) setOpen(false)
  }, [isDesktop])

  /* מגירה פתוחה: Escape סוגר, העמוד שמאחוריה אינו נגלל, המיקוד עובר
     לכפתור הסגירה, Tab נשאר בתוך המגירה, והמיקוד חוזר לכפתור הפתיחה
     כשהיא נסגרת */
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const panel = document.getElementById(panelId)
      const items = panel ? [...panel.querySelectorAll('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null) : []
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (!panel.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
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
  }, [open, panelId])

  /* הנושא הפעיל נגלל אל תוך התפריט — רק כשלתפריט עצמו יש גלילה */
  useEffect(() => {
    const list = listRef.current
    if (!list || list.scrollHeight <= list.clientHeight) return
    const item = list.querySelector('.chapter-toc__item.is-active')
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
              <span className="wrn-nav__toggleKicker">{ui.navTitle}</span>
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
            <h2 className="wrn-nav__title">{ui.navTitle}</h2>
            <button type="button" className="wrn-nav__iconBtn wrn-nav__collapse" aria-expanded="true" aria-controls={panelId} aria-label={ui.navCollapse} title={ui.navCollapse} onClick={() => setCollapsed(true)}>
              <Icon name="chevron" size={18} />
            </button>
            <button type="button" className="wrn-nav__iconBtn wrn-nav__close" ref={closeRef} aria-label={ui.navClose} onClick={() => setOpen(false)}>
              <Icon name="close" size={20} />
            </button>
          </div>

          {/* רק נושאי הפרק הפעיל, לפי סדר המקטעים. הגלילה הפנימית — כאן
              בלבד, כשהרשימה גבוהה מן המסך. */}
          <div className="wrn-nav__body" ref={listRef}>
            <ol className="chapter-toc__list" aria-label={ui.navTopics}>
              {topics.map((t, index) => {
                const on = t.id === activeId
                return (
                  <li key={t.id} className={on ? 'chapter-toc__item is-active' : 'chapter-toc__item'}>
                    <a href={`#${t.id}`} aria-current={on ? 'location' : undefined} onClick={() => setOpen(false)}>
                      <span className="chapter-toc__number ltr-num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="chapter-toc__label">{t.label}</span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </div>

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
