import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { markDone, useSaved } from '../../progress/progress'
import { ui } from '../../data/ui'
import { Paras } from './base'
import { LensGlyph, SurpriseCompass } from './figures'
import { LanirLens } from './LanirLens'
import '../../styles/c1-lanir-lens.css'
import '../../styles/c1-cases-photos.css'
/* תמונות חמשת האירועים (720×540) */
import caseSinai from '../../assets/cases/case-1960-sinai.webp'
import caseBerlin from '../../assets/cases/case-1989-berlin.webp'
import caseTowers from '../../assets/cases/case-2001-twin-towers.webp'
import caseLibya from '../../assets/cases/case-2003-libya.webp'
import caseElections from '../../assets/cases/case-2006-elections.webp'
import '../../styles/c1-affinities-bg.css'
import '../../styles/c1-warning.css'
import { withExampleLabel } from '../../../../components/ExampleLabel/ExampleLabel'

/* הרכיבים האינטראקטיביים של פרק 1. בכולם: כפתורי button אמיתיים, לוח
   קריאה קבוע שאינו משנה את גובה העמוד בהחלפה (כל הלוחות יושבים באותו תא
   ורק הנבחר נראה), ושום פעולה שמזיזה את הגלילה או את המיקוד מעצמה. */

/* ---------- שלוש הזיקות להתרעה ----------
   "התרעה" במרכז, ושלושת העקרונות האחרים סביבה. Grid של שתי עמודות: התרשים
   מימין ועמודת ההסבר משמאלו (במסך צר מדי — מתחתיו). הלחיצה על עיקרון
   מדגישה את הקו שמחבר אותו אל המרכז ומציגה את הזיקה בכרטיס ההסבר. */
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

      {/* עמודת ההסבר — משמאל לתרשים (העמודה השנייה ב-RTL), במיקום רגיל
          בתוך ה-Grid. שטחה שמור גם לפני בחירה, כך שהתרשים אינו זז. לפני
          בחירה מוצגת בה רק הנחיה קטנה; עם הבחירה הראשונה מופיע הכרטיס
          (שקיפות ותזוזה קטנה בתוך העמודה). כל ההסברים יושבים באותו תא
          בכרטיס, ולכן גודלו קבוע והבחירה מחליפה רק את התוכן שבו. */}
      <div className="c1-aff__details">
        <p className={`c1-aff__idle${active == null ? ' is-on' : ''}`} aria-hidden={active != null}>
          {ui.choosePrinciple}
        </p>
        <div className={`c1-aff__card${active == null ? '' : ' is-visible'}`}>
          <div className="c1-stack c1-aff__panels" aria-live="polite">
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
      </div>
    </div>
  )
}

/* ---------- התרעה והפתעה — שתי עדשות ומצפן ----------
   כל תוכן המקטע בפריסת Grid אחת של שתי עמודות (‎.c1-surprise__layout):
   - עמודת הטקסט (62%, מימין): הכותרת, פסקאות הפתיחה, שני הכפתורים
     (aria-pressed) וההסבר של הנבחר.
   - עמודת האיור (38%, משמאל): המצפן בלבד, ממורכז בה אופקית ואנכית.
   הכותרת מוצגת כאן (Sec עם titleInside), כדי שתהיה בעמודת הטקסט. כל
   ההסברים יושבים באותו תא (‎.c1-stack), כך שהחלפת הבחירה אינה משנה את גובה
   העמודה — והמצפן אינו זז. */
export function SurpriseLenses({ label, items, title, titleId, intro }) {
  const base = useId()
  const [active, setActive] = useState(0)
  const kinds = ['basic', 'situational']

  return (
    <div className="c1-surprise__layout">
      <div className="c1-surprise__text">
        {title ? (
          <h2 className="c1-title" id={titleId}>
            {title}
          </h2>
        ) : null}
        {intro ? <Paras paras={intro} className="c1-prose--wide" /> : null}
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
      </div>
      <div className="c1-surprise__visual">
        <SurpriseCompass turn={active} />
      </div>
    </div>
  )
}

/* ---------- מודל לניר — ציר התפתחות ----------
   ארבעת השלבים על ציר אחד, ושלב אחד מוצג בכל פעם: שמו, ההסבר, הדוגמה,
   הכיתובים שבאיור והתרשים עם הכיתובים שלו. כל ארבעת השלבים נשארים
   ב-DOM (באותו תא), כך שהמעבר אינו משנה את גובה העמוד; השלב שנבחר נשמר
   (useSaved), ולכן אינו מתאפס בגלילה, במעבר בין פרקים או ברענון. */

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

      {/* מימין ההסבר של השלב (כל ארבעת השלבים באותו תא), משמאל עדשת
          התצפית — איור אחד לכל השלבים, שמשתנה לפי השלב שנבחר */}
      <div className="c1-lanir__body">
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
          </article>
        ))}
      </div>
        <LanirLens stage={active} title={stages[active].chartTitle} titleId={`${base}-chart`} />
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

/* תמונת האירוע בראש כל כרטיס — לפי השנה, לא לפי המיקום ברשימה */
const CASE_ART = {
  1960: { src: caseSinai, alt: 'כוחות מצריים נעים בתוך חצי האי סיני' },
  1989: { src: caseBerlin, alt: 'התמוטטות חומת ברלין וברית המועצות' },
  2001: { src: caseTowers, alt: 'קו הרקיע של ניו יורק ומגדלי התאומים' },
  2003: { src: caseLibya, alt: 'מתקן מחקר גרעיני בלוב' },
  2006: { src: caseElections, alt: 'קלפי והצבעה בבחירות לרשות הפלסטינית' },
}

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
          const year = yearOf(c.name)
          const art = CASE_ART[year]
          return (
            <li key={c.slide} className={`c1-cases__item${read ? ' is-read' : ''}${on ? ' is-on' : ''}`}>
              <span className="c1-cases__year" aria-hidden="true">
                {yearOf(c.name)}
              </span>
              <span className="c1-cases__dot" aria-hidden="true" />
              <button type="button" className={`c1-case c1-case--${year}${on ? ' is-on' : ''}${read ? ' is-read' : ''}`} aria-expanded={on} aria-controls={panelId} onClick={() => open(i)}>
                <span className="c1-case__art">
                  {art ? <img className="c1-case__img" src={art.src} alt={art.alt} width="720" height="540" loading="lazy" decoding="async" draggable="false" /> : null}
                </span>
                <span className="c1-case__body">
                  <span className="c1-case__name">{c.name}</span>
                  {/* השורה שמורה גם לפני הקריאה (בלתי נראית), כדי שהופעת
                      "נקרא" לא תשנה את גובה הכרטיסים */}
                  <span className={`c1-case__read${read ? '' : ' is-pending'}`} aria-hidden={read ? undefined : 'true'}>
                    <Icon name="check" size={14} />
                    {ui.caseRead}
                  </span>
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

/* ---------- סוגי ההתרעות — ארבעה כרטיסים ----------
   כרטיס לכל סוג: אייקון עגול מימין, שם הסוג בכותרת מודגשת, ומתחתיו
   הדוגמה שבטבלת המקור. כותרת העמודה "דוגמה" משמשת כתווית, והמילה
   "דוגמה:" מודגשת לפי הכלל של האתר (withExampleLabel). אין כאן הסבר
   נפרד לכל סוג — בטבלת המקור יש רק שם ודוגמה. */
const TYPE_ICONS = ['globe', 'target', 'radar', 'chart']
const TYPE_TONES = ['turq', 'gold', 'gold', 'turq']

export function TypeCards({ head, rows }) {
  return (
    <ul className="c1-tcards">
      {rows.map(([type, example], i) => (
        <li key={type} className={`c1-tcard c1-tcard--${TYPE_TONES[i % TYPE_TONES.length]}`}>
          <span className="c1-tcard__icon" aria-hidden="true">
            <Icon name={TYPE_ICONS[i % TYPE_ICONS.length]} size={22} />
          </span>
          <div className="c1-tcard__body">
            <h4 className="c1-tcard__title">{type}</h4>
            <p className="c1-tcard__ex">{withExampleLabel(`${head[1]}: ${example}`)}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/* ---------- "אין התרעה בחלל ריק" — תרשים שיח קמ״ן–מפקד ----------
   הפסקה כפי שהיא: המשפט הפותח (עד הנקודתיים) הוא כותרת המשנה, וארבעת
   חלקי השיח שאחריו הם ארבעת הרכיבים סביב המרכז — מימין לשמאל, לפי סדרם
   בפסקה. הפיצול נעשה לפי הפיסוק של הפסקה עצמה (אחרי הנקודתיים, בפסיק
   ובוי"ו החיבור); בכותרות הרכיבים יורד סימן הפיסוק שבסופן, ובשני יורדת
   וי"ו החיבור ("מה אתה נדרש לעשות"). אם המבנה אינו כצפוי — הפסקה
   מוצגת כפסקה אחת. התרשים סטטי: בלי לחיצה, hover או מצב נבחר. */
const BEAT_ICONS = ['eye', 'target', 'clock', 'scale']

export function WarningDialogue({ text, center, link }) {
  const at = text.indexOf(': ')
  const lead = at < 0 ? text : text.slice(0, at + 1)
  const beats =
    at < 0
      ? []
      : text
          .slice(at + 2)
          .split(/(?<=,)\s+|\s+(?=ו\S+\s)/)
          .filter(Boolean)

  if (beats.length !== BEAT_ICONS.length) return <p className="c1-dlg__plain">{text}</p>

  const labels = beats.map((b, i) => {
    const t = b.replace(/[,.]$/, '')
    return i === 1 ? t.replace(/^ו/, '') : t
  })

  return (
    <div className="c1-dlg">
      <h3 className="c1-dlg__lead">{lead}</h3>

      <div className="c1-dlg__radar">
        {/* המרכז — עיגול כחול כהה בתוך טבעות רדאר דקות */}
        <div className="c1-dlg__center">
          <svg className="c1-dlg__rings" viewBox="0 0 280 280" aria-hidden="true" focusable="false">
            <circle className="c1-dlg__ring c1-dlg__ring--dash" cx="140" cy="140" r="132" />
            <circle className="c1-dlg__ring" cx="140" cy="140" r="112" />
            <path className="c1-dlg__arc c1-dlg__arc--gold" d="M140 8 A132 132 0 0 1 268 108" />
            <path className="c1-dlg__arc c1-dlg__arc--turq" d="M20 192 A132 132 0 0 0 110 269" />
            <path className="c1-dlg__tick" d="M140 0v22M140 258v22" />
            <circle className="c1-dlg__blip c1-dlg__blip--gold" cx="232" cy="74" r="3.5" />
            <circle className="c1-dlg__blip c1-dlg__blip--turq" cx="58" cy="210" r="3.5" />
          </svg>
          <div className="c1-dlg__hub">
            <span className="c1-dlg__hubIcon" aria-hidden="true">
              <Icon name="radar" size={22} />
            </span>
            {center.map((line) => (
              <span key={line} className="c1-dlg__hubLine">
                {line}
              </span>
            ))}
          </div>
        </div>

        <ol className="c1-dlg__nodes">
          {labels.map((label, i) => (
            <li key={label} className={`c1-dlg__node c1-dlg__node--${i + 1}`}>
              <span className="c1-dlg__icon" aria-hidden="true">
                <Icon name={BEAT_ICONS[i]} size={30} />
              </span>
              <span className="c1-dlg__label">{label}</span>
            </li>
          ))}
        </ol>
      </div>

      {link ? <p className="c1-dlg__link">{link}</p> : null}
    </div>
  )
}
