import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import ResearchApproaches from '../../components/ResearchApproaches/ResearchApproaches'
import { draft, source } from './content'
import { initialState, reducer, ResearchContext, useResearch } from './state'
import Panel from './ui/Panel'
import Icon from './ui/icons'
import './research-table.css'

/* הסצנה (three.js) נטענת כחבילה נפרדת, רק כשהמקטע מתקרב לחלון */
const Experience = lazy(() => import('./three/Experience'))

/**
 * "גישות לבירור המציאות במחקר מודיעיני" — חדר המחקר.
 *
 * שולחן עגול ועליו שלוש תחנות: כדור הארץ (הגישה המערכתית), שולחן
 * האור (הגישה המדעית) ותיק המנהיג (הגישה ההומנית). הסצנה היא מודל
 * תלת־ממדי (public/models/research-table.glb, נבנה ב-Blender מן
 * הסקריפט שב-tools/research-table), וכל הטקסט הוא HTML חי — בפאנל
 * שמימין ועל גבי החפצים.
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
    <section className="section rt-section" id="approaches" aria-labelledby="approaches-title">
      <ResearchContext.Provider value={ctx}>
        <Stage onError={() => setFailed(true)} />
      </ResearchContext.Provider>
    </section>
  )
}

function Stage({ onError }) {
  const stage = useRef(null)
  const panel = useRef(null)
  const blur = useRef(null)
  const { near, visible } = useNearViewport(stage)
  const reduced = useReducedMotion()
  const inset = usePanelInset(stage, panel)
  const [ready, setReady] = useState(false)
  /* יציב — Room מכוונן את החומרים פעם אחת, כשהמודל נטען */
  const onReady = useCallback(() => setReady(true), [])
  const { state, dispatch } = useResearch()
  const { mode } = state
  const prev = useRef(mode)

  /* Escape — חזרה לשולחן מכל תחנה. מאזינים לחלון ולא לבמה: כפתור
     שנלחץ עשוי להיעלם (המיקוד נופל אז ל-body), ו-Escape עדיין צריך לעבוד
     כל עוד המיקוד בבמה או בשום מקום */
  useEffect(() => {
    if (mode === 'overview') return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const a = document.activeElement
      if (a && a !== document.body && !stage.current?.contains(a)) return
      e.preventDefault()
      dispatch({ type: 'back' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, dispatch])

  /* חזרה מתחנה לשולחן: המיקוד חוזר לכפתור התחנה שממנה יצאנו. הכפתור
     נוצר מחדש בסצנה רק אחרי פריים או שניים — מנסים עד שהוא קיים */
  useEffect(() => {
    const from = prev.current
    prev.current = mode
    if (mode !== 'overview' || from === 'overview' || from === 'summary') return undefined
    let tries = 0
    const id = setInterval(() => {
      const el = document.getElementById(`rt-hotspot-${from}`)
      if (el || ++tries > 20) {
        clearInterval(id)
        el?.focus({ preventScroll: true })
      }
    }, 50)
    return () => clearInterval(id)
  }, [mode])

  return (
    <div className={`rt-stage rt-stage--${mode}${ready ? ' is-ready' : ''}`} ref={stage} dir="rtl">
      <div className="rt-viewport">
        {near ? (
          <Boundary onError={onError}>
            <Suspense fallback={null}>
              <Experience inset={inset} blurRef={blur} active={visible} reduced={reduced} onReady={onReady} />
            </Suspense>
          </Boundary>
        ) : null}
        <div className="rt-blur" ref={blur} aria-hidden="true" />
        <div className="rt-shade" aria-hidden="true" />

        {mode === 'overview' && ready ? (
          <p className="rt-hint">
            <Icon name="mouse" size={30} />
            <span className="rt-hint__text">{draft.overview.instruction}</span>
            <span className="rt-hint__keys">{draft.overview.keys}</span>
          </p>
        ) : null}

        {!ready ? (
          <div className="rt-loading" role="status">
            <span className="rt-loading__ring" aria-hidden="true" />
            {draft.ui.loading}
          </div>
        ) : null}
      </div>

      <Panel panelRef={panel} />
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

/** כמה פיקסלים מרוחב הסצנה הפאנל מכסה. במסך צר הפאנל יושב מתחת לסצנה — 0 */
function usePanelInset(stage, panel) {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const s = stage.current
    const p = panel.current
    if (!s || !p) return undefined
    const measure = () => {
      const over = getComputedStyle(p).position === 'absolute'
      setInset(over ? p.offsetWidth : 0)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(s)
    ro.observe(p)
    return () => ro.disconnect()
  }, [stage, panel])
  return inset
}
