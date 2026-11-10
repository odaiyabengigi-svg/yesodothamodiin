import { useEffect, useRef, useState } from 'react'

/* מסך מלא: שכבה קבועה מעל העמוד (הסימולטור וזירת ארבע הרמות). הדף
   מתחתיה נעול לגלילה ו-inert (תוכן הפרק, תפריט הצד וה-footer).

   ברירת המחדל — השכבה מתחת ל-Header, וה-Header נשאר גלוי ופעיל; מחזיר את
   גובהו (ה-top של השכבה). cover — השכבה מכסה גם את ה-Header (top: 0),
   וגם הוא inert.

   onEscape נקרא דרך ref — כשהוא null (למשל כשחלון אישור פתוח) Escape שייך
   לחלון בלבד, והנעילה עצמה נשארת */
export default function useFullScreen(open, onEscape, { cover = false } = {}) {
  const [top, setTop] = useState(0)
  const escape = useRef(onEscape)
  escape.current = onEscape
  useEffect(() => {
    if (!open) return undefined
    /* הנעילה על body ולא על html: כך ה-overflow עובר ל-viewport, וה-Header
       (sticky) נשאר במקומו */
    const root = document.body
    const header = document.querySelector('.hdr')
    const hidden = [document.getElementById('main'), document.querySelector('.ftr'), cover ? header : null].filter(Boolean)
    const measure = () => setTop(header && !cover ? header.getBoundingClientRect().height : 0)
    const onKey = (e) => e.key === 'Escape' && escape.current?.()
    const overflow = root.style.overflow
    measure()
    root.style.overflow = 'hidden'
    hidden.forEach((el) => (el.inert = true))
    window.addEventListener('resize', measure)
    window.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = overflow
      hidden.forEach((el) => (el.inert = false))
      window.removeEventListener('resize', measure)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, cover])
  return top
}
