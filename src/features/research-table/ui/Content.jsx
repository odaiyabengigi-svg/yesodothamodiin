import { useState } from 'react'
import { draft, source, STATIONS } from '../content'
import { useResearch } from '../state'
import SortActivity from './SortActivity'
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
 * אזור התוכן שמתחת לסצנה. נפתח רק אחרי בחירת תחנה (או בתמונה
 * המודיעינית), ברוחב התוכן הרגיל של העמוד — בלי גלילה פנימית.
 * key לפי המצב: כל תחנה נפתחת מחדש באנימציה עדינה מלמטה.
 */
export default function Content({ headRef }) {
  const { state } = useResearch()
  const { mode } = state
  if (mode === 'overview') return null
  return (
    <div className="rt-content" key={mode}>
      {STATIONS.includes(mode) ? <Station id={mode} headRef={headRef} /> : <Summary headRef={headRef} />}
    </div>
  )
}

function Station({ id, headRef }) {
  return (
    <article className="rt-station" aria-labelledby="rt-station-title">
      <header className="rt-content__head">
        <h3 className="rt-content__title" id="rt-station-title" tabIndex={-1} ref={headRef}>
          {source[id].title}
        </h3>
        <p className="rt-content__tagline">{draft[id].tagline}</p>
      </header>

      <About id={id} />

      <section className="rt-activity" aria-labelledby="rt-activity-title">
        <h4 className="rt-activity__title" id="rt-activity-title">
          {ui.activity}
        </h4>
        <p className="rt-activity__lead">{draft[id].instruction}</p>
        {id === 'systemic' ? <Systemic /> : null}
        {id === 'scientific' ? <SortActivity /> : null}
        {id === 'humanistic' ? <Humanistic /> : null}
      </section>
    </article>
  )
}

/** עיקרון · דרך עבודה · דוגמה — שלושה אזורים לרוחב, מופרדים בקו דק.
    בהתחלה המשפט הראשון של כל אחד; "הצגת ההסבר המלא" פותח את כולם במקום */
function About({ id }) {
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
