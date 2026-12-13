import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import '../../styles/c2-space.css'

/* ---------- "מרחב ההתרעה" (שקף 35) — בורר, כרטיסים ומכ״ם משותף ----------
   מימין (כ-55%): הכותרת, בורר של שלוש לשוניות (התרעה ממוקדת · התרעה כללית
   · מרחב לא ידוע) ושלושה כרטיסים — בכל כרטיס שם הסוג (ui.spaceKinds),
   ההסבר מן השקף כפי שהוא וסמל קטן. כל ההסברים גלויים תמיד; הבחירה מדגישה
   כרטיס אחד ומעדכנת את ההמחשה, ואינה מסתירה תוכן.
   משמאל (כ-45%): מכ״ם אחד, בלי טקסט, שמציג את המצב שנבחר —
     ממוקדת: נקודת היעד בזהב וטווח קטן ומדויק סביבה;
     כללית: הגזרה מתרחבת והיעד נעשה כללי;
     לא ידוע: חלק מן הגבול מקווקו, אזור בהיר ולא מוגדר, וסימן השאלה בזהב.
   קו טורקיז עדין מחבר את הכרטיס הפעיל אל הנקודה המתאימה במכ״ם.

   ברירת המחדל: "התרעה ממוקדת". הבחירה — מן הלשונית (radio, חצים במקלדת)
   או מן הכרטיס עצמו (הכותרת היא כפתור שנמתח על כל הכרטיס). המצב אינו
   נשמר — זו המחשה, לא תרגול. */

const KINDS = ['focused', 'general', 'unknown']

/* ---- גאומטריית המכ״ם (viewBox ‏-112…112, רדיוס חיצוני 100) ---- */
const R = 100
const polar = (r, deg) => {
  const a = (deg * Math.PI) / 180
  return [r * Math.cos(a), r * Math.sin(a)]
}
const xy = (r, deg) => polar(r, deg).map((v) => v.toFixed(2)).join(' ')
const arc = (r, from, to) => `M${xy(r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${xy(r, to)}`
const sector = (r, from, to) => `M0 0L${xy(r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${xy(r, to)}Z`

const AIM = -49 // כיוון היעד
const TARGET = polar(62, AIM)
const ASK = [-52, 46] // מרכז האזור הלא ידוע
const DASHED = [95, 175] // קטע הגבול שנעשה מקווקו במצב "לא ידוע"

/* הנקודה במכ״ם שאליה מתחבר הקו מן הכרטיס הפעיל */
const ANCHOR = {
  focused: TARGET,
  general: polar(80, -20),
  unknown: ASK,
}

function Radar({ svgRef }) {
  return (
    <svg className="sp2-radar" ref={svgRef} viewBox="-112 -112 224 224" focusable="false">
      {/* טבעות וקווי צירים */}
      {[25, 50, 75].map((r) => (
        <circle key={r} className="sp2-r__ring" r={r} />
      ))}
      <path className="sp2-r__axis" d="M-108 0H108M0-108V108" />
      <path className="sp2-r__outer" d={arc(R, DASHED[1], DASHED[0] + 360)} />
      <path className="sp2-r__outer sp2-r__outer--seg" d={arc(R, DASHED[0], DASHED[1])} />
      <path className="sp2-r__outer sp2-r__outer--dash" d={arc(R, DASHED[0], DASHED[1])} />

      {/* הגזרה: צרה (ממוקדת) ורחבה (כללית) */}
      <path className="sp2-r__sector sp2-r__sector--narrow" d={sector(R, AIM - 11, AIM + 11)} />
      <path className="sp2-r__sector sp2-r__sector--wide" d={sector(R, AIM - 40, AIM + 31)} />

      {/* האזור הלא ידוע */}
      <path
        className="sp2-r__fog"
        d={`M${ASK[0] - 36} ${ASK[1] - 4}C${ASK[0] - 34} ${ASK[1] - 30} ${ASK[0] + 8} ${ASK[1] - 34} ${ASK[0] + 30} ${ASK[1] - 18}S${ASK[0] + 38} ${ASK[1] + 26} ${ASK[0] + 6} ${ASK[1] + 30}S${ASK[0] - 38} ${ASK[1] + 22} ${ASK[0] - 36} ${ASK[1] - 4}Z`}
      />
      <g className="sp2-r__ask">
        <path d={`M${ASK[0] - 6} ${ASK[1] - 8}a6.5 6.5 0 1 1 9.5 5.6c-2.4 1.4-3.5 2.8-3.5 5.4`} />
        <circle cx={ASK[0]} cy={ASK[1] + 9.5} r="1.9" />
      </g>

      {/* היעד: טווח כללי (כללית), טווח מדויק ונקודה (ממוקדת) */}
      <circle className="sp2-r__zone" cx={TARGET[0]} cy={TARGET[1]} r="26" />
      <circle className="sp2-r__range" cx={TARGET[0]} cy={TARGET[1]} r="11" />
      <circle className="sp2-r__target" cx={TARGET[0]} cy={TARGET[1]} r="5" />

      <circle className="sp2-r__center" r="3.6" />
    </svg>
  )
}

/* סמלי קו קטנים לכל סוג (24×24, currentColor) */
function KindIcon({ kind }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'focused' ? (
          <>
            <circle cx="12" cy="12" r="6.5" />
            <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
          </>
        ) : null}
        {kind === 'general' ? (
          <>
            <path d="M4 18 18.5 7.5A12 12 0 0 1 20 18z" />
            <path d="M4 18h16" />
          </>
        ) : null}
        {kind === 'unknown' ? (
          <>
            <circle cx="12" cy="12" r="9" strokeDasharray="2.6 3" />
            <path d="M9.6 9.6a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.2 1-1.2 1.9" />
          </>
        ) : null}
      </g>
      {kind === 'focused' ? <circle cx="12" cy="12" r="2.2" fill="currentColor" /> : null}
      {kind === 'unknown' ? <circle cx="12" cy="16.6" r="1.1" fill="currentColor" /> : null}
    </svg>
  )
}

export default function WarningSpace({ title, lanes, titles }) {
  const [active, setActive] = useState(0)
  const wrap = useRef(null)
  const radar = useRef(null)
  const cards = useRef([])
  const tabs = useRef([])
  const [link, setLink] = useState(null)

  /* הקו מן הכרטיס הפעיל אל הנקודה במכ״ם — נמדד לפי המיקום בפועל */
  const measure = useCallback(() => {
    const el = wrap.current
    const svg = radar.current
    const card = cards.current[active]
    if (!el || !svg || !card || getComputedStyle(el).getPropertyValue('--sp2-link').trim() !== 'on') {
      setLink(null)
      return
    }
    const box = el.getBoundingClientRect()
    const c = card.getBoundingClientRect()
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const [ax, ay] = ANCHOR[KINDS[active]]
    const p = new DOMPoint(ax, ay).matrixTransform(ctm)
    const sx = c.left - box.left
    const sy = c.top - box.top + Math.min(44, c.height / 2)
    const ex = p.x - box.left
    const ey = p.y - box.top
    const dx = sx - ex
    const r = (v) => Math.round(v * 10) / 10
    setLink({
      w: box.width,
      h: box.height,
      d: `M${r(sx)} ${r(sy)}C${r(sx - dx * 0.45)} ${r(sy)} ${r(ex + dx * 0.3)} ${r(ey)} ${r(ex)} ${r(ey)}`,
      sx: r(sx),
      sy: r(sy),
    })
  }, [active])

  useLayoutEffect(() => {
    measure()
    const el = wrap.current
    if (!el) return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [measure])

  /* חצים במקלדת בבורר: בעמוד RTL שמאלה = הבא */
  const onKey = (e) => {
    const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]
    const jump = e.key === 'Home' ? 0 : e.key === 'End' ? KINDS.length - 1 : null
    if (step == null && jump == null) return
    e.preventDefault()
    const next = jump ?? (active + step + KINDS.length) % KINDS.length
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <div className={`sp2 sp2--${KINDS[active]}`} ref={wrap}>
      <header className="wrn-head sp2__head">
        <h2 className="section-title wrn-title" id="c2-space-title">
          {title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
      </header>

      <div className="sp2-tabs" role="radiogroup" aria-labelledby="c2-space-title">
        {KINDS.map((kind, i) => (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={i === active}
            tabIndex={i === active ? 0 : -1}
            className={`sp2-tab${i === active ? ' is-on' : ''}`}
            ref={(el) => {
              tabs.current[i] = el
            }}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
          >
            {titles[i]}
          </button>
        ))}
      </div>

      <ul className="sp2-cards">
        {KINDS.map((kind, i) => {
          const on = i === active
          return (
            <li
              key={kind}
              className={`sp2-card${on ? ' is-on' : ''}`}
              ref={(el) => {
                cards.current[i] = el
              }}
            >
              <div className="sp2-card__head">
                <span className="sp2-card__icon">
                  <KindIcon kind={kind} />
                </span>
                <h3 className="sp2-card__title">
                  <button type="button" className="sp2-card__btn" aria-pressed={on} onClick={() => setActive(i)}>
                    {titles[i]}
                  </button>
                </h3>
              </div>
              <p className="sp2-card__text">{lanes[i]}</p>
            </li>
          )
        })}
      </ul>

      <div className="sp2__visual" aria-hidden="true">
        <div className="sp2-panel">
          <Radar svgRef={radar} />
        </div>
      </div>

      {link ? (
        <svg className="sp2-link" width={link.w} height={link.h} viewBox={`0 0 ${link.w} ${link.h}`} aria-hidden="true" focusable="false">
          <g key={active} className="sp2-link__in">
            <path d={link.d} />
            <circle cx={link.sx} cy={link.sy} r="3.5" />
          </g>
        </svg>
      ) : null}
    </div>
  )
}
