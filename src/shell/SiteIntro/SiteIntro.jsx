import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { closeIntro, getIntroState, markIntroSeen, replayIntro, subscribeIntro } from './introStore'
import {
  BEAM_WIDTH,
  CYCLE,
  EXIT,
  FULL,
  SHORT,
  STAGES,
  arrowPath,
  buildDarts,
  buildField,
  chevronPath,
  compositionScale,
  labelPoint,
  loadTopo,
  sectorPath,
  timelineVars,
} from './introScene'
import './SiteIntro.css'

/* פתיח האתר — כניסה אנימטיבית קצרה לפני מסך בחירת הלומדה.

   הפתיח הוא שכבה אחת שיושבת מעל האתר (portal אל body), ומסך הבית נטען
   ומצויר מתחתיה כבר מן הרגע הראשון — כשהשכבה מחליקה מעלה הוא מוכן, בלי
   מסך לבן, בלי הבהוב ובלי זמן טעינה. בזמן הפתיח האתר שמתחתיו inert (לא
   נגיש למקלדת ולקוראי מסך) והגלילה נעולה.

   הכול HTML, CSS ו-SVG: התנועה כתובה ב-CSS (keyframes), והתזמון — כמשתני
   CSS שנגזרים מציר הזמן ב-introScene.js. מתי הפתיח מוצג — introStore.js. */

const LABELS = {
  region: 'פתיח האתר',
  title: 'ברוכים הבאים לעולם המודיעין',
  motto: 'מידע הופך לידע',
  skip: 'דלגו לפתיחה',
  enter: 'לכניסה לאתר',
  replay: 'צפייה חוזרת בפתיח',
}

export default function SiteIntro() {
  const { mode, run, replay, opener } = useSyncExternalStore(subscribeIntro, getIntroState, getIntroState)
  if (!mode || typeof document === 'undefined') return null
  return createPortal(<IntroOverlay key={run} mode={mode} replay={replay} opener={opener} />, document.body)
}

/** כפתור להפעלה חוזרת של הפתיח, למסך הבית */
export function IntroReplayButton({ className = '' }) {
  return (
    <button type="button" className={`sintro-replay ${className}`} onClick={(e) => replayIntro(e.currentTarget)}>
      <svg className="sintro-replay__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
        <path d="M4.2 3.8v3.6h3.6" />
        <path d="M10.4 9.2v5.6l4.6-2.8z" />
      </svg>
      <span className="sintro-replay__text">{LABELS.replay}</span>
    </button>
  )
}

function readViewport() {
  return { w: window.innerWidth, h: window.innerHeight }
}

function IntroOverlay({ mode, replay, opener }) {
  const animated = mode !== 'static'
  const timeline = mode === 'full' ? FULL : mode === 'short' ? SHORT : null

  /* enter — הפעלה חוזרת: המסך יורד מלמעלה. play — הפתיח רץ.
     leave — המסך מחליק מעלה וחושף את מסך הבית. */
  const [phase, setPhase] = useState(replay ? 'enter' : 'play')
  const [leaveL, setLeaveL] = useState(0)
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden')
  const [vp, setVp] = useState(readViewport)

  const rootRef = useRef(null)
  const actionRef = useRef(null)
  const leavingRef = useRef(false)

  /* ---- נעילת האתר שמתחת ----
     inert מוציא את מסך הבית מסדר המקלדת ומעץ הנגישות, אבל הוא ממשיך
     להיטען ולהצטייר. הגלילה ננעלת דרך data-intro על <html> (הכללים
     ב-index.html) — בטעינה הראשונה הוא כבר שם; בהפעלה חוזרת הוא נקבע רק
     כשהמסך כבר מכוסה, כדי שהיעלמות פס הגלילה לא תזיז את הדף לעין. */
  useLayoutEffect(() => {
    const appRoot = document.getElementById('root')
    if (appRoot) appRoot.inert = true
    // בהפעלה חוזרת הפוקוס עובר אל השכבה (הכפתור שהפעיל אותה נעשה inert)
    if (replay) actionRef.current?.focus({ preventScroll: true })
    return () => {
      if (appRoot) appRoot.inert = false
      document.documentElement.removeAttribute('data-intro')
    }
  }, [replay])

  useEffect(() => {
    if (phase === 'play') document.documentElement.setAttribute('data-intro', mode)
  }, [phase, mode])

  const leave = useCallback(
    (how) => {
      if (leavingRef.current) return
      leavingRef.current = true
      markIntroSeen()
      // האתר משתחרר כבר בתחילת ההחלקה: פס הגלילה חוזר מתחת למסך שעוד מכסה
      // הכול, והחלק שנחשף ניתן ללחיצה מיד
      const appRoot = document.getElementById('root')
      if (appRoot) appRoot.inert = false
      document.documentElement.removeAttribute('data-intro')
      // ובסיום — חזרה אל הכפתור שהפעיל את הפתיח מחדש
      if (opener && opener.isConnected) opener.focus({ preventScroll: true })
      setLeaveL(!animated ? 0 : how === 'auto' ? EXIT[mode].l : EXIT.skip)
      setPhase('leave')
    },
    [animated, mode, opener]
  )

  /* ---- הפעלה חוזרת: הכניסה מלמעלה ---- */
  useLayoutEffect(() => {
    if (phase !== 'enter') return undefined
    rootRef.current?.getBoundingClientRect() // מקבע את נקודת המוצא לפני המעבר
    setPhase('entering')
    return undefined
  }, [phase])

  useEffect(() => {
    if (phase !== 'entering') return undefined
    const id = window.setTimeout(() => setPhase('play'), (animated ? EXIT.enter : 0) * 1000 + 30)
    return () => window.clearTimeout(id)
  }, [phase, animated])

  /* ---- ציר הזמן מתחיל רק כשהלשונית גלויה ----
     בלשונית שנפתחה ברקע הפתיח מחכה, ולא "מתנגן" בלי שאיש רואה אותו */
  useEffect(() => {
    if (visible) return undefined
    const onChange = () => {
      if (document.visibilityState !== 'hidden') setVisible(true)
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [visible])

  const running = visible && (phase === 'play' || phase === 'leave')

  /* ---- סיום אוטומטי: הכותרת נשארת כשנייה, ואז החלקה מעלה ---- */
  useEffect(() => {
    if (!animated || !running || phase !== 'play') return undefined
    const id = window.setTimeout(() => leave('auto'), EXIT[mode].at * 1000)
    return () => window.clearTimeout(id)
  }, [animated, running, phase, mode, leave])

  /* ---- אחרי ההחלקה השכבה יורדת מן הדף ---- */
  useEffect(() => {
    if (phase !== 'leave') return undefined
    const id = window.setTimeout(closeIntro, leaveL * 1000 + 60)
    return () => window.clearTimeout(id)
  }, [phase, leaveL])

  /* ---- Escape מדלג, כמו כפתור הדילוג ---- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') leave('skip')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [leave])

  /* ---- שינוי גודל חלון באמצע הפתיח ---- */
  useEffect(() => {
    let raf = 0
    const onResize = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setVp(readViewport()))
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(raf)
    }
  }, [])

  const k = compositionScale(vp.w, vp.h)
  const style = {
    ...(timeline ? timelineVars(timeline) : null),
    '--k': k,
    '--exit-l': `${leaveL}s`,
    '--enter-l': `${EXIT.enter}s`,
  }

  const cls = [
    'sintro',
    `sintro--${mode}`,
    phase === 'enter' ? 'is-above' : '',
    phase === 'entering' ? 'is-entering' : '',
    phase === 'leave' ? 'is-leaving' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={rootRef} className={cls} style={style} role="region" aria-label={LABELS.region}>
      {mode === 'static' ? (
        <StaticScene />
      ) : running ? (
        <Scene mode={mode} vp={vp} k={k} />
      ) : null}

      {mode === 'static' ? (
        <div className="sintro__welcome">
          <p className="sintro__title" id="sintro-title">
            {LABELS.title}
          </p>
          <span className="sintro__rule" aria-hidden="true" />
          <button
            ref={actionRef}
            type="button"
            className="btn btn--onNavy sintro__enter"
            aria-describedby="sintro-title"
            onClick={() => leave('enter')}
          >
            {LABELS.enter}
          </button>
        </div>
      ) : (
        <>
          {running ? (
            <div className="sintro__welcome">
              <p className="sintro__title">{LABELS.title}</p>
              <span className="sintro__rule" aria-hidden="true" />
            </div>
          ) : null}
          <button ref={actionRef} type="button" className="sintro__skip" onClick={() => leave('skip')}>
            <span>{LABELS.skip}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M14.5 6.5 9 12l5.5 5.5" />
            </svg>
          </button>
        </>
      )}
    </div>
  )
}

/* ---------- הסצנה המונפשת ---------- */

function Scene({ mode, vp, k }) {
  const full = mode === 'full'
  // הנקודות נדגמות פעם אחת, לפי גודל החלון בתחילת הפתיח (ולכן התלות היא
  // רק בגרסה): בשינוי גודל אלה אותן נקודות, במיקום יחסי חדש — ותזמון
  // ההופעה שלהן אינו משתנה באמצע
  const field = useMemo(() => (full ? buildField(vp.w, vp.h, k) : null), [full])
  const darts = useMemo(() => (full ? null : buildDarts(vp.w, vp.h)), [full])

  return (
    <div className="sintro__scene" aria-hidden="true">
      <Topo />
      <span className="sintro__vignette" />
      {full ? (
        <div className="sintro__beamTrack">
          <span className="sintro__beam" style={{ width: `${BEAM_WIDTH * 100}%` }} />
        </div>
      ) : null}
      {full ? <FieldLayer field={field} vp={vp} k={k} /> : <DartLayer darts={darts} vp={vp} />}
      <Center full={full} />
    </div>
  )
}

/* המפה הטופוגרפית. החישוב מתחיל אחרי הציור הראשון ומתחלק לפרוסות קצרות
   (loadTopo), כדי שלא יעכב את הופעת הדף ולא יעצור את האנימציה; המפה
   נכנסת בדעיכה איטית ממילא, כך שאיחור של כמה פריימים אינו נראה. */
function Topo() {
  const [paths, setPaths] = useState(null)
  useEffect(() => {
    let alive = true
    let timer = 0
    const raf = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        loadTopo().then((result) => {
          if (alive) setPaths(result)
        })
      }, 0)
    })
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div className="sintro__topoDrift">
      <div className="sintro__topo">
        {paths ? (
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">
            {paths.map((p, i) => (
              <path key={i} className={p.major ? 'is-major' : undefined} d={p.d} />
            ))}
          </svg>
        ) : null}
      </div>
    </div>
  )
}

/* נקודות המידע, הקווים אל המרכז והסמלים — בפיקסלים של המסך, סביב מרכזו */
function FieldLayer({ field, vp, k }) {
  const { w, h } = vp
  const pos = (p) => [Math.round((p.fx - 0.5) * w * 10) / 10, Math.round((p.fy - 0.5) * h * 10) / 10]
  const byId = new Map(field.points.map((p) => [p.id, p]))
  // הקווים נמוגים לפני שפת המעגל, כדי שהמעגל ושמות השלבים יישארו נקיים
  const fadeIn = (CYCLE.ro + 10) * k
  const fadeOut = (CYCLE.r3 + 64) * k
  const span = Math.hypot(w, h) / 2

  return (
    <svg className="sintro__field" viewBox={`0 0 ${w} ${h}`} focusable="false">
      <defs>
        <radialGradient id="sintro-core-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={span}>
          <stop offset={fadeIn / span} stopColor="#000" />
          <stop offset={Math.min(0.99, fadeOut / span)} stopColor="#fff" />
        </radialGradient>
        <mask id="sintro-core-mask" maskUnits="userSpaceOnUse" x={-w} y={-h} width={w * 2} height={h * 2}>
          <rect x={-w} y={-h} width={w * 2} height={h * 2} fill="url(#sintro-core-fade)" />
        </mask>
      </defs>
      <g transform={`translate(${w / 2} ${h / 2})`}>
        <g className="sintro__links">
          {field.links.map((link) => {
            const [x1, y1] = pos(byId.get(link.a))
            const [x2, y2] = pos(byId.get(link.b))
            return (
              <line
                key={link.key}
                className="sintro__link"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                pathLength="1"
                style={{ '--d': `${link.d}s`, '--l': `${link.l}s` }}
              />
            )
          })}
        </g>
        <g className="sintro__lines" mask="url(#sintro-core-mask)">
          {field.points
            .filter((p) => p.line)
            .map((p) => {
              const [x, y] = pos(p)
              return (
                <line
                  key={p.id}
                  className="sintro__line"
                  x1={x}
                  y1={y}
                  x2="0"
                  y2="0"
                  pathLength="1"
                  style={{ '--d': `${p.lineD}s`, '--l': `${p.lineL}s`, '--j': `${p.jitter}s` }}
                />
              )
            })}
        </g>
        <g className="sintro__points">
          {field.points.map((p) => {
            const [x, y] = pos(p)
            return (
              <g key={p.id} transform={`translate(${x} ${y})`}>
                <g
                  className={`sintro__pt${p.gold ? ' is-gold' : ''}`}
                  style={{ '--dx': `${-x}px`, '--dy': `${-y}px`, '--d': `${p.t}s`, '--j': `${p.jitter}s` }}
                >
                  {p.gold ? <circle className="sintro__ping" r="5" /> : null}
                  <g className="sintro__ptIn">
                    <circle className="sintro__ptHalo" r="7" />
                    <circle className="sintro__ptDot" r={p.gold ? 2.6 : 2.2} />
                  </g>
                  {p.icon ? <Badge icon={p.icon} /> : null}
                </g>
              </g>
            )
          })}
        </g>
      </g>
    </svg>
  )
}

/* סמל מינימליסטי ליד נקודה: מסמך, מיקום, לוויין או תצפית */
function Badge({ icon }) {
  return (
    <g transform={`translate(${icon.ox} ${icon.oy})`}>
      <g className="sintro__badge" style={{ '--bd': `${icon.d}s`, '--bl': `${icon.l}s` }}>
        <line
          className="sintro__badgeLead"
          x1={-icon.ox * 0.78}
          y1={-icon.oy * 0.78}
          x2={-icon.ox * 0.52}
          y2={-icon.oy * 0.52}
        />
        <circle className="sintro__badgeRing" r="15" />
        <g className="sintro__glyph">{GLYPHS[icon.type]}</g>
      </g>
    </g>
  )
}

const GLYPHS = {
  document: (
    <>
      <path d="M-5 -7.5h6l4.5 4.5v10.5h-10.5z" />
      <path d="M1 -7.5v4.5h4.5" />
      <path d="M-2.5 0.5h5.5M-2.5 3.5h5.5" />
    </>
  ),
  location: (
    <>
      <path d="M0 8.5c-3.6-4-6-7-6-10a6 6 0 0 1 12 0c0 3-2.4 6-6 10z" />
      <circle cx="0" cy="-1.6" r="2.1" />
    </>
  ),
  satellite: (
    <g transform="rotate(-32)">
      <rect x="-2.4" y="-2.8" width="4.8" height="5.6" rx="0.8" />
      <rect x="-9.6" y="-2" width="5.2" height="4" />
      <rect x="4.4" y="-2" width="5.2" height="4" />
      <path d="M-4.4 0h2M2.4 0h2M0 -2.8v-2.4" />
      <circle cx="0" cy="-6.2" r="1" />
    </g>
  ),
  observation: (
    <>
      <circle cx="-4" cy="2.6" r="3.3" />
      <circle cx="4" cy="2.6" r="3.3" />
      <path d="M-6.8 1l1.4-5.6h3l1.2 4.6M6.8 1l-1.4-5.6h-3l-1.2 4.6M-1.2 1.4h2.4" />
    </>
  ),
}

/* הגרסה הקצרה: נקודות שנאספות מן השוליים אל המרכז */
function DartLayer({ darts, vp }) {
  const { w, h } = vp
  return (
    <svg className="sintro__field" viewBox={`0 0 ${w} ${h}`} focusable="false">
      <g transform={`translate(${w / 2} ${h / 2})`}>
        {darts.map((p) => {
          const x = Math.round((p.fx - 0.5) * w * 10) / 10
          const y = Math.round((p.fy - 0.5) * h * 10) / 10
          return (
            <g key={p.id} transform={`translate(${x} ${y})`}>
              <g
                className={`sintro__dart${p.gold ? ' is-gold' : ''}`}
                style={{ '--dx': `${-x}px`, '--dy': `${-y}px`, '--j': `${p.jitter}s` }}
              >
                <circle className="sintro__ptHalo" r="7" />
                <circle className="sintro__ptDot" r="2.4" />
              </g>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

/* ---------- הרכב המרכז: טבעות, ליבה, מעגל המודיעין והמשפטים ---------- */

const RINGS = [
  { key: 1, r: CYCLE.r1 },
  { key: 2, r: CYCLE.r2 },
  { key: 3, r: CYCLE.r3 },
]

function Ring({ n, r, dotted = false }) {
  const box = r + 2
  return (
    <div className={`sintro__ring sintro__ring--${n}`} style={{ '--box': box * 2 }}>
      <div className="sintro__ringOpen">
        <svg viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`} focusable="false">
          <circle r={r} className={dotted ? 'is-dotted' : undefined} />
        </svg>
      </div>
    </div>
  )
}

function Center({ full }) {
  const box = CYCLE.ra + 14
  return (
    <div className="sintro__center">
      <span className="sintro__ripple" />
      {RINGS.map((ring) => (
        <Ring key={ring.key} n={ring.key} r={ring.r} dotted={ring.key === 2} />
      ))}

      {full ? (
        <>
          <div className="sintro__cycle" style={{ '--box': box * 2 }}>
            <div className="sintro__cycleCollapse">
              <div className="sintro__cycleSpin">
                <svg viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`} focusable="false">
                  {STAGES.map((s) => (
                    <path key={s.key} className="sintro__sector" d={sectorPath(s.from)} pathLength="1" />
                  ))}
                  {STAGES.map((s) => (
                    <g key={`a-${s.key}`} className="sintro__arrow">
                      <path d={arrowPath(s.from)} pathLength="1" />
                      <path className="sintro__chevron" d={chevronPath(s.from)} />
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>

          <div className="sintro__labels">
            {STAGES.map((s, i) => {
              const [x, y] = labelPoint(s.from)
              return (
                <span key={s.key} className="sintro__label" style={{ '--x': x, '--y': y, '--i': i }}>
                  {s.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </span>
              )
            })}
          </div>

          <div className="sintro__mottoOut">
            <p className="sintro__motto">{LABELS.motto}</p>
          </div>
        </>
      ) : null}

      <span className="sintro__core">
        <span className="sintro__coreGlow">
          <span className="sintro__coreHalo" />
          <span className="sintro__coreDot" />
        </span>
        <span className="sintro__corePulse" />
      </span>
    </div>
  )
}

/* ---------- הפחתת תנועה: מסך סטטי ---------- */

function StaticScene() {
  return (
    <div className="sintro__scene" aria-hidden="true">
      <Topo />
      <span className="sintro__vignette" />
      <div className="sintro__center">
        {RINGS.map((ring) => (
          <Ring key={ring.key} n={ring.key} r={ring.r} dotted={ring.key === 2} />
        ))}
      </div>
    </div>
  )
}
