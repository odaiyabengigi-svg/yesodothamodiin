import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { content } from './content'
import { CampaignContext, createHoverStore, initialState, reducer, useCampaign } from './state'
import Panel from './ui/Panel'
import MapFallback from './ui/MapFallback'
import './campaign-table.css'

/* הסצנה (three.js) נטענת כחבילה נפרדת, רק כשהמקטע מתקרב לחלון */
const Experience = lazy(() => import('./three/Experience'))

/**
 * "בנו את המערכה" — פרק 3, "תפקיד המודיעין האופרטיבי בעיצוב המערכה".
 *
 * רכיב אחד בגובה השטח הגלוי של החלון: כותרת ראשית לכל הרוחב, ומתחתיה
 * שני אזורים זה לצד זה — משמאל (68%) שולחן תכנון המערכה בתלת־ממד, ומימין
 * (32%, לפחות 390px) הפאנל: התקדמות, הסבר, הפעולה של השלב, משוב וכפתור
 * ההמשך. כשהרכיב צר (טאבלט לאורך, טלפון) הם יורדים זה מתחת לזה: הכותרת,
 * הסצנה, ואז הפאנל.
 *
 * בלי WebGL, או אם הסצנה לא נטענה, במקום הסצנה מוצגת אותה מפה במבט על
 * (MapFallback) — והפעילות כולה ממשיכה לעבוד, כי כל פעולה זמינה בפאנל.
 */
export default function CampaignBuilder({ titleId, onContinue }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const hover = useMemo(() => createHoverStore(), [])
  const ctx = useMemo(() => ({ state, dispatch, hover }), [state, hover])
  /* בפיתוח בלבד: גישה למצב מן הקונסולה ומבדיקות אוטומטיות */
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__campaignTable = { state, dispatch }
  const webgl = useWebGL()
  const [failed, setFailed] = useState(false)
  const flat = webgl === false || failed

  return (
    <CampaignContext.Provider value={ctx}>
      <Room titleId={titleId} flat={flat} onError={() => setFailed(true)} onContinue={onContinue} />
    </CampaignContext.Provider>
  )
}

function Room({ titleId, flat, onError, onContinue }) {
  const room = useRef(null)
  const panel = useRef(null)
  const head = useRef(null)
  const { state, hover } = useCampaign()
  const { phase } = state
  const prev = useRef(phase)

  /* מעבר בין שלבים: גוף הפאנל חוזר לראשו, והמיקוד עובר לכותרת השלב
     (קורא מסך מקריא אותה). אם הרכיב חתוך — הוא נגלל אל תוך החלון */
  useEffect(() => {
    if (prev.current === phase) return
    prev.current = phase
    hover.reset()
    const body = panel.current?.querySelector('.cpt-panel__body')
    if (body) body.scrollTop = 0
    const el = room.current
    if (el && getComputedStyle(el).getPropertyValue('--cpt-fit').trim() === '1') {
      const r = el.getBoundingClientRect()
      const top = roomTop()
      if (r.top < top - 4 || r.bottom > innerHeight + 4) {
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: window.scrollY + r.top - top, behavior: smooth ? 'smooth' : 'auto' })
      }
    }
    head.current?.focus({ preventScroll: true })
  }, [phase, hover])

  /* cpt-bleed: מעטפת שמבטלת את מסגרת ה-5 ס״מ של עמודת התוכן, כך שהפעילות
     תופסת את כל השטח שליד תפריט הצד (ברוחב מחושב בדיוק — ראו ב-CSS). בתוכה
     הכול ב-width: 100% ו-grid: הפאנל לא מוזז ב-margin או ב-transform */
  return (
    <div className="cpt-bleed">
      <div className="campaign-interaction" ref={room}>
        <header className="cpt-titlebar" dir="rtl">
          <span className="cpt-titlebar__rose" aria-hidden="true">
            <CompassRose />
          </span>
          <span className="cpt-titlebar__dash" aria-hidden="true" />
          <h2 className="cpt-titlebar__title" id={titleId}>
            {content.title}
          </h2>
          <TitleArt />
        </header>
        <div className="campaign-layout">
          <Stage flat={flat} onError={onError} />
          <div className="campaign-panel" ref={panel}>
            <Panel headRef={head} onContinue={onContinue} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Stage({ flat, onError }) {
  const stageRef = useRef(null)
  const { near, visible } = useNearViewport(stageRef)
  const reduced = useReducedMotion()
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])

  return (
    <div className={`campaign-scene cpt-stage${ready || flat ? ' is-ready' : ''}${flat ? ' is-flat' : ''}`} ref={stageRef} dir="rtl">
      {flat ? (
        <MapFallback />
      ) : (
        <div className="cpt-viewport">
          <p className="sr-only">{content.ui.sceneLabel}</p>
          {near ? (
            <Boundary onError={onError}>
              <Suspense fallback={null}>
                <Experience active={visible} reduced={reduced} onReady={onReady} />
              </Suspense>
            </Boundary>
          ) : null}
          {/* עומק שדה ו-vignette: הרקע והחפצים שבקצוות רכים וכהים מעט,
              והמפה שבמרכז חדה — כמו בצילום של שולחן עבודה */}
          <div className="cpt-focus cpt-focus--top" aria-hidden="true" />
          <div className="cpt-focus cpt-focus--bottom" aria-hidden="true" />
          <div className="cpt-vignette" aria-hidden="true" />
          {!ready ? (
            <div className="cpt-loading" role="status">
              <span className="cpt-loading__ring" aria-hidden="true" />
              {content.ui.loading}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

/* ורד רוחות לכותרת, בתוך עיגול — קישוט בלבד */
function CompassRose() {
  return (
    <svg viewBox="0 0 64 64" focusable="false">
      <circle cx="32" cy="32" r="30" fill="none" stroke="#c9bfa9" strokeWidth="1" />
      <circle cx="32" cy="32" r="23" fill="none" stroke="#d8cfbb" strokeWidth="0.8" strokeDasharray="1.5 3" />
      <path d="M32 6 35.2 28.8 32 32 28.8 28.8Z M32 58 28.8 35.2 32 32 35.2 35.2Z" fill="#a39062" />
      <path d="M6 32 28.8 28.8 32 32 28.8 35.2Z M58 32 35.2 35.2 32 32 35.2 28.8Z" fill="#c4b28a" />
      <path d="M32 6 35.2 28.8 32 32Z M32 58 28.8 35.2 32 32Z" fill="#c4a347" />
      <circle cx="32" cy="32" r="2.2" fill="#f7f1e3" stroke="#a39062" strokeWidth="0.8" />
    </svg>
  )
}

/* קישוט הקו בצד השמאלי של הכותרת: קווי גלובוס דהויים, מסלול מקווקו וסיכת
   מפה — כמו בתמונת הייחוס */
function TitleArt() {
  return (
    <svg className="cpt-titlebar__art" viewBox="0 0 420 92" preserveAspectRatio="xMinYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#d6cbb2" strokeWidth="1">
        <circle cx="86" cy="64" r="78" />
        <ellipse cx="86" cy="64" rx="34" ry="78" />
        <ellipse cx="86" cy="64" rx="62" ry="78" />
        <path d="M8 40h156M14 88h144M30 12h112" />
      </g>
      <path d="M150 74c40-30 90-42 160-36" fill="none" stroke="#cdbf9f" strokeWidth="1.2" strokeDasharray="4 5" />
      <g transform="translate(312 30)" fill="none" stroke="#c2b08a" strokeWidth="1.3">
        <path d="M0 18C-7 9-7 0 0 0s7 9 0 18Z" />
        <circle cx="0" cy="6" r="2.4" />
      </g>
    </svg>
  )
}

class Boundary extends Component {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}

/** היכן מתחיל השטח הגלוי: מתחת ל-Header, ומתחת ל-1080px גם מתחת לפס
    תפריט הפרק הדביק — בדיוק הגובה שהרכיב מחסיר מגובה החלון */
function roomTop() {
  const css = getComputedStyle(document.documentElement)
  const header = parseFloat(css.getPropertyValue('--header-h')) || 0
  const bar = innerWidth < 1080 ? parseFloat(css.getPropertyValue('--chnav-bar-h')) || 0 : 0
  return header + bar
}

/* ---------------- hooks ---------------- */

/** האם הדפדפן מסוגל לצייר WebGL. null — טרם נבדק */
function useWebGL() {
  const [ok, setOk] = useState(null)
  useEffect(() => {
    try {
      const c = document.createElement('canvas')
      setOk(Boolean(c.getContext('webgl2') || c.getContext('webgl')))
    } catch {
      setOk(false)
    }
  }, [])
  return ok
}

/** near — המקטע קרוב לחלון (טוענים); visible — גלוי עכשיו (מציירים) */
function useNearViewport(ref) {
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true)
      setVisible(true)
      return undefined
    }
    const far = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '900px 0px' })
    const on = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 })
    far.observe(el)
    on.observe(el)
    return () => {
      far.disconnect()
      on.disconnect()
    }
  }, [ref])
  return { near, visible }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return undefined
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}
