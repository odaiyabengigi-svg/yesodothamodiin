import { useEffect, useRef } from 'react'
import { draft, source, STATIONS } from '../content'
import { hypothesisStates, isComplete, useResearch } from '../state'
import Icon, { STATION_ICON } from './icons'

const ui = draft.ui

/* המשפט האחרון בפסקת הפתיחה שבמקור — סוגר את התמונה המודיעינית */
const NO_SINGLE_WAY = source.intro.slice(source.intro.indexOf('אין גישה'))

/**
 * הפאנל שבצד ימין: כותרת המקטע, ובכל מצב — ההסבר, ההנחיה, המשוב של
 * האינטראקציה והטקסט המלא של הגישה מן המקור. כל מה שאפשר לעשות בסצנה
 * אפשר לעשות גם מכאן, במקלדת.
 */
export default function Panel({ panelRef }) {
  const { state, dispatch } = useResearch()
  const { mode } = state
  const head = useRef(null)
  const first = useRef(true)

  /* במעבר בין מצבים המיקוד עובר לכותרת החדשה, והגלילה הפנימית חוזרת לראש */
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    panelRef.current?.scrollTo?.({ top: 0 })
    head.current?.focus({ preventScroll: true })
  }, [mode, panelRef])

  const station = STATIONS.includes(mode) ? mode : null

  return (
    <aside className={`rt-panel rt-panel--${mode}`} ref={panelRef} dir="rtl">
      <div className="rt-panel__body">
        <h2 className={`rt-title${station || mode === 'summary' ? ' rt-title--small' : ''}`} id="approaches-title">
          {source.title}
        </h2>

        {mode === 'overview' ? <Overview head={head} /> : null}
        {station ? <Station id={station} head={head} /> : null}
        {mode === 'summary' ? <SummaryView head={head} /> : null}
      </div>

      {station ? (
        <footer className="rt-panel__foot">
          <span className="rt-count" dir="ltr">
            <b>{STATIONS.indexOf(station) + 1}</b> / {STATIONS.length}
          </span>
          <button type="button" className="rt-back" onClick={() => dispatch({ type: 'back' })}>
            {ui.back}
            <Icon name="arrow" size={22} />
          </button>
        </footer>
      ) : null}
    </aside>
  )
}

function Overview({ head }) {
  const { state, dispatch } = useResearch()
  const all = STATIONS.every((s) => isComplete(state, s))
  return (
    <>
      <span className="rt-rule" aria-hidden="true" />
      <p className="rt-subtitle" tabIndex={-1} ref={head}>
        {draft.overview.subtitle}
      </p>
      <p className="rt-text">{source.intro}</p>
      <p className="rt-label">{source.hint}</p>
      <ul className="rt-stations">
        {STATIONS.map((s) => {
          const done = isComplete(state, s)
          return (
            <li key={s}>
              <button
                type="button"
                className={`rt-station${state.hovered === s ? ' is-hover' : ''}${done ? ' is-done' : ''}`}
                onPointerEnter={() => dispatch({ type: 'hover', station: s })}
                onPointerLeave={() => dispatch({ type: 'hover', station: null })}
                onFocus={() => dispatch({ type: 'hover', station: s })}
                onBlur={() => dispatch({ type: 'hover', station: null })}
                onClick={() => dispatch({ type: 'open', station: s })}
              >
                <span className="rt-station__icon">
                  <Icon name={STATION_ICON[s]} size={22} />
                </span>
                <span className="rt-station__text">
                  <strong>{source[s].title}</strong>
                  <span>{draft[s].tagline}</span>
                </span>
                {done ? (
                  <span className="rt-station__done">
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

function StationHead({ id, head }) {
  return (
    <header className="rt-head">
      <span className="rt-rule rt-rule--top" aria-hidden="true" />
      <h3 className="rt-station-title" tabIndex={-1} ref={head}>
        {source[id].title}
      </h3>
      <p className="rt-tagline">{draft[id].tagline}</p>
      <span className="rt-rule" aria-hidden="true" />
      <p className="rt-instruction">{draft[id].instruction}</p>
    </header>
  )
}

function About({ id }) {
  const s = source[id]
  return (
    <section className="rt-about" aria-label={`${draft.ui.about} — ${s.title}`}>
      <h4 className="rt-about__title">{draft.ui.about}</h4>
      <dl>
        <dt>{source.labels.principle}</dt>
        <dd>{s.principle}</dd>
        <dt>{source.labels.method}</dt>
        <dd>{s.method}</dd>
        <dt>{source.labels.example}</dt>
        <dd>{s.example}</dd>
      </dl>
    </section>
  )
}

function Station({ id, head }) {
  return (
    <>
      <StationHead id={id} head={head} />
      {id === 'systemic' ? <Systemic /> : null}
      {id === 'scientific' ? <Scientific /> : null}
      {id === 'humanistic' ? <Humanistic /> : null}
      <About id={id} />
    </>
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
        <>
          <p className="rt-node-title">
            <Icon name={node.icon} size={20} />
            {node.label}
          </p>
          <p className="rt-text">{node.text}</p>
          <h4 className="rt-subhead">{sys.changesTitle}</h4>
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
        </>
      ) : null}
      <p className="rt-progress">{sys.progress(seen, outer.length)}</p>
      {seen === outer.length ? <p className="rt-done">{sys.done}</p> : null}
    </div>
  )
}

/* ---------------- הגישה המדעית ---------------- */
function Scientific() {
  const { state, dispatch } = useResearch()
  const sci = draft.scientific
  const { placements, picked, last } = state.scientific
  const hyp = hypothesisStates(placements)
  const standing = Object.values(hyp).includes('standing')
  const H = (id) => sci.hypotheses.find((h) => h.id === id)
  const R = (id) => sci.reports.find((r) => r.id === id)
  const unknown = sci.reports.some((r) => placements[r.id] && r.relation[placements[r.id]] === 'neutral')

  return (
    <div className="rt-block">
      <p className="rt-question">
        <Icon name="question" size={20} />
        {sci.question}
      </p>

      <div aria-live="polite">
        {last ? <p className={`rt-feedback rt-feedback--${R(last.report).relation[last.hyp]}`}>{sci.feedback[R(last.report).relation[last.hyp]](R(last.report).label, H(last.hyp).label)}</p> : null}
      </div>

      <h4 className="rt-subhead">{sci.resultsTitle}</h4>
      <ul className="rt-results">
        {sci.hypotheses.map((h) => (
          <li key={h.id} className={`rt-result rt-result--${hyp[h.id]}`}>
            <span className="rt-result__icon">
              <Icon name={hyp[h.id] === 'refuted' ? 'close' : hyp[h.id] === 'open' ? 'question' : 'check'} size={18} />
            </span>
            <span>
              {sci.status[hyp[h.id]](h.label)}
              <small>{h.text}</small>
            </span>
          </li>
        ))}
        {unknown ? (
          <li className="rt-result rt-result--unknown">
            <span className="rt-result__icon">
              <Icon name="question" size={18} />
            </span>
            <span>{sci.status.unknown}</span>
          </li>
        ) : null}
      </ul>
      {standing ? <p className="rt-done">{sci.conclusion}</p> : null}

      <h4 className="rt-subhead">{sci.reportsTitle}</h4>
      <p className="rt-small">{sci.keyboard}</p>
      <ul className="rt-reports">
        {sci.reports.map((r) => {
          const at = placements[r.id]
          return (
            <li key={r.id}>
              <button
                type="button"
                id={`rt-report-${r.id}`}
                className={`rt-report${picked === r.id ? ' is-picked' : ''}${at ? ' is-placed' : ''}`}
                aria-pressed={picked === r.id}
                onClick={() => dispatch({ type: 'pick', id: r.id })}
              >
                <strong>{r.label}</strong>
                <span>{r.text}</span>
                {at ? <em>{H(at).label}</em> : null}
              </button>
              {picked === r.id ? (
                <div className="rt-targets" role="group" aria-label={r.label}>
                  {sci.hypotheses.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className="rt-target"
                      onClick={() => {
                        dispatch({ type: 'place', report: r.id, hyp: h.id })
                        /* כפתורי האפשרויות נעלמים — המיקוד חוזר אל הידיעה עצמה */
                        requestAnimationFrame(() => document.getElementById(`rt-report-${r.id}`)?.focus())
                      }}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>

      <h4 className="rt-subhead">{sci.explainTitle}</h4>
      {sci.explain.map((p) => (
        <p className="rt-text" key={p}>
          {p}
        </p>
      ))}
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
      <h4 className="rt-subhead">{hum.layersTitle}</h4>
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
      {hum.layers.every((l) => visited.includes(l.id)) ? <p className="rt-done">{hum.done}</p> : null}
    </div>
  )
}

/* ---------------- התמונה המודיעינית ---------------- */
function SummaryView({ head }) {
  const { dispatch } = useResearch()
  const sm = draft.summary
  return (
    <>
      <header className="rt-head">
        <span className="rt-rule rt-rule--top" aria-hidden="true" />
        <h3 className="rt-station-title" tabIndex={-1} ref={head}>
          {sm.title}
        </h3>
        <span className="rt-rule" aria-hidden="true" />
      </header>
      <p className="rt-text">{sm.lead}</p>
      <ul className="rt-picture">
        {sm.layers.map((l) => (
          <li key={l.id} className={`rt-picture__item rt-picture__item--${l.id}`}>
            <span className="rt-station__icon">
              <Icon name={STATION_ICON[l.id]} size={20} />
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
    </>
  )
}
