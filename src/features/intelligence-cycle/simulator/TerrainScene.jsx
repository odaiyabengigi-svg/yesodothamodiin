import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { arena, pois, simUi } from '../data/simulator'
import { questionById } from './state'
import { MAP_URL } from './three/scene'

const Experience = lazy(() => import('./three/Experience'))

/**
 * זירת המודיעין: הסצנה התלת־ממדית (נטענת רק כשהמקטע מתקרב לחלון), ובלי
 * WebGL — או אם הטעינה נכשלה — המפה במבט על עם המוקדים מעליה ב-SVG.
 * הזירה חזותית בלבד: כל מה שהיא מראה כתוב גם בלוח המשימה.
 */
export default function TerrainScene({ state, view }) {
  const ref = useRef(null)
  const webgl = useWebGL()
  const reduced = useReducedMotion()
  const { near, visible } = useNearViewport(ref)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const flat = webgl === false || failed

  return (
    <figure className={`icy-sim-arena is-${view}${ready || flat ? ' is-ready' : ''}`} ref={ref}>
      <div className="icy-sim-arena__stage">
        {flat ? (
          <MapFallback state={state} view={view} />
        ) : near ? (
          <Boundary onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <Experience active={visible} reduced={reduced} view={view} state={state} onReady={() => setReady(true)} />
            </Suspense>
          </Boundary>
        ) : null}
        {!ready && !flat ? (
          <p className="icy-sim-arena__loading" role="status">
            {arena.loading}
          </p>
        ) : null}
      </div>
      <figcaption className="icy-sim-arena__caption">
        <ul className="icy-sim-legend" aria-hidden="true">
          <li>
            <i className="icy-sim-legend__swatch is-activity" /> {arena.legend.activity}
          </li>
          <li>
            <i className="icy-sim-legend__swatch is-interest" /> {arena.legend.interest}
          </li>
          <li>
            <i className="icy-sim-legend__swatch is-route" /> {arena.legend.route}
          </li>
        </ul>
        <span className="sr-only">
          {arena.label}. {simUi.mapCaption[view]}
        </span>
      </figcaption>
    </figure>
  )
}

/* ---------- המפה במבט על (ללא WebGL) ---------- */
function MapFallback({ state, view }) {
  const selected = new Set(state.selectedQuestions.map((q) => questionById(q).poi))
  const later = view === 'research' || view === 'dissemination' || view === 'summary'
  return (
    <div className="icy-sim-map2d">
      <img src={MAP_URL} alt="" width={1536} height={1075} loading="lazy" decoding="async" />
      <svg viewBox="0 0 1536 1075" aria-hidden="true" focusable="false">
        {later ? <ellipse cx={1075} cy={420} rx={150} ry={95} className="icy-sim-map2d__zone" /> : null}
        {Object.entries(pois).map(([n, p]) => {
          const x = p.uv[0] * 1536
          const y = (1 - p.uv[1]) * 1075
          const st = later ? 'done' : selected.has(Number(n)) ? 'selected' : 'normal'
          return (
            <g key={n} className={`icy-sim-map2d__poi is-${st}`} transform={`translate(${x} ${y})`}>
              <circle r={26} />
              <text dy="9" textAnchor="middle">
                {n}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError?.()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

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
