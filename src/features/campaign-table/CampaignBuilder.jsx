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
 * רכיב אחד בגובה החלון: כותרת ראשית, ומתחתיה שני אזורים זה לצד זה —
 * משמאל (כ-68%) שולחן תכנון המערכה בתלת־ממד, ומימין (כ-32%) הפאנל:
 * התקדמות, הסבר, הפעולה של השלב, משוב וכפתור ההמשך. בטלפון הם יורדים
 * זה מתחת לזה: הכותרת, הסצנה, ואז הפאנל.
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

  return (
    <div className="cpt-room" ref={room}>
      <header className="cpt-titlebar" dir="rtl">
        <span className="cpt-titlebar__rose" aria-hidden="true">
          <CompassRose />
        </span>
        <span className="cpt-titlebar__dash" aria-hidden="true" />
        <h2 className="cpt-titlebar__title" id={titleId}>
          {content.title}
        </h2>
      </header>
      <Stage flat={flat} onError={onError} />
      <div className="cpt-panel-wrap" ref={panel}>
        <Panel headRef={head} onContinue={onContinue} />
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
    <div className={`cpt-stage${ready || flat ? ' is-ready' : ''}${flat ? ' is-flat' : ''}`} ref={stageRef} dir="rtl">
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
          {/* עומק שדה: קצה עליון ותחתון רכים, כמו בצילום של שולחן עבודה */}
          <div className="cpt-focus cpt-focus--top" aria-hidden="true" />
          <div className="cpt-focus cpt-focus--bottom" aria-hidden="true" />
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

/* ורד רוחות זהוב לכותרת — קישוט בלבד */
function CompassRose() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" focusable="false">
      <circle cx="22" cy="22" r="20" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <circle cx="22" cy="22" r="14.5" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.4" />
      <path d="M22 3 25 19 22 22 19 19Z M22 41 19 25 22 22 25 25Z" fill="currentColor" />
      <path d="M3 22 19 19 22 22 19 25Z M41 22 25 25 22 22 25 19Z" fill="currentColor" opacity="0.55" />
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
