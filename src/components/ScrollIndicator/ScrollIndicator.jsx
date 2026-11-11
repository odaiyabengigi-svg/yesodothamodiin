import { useEffect, useRef } from 'react'

import './ScrollIndicator.css'

/* אורך הגלילה. ארוך מברירת המחדל של הדפדפן בכוונה: מסך הפתיחה גבוה,
   וגלילה מהירה מדי נקראת כקפיצה במקום כמעבר. */
const SCROLL_MS = 900

/* ease-in-out — יציאה רכה מהמנוחה, האטה רכה ביעד */
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * רמז הגלילה שבתחתית מסך פתיחה: עיגול שקוף עם חץ כלפי מטה, ומתחתיו
 * כיתוב. רכיב אחד לכל הלומדות — מסך הפתיחה של "יסודות המודיעין"
 * (ChapterCover) ושל "מארז התרעה" — כדי שהרמז ייראה ויתנהג זהה בכולן.
 *
 * הרכיב ממקם את עצמו במרכז התחתון של האב, ולכן האב צריך להיות
 * position: relative (או כל הקשר מיקום אחר).
 *
 * targetId  — מזהה המקטע הראשון שמתחת למסך הפתיחה; הלחיצה גוללת אליו.
 * label     — הכיתוב שמתחת לעיגול.
 * ariaLabel — השם הנגיש של הקישור.
 * className — מחלקה נוספת של המסך המארח (למשל אנימציית הכניסה שלו).
 */
export default function ScrollIndicator({
  targetId,
  label = 'גללו להמשך',
  ariaLabel = 'גלילה לתוכן הלומדה',
  className = '',
}) {
  const anchor = `#${targetId}`
  const frame = useRef(0)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const scrollToTarget = (event) => {
    const target = document.getElementById(targetId)
    if (!target) return

    event.preventDefault()

    /* הקיזוז הוא ה-scroll-padding של העמוד בלבד — Header ועוד 16px.
       הדפדפן היה מוסיף לו גם את ה-scroll-margin של הסקשן, שהוא אותו
       ערך עצמו, ועוצר כ-100px מוקדם מדי; אז רצועה מתחתית התצלום
       נשארת גלויה מתחת ל-Header. */
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    const start = window.scrollY
    const end = Math.min(
      target.getBoundingClientRect().top + start - offset,
      document.documentElement.scrollHeight - window.innerHeight,
    )

    const settle = () => window.history.replaceState(null, '', anchor)

    // תנועה מופחתת — מגיעים לאותו מקום, בלי ההנפשה
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo({ top: end, behavior: 'instant' })
      settle()
      return
    }

    cancelAnimationFrame(frame.current)
    let t0 = null

    const step = (now) => {
      if (t0 === null) t0 = now
      const progress = Math.min((now - t0) / SCROLL_MS, 1)
      /* 'instant' ולא ברירת המחדל: בלעדיו כל פריים היה נכנס לגלילה
         חלקה משלו בגלל scroll-behavior: smooth הגלובלי, והשתיים היו
         נאבקות זו בזו */
      window.scrollTo({ top: start + (end - start) * ease(progress), behavior: 'instant' })
      if (progress < 1) frame.current = requestAnimationFrame(step)
      else settle()
    }

    frame.current = requestAnimationFrame(step)
  }

  return (
    <a
      className={className ? `scroll-indicator ${className}` : 'scroll-indicator'}
      href={anchor}
      aria-label={ariaLabel}
      onClick={scrollToTarget}
    >
      <span className="scroll-indicator__circle">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="m6 9.5 6 6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="scroll-indicator__label">{label}</span>
    </a>
  )
}
