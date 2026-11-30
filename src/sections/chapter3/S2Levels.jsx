import { Fragment, useRef, useState } from 'react'
import Icon from '../../components/Icons/Icons'
import { levels, operational as op, tactical as tac } from '../../data/chapter3'
import { national as nat, strategic as str } from '../../data/chapter2'
import opImage from '../../assets/images/תמונה מודיעין אופרטיבי.png'
import './chapter3.css'

/* עמוד 5 — רמות המודיעין, ועמו פירוט הרמה שנבחרה.

   מסך אחד: הכותרת, בורר של ארבע הרמות (tablist) ומתחתיו הפירוט של
   הרמה הפעילה, כשהאיור של המודיעין האופרטיבי יושב משמאלו. הרמות
   מסודרות כסדרן בקובץ — מן הלאומית אל המבצעית — ולכן ב-RTL הלאומית
   בימין, והחצים שבין הרמות פונים שמאלה: מן הרחבה אל הממוקדת.

   אין כאן טקסט חדש מלבד שני כיתובי ההכוונה שבנתונים. הפירוט של כל
   רמה נלקח, מילה במילה, מן המקום שבו הוא כבר כתוב באתר:

     לאומי, אסטרטגי     data/chapter2 (פרק 2)
     אופרטיבי, מבצעי    data/chapter3 (הפרק הזה)

   לשלושת הצרכנים של המודיעין האופרטיבי יש בנתונים פירוק לפריטים עם
   אייקון; בשאר הרמות הצרכנים כתובים כמשפט אחד, והוא מוצג כמות שהוא. */

/* פסקת הצרכנים של המודיעין האופרטיבי נפתחת בצמד המילים הזה, וזה החלק
   היחיד בה שמודגש. הפיצול נעשה מן הטקסט שבנתונים ולא מנוסח מחדש: אם
   הפתיח ישתנה שם, הפסקה תוצג במלואה בלי הדגשה. */
const NOTE_LEAD = 'בשנים האחרונות'
const noteRest = op.consumersNote.startsWith(NOTE_LEAD)
  ? op.consumersNote.slice(NOTE_LEAD.length)
  : null

const byId = (list, id) => list.find((item) => item.id === id)

const natGoal = byId(nat.rows, 'goal')
const natWho = byId(nat.rows, 'who')
const strGoal = byId(str.board.nodes, 'goal')
const strWho = byId(str.board.nodes, 'who')
const tacGoal = byId(tac.rows, 'purpose')
const tacWho = byId(tac.rows, 'who')

const DETAILS = {
  national: {
    title: nat.title,
    purposeLabel: natGoal.label,
    purpose: natGoal.text,
    consumersTitle: natWho.label,
    consumersText: natWho.text,
  },
  strategic: {
    title: str.board.centerLabel,
    purposeLabel: strGoal.title,
    purpose: strGoal.lead,
    consumersTitle: strWho.title,
    consumersText: strWho.lead,
  },
  operational: {
    title: op.title,
    purposeLabel: op.purposeLabel,
    purpose: op.purpose,
    consumersTitle: op.consumersTitle,
    consumers: op.consumers,
    note: true,
  },
  tactical: {
    title: tac.title,
    purposeLabel: tacGoal.label,
    purpose: tacGoal.text,
    consumersTitle: tacWho.label,
    consumersText: tacWho.text,
  },
}

const tabId = (id) => `ch3-level-tab-${id}`
const panelId = (id) => `ch3-level-panel-${id}`
const hintId = (id) => `ch3-level-hint-${id}`

/* חץ דק שפונה שמאלה. במסך צר ה-CSS מסובב אותו כלפי מטה. */
function Arrow() {
  return (
    <svg viewBox="0 0 28 12" width="28" height="12" fill="none" focusable="false">
      <path
        d="M27 6H2M7 1 2 6l5 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function S2Levels() {
  const items = levels.items
  const [activeId, setActiveId] = useState(levels.defaultId)
  const tabRefs = useRef({})

  const hints = {
    [items[0].id]: levels.widestHint,
    [items[items.length - 1].id]: levels.focusedHint,
  }

  /* מקשי החצים עוברים בין הרמות. ב-RTL הרמה הבאה נמצאת משמאל, ולכן
     חץ שמאלה (וחץ מטה, לרשימה האנכית שבטלפון) מתקדם וחץ ימינה חוזר. */
  const onKeyDown = (event) => {
    const index = items.findIndex((item) => item.id === activeId)
    let next = null
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = (index + 1) % items.length
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
      next = (index - 1 + items.length) % items.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    if (next === null) return
    event.preventDefault()
    const id = items[next].id
    setActiveId(id)
    /* preventScroll: המעבר בין הרמות אינו מזיז את העמוד */
    tabRefs.current[id]?.focus({ preventScroll: true })
  }

  return (
    <section className="section section--white lvl" id={levels.id} aria-labelledby="ch3-levels-title">
      <div className="container lvl__wrap">
        <header className="lvl__head">
          <h2 className="section-title lvl__title" id="ch3-levels-title">
            {levels.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        {/* משפט ההנחיה — ממורכז מעל שורת הרמות, בלי מסגרת */}
        <p className="lvl__lead">{levels.chooseHint}</p>

        {/* הבורר. כל רמה היא כפתור אמיתי; החצים והכיתובים אינם לשוניות,
            ולכן החצים מוסתרים מקורא המסך והכיתוב נמסר כתיאור הכפתור. */}
        <div className="lvl__tabs" role="tablist" aria-label={levels.title} onKeyDown={onKeyDown}>
          {items.map((item, i) => {
            const active = item.id === activeId
            const hint = hints[item.id]
            return (
              <Fragment key={item.id}>
                {i > 0 && (
                  <span className="lvl__arrow" style={{ '--lvl-col': 2 * i }} aria-hidden="true">
                    <Arrow />
                  </span>
                )}
                <div
                  className={`lvl__cell lvl__cell--${item.id}`}
                  style={{ '--lvl-col': 2 * i + 1 }}
                  role="presentation"
                >
                  <button
                    type="button"
                    role="tab"
                    id={tabId(item.id)}
                    className={`lvl__btn${active ? ' is-active' : ''}`}
                    aria-selected={active}
                    aria-controls={panelId(item.id)}
                    aria-describedby={hint ? hintId(item.id) : undefined}
                    tabIndex={active ? 0 : -1}
                    ref={(el) => {
                      tabRefs.current[item.id] = el
                    }}
                    onClick={() => setActiveId(item.id)}
                  >
                    {item.title}
                  </button>
                  {hint && (
                    <span className="lvl__hint" id={hintId(item.id)}>
                      {hint}
                    </span>
                  )}
                </div>
              </Fragment>
            )
          })}
        </div>

        <div className="lvl__detail">
          {/* ארבעת הפירוטים יושבים באותו תא, זה על זה, ורק הפעיל נראה:
              גובה האזור הוא גובה הארוך שבהם, ולכן המעבר בין הרמות אינו
              משנה את גובה המסך ואינו מזיז את מה שמתחתיו. */}
          <div className="lvl__panels">
            {items.map((item) => {
              const d = DETAILS[item.id]
              const active = item.id === activeId
              return (
                <div
                  key={item.id}
                  role="tabpanel"
                  id={panelId(item.id)}
                  aria-labelledby={tabId(item.id)}
                  aria-hidden={!active}
                  tabIndex={active ? 0 : -1}
                  className={`lvl__panel${active ? ' is-active' : ''}`}
                >
                  <h3 className="lvl__name">{d.title}</h3>

                  <p className="lvl__label">{d.purposeLabel}</p>
                  <p className="lvl__text">{d.purpose}</p>

                  <h4 className="lvl__label">{d.consumersTitle}</h4>
                  {d.consumers ? (
                    /* הצרכנים בשורה אחת, מופרדים בקו זהב דק. האייקון
                       דקורטיבי בלבד. */
                    <ul className="lvl__consumers">
                      {d.consumers.map((c) => (
                        <li className="lvl__consumer" key={c.id}>
                          <span className="lvl__consumerIcon" aria-hidden="true">
                            <Icon name={c.icon} size={24} />
                          </span>
                          {c.title}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="lvl__text">{d.consumersText}</p>
                  )}

                  {d.note && (
                    <p className="lvl__text lvl__note">
                      {noteRest === null ? (
                        op.consumersNote
                      ) : (
                        <>
                          <strong className="lvl__noteLead">{NOTE_LEAD}</strong>
                          {noteRest}
                        </>
                      )}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* האיור — דקורטיבי בלבד: כל מה שהוא מראה כתוב בטקסט שלצדו */}
          <div className="lvl__art" aria-hidden="true">
            <img className="lvl__img" src={opImage} alt="" draggable="false" />
          </div>
        </div>
      </div>
    </section>
  )
}
