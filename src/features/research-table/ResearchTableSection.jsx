import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import ResearchApproaches from '../../components/ResearchApproaches/ResearchApproaches'
import { source, STATIONS } from './content'
import { initialState, OPENING_MS, reducer, ResearchContext, screenOf, useResearch } from './state'
import ApproachContent from './ui/ApproachContent'
import SceneControls from './ui/SceneControls'
import ChangesBox from './ui/ChangesBox'
import './research-table.css'

/* הסצנה (three.js) נטענת כחבילה נפרדת, כשהמקטע מתקרב לחלון — מוקדם מספיק
   כדי שתהיה מוכנה כשהלומד מגיע אליו */
const Experience = lazy(() => import('./three/Experience'))

/**
 * "גישות לבירור המציאות במחקר מודיעיני" — חדר המחקר.
 *
 * רכיב אחד בגובה החלון, בשני אזורים זה לצד זה:
 * - משמאל, הסצנה התלת־ממדית: שולחן עגול ועליו שלוש תחנות — כדור הארץ
 *   (הגישה המערכתית), שולחן האור (הגישה המדעית) ותיק המנהיג (הגישה
 *   ההומנית). בתוכה רק שמות התחנות, סימוני הלחיצה, ההנחיה הקצרה
 *   וכפתורי הניווט.
 * - מימין, רכיב התוכן היחיד (ApproachContent), שמחליף את תוכנו לפי
 *   המצב. בטלפון (מתחת ל-768px) הוא יורד אל מתחת לסצנה.
 *
 * מה מוצג בכל רגע נקבע ב-screenOf (state.js): בפעילות של הגישה המערכתית
 * (systemActivity) אזור התוכן יוצא מן הפריסה והסצנה ממלאת את הרוחב.
 *
 * בלי WebGL, או אם הטעינה נכשלה, המקטע חוזר לתצוגת הלשוניות הקודמת
 * עם אותו טקסט בדיוק — התוכן הלימודי אינו תלוי בסצנה.
 */
export default function ResearchTableSection() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const ctx = useMemo(() => ({ state, dispatch, screen: screenOf(state) }), [state])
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
  const room = useRef(null)
  const panel = useRef(null)
  const head = useRef(null)
  const { state, dispatch, screen } = useResearch()
  const { mode, systemicPhase } = state
  const prev = useRef(mode)

  /* המעבר מן הקריאה אל הפעילות (opening): אזור התוכן נסגר והכדור מתרחב
     אל המרכז. בסופו אזור התוכן יוצא מן הפריסה, כרטיס "מה משתנה?" מופיע
     והרכיבים נעשים לחיצים */
  useEffect(() => {
    if (systemicPhase !== 'opening') return undefined
    const id = setTimeout(() => dispatch({ type: 'systemic/ready' }), OPENING_MS)
    return () => clearTimeout(id)
  }, [systemicPhase, dispatch])

  /* תחילת הפעילות: המיקוד עובר לכותרת הכרטיס (הכפתור שנלחץ כבר אינו
     קיים). בטלפון הסצנה והכרטיס חוזרים אל החלון — אזור התוכן שמתחתיהם
     ירד מן העמוד */
  useEffect(() => {
    if (mode !== 'systemic' || systemicPhase !== 'activity') return
    const el = room.current
    if (el && getComputedStyle(el).overflow !== 'hidden') {
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0
      if (el.getBoundingClientRect().top < top - 4) el.scrollIntoView({ block: 'start' })
    }
    document.getElementById('rt-changesbox-title')?.focus({ preventScroll: true })
  }, [mode, systemicPhase])

  /* Escape מחזיר לשולחן. מאזינים לחלון: כפתור שנלחץ עשוי להיעלם,
     והמיקוד נופל אז ל-body */
  useEffect(() => {
    if (mode === 'overview') return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const a = document.activeElement
      if (a && a !== document.body && !section.current?.contains(a)) return
      e.preventDefault()
      dispatch({ type: 'back' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, dispatch])

  /* מעבר בין מצבים */
  useEffect(() => {
    const from = prev.current
    prev.current = mode
    if (from === mode) return undefined

    /* ה-panel חוזר לראשו, והמיקוד עובר לכותרת החדשה שבו */
    if (panel.current && getComputedStyle(panel.current).overflowY !== 'visible') panel.current.scrollTop = 0

    /* תחנה או תמונה מודיעינית: הרכיב כולו בתוך החלון (אם היה חתוך) */
    if (mode !== 'overview') {
      const el = room.current
      if (el && getComputedStyle(el).overflow === 'hidden') {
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
      {/* rt-room--<view>: מבנה הפריסה של המצב (screen.layout) */}
      <div className={`rt-room rt-room--${screen.view}${mode === 'systemic' ? ' rt-room--systemic' : ''}${screen.panelClosing ? ' is-closing' : ''}`} ref={room}>
        <Stage onError={onError} />
        {/* "מה משתנה?" — רק בפעילות של הגישה המערכתית. בזמן המעבר הוא שמור
            במקומו (המצלמה מפנה לו מקום) אך אינו מוצג */}
        {screen.changesBox || screen.changesBoxReserved ? <ChangesBox reserved={screen.changesBoxReserved} /> : null}
        {screen.panel ? (
          <aside className="rt-panel" ref={panel} aria-hidden={screen.panelClosing || undefined} inert={screen.panelClosing ? '' : undefined}>
            <ApproachContent headRef={head} />
          </aside>
        ) : (
          /* בלי אזור תוכן — כותרת המקטע נשארת לקוראי מסך (aria-labelledby) */
          <h2 className="sr-only" id="approaches-title">
            {source.title}
          </h2>
        )}
      </div>
    </section>
  )
}

function Stage({ onError }) {
  const stageRef = useRef(null)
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
        {/* פס רך בתחתית הסצנה — עליו יושבים ההנחיה וכפתורי הניווט */}
        <div className="rt-fade" aria-hidden="true" />

        {/* כפתורי הניווט והתוכן הכללי מוצגים מיד — בלי מסך טעינה */}
        <SceneControls />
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
    const far = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '2600px 0px' })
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
