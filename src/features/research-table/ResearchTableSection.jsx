import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import ResearchApproaches from '../../components/ResearchApproaches/ResearchApproaches'
import { draft, source, STATIONS } from './content'
import { initialState, reducer, ResearchContext, useResearch } from './state'
import Content from './ui/Content'
import SceneControls from './ui/SceneControls'
import './research-table.css'

/* הסצנה (three.js) נטענת כחבילה נפרדת, רק כשהמקטע מתקרב לחלון */
const Experience = lazy(() => import('./three/Experience'))

/**
 * "גישות לבירור המציאות במחקר מודיעיני" — חדר המחקר.
 *
 * שלוש שכבות מלמעלה למטה, כולן ברוחב העמוד:
 * 1. הכותרת, כותרת המשנה ופסקת הפתיחה — ברוחב התוכן הרגיל.
 * 2. הסצנה התלת־ממדית ברוחב מלא: שולחן עגול ועליו שלוש תחנות — כדור
 *    הארץ (הגישה המערכתית), שולחן האור (הגישה המדעית) ותיק המנהיג
 *    (הגישה ההומנית). בתוכה רק שמות התחנות, סימוני הלחיצה, ההנחיה
 *    הקצרה וכפתורי הניווט.
 * 3. אזור התוכן — נפתח מתחת לסצנה אחרי בחירת תחנה.
 *
 * בלי WebGL, או אם הטעינה נכשלה, המקטע חוזר לתצוגת הלשוניות הקודמת
 * עם אותו טקסט בדיוק — התוכן הלימודי אינו תלוי בסצנה.
 */
export default function ResearchTableSection() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const ctx = useMemo(() => ({ state, dispatch }), [state])
  /* בפיתוח בלבד: גישה למצב מן הקונסולה ומבדיקות אוטומטיות */
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__researchTable = { state, dispatch }
  const webgl = useWebGL()
  const [failed, setFailed] = useState(false)

  if (webgl === false || failed) return <Fallback />

  return (
    <ResearchContext.Provider value={ctx}>
      <Room onError={() => setFailed(true)} />
    </ResearchContext.Provider>
  )
}

function Room({ onError }) {
  const section = useRef(null)
  const stage = useRef(null)
  const head = useRef(null)
  const { state, dispatch } = useResearch()
  const { mode } = state
  const prev = useRef(mode)

  /* Escape: קודם מבטל בחירה של ידיעה, ואחר כך מחזיר לשולחן. מאזינים
     לחלון: כפתור שנלחץ עשוי להיעלם, והמיקוד נופל אז ל-body */
  useEffect(() => {
    if (mode === 'overview') return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const a = document.activeElement
      if (a && a !== document.body && !section.current?.contains(a)) return
      e.preventDefault()
      if (mode === 'scientific' && state.scientific.picked) dispatch({ type: 'pick', id: null })
      else dispatch({ type: 'back' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, state.scientific.picked, dispatch])

  /* מעבר בין מצבים */
  useEffect(() => {
    const from = prev.current
    prev.current = mode
    if (from === mode) return undefined

    /* תחנה או תמונה מודיעינית: הסצנה כולה בתוך החלון (אם הייתה חתוכה),
       והמיקוד עובר לכותרת שבאזור התוכן — בלי לגלול אליה */
    if (mode !== 'overview') {
      const el = stage.current
      if (el) {
        const r = el.getBoundingClientRect()
        const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0
        if (r.top < top - 4 || r.bottom > innerHeight + 4) {
          const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
          el.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })
        }
      }
      head.current?.focus({ preventScroll: true })
      return undefined
    }

    /* חזרה לשולחן: המיקוד חוזר לכפתור התחנה שממנה יצאנו. הכפתור נוצר
       מחדש בסצנה רק אחרי פריים או שניים — מנסים עד שהוא קיים */
    if (!STATIONS.includes(from)) return undefined
    let tries = 0
    const id = setInterval(() => {
      const btn = document.getElementById(`rt-hotspot-${from}`)
      if (btn || ++tries > 20) {
        clearInterval(id)
        btn?.focus({ preventScroll: true })
      }
    }, 50)
    return () => clearInterval(id)
  }, [mode])

  return (
    <section className="section rt-section" id="approaches" aria-labelledby="approaches-title" ref={section} dir="rtl">
      <div className="container rt-intro">
        <h2 className="section-title" id="approaches-title">
          {source.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        <p className="rt-subtitle">{draft.overview.subtitle}</p>
        <p className="lead rt-lead">{source.intro}</p>
        {source.hint ? <p className="rt-hintline">{source.hint}</p> : null}
      </div>

      <Stage stageRef={stage} onError={onError} />

      <div className="container">
        <Content headRef={head} />
      </div>
    </section>
  )
}

function Stage({ stageRef, onError }) {
  const blur = useRef(null)
  const { near, visible } = useNearViewport(stageRef)
  const reduced = useReducedMotion()
  const [ready, setReady] = useState(false)
  /* יציב — Room מכוונן את החומרים פעם אחת, כשהמודל נטען */
  const onReady = useCallback(() => setReady(true), [])
  const { state } = useResearch()

  return (
    <div className={`rt-stage rt-stage--${state.mode}${ready ? ' is-ready' : ''}`} ref={stageRef}>
      <div className="rt-viewport">
        {near ? (
          <Boundary onError={onError}>
            <Suspense fallback={null}>
              <Experience blurRef={blur} active={visible} reduced={reduced} onReady={onReady} />
            </Suspense>
          </Boundary>
        ) : null}
        <div className="rt-blur" ref={blur} aria-hidden="true" />
        <div className="rt-shade" aria-hidden="true" />
        {/* מעבר רך מתחתית הסצנה אל הרקע השמנתי של העמוד */}
        <div className="rt-fade" aria-hidden="true" />

        {ready ? <SceneControls /> : null}

        {!ready ? (
          <div className="rt-loading" role="status">
            <span className="rt-loading__ring" aria-hidden="true" />
            {draft.ui.loading}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/* ---------------- תצוגה חלופית ---------------- */

/** בדיוק המקטע הקודם: כותרת, פתיחה, הנחיה, ולשוניות שלוש הגישות */
function Fallback() {
  return (
    <section className="section section--white" id="approaches" aria-labelledby="approaches-title">
      <div className="container">
        <h2 className="section-title" id="approaches-title">
          {source.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        <p className="lead" style={{ maxWidth: '840px' }}>
          {source.intro}
        </p>
        {source.hint ? (
          <p className="muted small" style={{ marginBottom: '26px' }}>
            {source.hint}
          </p>
        ) : null}
        <ResearchApproaches />
      </div>
    </section>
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
