import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { Prose } from '../../components/parts'
import '../../styles/c2-ladder.css'

/* ---------- "מדרגי ההתרעה" (שקפים 40–43) — מסלול אלכסוני ----------
   מסלול טורקיז רחב עולה מימין-למטה אל שמאל-למעלה, ועליו שלוש תחנות
   לחיצות: מידע התרעתי (הנמוכה, מימין) ← התארגנות ← התרעה (הגבוהה,
   משמאל). בכניסה שום תחנה אינה מסומנת ואין פאנל. לחיצה פותחת פאנל כחול
   כהה ליד התחנה; לחיצה חוזרת סוגרת. מתחת לחלק השמאלי של המסלול — "לצד
   המדרגים" (צפי, דג״ש קמ״ן) עם הסבר קטן משלהם, בלי לגעת במדרג הנבחר.

   הפריסה מחושבת לפי רוחב האזור וגובה הטקסט בפועל (כל הטקסט של כל מדרג,
   בלי קיצור): הפאנל של "התרעה" נפתח מימין לתחנה, והפאנלים של שתי
   התחנות הנמוכות — מעליהן; אף פאנל אינו מכסה תחנה אחרת או את "לצד
   המדרגים". גובה האזור קבוע לכל הפאנלים, כך שמעבר בין תחנות אינו מזיז
   דבר. באזור צר (מתחת ל-COMPACT) המסלול מוקטן והפאנל נפתח מתחתיו. */

const COMPACT = 820
const GAP = 18
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/* ---------- אייקונים: כחול כהה עם נגיעות זהב (currentColor = הכחול) ---------- */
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
      <g fill="none" stroke="var(--c2l-gold)" strokeWidth="2.2">
        <circle cx="14" cy="33.5" r="3.6" />
        <circle cx="34" cy="33.5" r="3.6" />
      </g>
    </svg>
  )
}

function IconGroup() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="24" cy="14" r="5.4" />
        <path d="M14.5 35v-4.5a9.5 9.5 0 0 1 19 0V35" />
        <circle cx="11.5" cy="18.5" r="4.2" />
        <path d="M4 35v-3.2a7.6 7.6 0 0 1 9.6-7.3" />
        <circle cx="36.5" cy="18.5" r="4.2" />
        <path d="M44 35v-3.2a7.6 7.6 0 0 0-9.6-7.3" />
      </g>
      <path d="M17.5 8.6h13" fill="none" stroke="var(--c2l-gold)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9 40.5h30" fill="none" stroke="var(--c2l-gold)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

function IconTarget() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="24" cy="24" r="19" />
        <circle cx="24" cy="24" r="12.5" />
        <circle cx="24" cy="24" r="6" />
      </g>
      <path d="M24 24 37.5 10.5" fill="none" stroke="var(--c2l-gold)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="24" r="2.6" fill="var(--c2l-gold)" />
      <circle cx="33" cy="15" r="2.2" fill="var(--c2l-gold)" />
    </svg>
  )
}

function IconTelescope() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 23.5 24-11.5 3 6.4-24 11.5z" stroke="var(--c2l-gold)" strokeWidth="2.4" />
        <path d="m33 12 4.6-2.2 3 6.4-4.6 2.2" stroke="currentColor" strokeWidth="2.4" />
        <path d="m5.5 23.6 3.5-1.6 2.9 6.3-3.5 1.7z" stroke="currentColor" strokeWidth="2.4" />
        <path d="m23 25.5-6.5 16M23 25.5l6.5 16M23 25.5v16" stroke="currentColor" strokeWidth="2.4" />
      </g>
    </svg>
  )
}

function IconLayers() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 7 42 16 24 25 6 16z" stroke="var(--c2l-gold)" />
        <path d="m6 23.5 18 9 18-9" stroke="currentColor" />
        <path d="m6 31 18 9 18-9" stroke="currentColor" />
      </g>
    </svg>
  )
}

/* לפי סדר המדרגים בנתונים: מידע התרעתי, התארגנות, התרעה */
const RUNG_ICONS = [IconBinoculars, IconGroup, IconTarget]
const BESIDE_ICONS = [IconTelescope, IconLayers]

/* ---------- גאומטריה ---------- */

/* רדיוס התחנה ומיקומים אופקיים — תלויים רק ברוחב */
function base(W) {
  if (W < COMPACT) {
    const r = Math.round(clamp(W * 0.14, 46, 66))
    return { compact: true, r, xs: [0.8 * W, 0.5 * W, 0.2 * W] }
  }
  const r = Math.round(clamp(W * 0.07, 70, 95))
  const x2 = Math.max(Math.round(W * 0.15), Math.round(1.55 * r + 12))
  const x1 = Math.round(W * 0.5)
  const x0 = Math.round(W * 0.81)
  const left2 = Math.round(x2 + 0.55 * r)
  return {
    compact: false,
    r,
    xs: [x0, x1, x2],
    /* רוחבי הפאנלים: [מידע, התארגנות, התרעה] ו"לצד המדרגים" */
    widths: [
      W - (x1 + r + GAP),
      Math.round(Math.min(0.6 * W, W - (x2 + r + GAP))),
      Math.round(Math.min(W - left2, Math.max(0.62 * W, 640))),
    ],
    left2,
    besideW: x1 - r - 40,
  }
}

/* מיקומים אנכיים — לפי הגובה האמיתי של כל פאנל ושל "לצד המדרגים" */
function layout(W, b, heights, besideH) {
  const { r, xs, widths } = b
  if (b.compact) {
    const y2 = r + 30
    const y1 = y2 + 1.9 * r
    const y0 = y1 + 1.9 * r
    return { r, c: [[xs[0], y0], [xs[1], y1], [xs[2], y2]], H: y0 + r + 30, tail: [W + 4, y0 + 0.9 * r] }
  }
  const [h0, h1, h2] = heights
  const y2 = r + 40
  const p2 = { left: b.left2, top: y2 - r + 4, w: widths[2] }
  p2.bottom = p2.top + h2
  const y1 = Math.max(p2.bottom + GAP + r + 6, h1 + r + GAP + 22, y2 + 2.2 * r)
  const p1 = { w: widths[1], bottom: y1 - r - GAP }
  p1.top = p1.bottom - h1
  p1.left = clamp(xs[1] - p1.w / 2, xs[2] + r + GAP, W - p1.w)
  const y0 = Math.max(y1 + 1.35 * r, h0 + r + GAP + 22)
  const p0 = { w: widths[0], left: W - widths[0], bottom: y0 - r - GAP }
  p0.top = p0.bottom - h0

  /* "לצד המדרגים": משמאל-למטה, מתחת למסלול ומתחת לכל פאנל שחופף לו לרוחב */
  const bw = b.besideW
  const t = (bw - xs[2]) / (xs[1] - xs[2])
  const underPath = y2 + t * (y1 - y2) + 0.8 * r
  const underPanels = [p0, p1, p2].filter((p) => p.left < bw).map((p) => p.bottom + GAP + 8)
  const besideTop = Math.max(underPath, y2 + r + 60, ...underPanels)
  const H = Math.ceil(Math.max(y0 + r + 54, besideTop + besideH + 8))
  return {
    r,
    c: [[xs[0], y0], [xs[1], y1], [xs[2], y2]],
    panels: [p0, p1, p2],
    beside: { top: besideTop, w: bw },
    H,
    tail: [W + 4, y0 + 0.8 * r],
  }
}

/* מסלול חלק (Catmull-Rom → Bézier) דרך הנקודות, וראש חץ בקצה */
function trackPath(points) {
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1.map((v) => v.toFixed(1))} ${c2.map((v) => v.toFixed(1))} ${p2.map((v) => v.toFixed(1))}`
  }
  return d
}

function Track({ geo, uid }) {
  const { r, c, H, tail } = geo
  const W = tail[0] - 4
  const top = c[2]
  /* קצה המסלול: מעבר לתחנה העליונה, למעלה-שמאלה */
  const tip = [Math.max(12, top[0] - 1.5 * r), Math.max(12, top[1] - 0.95 * r)]
  const dir = [tip[0] - top[0], tip[1] - top[1]]
  const len = Math.hypot(...dir)
  const u = [dir[0] / len, dir[1] / len]
  const head = Math.max(26, 0.4 * r)
  const end = [tip[0] - u[0] * head * 0.72, tip[1] - u[1] * head * 0.72]
  const n = [-u[1], u[0]]
  const base1 = [tip[0] - u[0] * head + n[0] * head * 0.62, tip[1] - u[1] * head + n[1] * head * 0.62]
  const base2 = [tip[0] - u[0] * head - n[0] * head * 0.62, tip[1] - u[1] * head - n[1] * head * 0.62]
  const sw = geo.panels ? Math.max(14, 0.19 * r) : Math.max(9, 0.2 * r)
  const d = trackPath([tail, ...c, end])
  return (
    <svg className="c2-ld__track" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${uid}-fade`} gradientUnits="userSpaceOnUse" x1={tail[0]} y1={tail[1]} x2={c[0][0]} y2={c[0][1]}>
          <stop offset="0" stopColor="var(--c2l-teal)" stopOpacity="0" />
          <stop offset="0.75" stopColor="var(--c2l-teal)" stopOpacity="1" />
        </linearGradient>
      </defs>
      {/* נתיבי ניווט עדינים מאוד ברקע */}
      <g className="c2-ld__nav">
        <path d={`M${0.04 * W} ${H * 0.82}C${0.25 * W} ${H * 0.62} ${0.32 * W} ${H * 0.98} ${0.55 * W} ${H * 0.9}`} />
        <path d={`M${0.62 * W} ${H * 0.06}C${0.74 * W} ${H * 0.2} ${0.86 * W} ${H * 0.1} ${0.98 * W} ${H * 0.26}`} />
        <circle cx={0.55 * W} cy={H * 0.9} r="3" />
        <circle cx={0.62 * W} cy={H * 0.06} r="3" />
      </g>
      <path className="c2-ld__line" d={d} stroke={`url(#${uid}-fade)`} strokeWidth={sw} />
      <path className="c2-ld__shine" d={d} strokeWidth={Math.max(2, sw * 0.16)} transform={`translate(0 ${-sw * 0.22})`} />
      <path className="c2-ld__head" d={`M${tip}L${base1}L${base2}Z`} />
    </svg>
  )
}

/* rungs — שלושת המדרגים (נמוך → גבוה); beside — "לצד המדרגים" */
export default function WarningLadder({ rungs, beside, label }) {
  const uid = `c2ld${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const [sel, setSel] = useState(null)
  const [aside, setAside] = useState(null)
  const [size, setSize] = useState({ W: 0, heights: [0, 0, 0], besideH: 0 })
  const root = useRef(null)
  const panelRefs = [useRef(null), useRef(null), useRef(null)]
  const besideRef = useRef(null)

  /* מדידה: רוחב האזור וגובה כל פאנל, גם כשהם סגורים (הם קיימים ב-DOM) */
  const measure = useCallback(() => {
    const el = root.current
    if (!el) return
    const next = {
      W: el.clientWidth,
      heights: panelRefs.map((p) => p.current?.offsetHeight ?? 0),
      besideH: besideRef.current?.offsetHeight ?? 0,
    }
    setSize((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { W } = size
  const b = W ? base(W) : null
  const geo = b ? layout(W, b, size.heights, size.besideH) : null
  const compact = !!b?.compact
  const ready = !!geo && (compact || size.heights.every((h) => h > 0))

  /* מעבר בין הפריסה הרחבה לצרה מרכיב את הפאנלים מחדש — מאזינים להם שוב */
  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root.current)
    panelRefs.forEach((p) => p.current && ro.observe(p.current))
    if (besideRef.current) ro.observe(besideRef.current)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, compact])

  const toggle = (k) => setSel((s) => (s === k ? null : k))

  const panelStyle = (k) => {
    if (!geo || compact) return compact && geo ? { '--c2l-nx': `${geo.c[k][0]}px` } : undefined
    const p = geo.panels[k]
    const style = { left: p.left, top: p.top, width: p.w }
    if (k === 2) style.paddingLeft = Math.round(0.45 * geo.r + 30)
    else style['--c2l-nx'] = `${geo.c[k][0] - p.left}px`
    return style
  }

  const panels = rungs.map((rung, k) => {
    const open = sel === k
    return (
      <section
        key={rung.slide}
        id={`${uid}-p${k}`}
        ref={panelRefs[k]}
        className={`c2-ld__panel c2-ld__panel--${k === 2 && !compact ? 'side' : 'above'}${open ? ' is-open' : ''}`}
        style={panelStyle(k)}
        aria-labelledby={`${uid}-t${k}`}
        aria-hidden={open ? undefined : true}
        {...(open ? {} : { inert: '' })}
        data-source-slide={rung.slide}
      >
        <h3 className="c2-ld__panelTitle" id={`${uid}-t${k}`}>
          {rung.title}
        </h3>
        <Prose paras={rung.paras} className="c2-ld__panelText" />
      </section>
    )
  })

  const besideBlock = (
    <div
      className={`c2-ld__beside${aside == null ? '' : ' has-open'}`}
      ref={besideRef}
      style={geo && !compact ? { top: geo.beside.top, width: geo.beside.w } : undefined}
      data-source-slide={beside.slide}
    >
      <h3 className="c2-ld__besideTitle">
        <span>{beside.title}</span>
      </h3>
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
      <div className="c2-ld__notes">
        {beside.items.map((item, i) => (
          <div
            key={item.title}
            id={`${uid}-a${i}`}
            className={`c2-ld__note${aside === i ? ' is-open' : ''}`}
            role="region"
            aria-label={item.title}
            aria-hidden={aside === i ? undefined : true}
            {...(aside === i ? {} : { inert: '' })}
          >
            <p className="c2-ld__noteTitle">{item.title}</p>
            <Prose paras={item.paras} />
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div
      className={`c2-ld${compact ? ' c2-ld--compact' : ''}${ready ? ' is-ready' : ''}${sel == null ? '' : ' has-sel'}`}
      ref={root}
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && sel != null) setSel(null)
      }}
    >
      <div className="c2-ld__stage" style={geo ? { height: geo.H } : undefined}>
        {geo ? <Track geo={geo} uid={uid} /> : null}

        {rungs.map((rung, k) => {
          const Icon = RUNG_ICONS[k]
          const on = sel === k
          const [x, y] = geo ? geo.c[k] : [0, 0]
          const r = geo?.r ?? 0
          return (
            <button
              key={rung.slide}
              type="button"
              className={`c2-ld__st c2-ld__st--${k}${on ? ' is-on' : ''}`}
              style={geo ? { left: x - r, top: y - r, width: 2 * r, height: 2 * r, '--c2l-r': `${r}px` } : undefined}
              aria-expanded={on}
              aria-controls={`${uid}-p${k}`}
              onClick={() => toggle(k)}
            >
              <span className="c2-ld__disc">
                <span className="c2-ld__icon">
                  <Icon />
                </span>
                <span className="c2-ld__label">{rung.title}</span>
              </span>
              <span className="c2-ld__dot" aria-hidden="true" />
            </button>
          )
        })}

        {compact ? null : panels}
        {compact ? null : besideBlock}
      </div>

      {compact ? (
        <>
          <div className={`c2-ld__slot${sel == null ? '' : ' is-open'}`}>{panels}</div>
          {besideBlock}
        </>
      ) : null}
    </div>
  )
}
