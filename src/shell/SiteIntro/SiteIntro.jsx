import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { closeIntro, getIntroState, markIntroSeen, replayIntro, subscribeIntro } from './introStore'
import {
  BEAM_WIDTH,
  CAPTIONS,
  CAPTION_Y,
  CYCLE,
  EMBLEM,
  EXIT,
  FULL,
  SHORT,
  STAGES,
  WARN,
  arrangeDots,
  arrowPath,
  buildDarts,
  buildField,
  chevronPath,
  compositionScale,
  emblemCyclePaths,
  emblemRadarArc,
  labelPoint,
  layerPath,
  loadTopo,
  sectorPath,
  timelineVars,
  warnLayout,
} from './introScene'
import './SiteIntro.css'

/* פתיח האתר — כניסה אנימטיבית קצרה לפני מסך בחירת הלומדה.

   הפתיח מציג את שלושת המארזים זה אחר זה, כרצף אחד: יסודות המודיעין
   (פריטי מידע שמתחברים לשכבות), מעגל המודיעין (הנקודות מסתדרות במעגל)
   ומארז ההתרעה (המעגל מצטמצם לנקודת מכ"ם) — ובסוף שלושת הסמלים מתאחדים
   לסמל אחד והכותרת "ברוכים הבאים לעולם המודיעין".

   הפתיח הוא שכבה אחת שיושבת מעל האתר (portal אל body), ומסך הבית נטען
   ומצויר מתחתיה כבר מן הרגע הראשון — כשהשכבה מחליקה מעלה הוא מוכן, בלי
   מסך לבן, בלי הבהוב ובלי זמן טעינה. בזמן הפתיח האתר שמתחתיו inert (לא
   נגיש למקלדת ולקוראי מסך) והגלילה נעולה.

   הכול HTML, CSS ו-SVG: התנועה כתובה ב-CSS (keyframes), והתזמון — כמשתני
   CSS שנגזרים מציר הזמן ב-introScene.js. מתי הפתיח מוצג — introStore.js. */

const LABELS = {
  region: 'פתיח האתר',
  title: 'ברוכים הבאים לעולם המודיעין',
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
  const [titleH, setTitleH] = useState(0)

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

  /* ---- גובה הכותרת ----
     הסמל המשותף עולה ומתמקם מעל הכותרת; הכותרת נשברת לשתי שורות במסך צר,
     ולכן המרחק נמדד מן הכותרת עצמה (גם אחרי שהגופן נטען) ולא נקבע מראש */
  const hasTitle = mode === 'static' || running
  useLayoutEffect(() => {
    if (!hasTitle) return undefined
    let alive = true
    const measure = () => {
      const el = rootRef.current?.querySelector('.sintro__title')
      if (alive && el) setTitleH(el.offsetHeight)
    }
    measure()
    document.fonts?.ready.then(measure)
    return () => {
      alive = false
    }
  }, [hasTitle, vp])

  const k = compositionScale(vp.w, vp.h)
  const style = {
    ...(timeline ? timelineVars(timeline) : null),
    '--k': k,
    '--exit-l': `${leaveL}s`,
    '--enter-l': `${EXIT.enter}s`,
    ...(titleH ? { '--title-h': `${titleH}px` } : null),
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
      {mode === 'static' ? <StaticScene /> : running ? <Scene mode={mode} vp={vp} k={k} /> : null}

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

/* כמה רחוק מן המרכז עומדים שלושת הסמלים לפני שהם מתאחדים — שורה אחת:
   יסודות המודיעין מימין, מעגל המודיעין באמצע, מארז ההתרעה משמאל */
const spreadFor = (w, k) => Math.round(Math.min(270, (w / 2 - 72) / k))

function Scene({ mode, vp, k }) {
  const full = mode === 'full'
  const spread = spreadFor(vp.w, k)
  // הנקודות נדגמות פעם אחת, לפי גודל החלון בתחילת הפתיח (ולכן התלות היא
  // רק בגרסה): כך תזמון ההופעה שלהן אינו משתנה באמצע
  const field = useMemo(() => (full ? buildField(vp.w, vp.h, k) : null), [full])
  const darts = useMemo(() => (full ? null : buildDarts(vp.w, vp.h, k, [spread, 0])), [full])
  const warn = useMemo(() => (full ? warnLayout(vp.w, vp.h, k) : null), [full])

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
      <div className="sintro__center">
        {full ? (
          <>
            <Rings />
            <Foundations />
            <Cycle />
            <Warning layout={warn} />
          </>
        ) : null}
        <Emblem spread={spread} />
        <Core />
        {full ? <Captions /> : null}
      </div>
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

/* ---------- יסודות המודיעין: פריטים, נקודות וקווים ----------
   בפיקסלים של המסך, סביב מרכזו. חמשת הפריטים נדלקים כשהאלומה עוברת עליהם
   ומתחברים בקו אל המרכז; הנקודות הפזורות נאספות אל קווי שכבות המידע. */
function FieldLayer({ field, vp, k }) {
  const { w, h } = vp
  // הקווים נמוגים לפני הטבעת האמצעית, כדי שהמרכז יישאר נקי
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
        <g mask="url(#sintro-core-mask)">
          {field.items.map((it) => (
            <line
              key={it.id}
              className="sintro__line"
              x1={it.x}
              y1={it.y}
              x2="0"
              y2="0"
              pathLength="1"
              style={{ '--d': `${it.lineD}s`, '--l': `${it.lineL}s` }}
            />
          ))}
        </g>
        {field.dots.map((p) => (
          <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
            <g
              className={`sintro__dot${p.gold ? ' is-gold' : ''}`}
              style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--d': `${p.t}s`, '--j': `${p.jitter}s` }}
            >
              {p.gold ? <circle className="sintro__ping" r="5" /> : null}
              <g className="sintro__ptIn">
                <circle className="sintro__ptHalo" r="7" />
                <circle className="sintro__ptDot" r={p.gold ? 2.6 : 2.2} />
              </g>
            </g>
          </g>
        ))}
        {field.items.map((it) => (
          <g key={it.id} transform={`translate(${it.x} ${it.y})`}>
            <g className="sintro__itemOut">
              <g className="sintro__itemDim">
                <g className="sintro__item" style={{ '--d': `${it.t}s` }}>
                  <circle className="sintro__itemRing" r="24" />
                  <g className="sintro__glyph" transform="scale(1.45)">
                    {GLYPHS[it.type]}
                  </g>
                </g>
              </g>
            </g>
          </g>
        ))}
      </g>
    </svg>
  )
}

/* סמלים מינימליסטיים: מסמך, מיקום, תצלום, אות תקשורת, תצפית */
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
  photo: (
    <>
      <rect x="-8" y="-6.5" width="16" height="13" rx="1.6" />
      <path d="M-6 4.3l4-5 3 3 2-2 3 4" />
      <circle cx="3.6" cy="-2.6" r="1.4" />
    </>
  ),
  signal: (
    <>
      <path d="M0 -0.4V8M-3 8h6" />
      <circle cx="0" cy="-2" r="1.3" />
      <path d="M-3.2 1.2A4.5 4.5 0 0 1 -3.2 -5.2M3.2 1.2A4.5 4.5 0 0 0 3.2 -5.2" />
      <path d="M-5.7 3.7A8 8 0 0 1 -5.7 -7.7M5.7 3.7A8 8 0 0 0 5.7 -7.7" />
    </>
  ),
  observation: (
    <>
      <circle cx="-4" cy="2.6" r="3.3" />
      <circle cx="4" cy="2.6" r="3.3" />
      <path d="M-6.8 1l1.4-5.6h3l1.2 4.6M6.8 1l-1.4-5.6h-3l-1.2 4.6M-1.2 1.4h2.4" />
    </>
  ),
}

/* הגרסה הקצרה: נקודות שנאספות אל סמל השכבות — "מידע שמתחבר" */
function DartLayer({ darts, vp }) {
  const { w, h } = vp
  return (
    <svg className="sintro__field" viewBox={`0 0 ${w} ${h}`} focusable="false">
      <g transform={`translate(${w / 2} ${h / 2})`}>
        {darts.map((p) => (
          <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
            <g
              className={`sintro__dart${p.gold ? ' is-gold' : ''}`}
              style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--j': `${p.jitter}s` }}
            >
              <circle className="sintro__ptHalo" r="7" />
              <circle className="sintro__ptDot" r="2.4" />
            </g>
          </g>
        ))}
      </g>
    </svg>
  )
}

/* ---------- הרכב המרכז ---------- */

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

function Rings() {
  return (
    <>
      <Ring n={1} r={CYCLE.r1} />
      <Ring n={2} r={CYCLE.r2} dotted />
      <Ring n={3} r={CYCLE.r3} />
    </>
  )
}

const CENTER_BOX = 380

/* יסודות המודיעין במרכז: שלוש שכבות מידע שנבנות מן הנקודות הפזורות,
   ואחר כך מתפרקות לשתים-עשרה נקודות שמסתדרות על רצועת המעגל */
function Foundations() {
  const vb = `${-CENTER_BOX / 2} ${-CENTER_BOX / 2} ${CENTER_BOX} ${CENTER_BOX}`
  const scatter = [
    [-22, -18],
    [26, 4],
    [-14, 20],
  ]
  return (
    <div className="sintro__found" style={{ '--box': CENTER_BOX }}>
      <div className="sintro__foundOut">
        <svg viewBox={vb} focusable="false">
          {[2, 1, 0].map((i) => (
            <path
              key={i}
              className={`sintro__layer${i === 0 ? ' is-gold' : ''}`}
              d={layerPath(i)}
              pathLength="1"
              style={{ '--i': i, '--sx': `${scatter[i][0]}px`, '--sy': `${scatter[i][1]}px` }}
            />
          ))}
        </svg>
      </div>
      <svg className="sintro__arrange" viewBox={vb} focusable="false">
        {arrangeDots().map((d) => (
          <g key={d.id} transform={`translate(${d.x} ${d.y})`}>
            <g className="sintro__arrangeOut">
              <circle
                className={`sintro__arrangeDot${d.gold ? ' is-gold' : ''}`}
                r="3.2"
                style={{ '--dx': `${d.dx}px`, '--dy': `${d.dy}px` }}
              />
            </g>
          </g>
        ))}
      </svg>
    </div>
  )
}

/* מעגל המודיעין: ארבעה רבעים, חצי סיבוב איטי ועצירה, ושמות השלבים */
function Cycle() {
  const box = CYCLE.ra + 14
  return (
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
    </>
  )
}

/* מארז ההתרעה: נקודת מכ"ם, שלושה מקורות שאותותיהם מתכנסים לנקודה חשודה,
   טבעות התרעה עדינות סביבה, וציר זמן שמתקצר לקראת האירוע. בלי אדום ובלי
   הבהובים — זהב וטורקיז בלבד. */
function Warning({ layout }) {
  const { sources, sweepFrom } = layout
  const [tx, ty] = WARN.target
  const half = WARN.clockW / 2
  const run = WARN.clockW * (1 - WARN.clockKeep)
  const W = 520
  const H = 400
  return (
    <div className="sintro__warn" style={{ '--wbox-w': W * 2, '--wbox-h': H * 2, '--sweep-from': `${sweepFrom}deg` }}>
      <span className="sintro__sweep" />
      <svg viewBox={`${-W} ${-H} ${W * 2} ${H * 2}`} focusable="false">
        <defs>
          {sources.map((s) => (
            <linearGradient
              key={s.id}
              id={`sintro-beam-${s.id}`}
              gradientUnits="userSpaceOnUse"
              x1={s.x}
              y1={s.y}
              x2={tx}
              y2={ty}
            >
              <stop offset="0" stopColor="#17989a" stopOpacity="0.2" />
              <stop offset="1" stopColor="#17989a" stopOpacity="0.02" />
            </linearGradient>
          ))}
          <radialGradient id="sintro-target-glow">
            <stop offset="0" stopColor="#c4a347" stopOpacity="0.55" />
            <stop offset="1" stopColor="#c4a347" stopOpacity="0" />
          </radialGradient>
        </defs>

        {WARN.radar.map((r, i) => (
          <circle key={r} className="sintro__radarRing" r={r} style={{ '--i': i }} />
        ))}

        <g transform={`translate(0 ${WARN.clockY})`}>
          <g className="sintro__clock">
            {Array.from({ length: 9 }, (_, i) => -half + (i * WARN.clockW) / 8).map((x) => (
              <line key={x} className="sintro__clockTick" x1={x} y1="-3" x2={x} y2="3" />
            ))}
            <line className="sintro__clockLine" x1={-half} y1="0" x2={half} y2="0" />
            <g transform={`translate(${half} 0)`}>
              <line className="sintro__clockNow" x1="0" y1="-8" x2="0" y2="8" style={{ '--run': `${-run}px` }} />
            </g>
            <path className="sintro__clockEvent" d={`M${-half} -6L${-half + 6} 0L${-half} 6L${-half - 6} 0Z`} />
          </g>
        </g>

        {sources.map((s) => (
          <g key={s.id}>
            <path className="sintro__beamWedge" d={s.beam} fill={`url(#sintro-beam-${s.id})`} style={{ '--i': s.id }} />
            <g transform={`translate(${s.x} ${s.y})`}>
              <g className="sintro__source" style={{ '--i': s.id }}>
                <circle className="sintro__sourceRing" r="11" />
                <circle className="sintro__sourceDot" r="3.2" />
              </g>
              {[0, 1].map((n) => (
                <circle
                  key={n}
                  className="sintro__signal"
                  r="2.6"
                  style={{ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, '--n': n, '--i': s.id }}
                />
              ))}
            </g>
          </g>
        ))}

        <g transform={`translate(${tx} ${ty})`}>
          {[0, 1, 2].map((n) => (
            <circle key={n} className="sintro__alertRing" r="44" style={{ '--n': n }} />
          ))}
          <circle className="sintro__targetSeen" r="3.4" />
          <g className="sintro__target">
            <circle r="18" fill="url(#sintro-target-glow)" />
            <circle className="sintro__targetDot" r="4.4" />
          </g>
        </g>
      </svg>
    </div>
  )
}

/* הסמל המשותף: שכבות מידע, בתוך מעגל בן ארבעה חלקים, בתוך טבעת מכ"ם.
   שלושת הסמלים עומדים תחילה בשורה, כל אחד לבדו, ומתאחדים במרכז; אחר כך
   הסמל עולה ומתמקם מעל הכותרת. */
function Emblem({ spread }) {
  const { box, layers, cycle, radar } = EMBLEM
  const vb = `${-box} ${-box} ${box * 2} ${box * 2}`
  const symbol = (key, i, x, scale, body) => (
    <div className={`sintro__sym sintro__sym--${key}`} style={{ '--sx': x, '--ss': scale, '--i': i, '--box': box * 2 }}>
      <svg viewBox={vb} focusable="false">
        <g className="sintro__symScale">{body}</g>
      </svg>
    </div>
  )
  return (
    <div className="sintro__emblem">
      {symbol(
        'found',
        0,
        spread,
        layers.spread,
        [2, 1, 0].map((i) => <path key={i} className={i === 0 ? 'is-gold' : undefined} d={layerPath(i, layers)} />)
      )}
      {symbol(
        'cycle',
        1,
        0,
        cycle.spread,
        emblemCyclePaths().map((d) => <path key={d} d={d} />)
      )}
      {symbol(
        'warn',
        2,
        -spread,
        radar.spread,
        <>
          <circle r={radar.r} />
          <circle className="is-faint" r={radar.inner} />
          <path className="is-gold" d={emblemRadarArc()} />
          <circle className="is-goldDot" cx="27" cy="-26" r="2.6" />
        </>
      )}
    </div>
  )
}

/* הליבה: נקודת האור הזהובה במרכז, שבסוף נמתחת לקו הזהב שמתחת לכותרת */
function Core() {
  return (
    <span className="sintro__core">
      <span className="sintro__coreGlow">
        <span className="sintro__coreHalo" />
        <span className="sintro__coreDot" />
      </span>
      <span className="sintro__corePulse" />
    </span>
  )
}

/* הכיתובים: משפט ושם מארז לכל מקטע, באותו מקום מתחת להרכב */
function Captions() {
  return (
    <div className="sintro__captions" style={{ '--cy': CAPTION_Y }}>
      {CAPTIONS.map((c) => (
        <span key={c.key} className="sintro__capOut" style={{ '--cout': `${c.out}s` }}>
          <span className={`sintro__cap sintro__cap--${c.kind}`} style={{ '--cin': `${c.in}s` }}>
            {c.text}
          </span>
        </span>
      ))}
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
        <Emblem spread={0} />
      </div>
    </div>
  )
}
