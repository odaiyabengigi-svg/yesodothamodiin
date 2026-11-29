import { useEffect, useRef, useState } from 'react'
import { draft, source, STATIONS } from '../content'
import { isComplete, useResearch } from '../state'
import HypothesisCheck from './HypothesisCheck'
import Icon, { STATION_ICON } from './icons'

const ui = draft.ui
const KEYS = ['principle', 'method', 'example']

/* המשפט האחרון בפסקת הפתיחה שבמקור — סוגר את התמונה המודיעינית */
const NO_SINGLE_WAY = source.intro.slice(source.intro.indexOf('אין גישה'))

/** המשפט הראשון, ומה שאחריו. נקודה כפולה ("וכדומה..") נשארת במשפט */
function split(text) {
  const m = text.match(/^(.+?[.!?])\s+(.+)$/s)
  return m ? { first: m[1], rest: m[2] } : { first: text, rest: '' }
}

/**
 * רכיב התוכן היחיד של המקטע — יושב ב-panel שמימין לסצנה ומחליף את
 * תוכנו לפי המצב: overview, systemic, scientific, humanistic, summary.
 * כותרת המקטע (h2) מופיעה בו פעם אחת: גדולה במסך הכניסה, ותווית קטנה
 * מעל שם הגישה בתוך תחנה. key לפי המצב — כל מצב נכנס בהתפוגגות עדינה.
 */
export default function ApproachContent({ headRef }) {
  const { state } = useResearch()
  const { mode } = state
  const station = STATIONS.includes(mode) ? mode : null
  return (
    <div className="rt-panel__inner" key={mode}>
      <h2 className={`rt-title${mode === 'overview' ? '' : ' rt-title--small'}`} id="approaches-title">
        {source.title}
      </h2>
      {mode === 'overview' ? <Overview headRef={headRef} /> : null}
      {station ? <Station id={station} headRef={headRef} /> : null}
      {mode === 'summary' ? <Summary headRef={headRef} /> : null}
    </div>
  )
}

/* ---------------- מסך הכניסה ---------------- */
function Overview({ headRef }) {
  const { state, dispatch } = useResearch()
  const all = STATIONS.every((s) => isComplete(state, s))
  return (
    <>
      <span className="rt-rule" aria-hidden="true" />
      <p className="rt-subtitle" tabIndex={-1} ref={headRef}>
        {draft.overview.subtitle}
      </p>
      <p className="rt-lead">{source.intro}</p>
      {source.hint ? <p className="rt-hintline">{source.hint}</p> : null}
      <ul className="rt-stations">
        {STATIONS.map((s) => {
          const done = isComplete(state, s)
          /* התחנה המדעית: מצב ריחוף משלה (isScientificHovered), מעודכן רק כשהוא משתנה */
          const sci = s === 'scientific'
          const setHover = (on) => () =>
            sci
              ? state.isScientificHovered !== on && dispatch({ type: 'scientific-hover', on })
              : dispatch({ type: 'hover', station: on ? s : null })
          const hover = sci ? state.isScientificHovered : state.hovered === s
          return (
            <li key={s}>
              <button
                type="button"
                className={`rt-station-btn${hover ? ' is-hover' : ''}`}
                onPointerEnter={setHover(true)}
                onPointerLeave={setHover(false)}
                onFocus={setHover(true)}
                onBlur={setHover(false)}
                onClick={() => dispatch({ type: 'open', station: s })}
              >
                <span className="rt-station-btn__icon">
                  <Icon name={STATION_ICON[s]} size={22} />
                </span>
                <span className="rt-station-btn__text">
                  <strong>{source[s].title}</strong>
                  <span>{draft[s].tagline}</span>
                </span>
                {done ? (
                  <span className="rt-station-btn__done">
                    <Icon name="check" size={14} />
                    <span className="sr-only">{ui.done}</span>
                  </span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>
      {all ? (
        <button type="button" className="btn rt-cta" onClick={() => dispatch({ type: 'summary' })}>
          {ui.toSummary}
        </button>
      ) : null}
    </>
  )
}

/* ---------------- תחנה ---------------- */
function Station({ id, headRef }) {
  return (
    <article className="rt-station" aria-labelledby="rt-station-title">
      <header className="rt-content__head">
        <span className="rt-rule" aria-hidden="true" />
        <h3 className="rt-content__title" id="rt-station-title" tabIndex={-1} ref={headRef}>
          {source[id].title}
        </h3>
        <p className="rt-content__tagline">{draft[id].tagline}</p>
      </header>

      {/* הגישה המדעית בשני שלבים, ורק אחד מהם מוצג בכל רגע:
          learn — עיקרון, דרך עבודה ודוגמה, ואז "התחלת בדיקת ההשערות";
          practice — בדיקת ההשערה בלבד. */}
      {id === 'scientific' ? <Scientific /> : <About id={id} />}

      {id !== 'scientific' ? (
        <section className="rt-activity" aria-labelledby="rt-activity-title">
          <h4 className="rt-activity__title" id="rt-activity-title">
            {ui.activity}
          </h4>
          <p className="rt-activity__lead">{draft[id].instruction}</p>
          {id === 'systemic' ? <Systemic /> : null}
          {id === 'humanistic' ? <Humanistic /> : null}
        </section>
      ) : null}
    </article>
  )
}

/* ---------------- הגישה המדעית: הסבר ← בדיקת השערה ---------------- */
function Scientific() {
  const { state, dispatch } = useResearch()
  const phase = state.scientificPhase
  const learn = draft.scientific.learn
  const box = useRef(null)
  const first = useRef(true)

  /* במעבר בין השלבים: ה-panel חוזר לראשו והמיקוד עובר לתחילת השלב החדש.
     הסצנה אינה נטענת מחדש והמצלמה אינה זזה — משתנה רק התוכן כאן. */
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const panel = box.current?.closest('.rt-panel')
    if (panel && getComputedStyle(panel).overflowY !== 'visible') panel.scrollTop = 0
    box.current?.querySelector('[data-phase-start]')?.focus({ preventScroll: true })
  }, [phase])

  return (
    <div className="rt-phase" key={phase} ref={box}>
      {phase === 'learn' ? (
        <>
          <dl className="rt-learn">
            {KEYS.map((k) => (
              <div className="rt-learn__item" key={k}>
                <dt className="rt-about__label" tabIndex={k === 'principle' ? -1 : undefined} data-phase-start={k === 'principle' ? '' : undefined}>
                  {source.labels[k]}
                </dt>
                <dd className="rt-about__text">{learn[k]}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="btn rt-learn__start" onClick={() => dispatch({ type: 'phase', phase: 'practice' })}>
            {learn.start}
            <Icon name="arrow" size={18} />
          </button>
        </>
      ) : (
        <section className="rt-activity rt-activity--first" aria-label={draft.scientific.game.title}>
          <button type="button" className="rt-backlink" data-phase-start="" onClick={() => dispatch({ type: 'phase', phase: 'learn' })}>
            <Icon name="arrow" size={16} className="rt-flip" />
            {learn.back}
          </button>
          <HypothesisCheck />
        </section>
      )}
    </div>
  )
}

/** עיקרון · דרך עבודה · דוגמה — זה מתחת לזה, מופרדים בקו דק. בהתחלה
    המשפט הראשון של כל אחד; "הצגת ההסבר המלא" פותח את כולם במקום.
    גישה עם fullText (הגישה המערכתית) מוצגת תמיד במלואה, בלי כפתור;
    חלק שהוא מערך מוצג כפסקאות נפרדות, וחלק שאין לו טקסט אינו מוצג. */
function About({ id }) {
  const s = source[id]
  if (s.fullText) return <AboutFull id={id} />
  return <AboutShort id={id} />
}

function AboutFull({ id }) {
  const s = source[id]
  const parts = KEYS.filter((k) => s[k]).map((k) => ({ k, paras: [].concat(s[k]) }))
  return (
    <section className="rt-about" aria-label={`${ui.about} — ${s.title}`}>
      <div className="rt-about__grid">
        {parts.map((p) => (
          <div className="rt-about__col" key={p.k}>
            <h4 className="rt-about__label">{source.labels[p.k]}</h4>
            {p.paras.map((text, i) => (
              <p className="rt-about__text" key={i}>
                {text}
              </p>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function AboutShort({ id }) {
  const [open, setOpen] = useState(false)
  const s = source[id]
  const parts = KEYS.map((k) => ({ k, ...split(s[k]) }))
  const long = parts.some((p) => p.rest)
  return (
    <section className="rt-about" aria-label={`${ui.about} — ${s.title}`}>
      <div className="rt-about__grid" id={`rt-about-${id}`}>
        {parts.map((p) => (
          <div className="rt-about__col" key={p.k}>
            <h4 className="rt-about__label">{source.labels[p.k]}</h4>
            <p className="rt-about__text">
              {p.first}
              {p.rest ? <span hidden={!open}> {p.rest}</span> : null}
            </p>
          </div>
        ))}
      </div>
      {long ? (
        <button type="button" className={`rt-more${open ? ' is-open' : ''}`} aria-expanded={open} aria-controls={`rt-about-${id}`} onClick={() => setOpen((o) => !o)}>
          {open ? ui.less : ui.more}
          <Icon name="chevron" size={16} />
        </button>
      ) : null}
    </section>
  )
}

/* ---------------- הגישה המערכתית ---------------- */
function Systemic() {
  const { state } = useResearch()
  const sys = draft.systemic
  const node = sys.nodes.find((n) => n.id === state.systemic.selected)
  const outer = sys.nodes.filter((n) => n.id !== sys.center)
  const seen = outer.filter((n) => state.systemic.visited.includes(n.id)).length
  const label = (id) => sys.nodes.find((n) => n.id === id)
  return (
    <div className="rt-block" aria-live="polite">
      {node ? (
        <div className="rt-node-detail">
          <div>
            <p className="rt-node-title">
              <Icon name={node.icon} size={20} />
              {node.label}
            </p>
            <p className="rt-text">{node.text}</p>
          </div>
          <div>
            <h5 className="rt-minihead">{sys.changesTitle}</h5>
            <ul className="rt-changes">
              {node.effects.map((e) => (
                <li key={e.to}>
                  <span className="rt-changes__icon">
                    <Icon name={label(e.to).icon} size={18} />
                  </span>
                  <span>
                    {e.text}
                    <small>{label(e.to).label}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
      <p className="rt-progress">{sys.progress(seen, outer.length)}</p>
      {seen === outer.length ? <p className="rt-done">{sys.done}</p> : null}
    </div>
  )
}

/* ---------------- הגישה ההומנית ---------------- */
function Humanistic() {
  const { state, dispatch } = useResearch()
  const hum = draft.humanistic
  const { layer, visited } = state.humanistic
  const current = hum.layers.find((l) => l.id === layer)
  return (
    <div className="rt-block">
      <p className="rt-question">
        <Icon name="question" size={20} />
        {hum.question}
      </p>
      <div className="rt-human">
        <div>
          <h5 className="rt-minihead">{hum.layersTitle}</h5>
          <ul className="rt-layers">
            {hum.layers.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  className={`rt-layer${layer === l.id ? ' is-on' : ''}${visited.includes(l.id) ? ' is-visited' : ''}`}
                  aria-pressed={layer === l.id}
                  onClick={() => dispatch({ type: 'layer', id: l.id })}
                >
                  <span className="rt-layer__icon">
                    <Icon name={l.icon} size={20} />
                  </span>
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="rt-read" aria-live="polite">
          <p className="rt-read__label">{hum.knownLabel}</p>
          <p className="rt-read__known">{hum.known}</p>
          <p className="rt-read__label">{hum.interpretLabel}</p>
          {current ? (
            <p className="rt-read__text">
              <b>{current.label}: </b>
              {current.text}
            </p>
          ) : (
            <p className="rt-small">{hum.pickLayer}</p>
          )}
        </div>
      </div>
      {hum.layers.every((l) => visited.includes(l.id)) ? <p className="rt-done">{hum.done}</p> : null}
    </div>
  )
}

/* ---------------- התמונה המודיעינית ---------------- */
function Summary({ headRef }) {
  const { dispatch } = useResearch()
  const sm = draft.summary
  return (
    <article className="rt-station" aria-labelledby="rt-station-title">
      <header className="rt-content__head">
        <span className="rt-rule" aria-hidden="true" />
        <h3 className="rt-content__title" id="rt-station-title" tabIndex={-1} ref={headRef}>
          {sm.title}
        </h3>
        <p className="rt-content__tagline">{sm.lead}</p>
      </header>
      <ul className="rt-picture">
        {sm.layers.map((l) => (
          <li key={l.id} className={`rt-picture__item rt-picture__item--${l.id}`}>
            <span className="rt-picture__icon">
              <Icon name={STATION_ICON[l.id]} size={22} />
            </span>
            <span>
              <strong>{source[l.id].title}</strong>
              {l.text}
            </span>
          </li>
        ))}
      </ul>
      <p className="rt-closing">{NO_SINGLE_WAY}</p>
      <button type="button" className="btn btn--ghost rt-cta" onClick={() => dispatch({ type: 'back' })}>
        {sm.revisit}
      </button>
    </article>
  )
}
