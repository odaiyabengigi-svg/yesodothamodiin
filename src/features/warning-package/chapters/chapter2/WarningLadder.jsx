import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { Prose } from '../../components/parts'
import { ui } from '../../data/ui'
import '../../styles/c2-ladder.css'

/* ---------- "מדרגי ההתרעה" (שקפים 39–43) ----------
   מלמעלה: הכותרת ופסקאות המבוא (children, מ-Chapter2.jsx). מתחתיהן אזור
   אחד בשתי עמודות:
     · משמאל — בורר: מסלול עולה ועליו שלושה משטחים מוטים (מידע התרעתי ←
       התארגנות ← התרעה), ומתחתיו "לצד המדרגים" (צפי, דג״ש קמ״ן)
     · מימין — אזור תוכן גדול שמציג את המדרג הפעיל; קו דק מחבר אליו את
       המשטח הפעיל, ולידו התווית "הבחירה הפעילה"
   תמיד יש מדרג פעיל ("התארגנות" בכניסה). המדרגים הם tabs: לחיצה, Enter
   או חצים מחליפים את התוכן באותו מקום, בפייד קצר. לאזור התוכן גובה מזערי
   (כגובה הבורר), ותוכן ארוך יותר מאריך אותו כלפי מטה בלבד.
   באזור צר: הבורר, מתחתיו התוכן, ואחריהם "לצד המדרגים".

   מיקומי המשטחים והמסלול מחושבים ב-JS לפי רוחב הבמה (stage). */

/* רוחב האזור שממנו הבורר והתוכן זה לצד זה */
const SPLIT = 820
const TAN = Math.tan((16 * Math.PI) / 180) // ההטיה של המשטחים (skewX(-16deg) ב-CSS)
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/* ---------- אייקוני קו בצבע אחד (currentColor) ---------- */
function IconBinoculars() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11.5 11h6.5v7M30 18v-7h6.5" />
        <path d="M8.5 31 11 18h9v13M39.5 31 37 18h-9v13" />
        <path d="M20 22.5h8v7h-8z" />
        <circle cx="14" cy="33.5" r="7.5" />
        <circle cx="34" cy="33.5" r="7.5" />
      </g>
    </svg>
  )
}

function IconGroup() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="24" cy="15" r="5.6" />
        <path d="M14.5 37v-4.5a9.5 9.5 0 0 1 19 0V37" />
        <circle cx="11.5" cy="19.5" r="4.3" />
        <path d="M4 37v-3.2a7.6 7.6 0 0 1 9.6-7.3" />
        <circle cx="36.5" cy="19.5" r="4.3" />
        <path d="M44 37v-3.2a7.6 7.6 0 0 0-9.6-7.3" />
      </g>
    </svg>
  )
}

function IconTarget() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="23" cy="25" r="17" />
        <circle cx="23" cy="25" r="10.5" />
        <circle cx="23" cy="25" r="4.2" />
        <path d="M23 25 38 10M33 9.5l5.5.5.5 5.5" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

function IconTelescope() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 23.5 24-11.5 3 6.4-24 11.5z" />
        <path d="m33 12 4.6-2.2 3 6.4-4.6 2.2" />
        <path d="m5.5 23.6 3.5-1.6 2.9 6.3-3.5 1.7z" />
        <path d="m23 25.5-6.5 16M23 25.5l6.5 16M23 25.5v16" />
      </g>
    </svg>
  )
}

function IconLayers() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 7 42 16 24 25 6 16z" />
        <path d="m6 23.5 18 9 18-9" />
        <path d="m6 31 18 9 18-9" />
      </g>
    </svg>
  )
}

/* לפי סדר המדרגים בנתונים: מידע התרעתי, התארגנות, התרעה */
const RUNG_ICONS = [IconBinoculars, IconGroup, IconTarget]
const BESIDE_ICONS = [IconTelescope, IconLayers]

/* ---------- גאומטריה (W — רוחב הבמה; wide — שתי עמודות) ----------
   במסך רחב שמור בצד ימין של הבמה "מסלול חיבור" (lane) לקו ולתווית. */
function layout(W, wide) {
  const lane = wide ? Math.round(clamp(W * 0.28, 124, 150)) : 0
  const A = W - lane
  const sw = Math.round(clamp(A * 0.64, 190, 330))
  const sh = Math.round(clamp(sw * 0.36, 74, 106))
  const lean = (sh * TAN) / 2
  const gap = Math.round(clamp(sh * 0.44, 30, 48))
  const step = sh + gap
  /* שוליים: גם המשטח הפעיל (מוגדל, עם מסגרת) נשאר בתוך הבמה */
  const xLo = lean + sw / 2 + 12
  const xHi = Math.max(xLo, A - lean - sw / 2 - 12)
  const top = Math.round(sh * 0.6 + 16)
  const xs = [xLo, (xLo + xHi) / 2, xHi]
  const ys = [top + sh / 2 + 2 * step, top + sh / 2 + step, top + sh / 2]
  const H = Math.round(ys[0] + sh / 2 + sh * 0.5)
  return {
    wide,
    W,
    H,
    sw,
    sh,
    lean,
    lane,
    c: xs.map((x, k) => [x, ys[k]]),
    start: [Math.max(8, xLo - sw * 0.46), H - 4],
    /* הקצה העליון נשאר בתחום המשטחים: מסלול החיבור שמימין פנוי לקו ולתווית */
    end: [Math.min(xHi + sw * 0.42, A - 6), Math.max(12, ys[2] - sh * 0.95)],
  }
}

/* מסלול חלק (Catmull-Rom → Bézier) דרך הנקודות; מחזיר גם את נקודות הבקרה */
function smooth(points) {
  const segs = []
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    segs.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2])
  }
  const f = (p) => p.map((v) => v.toFixed(1)).join(' ')
  const d = `M${f(points[0])}` + segs.map(([, c1, c2, p2]) => `C${f(c1)} ${f(c2)} ${f(p2)}`).join('')
  return { d, segs }
}

const mid = ([p1, c1, c2, p2]) => [0, 1].map((i) => (p1[i] + 3 * c1[i] + 3 * c2[i] + p2[i]) / 8)

function Track({ geo, sel, uid }) {
  const { W, H, sw, sh, c, start, end } = geo
  const { d, segs } = smooth([start, ...c, end])
  /* נקודות מעבר: באמצע הקטע שבין כל שני מדרגים */
  const dots = [mid(segs[1]), mid(segs[2])]
  /* חץ קטן ופתוח בקצה, בכיוון המסלול */
  const last = segs[segs.length - 1]
  const dir = [end[0] - last[2][0], end[1] - last[2][1]]
  const len = Math.hypot(...dir) || 1
  const u = [dir[0] / len, dir[1] / len]
  const n = [-u[1], u[0]]
  const a = 9
  const arrow = `M${end[0] - u[0] * a + n[0] * a * 0.7} ${end[1] - u[1] * a + n[1] * a * 0.7}L${end[0]} ${end[1]}L${end[0] - u[0] * a - n[0] * a * 0.7} ${end[1] - u[1] * a - n[1] * a * 0.7}`
  /* קו החיבור מן המשטח הפעיל אל אזור התוכן (קצה הבמה) */
  const [x, y] = c[sel]
  const s = [x + sw / 2 + 6, y]
  const e = [W, y]
  const link = `M${s[0]} ${s[1]}C${s[0] + (e[0] - s[0]) * 0.45} ${s[1] + 9} ${s[0] + (e[0] - s[0]) * 0.55} ${e[1] - 9} ${e[0]} ${e[1]}`
  return (
    <svg className="c2-ld__track" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${uid}-rib`} gradientUnits="userSpaceOnUse" x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}>
          <stop offset="0" stopColor="var(--c2l-ribbon)" stopOpacity="0" />
          <stop offset="0.18" stopColor="var(--c2l-ribbon)" stopOpacity="1" />
          <stop offset="0.86" stopColor="var(--c2l-ribbon)" stopOpacity="1" />
          <stop offset="1" stopColor="var(--c2l-ribbon)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="c2-ld__ribbon" d={d} stroke={`url(#${uid}-rib)`} strokeWidth={sh * 0.78} />
      <path className="c2-ld__line" d={d} />
      <path className="c2-ld__arrow" d={arrow} />
      {dots.map(([cx, cy], i) => (
        <g key={i} className="c2-ld__stop">
          <circle cx={cx} cy={cy} r="7" />
          <circle cx={cx} cy={cy} r="2.6" />
        </g>
      ))}
      {geo.wide ? (
        <g key={sel} className="c2-ld__link">
          <path d={link} pathLength="1" />
          <circle cx={s[0]} cy={s[1]} r="4.5" />
        </g>
      ) : null}
    </svg>
  )
}

/* rungs — שלושת המדרגים (נמוך → גבוה); beside — "לצד המדרגים";
   children — הכותרת ופסקאות המבוא */
export default function WarningLadder({ rungs, beside, label, children }) {
  const uid = `c2ld${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const [sel, setSel] = useState(1)
  const [aside, setAside] = useState(null)
  const [size, setSize] = useState({ rootW: 0, W: 0 })
  const grid = useRef(null)
  const stage = useRef(null)
  const tabs = useRef([])

  const measure = useCallback(() => {
    if (!grid.current || !stage.current) return
    const next = { rootW: grid.current.clientWidth, W: stage.current.clientWidth }
    setSize((prev) => (prev.rootW === next.rootW && prev.W === next.W ? prev : next))
  }, [])

  const wide = size.rootW >= SPLIT
  const geo = size.W ? layout(size.W, wide) : null

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(grid.current)
    ro.observe(stage.current)
    return () => ro.disconnect()
  }, [measure])

  /* חצים: למעלה/ימינה — המדרג הגבוה הבא; למטה/שמאלה — הנמוך; Home/End */
  const onKey = (e) => {
    const n = rungs.length
    const map = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }
    let k = null
    if (e.key in map) k = (sel + map[e.key] + n) % n
    else if (e.key === 'Home') k = 0
    else if (e.key === 'End') k = n - 1
    if (k == null) return
    e.preventDefault()
    setSel(k)
    tabs.current[k]?.focus()
  }

  const Mark = RUNG_ICONS[sel]

  return (
    <div
      className={`c2-ld c2-ld--${wide ? 'wide' : 'narrow'}${geo ? ' is-ready' : ''}`}
      style={geo ? { '--c2l-lane': `${geo.lane}px`, '--c2l-sh': `${geo.sh}px`, '--c2l-lean': `${geo.lean.toFixed(1)}px` } : undefined}
    >
      <div className="c2-ld__intro">{children}</div>

      <div className="c2-ld__grid" ref={grid}>
        <div className="c2-ld__stage" ref={stage} style={geo ? { height: geo.H } : undefined}>
          {geo ? <Track geo={geo} sel={sel} uid={uid} /> : null}

          <div className="c2-ld__tabs" role="tablist" aria-label={label} aria-orientation="vertical" onKeyDown={onKey}>
            {rungs.map((rung, k) => {
              const Icon = RUNG_ICONS[k]
              const on = sel === k
              const [x, y] = geo ? geo.c[k] : [0, 0]
              return (
                <button
                  key={rung.slide}
                  ref={(el) => (tabs.current[k] = el)}
                  type="button"
                  role="tab"
                  id={`${uid}-t${k}`}
                  aria-selected={on}
                  aria-controls={`${uid}-p${k}`}
                  tabIndex={on ? 0 : -1}
                  className={`c2-ld__st c2-ld__st--${k}${on ? ' is-on' : ''}`}
                  style={geo ? { left: x - geo.sw / 2, top: y - geo.sh / 2, width: geo.sw, height: geo.sh } : undefined}
                  onClick={() => setSel(k)}
                >
                  <span className="c2-ld__face" aria-hidden="true" />
                  <span className="c2-ld__icon">
                    <Icon />
                  </span>
                  <span className="c2-ld__label">{rung.title}</span>
                </button>
              )
            })}
          </div>

          {geo?.wide ? (
            <span key={sel} className="c2-ld__tag" style={{ top: geo.c[sel][1] }} aria-hidden="true">
              {ui.ladderActive}
            </span>
          ) : null}
        </div>

        <div className="c2-ld__panel">
          {/* המשטח: מסגרת דקה ומילוי בחיתוך אלכסוני; הצל על העוטף, כי clip-path חותך צל */}
          <span className="c2-ld__shape" aria-hidden="true">
            <span className="c2-ld__frame" />
            <span className="c2-ld__fill" />
          </span>
          <span className="c2-ld__bar" aria-hidden="true" />
          <span key={sel} className="c2-ld__mark" aria-hidden="true">
            <Mark />
          </span>
          {/* שלושת התכנים באותו תא: גובה האזור כגובה הארוך שבהם, והחלפה אינה
              מזיזה דבר. התוכן שאינו פעיל מוסתר ב-visibility (גם מקוראי מסך) */}
          {rungs.map((rung, k) => {
            const on = sel === k
            return (
              <section
                key={rung.slide}
                id={`${uid}-p${k}`}
                role="tabpanel"
                aria-labelledby={`${uid}-t${k}`}
                tabIndex={on ? 0 : -1}
                className={`c2-ld__pane${on ? ' is-on' : ''}`}
                data-source-slide={rung.slide}
              >
                <h3 className="c2-ld__paneTitle">{rung.title}</h3>
                <Prose paras={rung.paras} className="c2-ld__paneText" />
              </section>
            )
          })}
        </div>

        <div className="c2-ld__beside" data-source-slide={beside.slide}>
          <h3 className="c2-ld__besideTitle">{beside.title}</h3>
          <p className="c2-ld__besideLead">{beside.lead}</p>
          <div className="c2-ld__pills">
            {beside.items.map((item, i) => {
              const Icon = BESIDE_ICONS[i]
              return (
                <button
                  key={item.title}
                  type="button"
                  className={`c2-ld__pill${aside === i ? ' is-on' : ''}`}
                  aria-expanded={aside === i}
                  aria-controls={`${uid}-a${i}`}
                  onClick={() => setAside((a) => (a === i ? null : i))}
                >
                  <span className="c2-ld__pillIcon">
                    <Icon />
                  </span>
                  <span>{item.title}</span>
                </button>
              )
            })}
          </div>
          {beside.items.map((item, i) => (
            <div
              key={item.title}
              id={`${uid}-a${i}`}
              className={`c2-ld__note${aside === i ? ' is-open' : ''}`}
              role="region"
              aria-label={item.title}
              hidden={aside !== i}
            >
              <p className="c2-ld__noteTitle">{item.title}</p>
              <Prose paras={item.paras} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
