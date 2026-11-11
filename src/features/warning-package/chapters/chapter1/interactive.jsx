import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { markDone, useSaved } from '../../progress/progress'
import { ui } from '../../data/ui'
import { Paras } from './base'
import { CasePlate, GapFigure, LensGlyph } from './figures'

/* הרכיבים האינטראקטיביים של פרק 1. בכולם: כפתורי button אמיתיים, לוח
   קריאה קבוע שאינו משנה את גובה העמוד בהחלפה (כל הלוחות יושבים באותו תא
   ורק הנבחר נראה), ושום פעולה שמזיזה את הגלילה או את המיקוד מעצמה. */

/* ---------- "מה נלמד?" — ציר תוכן ----------
   ארבעת הנושאים על ציר אחד: אופקי במסך רחב, אנכי במסך צר. כל נושא הוא
   קישור אל המקטע שלו בפרק. בלי מספור ובלי תיאורים — רק מה שבשקף. */
export function LearnAxis({ labelledBy, items }) {
  return (
    <nav className="c1-axis" aria-labelledby={labelledBy}>
      <ul className="c1-axis__list">
        {items.map((item) => (
          <li key={item.to} className="c1-axis__item">
            <a className="c1-axis__link" href={`#${item.to}`}>
              <span className="c1-axis__node" aria-hidden="true" />
              <span className="c1-axis__label">{item.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ---------- ארבעת עקרונות הביטחון — מעגל סביב מוקד ----------
   ארבעה מקטעים של טבעת, כל אחד כפתור; הלחיצה מציגה את מלוא התוכן של
   העיקרון בלוח שלצד המעגל (מתחתיו במסך צר). */
export function PrincipleRing({ label, center, items }) {
  const base = useId()
  const [active, setActive] = useState(null)

  return (
    <div className="c1-ring">
      <div className="c1-ring__dial" role="group" aria-label={label}>
        {items.map((item, i) => {
          const on = i === active
          return (
            <button
              key={item.title}
              type="button"
              className={`c1-ring__seg c1-ring__seg--${i + 1}${on ? ' is-on' : ''}`}
              aria-expanded={on}
              aria-controls={`${base}-panel-${i}`}
              onClick={() => setActive(i)}
            >
              <span className="c1-ring__segLabel">{item.title}</span>
            </button>
          )
        })}
        <span className="c1-ring__hub">
          <span>{center}</span>
        </span>
      </div>

      <div className="c1-stack c1-ring__panels" aria-live="polite">
        <p className={`c1-stack__item c1-placeholder${active == null ? ' is-on' : ''}`}>{ui.chooseItem}</p>
        {items.map((item, i) => (
          <div key={item.title} id={`${base}-panel-${i}`} className={`c1-stack__item c1-panel${i === active ? ' is-on' : ''}`} role="region" aria-labelledby={`${base}-title-${i}`}>
            <h3 className="c1-panel__title" id={`${base}-title-${i}`}>
              {item.title}
            </h3>
            <Paras paras={item.paras} />
            <p className="c1-example">{item.example}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- שלוש הזיקות להתרעה ----------
   "התרעה" במרכז, ושלושת העקרונות האחרים סביבה. הלחיצה על עיקרון מדגישה
   את הקו שמחבר אותו אל המרכז ומציגה את הזיקה בלוח הקבוע שלצד התרשים. */
const MAP_W = 400
const MAP_H = 340
const HUB = [200, 196]
const NODES = [
  [200, 44],
  [318, 292],
  [82, 292],
]
const pct = ([x, y]) => ({ left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` })

export function AffinityMap({ label, center, nodeLabels, items }) {
  const base = useId()
  const [active, setActive] = useState(null)

  return (
    <div className="c1-aff">
      <div className="c1-aff__map" role="group" aria-label={label}>
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true" focusable="false">
          <circle className="c1-aff__orbit" cx={HUB[0]} cy={HUB[1]} r="150" />
          {NODES.map(([x, y], i) => (
            <line key={i} className={`c1-aff__link${i === active ? ' is-on' : ''}`} x1={HUB[0]} y1={HUB[1]} x2={x} y2={y} />
          ))}
        </svg>
        <span className="c1-aff__hub" style={pct(HUB)}>
          {center}
        </span>
        {items.map((item, i) => {
          const on = i === active
          return (
            <button
              key={item.title}
              type="button"
              className={`c1-aff__node${on ? ' is-on' : ''}`}
              style={pct(NODES[i])}
              aria-expanded={on}
              aria-controls={`${base}-panel-${i}`}
              onClick={() => setActive(i)}
            >
              {nodeLabels[i]}
            </button>
          )
        })}
      </div>

      <div className="c1-stack c1-aff__panels" aria-live="polite">
        <p className={`c1-stack__item c1-placeholder${active == null ? ' is-on' : ''}`}>{ui.chooseItem}</p>
        {items.map((item, i) => (
          <div key={item.title} id={`${base}-panel-${i}`} className={`c1-stack__item c1-panel${i === active ? ' is-on' : ''}`} role="region" aria-labelledby={`${base}-title-${i}`}>
            <h3 className="c1-panel__title" id={`${base}-title-${i}`}>
              {item.title}
            </h3>
            <Paras paras={item.paras} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- שתי ההפתעות — שתי עדשות ----------
   שני כפתורים גדולים (aria-pressed); הנבחר מציג את ההגדרה שלו. */
export function SurpriseLenses({ label, items }) {
  const base = useId()
  const [active, setActive] = useState(0)
  const kinds = ['basic', 'situational']

  return (
    <div className="c1-lenses">
      <div className="c1-lenses__pick" role="group" aria-label={label}>
        {items.map((item, i) => {
          const on = i === active
          return (
            <button
              key={item.title}
              type="button"
              id={`${base}-lens-${i}`}
              className={`c1-lens${on ? ' is-on' : ''}`}
              aria-pressed={on}
              aria-controls={`${base}-panel-${i}`}
              onClick={() => setActive(i)}
            >
              <LensGlyph kind={kinds[i]} />
              <span className="c1-lens__title">{item.title}</span>
              <span className="c1-lens__mark" aria-hidden="true">
                <Icon name="check" size={16} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="c1-stack c1-lenses__panels" aria-live="polite">
        {items.map((item, i) => (
          <div key={item.title} id={`${base}-panel-${i}`} className={`c1-stack__item c1-lensPanel${i === active ? ' is-on' : ''}`} role="region" aria-labelledby={`${base}-lens-${i}`}>
            <Paras paras={item.paras} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- מודל לניר — ציר התפתחות ----------
   ארבעת השלבים על ציר אחד, ושלב אחד מוצג בכל פעם: שמו, ההסבר, הדוגמה,
   הכיתובים שבאיור והתרשים עם הכיתובים שלו. כל ארבעת השלבים נשארים
   ב-DOM (באותו תא), כך שהמעבר אינו משנה את גובה העמוד; השלב שנבחר נשמר
   (useSaved), ולכן אינו מתאפס בגלילה, במעבר בין פרקים או ברענון. */
const chartLabels = ([failure, basic, situational, assessment, reality]) => ({ failure, basic, situational, assessment, reality })

export function LanirModel({ id, label, stages }) {
  const base = useId()
  const [saved, setSaved] = useSaved(id, 0)
  const active = Math.min(Math.max(Number(saved) || 0, 0), stages.length - 1)
  const names = stages.map((s) => s.title)
  const go = (i) => setSaved(Math.min(Math.max(i, 0), stages.length - 1))

  return (
    <div className="c1-lanir">
      <ol className="c1-lanir__axis" aria-label={label}>
        {stages.map((s, i) => {
          const on = i === active
          return (
            <li key={s.slide} className={`c1-lanir__step${on ? ' is-on' : ''}${i < active ? ' is-past' : ''}`}>
              <button type="button" className="c1-lanir__node" aria-current={on ? 'step' : undefined} aria-expanded={on} aria-controls={`${base}-stage-${i}`} onClick={() => go(i)}>
                <span className="c1-lanir__num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="c1-lanir__name">{s.title}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="c1-stack c1-lanir__stack">
        {stages.map((s, i) => (
          <article key={s.slide} id={`${base}-stage-${i}`} className={`c1-stack__item c1-stage${i === active ? ' is-on' : ''}`} aria-labelledby={`${base}-stage-title-${i}`} data-source-slide={s.slide}>
            <div className="c1-stage__text">
              <h3 className="c1-stage__title" id={`${base}-stage-title-${i}`}>
                {s.title}
              </h3>
              <Paras paras={s.paras} />
              <h4 className="c1-stage__sub">{s.exampleTitle}</h4>
              <Paras paras={s.example} />
              {s.art?.length ? (
                <div className="c1-art">
                  <h4 className="c1-stage__sub">{s.artTitle}</h4>
                  {s.art.map((g, gi) => (
                    <div key={gi} className="c1-art__group">
                      {g.label ? <p className="c1-art__label">{g.label}</p> : null}
                      <ul className="c1-art__lines">
                        {g.lines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            <GapFigure labels={chartLabels(s.chart)} stages={names} active={i} title={s.chartTitle} titleId={`${base}-chart-${i}`} />
          </article>
        ))}
      </div>

      <div className="c1-lanir__nav">
        <button type="button" className="btn btn--ghost" onClick={() => go(active - 1)} disabled={active === 0}>
          <Icon name="chevron" size={18} className="c1-ico--prev" />
          {ui.prev}
        </button>
        <p className="c1-lanir__count" aria-live="polite">
          <span className="sr-only">{`${names[active]} — `}</span>
          {ui.stageOf(active + 1, stages.length)}
        </p>
        <button type="button" className="btn" onClick={() => go(active + 1)} disabled={active === stages.length - 1}>
          {ui.next}
          <Icon name="chevron" size={18} className="c1-ico--next" />
        </button>
      </div>
    </div>
  )
}

/* ---------- מקרי הבוחן — מפת אירועים על ציר זמן ----------
   חמשת האירועים על ציר זמן (אופקי במסך רחב, רשימה אנכית במסך צר): שנה,
   לוח ושם. הלחיצה פותחת את מלוא האירוע באזור קריאה רחב מתחת לציר — לא
   בחלון קופץ. אותו מצב שמור ואותו כלל השלמה כמו קודם: שני אירועים לפחות. */
const yearOf = (text) => text.match(/\d{4}/)?.[0] ?? ''

export function CaseTimeline({ id, cases, minimum = 2 }) {
  const panelId = useId()
  const [state, setState] = useSaved(id, { opened: [], current: null })
  const reader = useRef(null)
  const current = state.current == null ? null : cases[state.current]

  useEffect(() => {
    if (state.opened.length >= minimum) markDone(id)
  }, [state.opened.length, minimum, id])

  const open = (i) => {
    setState((s) => ({ opened: s.opened.includes(i) ? s.opened : [...s.opened, i], current: i }))
    requestAnimationFrame(() => {
      reader.current?.focus({ preventScroll: true })
      reader.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }

  return (
    <div className="c1-cases">
      <ol className="c1-cases__axis">
        {cases.map((c, i) => {
          const on = state.current === i
          const read = state.opened.includes(i)
          return (
            <li key={c.slide} className={`c1-cases__item${read ? ' is-read' : ''}${on ? ' is-on' : ''}`}>
              <span className="c1-cases__year" aria-hidden="true">
                {yearOf(c.name)}
              </span>
              <span className="c1-cases__dot" aria-hidden="true" />
              <button type="button" className={`c1-case${on ? ' is-on' : ''}${read ? ' is-read' : ''}`} aria-expanded={on} aria-controls={panelId} onClick={() => open(i)}>
                <span className="c1-case__art">
                  <CasePlate index={i} />
                </span>
                <span className="c1-case__body">
                  <span className="c1-case__name">{c.name}</span>
                  {read ? (
                    <span className="c1-case__read">
                      <Icon name="check" size={14} />
                      {ui.caseRead}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <p className="c1-cases__count" aria-live="polite">
        {ui.casesOpened(state.opened.length, cases.length)}
      </p>

      <div className="c1-cases__reader" id={panelId} ref={reader} tabIndex={-1} role="region" aria-label={current?.title}>
        {current ? (
          <article key={current.slide} className="c1-doc" data-source-slide={current.slide}>
            <header className="c1-doc__head">
              <h3 className="c1-doc__title">{current.title}</h3>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setState((s) => ({ ...s, current: null }))}>
                {ui.closeCase}
              </button>
            </header>
            {current.parts.map((part) => (
              <section key={part.title} className="c1-doc__part">
                <h4 className="c1-doc__partTitle">{part.title}</h4>
                <Paras paras={part.paras} />
              </section>
            ))}
          </article>
        ) : null}
      </div>
    </div>
  )
}

/* ---------- סוגי ההתרעות — ארבע שורות גדולות ----------
   אותה טבלה ואותם נתונים: סוג ההתרעה מימין, הדוגמה משמאל, וקו דק שמקשר
   ביניהם. נשארת טבלה לכל דבר (role מפורש, כי התצוגה אינה תצוגת טבלה),
   ובמסך צר כל שורה מוצגת זו מתחת לזו עם כותרת העמודה מעל כל תא. */
export function TypeRows({ caption, head, rows }) {
  return (
    <table className="c1-types" role="table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup">
        <tr role="row">
          {head.map((h) => (
            <th key={h} role="columnheader" scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(([type, example]) => (
          <tr key={type} role="row">
            <th role="rowheader" scope="row" data-label={head[0]}>
              <span className="c1-types__icon" aria-hidden="true">
                <Icon name="radar" size={22} />
              </span>
              <span>{type}</span>
            </th>
            <td role="cell" data-label={head[1]}>
              <span>{example}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* ---------- "אין התרעה בחלל ריק" — הדגשה טיפוגרפית ----------
   הפסקה כפי שהיא, בפריסה של שיח: המשפט הפותח, ואחריו ארבעת חלקי השיח
   שבהמשך הפסקה — כל חלק בתא משלו. הפיצול נעשה לפי הפיסוק של הפסקה עצמה
   (אחרי הנקודתיים, בפסיק ובוי"ו החיבור); שום מילה אינה משתנה, ואם המבנה
   אינו כצפוי — הפסקה מוצגת כפסקה אחת מודגשת. */
const BEAT_ICONS = ['eye', 'target', 'clock', 'scale']

export function DialogueLine({ text }) {
  const at = text.indexOf(': ')
  const lead = at < 0 ? text : text.slice(0, at + 1)
  const beats =
    at < 0
      ? []
      : text
          .slice(at + 2)
          .split(/(?<=,)\s+|\s+(?=ו\S+\s)/)
          .filter(Boolean)

  if (beats.length !== BEAT_ICONS.length) return <p className="c1-say c1-say--plain">{text}</p>

  return (
    <p className="c1-say">
      <span className="c1-say__lead">{lead}</span>{' '}
      <span className="c1-say__beats">
        {beats.map((beat, i) => (
          <span key={i} className="c1-say__beat">
            <span className="c1-say__icon" aria-hidden="true">
              <Icon name={BEAT_ICONS[i]} size={24} />
            </span>
            <span className="c1-say__text">{beat}</span>{' '}
          </span>
        ))}
      </span>
    </p>
  )
}
