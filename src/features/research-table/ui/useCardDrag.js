import { useCallback, useEffect, useRef } from 'react'

/* תנועה מזערית לפני שלחיצה הופכת לגרירה — מתחתיה זו לחיצה רגילה */
const THRESHOLD = 6
/* גלילה אוטומטית כשהידיעה מתקרבת לקצה החלון */
const EDGE = 70
const SPEED = 16

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** היעד שמתחת לנקודה: העותק הנגרר הוא pointer-events: none, ולכן
    elementsFromPoint מחזיר את מה שמתחתיו */
function zoneAt(x, y) {
  for (const el of document.elementsFromPoint(x, y)) {
    const zone = el.closest?.('[data-rt-drop]')
    if (zone) return zone
  }
  return null
}

/** המכל הגולל הקרוב (ה-panel שבצד ימין), או null — אז גוללים את החלון */
function scrollParent(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p
  }
  return null
}

function headerBottom() {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h'))
  return Number.isFinite(v) ? v : 0
}

/**
 * גרירת ידיעה באמצעות Pointer Events בלבד (עכבר, מגע ועט באותו קוד).
 *
 * pointerdown לוכד את הסמן (setPointerCapture), כך שכל ה-pointermove וה-
 * pointerup מגיעים לכרטיס עצמו — גם כשהסמן מעל ה-canvas, מעל כפתור אחר
 * או מחוץ לחלון. רק אחרי תנועה של כמה פיקסלים נוצר עותק חזותי
 * (position: fixed, pointer-events: none) מעל כל שכבות הממשק; היעד
 * מזוהה לפי clientX/clientY ב-elementsFromPoint.
 *
 * כל דרך שבה גרירה נגמרת — שחרור, pointercancel, איבוד הלכידה, Escape,
 * יציאה מן החלון או הסרת הרכיב — עוברת דרך finish אחת שמנקה הכול. שחרור
 * מחוץ ליעד מחזיר את העותק למקומו בתנועה רכה, ואז הוא נעלם.
 *
 * onDrop(id, target) — אותה פעולת שיוך שהלחיצה משתמשת בה.
 * onDragChange(on) — כדי שהמצלמה לא תגיב לעכבר בזמן הגרירה.
 */
export default function useCardDrag({ onDrop, onDragChange }) {
  const drag = useRef(null)
  const suppressClick = useRef(false)
  const cb = useRef({ onDrop, onDragChange })
  cb.current = { onDrop, onDragChange }

  const setOver = (d, zone) => {
    if (d.over === zone) return
    if (d.over) delete d.over.dataset.over
    if (zone) zone.dataset.over = 'true'
    d.over = zone
  }

  const finish = useCallback((d, back) => {
    if (drag.current === d) drag.current = null
    cancelAnimationFrame(d.raf)
    window.removeEventListener('keydown', d.onKey, true)
    window.removeEventListener('blur', d.onBlur)
    if (d.over) setOver(d, null)
    try {
      if (d.el.hasPointerCapture?.(d.pointerId)) d.el.releasePointerCapture(d.pointerId)
    } catch {
      /* הכרטיס כבר הוסר מן המסמך */
    }
    if (!d.dragging) return
    document.documentElement.classList.remove('rt-dragging')
    const { ghost, el } = d
    const done = () => {
      ghost.remove()
      delete el.dataset.dragging
    }
    if (back && !reducedMotion() && el.isConnected) {
      /* חזרה רכה אל המקום הנוכחי של הכרטיס (העמוד אולי נגלל בינתיים) */
      const r = el.getBoundingClientRect()
      ghost.dataset.returning = 'true'
      ghost.style.transform = `translate(${r.left - d.rect.left}px, ${r.top - d.rect.top}px)`
      const t = setTimeout(done, 320)
      ghost.addEventListener('transitionend', () => {
        clearTimeout(t)
        done()
      }, { once: true })
    } else done()
    cb.current.onDragChange?.(false)
  }, [])

  const place = (d) => {
    d.ghost.style.transform = `translate(${d.x - d.x0}px, ${d.y - d.y0}px) rotate(-1.5deg) scale(1.03)`
    setOver(d, zoneAt(d.x, d.y))
  }

  const begin = useCallback((d) => {
    d.dragging = true
    d.rect = d.el.getBoundingClientRect()
    const g = d.el.cloneNode(true)
    g.removeAttribute('id')
    g.removeAttribute('aria-pressed')
    g.removeAttribute('aria-describedby')
    g.setAttribute('aria-hidden', 'true')
    g.setAttribute('tabindex', '-1')
    g.dir = 'rtl'
    g.classList.add('rt-card--ghost')
    Object.assign(g.style, {
      position: 'fixed',
      left: `${d.rect.left}px`,
      top: `${d.rect.top}px`,
      width: `${d.rect.width}px`,
      height: `${d.rect.height}px`,
      margin: '0',
      pointerEvents: 'none',
      zIndex: '2147483000',
    })
    document.body.appendChild(g)
    d.ghost = g
    d.el.dataset.dragging = 'true'
    document.documentElement.classList.add('rt-dragging')

    d.onKey = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      finish(d, true)
    }
    window.addEventListener('keydown', d.onKey, true)
    d.onBlur = () => finish(d, true)
    window.addEventListener('blur', d.onBlur)

    /* גלילה אוטומטית ליד הקצוות — של ה-panel אם הכרטיס בתוכו, אחרת של
       החלון — ועדכון היעד גם כשהסמן עומד במקום */
    const scroller = scrollParent(d.el)
    const loop = () => {
      if (drag.current !== d) return
      const r = scroller ? scroller.getBoundingClientRect() : null
      const top = r ? Math.max(r.top, headerBottom()) : headerBottom()
      const bottom = r ? Math.min(r.bottom, innerHeight) : innerHeight
      const inside = !r || (d.x >= r.left && d.x <= r.right)
      let v = 0
      /* מעל יעד (לא הרשימה) אין גלילה: היעד לא יזוז מתחת לסמן */
      if (d.over && d.over.dataset.rtDrop !== 'tray') v = 0
      else if (inside && d.y < top + EDGE) v = -SPEED * Math.min(1, (top + EDGE - d.y) / EDGE)
      else if (inside && d.y > bottom - EDGE) v = SPEED * Math.min(1, (d.y - bottom + EDGE) / EDGE)
      if (v) {
        if (scroller) scroller.scrollTop += v
        else window.scrollBy(0, v)
        setOver(d, zoneAt(d.x, d.y))
      }
      d.raf = requestAnimationFrame(loop)
    }
    d.raf = requestAnimationFrame(loop)
    cb.current.onDragChange?.(true)
  }, [finish])

  const onPointerDown = useCallback((id) => (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (drag.current) finish(drag.current, true)
    const el = e.currentTarget
    drag.current = { id, el, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, dragging: false, over: null }
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* אין לכידה — הגרירה עדיין עובדת כל עוד הסמן מעל הכרטיס */
    }
  }, [finish])

  const onPointerMove = useCallback((e) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    d.x = e.clientX
    d.y = e.clientY
    if (!d.dragging) {
      if (Math.hypot(d.x - d.x0, d.y - d.y0) < THRESHOLD) return
      begin(d)
    }
    e.preventDefault()
    place(d)
  }, [begin])

  const onPointerUp = useCallback((e) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    if (!d.dragging) {
      /* לחיצה רגילה — ה-click שאחריה יבחר את הידיעה */
      finish(d, false)
      return
    }
    d.x = e.clientX
    d.y = e.clientY
    const zone = zoneAt(d.x, d.y)
    /* ה-click שהדפדפן שולח אחרי גרירה אינו בחירה */
    suppressClick.current = true
    setTimeout(() => {
      suppressClick.current = false
    }, 0)
    finish(d, !zone)
    if (zone) cb.current.onDrop(d.id, zone.dataset.rtDrop)
  }, [finish])

  /* pointercancel (למשל כשהמערכת לוקחת את המגע) ואיבוד הלכידה —
     תמיד מחזירים את הידיעה למקומה */
  const onPointerCancel = useCallback((e) => {
    const d = drag.current
    if (d && e.pointerId === d.pointerId) finish(d, true)
  }, [finish])

  /* הרכיב יוצא מן המסך באמצע גרירה — מנקים */
  useEffect(() => () => drag.current && finish(drag.current, false), [finish])

  const bind = useCallback(
    (id) => ({
      onPointerDown: onPointerDown(id),
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
    }),
    [onPointerDown, onPointerMove, onPointerUp, onPointerCancel],
  )

  return { bind, ignoreClick: () => suppressClick.current }
}
