import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { bidi } from '../components/Bidi'
import useFullScreen from '../components/useFullScreen'
import { DIKW_FRAMES, DIKW_ICONS, DIKW_LAYOUT, DIKW_UI, levelHebrew } from '../data/research-journey'
import '../styles/dikw-stage.css'

/* ---------- "הפעולה המחקרית – מידע וידע" (שקף 52): זירת ארבע הרמות ----------
   ארבע במות בשורה אחת, מימין לשמאל: נתונים → מידע → ידע → תבונה. הזירה היא
   רינדור של Blender (tools/dikw-stage) — תמונה אחת לכל רמה, ובה הבמה של
   אותה רמה מוארת בזהב והשאר כהות. המעבר בין רמות: החלפה רכה בין התמונות
   ותזוזת מצלמה קטנה אל הבמה הפעילה. כל השאר HTML: שמות הרמות (לשוניות על
   הבמות), כיתובי הפירמידה שבשקף, הטקסט של כל רמה כפי שהוא, והניווט.

   שלושה מצבים, לפי רוחב הרכיב:
     wide  (‎≥1100px) — הזירה כולה, והטקסט בכרטיס בצד ימין שלה
     row   (560–1099) — רק אזור הבמות, והטקסט מתחת
     close (‎<560)    — מבט קרוב על הבמה הפעילה, מדרג של ארבע הרמות, הטקסט מתחת
   גודל: הזירה יוצאת מעמודת התוכן אל השוליים (useBleed) — כמעט כל רוחב
   המסך, ועד 1600px; תפריט הצד, כשהוא גלוי, נשאר. הגדלים בתוכה (תוויות,
   כרטיס, כפתורים, טקסט) גדלים עם הרוחב (cqw ב-CSS). כפתור ההגדלה פותח מסך
   מלא אמיתי (Fullscreen API) שמכסה גם את ה-Header ואת תפריט הצד; Escape
   או לחיצה נוספת — יציאה. */

const WIDE = 1100
const NARROW = 560
const MAX_W = 1600
const ZOOM = 1.08
const PULL = 0.3

const PLATFORMS = DIKW_LAYOUT.platforms
const FRAME_AR = DIKW_LAYOUT.stage.width / DIKW_LAYOUT.stage.height
const CLOSE_AR = DIKW_LAYOUT.close.width / DIKW_LAYOUT.close.height
/* החלק של התמונה שבו הבמות (משמאל עד הקצה הימני של במת הנתונים) — מה
   שמוצג במצב row. מימינו בתמונה — רקע כהה, ובמצב wide עליו כרטיס הטקסט */
const CROP = Math.min(1, (Math.max(...PLATFORMS.map((p) => p.right[0])) + 3.5) / 100)
const LABEL_X = PLATFORMS.map((p) => p.label[0] / 100)
const LABEL_Y = Math.max(...PLATFORMS.map((p) => p.label[1] / 100))

const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v))

function useWidth(el) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!el) return undefined
    setWidth(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return width
}

function useViewportHeight() {
  const [vh, setVh] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))
  useEffect(() => {
    const on = () => setVh(window.innerHeight)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return vh
}

function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return undefined
    const on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduce
}

/* יציאה מעמודת התוכן: שוליים שליליים, עד שוליים קטנים בקצה המסך. כשתפריט
   הצד גלוי (מימין) — הקצה הימני נשאר בקצה עמודת התוכן. רוחב מרבי MAX_W */
function useBleed(el, off) {
  const [margins, setMargins] = useState(null)
  useLayoutEffect(() => {
    if (!el || off) return undefined
    const host = el.parentElement
    const measure = () => {
      const r = host.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      const gutter = vw < 600 ? 10 : Math.round(clamp(16, vw * 0.016, 32))
      const nav = document.querySelector('.chnav')?.getBoundingClientRect()
      const navOn = nav && nav.width > 0 && nav.left >= r.right - 1
      let left = Math.min(r.left, gutter)
      let right = Math.max(r.right, navOn ? r.right : vw - gutter)
      const extra = right - left - Math.max(MAX_W, r.width)
      if (extra > 0) {
        left += navOn ? extra : extra / 2
        right -= navOn ? 0 : extra / 2
      }
      setMargins({ marginLeft: Math.round(left - r.left), marginRight: Math.round(r.right - right) })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [el, off])
  return off ? null : margins
}

/* מידות התצוגה, בפיקסלים. שכבת המצלמה שומרת תמיד על יחס התמונה, כך
   שהתוויות (באחוזים ממנה) צמודות לבמות:
     wide  — המצלמה ברוחב הזירה, והגובה לפי יחס התמונה
     row   — המצלמה רחבה מן הזירה (‎1/CROP) וצמודה לשמאל; אם היא גבוהה
             מדי למסך, החלון נחתך מלמעלה (שמיים) ולא בתוויות שלמטה
     close — מבט קרוב, ביחס התמונה הקרובה
   tabH — גובה תווית, halves — חצי רוחב התווית השמאלית (תבונה) והימנית
   (נתונים), edge — עד היכן מותר לתוויות להגיע (במצב wide — עד הכרטיס).
   אותם מספרים כמו ב-dikw-stage.css */
function geometry(W, mode, compact, vh, full) {
  if (!W) return null
  if (mode === 'close') return { mode, W, H: W / CLOSE_AR, camW: W, camH: W / CLOSE_AR, offY: 0 }
  const f = mode === 'wide' ? clamp(1, W / 1262, 1.32) : 1
  const tabH = mode === 'wide' ? clamp(48, W * 0.038, 62) : compact ? 44 : 48
  const halves = compact ? [64, 40] : [94 * f, 64 * f]
  const ext = tabH + 50
  if (mode === 'wide') {
    const card = clamp(290, W * 0.25, 460) + clamp(20, W * 0.024, 40) + 14
    return { mode, W, H: W / FRAME_AR, camW: W, camH: W / FRAME_AR, offY: 0, tabH, halves, ext, edge: W - card }
  }
  const camW = W / CROP
  const camH = camW / FRAME_AR
  /* הזירה והטקסט שמתחתיה — בתוך גובה המסך (בערך: Header וכרטיס של ~280px) */
  const H = Math.min(camH, Math.max(300, vh - (full ? 290 : 380)))
  const offY = Math.min(0, Math.max(H - camH, H - (LABEL_Y * camH + ext + 10)))
  return { mode, W, H, camW, camH, offY, tabH, halves, ext, edge: W }
}

/* המצלמה: זום קטן, והבמה הפעילה נמשכת חלק מן הדרך אל מרכז אזור הבמות.
   התזוזה נעצרת לפני שקצה התמונה נחשף, לפני שהתוויות של שתי הבמות
   הקיצוניות יוצאות מן החלון (או נכנסות מתחת לכרטיס), ולפני שהסוגר
   Explicit / Tacit שמתחת לתוויות נחתך */
function camera(k, g, reduce) {
  if (!g || g.mode === 'close' || reduce) return 'none'
  const s = ZOOM
  const { W, H, camW, camH, offY, halves, ext, edge } = g
  const mx = (fx) => camW * (0.5 + (fx - 0.5) * s)
  const my = (fy) => offY + camH * (0.5 + (fy - 0.5) * s)
  const [cx, cy] = PLATFORMS[k].center.map((v) => v / 100)
  const lo = Math.max(W - mx(1), halves[0] + 4 - mx(Math.min(...LABEL_X)))
  const hi = Math.min(-mx(0), Math.min(W, edge) - halves[1] - 4 - mx(Math.max(...LABEL_X)))
  const want = ((camW * CROP) / 2 - mx(cx)) * PULL
  const tx = lo <= hi ? clamp(lo, want, hi) : (lo + hi) / 2
  const tlo = H - my(1)
  const thi = Math.min(-my(0), H - 6 - (my(LABEL_Y) + ext * s))
  const ty = tlo <= thi ? clamp(tlo, (H / 2 - my(cy)) * PULL * 0.5, thi) : (tlo + thi) / 2
  return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s})`
}

const ICONS = {
  data: (
    <>
      <ellipse cx="12" cy="6" rx="7.5" ry="2.8" />
      <path d="M4.5 6v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6" />
    </>
  ),
  info: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 12.5h6M10 16.5h6" />,
  knowledge: (
    <>
      <circle cx="12" cy="5.5" r="2.3" />
      <circle cx="5.5" cy="18" r="2.3" />
      <circle cx="18.5" cy="18" r="2.3" />
      <path d="M12 7.8v3.7M12 11.5 7.2 16.3M12 11.5l4.8 4.8" />
    </>
  ),
  wisdom: <path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  collapse: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  chevrons: <path d="M11 6 5 12l6 6M18 6l-6 6 6 6" />,
  prev: <path d="m9 6 6 6-6 6" />,
  next: <path d="m15 6-6 6 6 6" />,
}

function Glyph({ name, className = 'icy-dikwGlyph' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  )
}

export default function DikwStage({ screen: s, labelledBy }) {
  const uid = useId()
  const n = s.levels.length
  const [active, setActive] = useState(0)
  /* התמונה הקודמת נשארת מלאה מתחת לחדשה עד שזו מופיעה — בלי שקיעה באור */
  const [prev, setPrev] = useState(-1)
  const [full, setFull] = useState(false)
  const [rootEl, setRootEl] = useState(null)
  const width = useWidth(rootEl)
  const vh = useViewportHeight()
  const bleed = useBleed(rootEl, full)
  const reduce = useReducedMotion()
  const mode = !width ? 'row' : width >= WIDE ? 'wide' : width >= NARROW ? 'row' : 'close'
  /* אזור במות צר: תוויות בלי סמל, ובלי החצים שביניהן */
  const compact = mode === 'row' && width < 820
  const tabs = useRef([])
  const toggleRef = useRef(null)
  const placeholder = useRef(0)
  const swipe = useRef(null)

  const go = (i) => {
    const next = Math.max(0, Math.min(n - 1, i))
    if (next === active) return
    setPrev(active)
    setActive(next)
  }

  /* מסך מלא אמיתי: Fullscreen API על המסמך (מסתיר את דפדפן), והשכבה
     הקבועה מכסה את ה-Header ואת תפריט הצד. בלי תמיכה ב-API (למשל iOS) —
     השכבה לבדה. Escape של הדפדפן יוצא מן ה-API, ו-fullscreenchange סוגר
     גם את השכבה */
  const exit = useCallback(() => {
    setFull(false)
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
  }, [])
  useFullScreen(full, exit, { cover: true })
  const enter = () => {
    placeholder.current = rootEl?.offsetHeight || 0
    setFull(true)
    document.documentElement.requestFullscreen?.().catch(() => {})
  }
  useEffect(() => {
    if (!full) return undefined
    requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
    const onChange = () => {
      if (!document.fullscreenElement) exit()
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [full, exit])

  /* לשוניות: החצים בכיוון הקריאה — שמאלה היא הרמה הבאה */
  const onKey = (e) => {
    const map = { ArrowLeft: active + 1, ArrowRight: active - 1, Home: 0, End: n - 1 }
    if (!(e.key in map)) return
    e.preventDefault()
    const i = Math.max(0, Math.min(n - 1, map[e.key]))
    go(i)
    tabs.current[i]?.focus()
  }

  /* החלקה על הזירה: ימינה — הרמה הבאה (הבמות מתקדמות שמאלה) */
  const onPointerDown = (e) => {
    swipe.current = e.target.closest('button') ? null : { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e) => {
    const s0 = swipe.current
    swipe.current = null
    if (!s0) return
    const dx = e.clientX - s0.x
    const dy = e.clientY - s0.y
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx > 0 ? active + 1 : active - 1)
  }

  const level = s.levels[active]
  const close = mode === 'close'
  const frameClass = (i) => `icy-dikwStage__frame${i === active ? ' is-on' : i === prev ? ' is-prev' : ''}`
  const g = geometry(width, mode, compact, vh, full)
  const sizes = g ? `${Math.round(g.camW)}px` : '100vw'

  const tablist = (
    <div className="icy-dikwStage__tabs" role="tablist" aria-labelledby={labelledBy} onKeyDown={onKey}>
      {s.levels.map((lvl, i) => {
        const [x, y] = PLATFORMS[i].label
        return (
          <button
            key={lvl.name}
            type="button"
            role="tab"
            id={`${uid}-t${i}`}
            ref={(el) => {
              tabs.current[i] = el
            }}
            className={`icy-dikwTab${i === active ? ' is-on' : ''}`}
            style={close ? undefined : { '--x': `${x}%`, '--y': `${y}%` }}
            aria-selected={i === active}
            aria-controls={`${uid}-panel`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => go(i)}
          >
            {close ? (
              <span className="icy-dikwTab__num" aria-hidden="true">
                {i + 1}
              </span>
            ) : (
              <Glyph name={DIKW_ICONS[i]} className="icy-dikwGlyph icy-dikwTab__icon" />
            )}
            <span className="icy-dikwTab__label">
              {/* השם העברי גלוי; השם המלא כפי שהוא בשקף — לקוראי מסך. מתחתיו
                  כיתוב הפירמידה שבשקף (Data … Wisdom; הפירמידה מלמעלה למטה) */}
              <span className="icy-dikwTab__name" aria-hidden="true">
                {levelHebrew(lvl.name)}
              </span>
              <span className="sr-only">{bidi(lvl.name)}</span>
              <span className="icy-dikwTab__code" aria-hidden="true" dir="ltr" lang="en">
                {s.pyramid[n - 1 - i]}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )

  /* הקו שבשקף שחוצה את הפירמידה מתחת לרמה העליונה, ושתי התוויות משני
     צדיו: Explicit Knowledge — שלוש הרמות הראשונות, Tacit Knowledge — תבונה */
  const bracket = (from, to, text, tone) =>
    close ? (
      <span className={`icy-dikwStage__bracket is-${tone}`} style={{ gridColumn: `${from + 1} / ${to + 2}` }}>
        <span dir="ltr" lang="en">
          {text}
        </span>
      </span>
    ) : (
      <span
        className={`icy-dikwStage__bracket is-${tone}`}
        style={{
          left: `${PLATFORMS[to].left[0] + 1.4}%`,
          width: `${PLATFORMS[from].right[0] - PLATFORMS[to].left[0] - 2.8}%`,
          top: `${Math.max(...PLATFORMS.map((p) => p.label[1]))}%`,
        }}
      >
        <span dir="ltr" lang="en">
          {text}
        </span>
      </span>
    )
  const brackets = (
    <div className="icy-dikwStage__brackets" aria-hidden="true">
      {bracket(0, n - 2, s.explicit, 'explicit')}
      {bracket(n - 1, n - 1, s.tacit, 'tacit')}
    </div>
  )

  const stage = (
    <div
      ref={setRootEl}
      className={`icy-dikwStage${full ? ' is-full' : ''}`}
      data-mode={mode}
      data-compact={compact || undefined}
      style={{ '--crop': CROP, '--frame-ar': FRAME_AR, '--close-ar': CLOSE_AR, ...bleed }}
    >
      <div
        className="icy-dikwStage__view"
        style={g ? { height: Math.round(g.H), aspectRatio: 'auto' } : undefined}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        <div
          className="icy-dikwStage__cam"
          style={{ transform: camera(active, g, reduce), ...(g ? { width: g.camW, height: g.camH, top: g.offY } : null) }}
        >
          {DIKW_FRAMES.map((f, i) =>
            close ? (
              <img key={`c${i}`} className={frameClass(i)} src={f.close} alt="" loading="lazy" decoding="async" draggable={false} />
            ) : (
              <img
                key={`s${i}`}
                className={frameClass(i)}
                src={f.small}
                srcSet={`${f.small} 1400w, ${f.src} 2400w`}
                sizes={sizes}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            ),
          )}
          <div className="icy-dikwStage__shade" aria-hidden="true" />
          {close ? null : (
            <>
              <div className="icy-dikwStage__chevrons" aria-hidden="true">
                {PLATFORMS.slice(0, -1).map((p, i) => (
                  <span
                    key={i}
                    className={`icy-dikwStage__chev${i < active ? ' is-done' : ''}`}
                    style={{ left: `${(p.label[0] + PLATFORMS[i + 1].label[0]) / 2}%`, top: `${(p.label[1] + PLATFORMS[i + 1].label[1]) / 2}%` }}
                  >
                    <Glyph name="chevrons" />
                  </span>
                ))}
              </div>
              {tablist}
              {brackets}
            </>
          )}
        </div>
        <button
          type="button"
          ref={toggleRef}
          className="icy-dikwStage__toggle"
          aria-label={full ? DIKW_UI.exitFull : DIKW_UI.enterFull}
          title={full ? DIKW_UI.exitFull : DIKW_UI.enterFull}
          onClick={full ? exit : enter}
        >
          <Glyph name={full ? 'collapse' : 'expand'} />
        </button>
      </div>

      {close ? (
        <div className="icy-dikwStage__steps">
          {tablist}
          {brackets}
        </div>
      ) : null}

      <div className="icy-dikwStage__panel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-t${active}`}>
        {/* ארבעת הטקסטים באותו תא — הגובה של הארוך שבהם, כך שהמעבר בין
            רמות אינו מזיז את העמוד; רק הפעיל גלוי ונגיש */}
        <div className="icy-dikwStage__copyWrap">
          {s.levels.map((lvl, i) => (
            <div className={`icy-dikwStage__copy${i === active ? ' is-on' : ''}`} key={lvl.name} aria-hidden={i === active ? undefined : true}>
              <p className="icy-dikwStage__count">{DIKW_UI.of(i + 1, n)}</p>
              <h3 className="icy-dikwStage__name">{bidi(lvl.name)}</h3>
              <p className="icy-dikwStage__text">{lvl.text}</p>
            </div>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {DIKW_UI.of(active + 1, n)} — {bidi(level.name)}
        </p>
        <div className="icy-dikwStage__nav">
          <button type="button" className="icy-dikwStage__btn is-prev" disabled={active === 0} onClick={() => go(active - 1)}>
            <Glyph name="prev" />
            {DIKW_UI.prev}
          </button>
          <ol className="icy-dikwStage__dots" aria-hidden="true">
            {s.levels.map((lvl, i) => (
              <li key={lvl.name} className={i === active ? 'is-on' : i < active ? 'is-done' : undefined} />
            ))}
          </ol>
          <button type="button" className="icy-dikwStage__btn is-next" disabled={active === n - 1} onClick={() => go(active + 1)}>
            {DIKW_UI.next}
            <Glyph name="next" />
          </button>
        </div>
      </div>
    </div>
  )

  if (!full) return stage
  return (
    <>
      <div className="icy-dikwStage__placeholder" style={{ height: placeholder.current }} aria-hidden="true" />
      {createPortal(
        <div className="icy-dikwFull" style={{ '--frame-ar': FRAME_AR }} role="dialog" aria-modal="true" aria-labelledby={`${uid}-full`}>
          <p className="sr-only" id={`${uid}-full`}>
            {s.title}
          </p>
          <div className="icy-dikwFull__inner">{stage}</div>
        </div>,
        document.body,
      )}
    </>
  )
}
