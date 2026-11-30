import { useId, useRef, useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { OptionGroup } from '../components/parts'
import whoArt from '../assets/four-ms/who.jpg'
import whatArt from '../assets/four-ms/what.jpg'
import whenArt from '../assets/four-ms/when.jpg'
import whereArt from '../assets/four-ms/where.jpg'

/* ההמחשות של הלומדה. כל הכיתובים הם טקסט HTML חי מקובצי הפרקים; הגרפיקה
   עצמה (SVG / CSS) קישוט בלבד (aria-hidden), ואין בה טקסט. */

/* ---------- תרשים הפער: המציאות מול הערכת המציאות ----------
   שחזור של התרשים שבשקפים 12–16 (התמונה המקורית אינה בקובץ המצגת): שני
   קווים שמתחילים יחד בתחתית ומתרחקים זה מזה ככל שהזמן עובר. הפער הקטן
   שבתחתית הוא ההפתעה המצבית ("תחתית האיור מתארת הפתעה מצבית"); הפער
   הגדול שבראש — ההפתעה הבסיסית. הכיתובים הם הכיתובים שבשקף, ממוקמים
   באחוזים מעל ה-SVG. */
const W = 400
const H = 440
const TOP = 78
const BASE = 412
const REALITY = [[200, BASE], [208, 330], [236, 210], [300, TOP]]
const ASSESS = [[200, BASE], [198, 330], [170, 210], [110, TOP]]
const bez = (p, t) => {
  const u = 1 - t
  const f = (k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]
  return [f(0), f(1)]
}
const path = (p) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`
const pos = (x, y) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` })
const SMALL = 0.45

export function GapChart({ labels = {}, stages, active, focus, caption }) {
  const s1 = bez(ASSESS, SMALL)
  const s2 = bez(REALITY, SMALL)
  const bandH = stages ? (BASE - TOP) / stages.length : 0

  return (
    <figure className={`wrn-gap${focus ? ` wrn-gap--${focus}` : ''}${stages ? ' wrn-gap--staged' : ''}`}>
      <div className="wrn-gap__plot">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          {stages
            ? stages.map((_, i) => (
                <rect key={i} className={`wrn-gap__band${i === active ? ' is-on' : ''}`} x="0" y={BASE - (i + 1) * bandH + 2} width={W} height={bandH - 4} rx="6" />
              ))
            : null}
          <path className="wrn-gap__line wrn-gap__line--assess" d={path(ASSESS)} />
          <path className="wrn-gap__line wrn-gap__line--reality" d={path(REALITY)} />
          <line className="wrn-gap__span wrn-gap__span--small" x1={s1[0]} y1={s1[1]} x2={s2[0]} y2={s2[1]} />
          <line className="wrn-gap__span wrn-gap__span--large" x1={ASSESS[3][0]} y1={TOP} x2={REALITY[3][0]} y2={TOP} />
          <circle className="wrn-gap__origin" cx="200" cy={BASE} r="5" />
          <circle className="wrn-gap__end" cx={ASSESS[3][0]} cy={TOP} r="5" />
          <circle className="wrn-gap__end" cx={REALITY[3][0]} cy={TOP} r="5" />
        </svg>
        {labels.failure ? (
          <span className="wrn-gap__label wrn-gap__label--failure" style={pos(205, 36)}>
            {labels.failure}
          </span>
        ) : null}
        {labels.basic ? (
          <span className="wrn-gap__label wrn-gap__label--basic" style={pos(205, 108)}>
            {labels.basic}
          </span>
        ) : null}
        {labels.reality ? (
          <span className="wrn-gap__label wrn-gap__label--reality" style={pos(292, 178)}>
            {labels.reality}
          </span>
        ) : null}
        {labels.assessment ? (
          <span className="wrn-gap__label wrn-gap__label--assess" style={pos(128, 178)}>
            {labels.assessment}
          </span>
        ) : null}
        {labels.situational ? (
          <span className="wrn-gap__label wrn-gap__label--situational" style={pos(s1[0] - 12, s1[1])}>
            {labels.situational}
          </span>
        ) : null}
        {stages
          ? stages.map((name, i) => (
              <span key={name} className={`wrn-gap__stage${i === active ? ' is-on' : ''}`} style={{ top: `${((BASE - (i + 0.5) * bandH) / H) * 100}%` }}>
                {name}
              </span>
            ))
          : null}
      </div>
      {caption ? <figcaption className="wrn-gap__caption">{caption}</figcaption> : null}
    </figure>
  )
}

/** הכיתובים שבאיור המקורי (האיור אינו בקובץ): דברי הדמויות והשלטים, כטקסט חי */
export function ArtCaptions({ title, groups }) {
  if (!groups?.length) return null
  return (
    <div className="wrn-art">
      <h4 className="wrn-art__title">{title}</h4>
      {groups.map((g, i) => (
        <div key={i} className="wrn-art__group">
          {g.label ? <p className="wrn-art__label">{g.label}</p> : null}
          <ul className="wrn-art__lines">
            {g.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/* ---------- ארבעת המ״מים ----------
   ארבעה כרטיסי קריאה במערך 2×2 (מימין לשמאל: מי? · מה? · מתי? · מקום).
   בכל כרטיס הטקסט מימין והדימוי משמאל; צד הדימוי הפונה לטקסט נמוג אל
   הקרם של הכרטיס (mask ב-CSS). הדימויים קישוט בלבד — המשמעות בטקסט.
   השיוך לפי השאלה עצמה, כך ששינוי סדר בנתונים לא יחליף תמונות. */
const M_ART = {
  'מי?': { src: whoArt, pos: '30% 50%' },
  'מה?': { src: whatArt, pos: '38% 50%' },
  'מתי?': { src: whenArt, pos: '40% 55%' },
  מקום: { src: whereArt, pos: '34% 50%' },
}

export function FourMs({ items }) {
  return (
    <ul className="wrn-4m">
      {items.map((item) => {
        const art = M_ART[item.q]
        return (
          <li key={item.q} className="wrn-4m__card">
            <div className="wrn-4m__body">
              <p className="wrn-4m__q">{item.q}</p>
              <p className="wrn-4m__text">{item.text}</p>
            </div>
            {art && (
              <div className="wrn-4m__media" aria-hidden="true">
                <img src={art.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: art.pos }} />
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/* ---------- מרחב ההתרעה: ציר זמן ----------
   שלושת המצבים שבשקף 35, כל אחד כמסלול על ציר זמן שמסתיים באירוע:
   פרק זמן מדויק (מקטע חד), פרק זמן יחסי (מקטע שתחילתו מטושטשת), ומרחב
   שאי אפשר לאמוד (מקטע מקווקו). ההסברים — הפסקאות עצמן, כטקסט חי. */
export function SpaceTimeline({ lanes }) {
  const kinds = ['exact', 'relative', 'unknown']
  return (
    <ol className="wrn-space">
      {lanes.map((text, i) => (
        <li key={i} className={`wrn-space__lane wrn-space__lane--${kinds[i]}`}>
          <span className="wrn-space__axis" aria-hidden="true">
            <span className="wrn-space__now" />
            <span className="wrn-space__bar" />
            <span className="wrn-space__event">
              <Icon name="flag" size={18} />
            </span>
          </span>
          <p className="wrn-space__text">{text}</p>
        </li>
      ))}
    </ol>
  )
}

/* ---------- מוכנות הכוחות מול יכולות האיסוף ----------
   שני המצבים שבשקף 36 כבחירה (radio), ומדים שמראים את היחס ההפוך שהשקף
   מתאר: ככל שהמוכנות גבוהה יותר נדרש פחות מגע איסופי, ולהפך. */
export function ReadinessBalance({ title, levels, meters }) {
  const name = useId()
  const [level, setLevel] = useState(0)
  return (
    <div className={`wrn-ready wrn-ready--${level === 0 ? 'high' : 'low'}`}>
      <div className="wrn-ready__pick">
        <OptionGroup
          name={name}
          legend={title}
          legendClass="wrn-sub"
          layout="stack"
          options={levels.map((l) => (
            <span key={l.label} className="wrn-ready__opt">
              <strong>{l.label}</strong>
              <span>{l.text}</span>
            </span>
          ))}
          value={level}
          onChange={setLevel}
        />
      </div>
      <div className="wrn-ready__meters">
        {meters.map((m, i) => (
          <div key={m} className={`wrn-ready__meter wrn-ready__meter--${i === 0 ? 'force' : 'intel'}`}>
            <span className="wrn-ready__track" aria-hidden="true">
              <span className="wrn-ready__fill" />
            </span>
            <span className="wrn-ready__name">{m}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- לשוניות ----------
   שתי לשוניות נגישות (tablist): חצים עוברים ביניהן, והלוח מציג את התוכן
   של הלשונית שנבחרה. משמש להשוואה בין הפתעה בסיסית להפתעה מצבית. */
export function ToggleTabs({ label, items }) {
  const base = useId()
  const [active, setActive] = useState(0)
  const refs = useRef([])
  const onKey = (e) => {
    const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (active + step + items.length) % items.length
    setActive(next)
    refs.current[next]?.focus()
  }
  return (
    <div className="wrn-tabs">
      <div className="wrn-tabs__list" role="tablist" aria-label={label}>
        {items.map((item, i) => (
          <button
            key={item.label}
            type="button"
            role="tab"
            ref={(el) => {
              refs.current[i] = el
            }}
            id={`${base}-tab-${i}`}
            className={`wrn-tabs__tab${i === active ? ' is-on' : ''}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="wrn-tabs__panel" role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${active}`} tabIndex={0}>
        {items[active].body}
      </div>
    </div>
  )
}
