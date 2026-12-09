import { Fragment, useLayoutEffect, useRef } from 'react'
import { rich } from '../../components/parts'

/* אבני הבניין של פרק 1 ("מבוא להתרעה") בלבד. הפרקים 2 ו-3 ממשיכים
   להשתמש ברכיבים המשותפים (components/parts) כפי שהם; כאן רק המבנה
   והעיצוב של פרק 1. כל הטקסט מגיע מ-data/chapter-1.js, מילה במילה. */

/* כניסת מקטע: Fade קצר (ועלייה של 4px) בפעם הראשונה שהמקטע נכנס לחלון.
   מקטע שכבר בחלון בזמן הטעינה, או שמעליו, אינו מוסתר כלל; בלי
   IntersectionObserver או עם "תנועה מופחתת" — אין הסתרה ואין אנימציה.
   threshold — אם ניתן, הכניסה מופעלת כשחלק כזה מן המקטע בחלון (למשל 0.18),
   במקום ברגע שקצהו העליון עובר את 92% מגובה החלון. */
function useReveal(threshold) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return undefined

    el.classList.add('is-pending')
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        el.classList.remove('is-pending')
        io.disconnect()
      },
      threshold ? { threshold } : { rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      el.classList.remove('is-pending')
    }
  }, [threshold])

  return ref
}

/**
 * מקטע למידה של פרק 1 — יחידת גלילה אחת, ברוחב מלא של אזור התוכן.
 * tone — הרקע של הרצועה: 'cream' (שמנת, מעל רקע העמוד) · 'paper' (שמנת
 *        בהירה ואטומה) · 'navy' (כחול מלא, טקסט בהיר).
 * title — כותרת השקף (h2). המקטע נושא את מספרי השקפים (data-source-slides)
 * ומסומן למעקב ההתקדמות (data-section), כמו המקטעים של הפרקים האחרים.
 * titleInside — הכותרת אינה מוצגת כאן; הרכיב הפנימי מציג אותה בעצמו
 * (עם המזהה ‎`${id}-title`), למשל בתוך עמודת הטקסט של המבוא.
 * label — שם נגיש למקטע שאין לו כותרת גלויה משלו (aria-label).
 * after — תוכן שיושב במקטע עצמו, מחוץ ליחידת התוכן (למשל חיווי גלילה).
 * revealAt — חלק המקטע (0–1) שצריך להיכנס לחלון כדי להפעיל את הכניסה.
 */
export function Sec({ id, slides, title, label, tone = 'cream', className = '', titleInside = false, after = null, revealAt, children }) {
  const ref = useReveal(revealAt)
  return (
    <section
      id={id}
      ref={ref}
      className={`wrn-sec c1-sec c1-sec--${tone}${className ? ` ${className}` : ''}`}
      data-section={id}
      data-source-slides={[].concat(slides).join(',')}
      aria-labelledby={label ? undefined : `${id}-title`}
      aria-label={label}
    >
      <div className="c1-sec__in">
        {title && !titleInside ? (
          <h2 className="c1-title" id={`${id}-title`}>
            {title}
          </h2>
        ) : null}
        {children}
      </div>
      {after}
    </section>
  )
}

/** פסקאות רצופות, כל אחת כפי שהיא במצגת. render — עיבוד תצוגה של הטקסט (ברירת מחדל: **הדגשה**) */
export function Paras({ paras, className = '', render = rich }) {
  return (
    <div className={`c1-prose${className ? ` ${className}` : ''}`}>
      {paras.map((p, i) => (
        <p key={i}>{render(p)}</p>
      ))}
    </div>
  )
}

/* המשפט הראשון של פסקה, והמשכה — לפי סימן סוף המשפט הראשון. הטקסט אינו
   משתנה: שני החלקים יחד הם הפסקה בדיוק כפי שהיא. */
export function splitFirstSentence(text) {
  const at = text.search(/[.!?](\s|$)/)
  if (at < 0) return [text, '']
  return [text.slice(0, at + 1), text.slice(at + 1)]
}

/* ביטויים שבמירכאות במקור ("הגורם הבולם") מודגשים בזהב — כלל תצוגה בלבד,
   בלי רשימת מילים: מה שמודגש הוא מה שהמצגת עצמה שמה במירכאות. */
export function goldQuotes(text) {
  return text.split(/("[^"]+")/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="c1-gold">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}
