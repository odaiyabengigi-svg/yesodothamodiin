import { useEffect, useRef } from 'react'
import SiteIcon from '../../../components/Icons/Icons'
import { content, STEPS } from '../content'
import { allLayersOn, CORRECT_ROUTE, isDone, ROUTES, useCampaign } from '../state'
import Icon, { Reticle } from './icons'

const LAYER_ICON = { capabilities: 'capabilities', connections: 'connections', weaknesses: 'warning' }

/**
 * הפאנל הימני, לפי תמונות הייחוס: למעלה ההתקדמות, כותרת גדולה וקו זהב,
 * ההסבר והפעולה של השלב, משוב — ובתחתית כפתור ההמשך, שתמיד גלוי. כל
 * פעולה על המפה זמינה כאן גם ככפתור HTML (מקלדת, קוראי מסך, מסך מגע).
 * ריחוף על כפתור כאן מאיר את הכלי שעל המפה.
 */
export default function Panel({ headRef, onContinue }) {
  const { state, dispatch, hover } = useCampaign()
  const { phase } = state
  const hov = (id) => ({
    onPointerEnter: () => hover.set('dom', id),
    onPointerLeave: () => hover.clear('dom', id),
    onFocus: () => hover.set('dom', id),
    onBlur: () => hover.clear('dom', id),
  })

  const step = content.steps[phase]
  const title = phase === 'intro' ? content.intro.title : phase === 'summary' ? content.summary.title : step.title

  /* סימון התורפה בכפתור שבפאנל: הכפתור יורד, והמיקוד עובר לכפתור ההמשך
     שמופיע באותו רגע — כך מי שמנווט במקלדת אינו מאבד את מקומו */
  const cta = useRef(null)
  const markedHere = useRef(false)
  useEffect(() => {
    if (state.weakFound && markedHere.current) cta.current?.focus({ preventScroll: true })
    markedHere.current = false
  }, [state.weakFound])

  return (
    <div className={`cpt-panel cpt-panel--${phase}`} dir="rtl">
      <div className="cpt-panel__head">
        <Progress phase={phase} />
        {phase !== 'intro' ? (
          <button type="button" className="cpt-back" onClick={() => dispatch({ type: 'back' })}>
            <Icon name="arrowBack" size={18} />
            {content.ui.back}
          </button>
        ) : null}
      </div>

      <div className="cpt-panel__body">
        <div className="cpt-phase" key={phase}>
          <h3 className="cpt-step-title" id="cpt-step-title" tabIndex={-1} ref={headRef}>
            {title}
          </h3>
          <span className="cpt-rule" aria-hidden="true" />
          {phase === 'intro' ? (
            <>
              <Reticle className="cpt-illustration" />
              <p className="cpt-lead">{content.intro.text}</p>
            </>
          ) : null}
          {phase === 'goal' ? <Goal state={state} dispatch={dispatch} hov={hov} /> : null}
          {phase === 'boundaries' ? <Boundaries state={state} dispatch={dispatch} hov={hov} /> : null}
          {phase === 'weaknesses' ? <Weaknesses state={state} dispatch={dispatch} hov={hov} onMark={() => (markedHere.current = true)} /> : null}
          {phase === 'concept' ? <Concept state={state} dispatch={dispatch} hov={hov} /> : null}
          {phase === 'summary' ? <Summary /> : null}
        </div>
      </div>

      <div className="cpt-panel__foot">
        {phase === 'intro' ? (
          <button type="button" className="cpt-cta" onClick={() => dispatch({ type: 'start' })}>
            {content.intro.cta}
            <Icon name="arrow" size={20} />
          </button>
        ) : null}
        {STEPS.includes(phase) && isDone(state, phase) ? (
          <button type="button" className="cpt-cta cpt-appear" ref={cta} onClick={() => dispatch({ type: 'next' })}>
            {step.cta}
            <Icon name="arrow" size={20} />
          </button>
        ) : null}
        {phase === 'summary' ? (
          <>
            <button type="button" className="cpt-cta" onClick={onContinue}>
              {content.summary.continue}
              <Icon name="arrow" size={20} />
            </button>
            <button type="button" className="cpt-restart" onClick={() => dispatch({ type: 'restart' })}>
              <Icon name="restart" size={18} />
              {content.summary.restart}
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}

/* "שלב 1 מתוך 4" ונקודות מחוברות בקו. מסך הפתיחה הוא הכניסה לשלב 1 */
function Progress({ phase }) {
  const summary = phase === 'summary'
  const i = phase === 'intro' ? 0 : STEPS.indexOf(phase)
  return (
    <div className="cpt-progress">
      <p className="cpt-progress__text">{summary ? content.ui.progressDone : content.progress(i + 1, STEPS.length)}</p>
      <ol className="cpt-progress__dots" aria-hidden="true">
        {STEPS.map((s, k) => (
          <li key={s} className={summary || k < i ? 'is-done' : k === i ? 'is-current' : ''} />
        ))}
      </ol>
    </div>
  )
}

function Feedback({ text, tone = 'good', id }) {
  const ref = useRef(null)
  const shown = useRef(`${text}|${id}`)
  /* משוב חדש נגלל אל תוך גוף הפאנל, כדי שלא יישאר מתחת לקצה הגלוי.
     (משוב שכבר היה כשחוזרים לשלב — אינו גולל) */
  useEffect(() => {
    const key = `${text}|${id}`
    if (key === shown.current) return
    shown.current = key
    if (!text || !ref.current) return
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    ref.current.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
  }, [text, id])
  return (
    <p className={`cpt-feedback${text ? ` is-${tone}` : ''}`} aria-live="polite" ref={ref}>
      {text ? (
        <span key={id}>
          {tone === 'good' ? <SiteIcon name="check" size={18} /> : null}
          {text}
        </span>
      ) : null}
    </p>
  )
}

/* ---------- שלב 1 — מטרת המערכה ---------- */
function Goal({ state, dispatch, hov }) {
  const t = content.steps.goal
  const done = state.goalSet
  return (
    <>
      <p className="cpt-text">{t.text}</p>
      <button
        type="button"
        className={`cpt-card cpt-action${done ? ' is-done' : ''}`}
        aria-disabled={done || undefined}
        onClick={() => dispatch({ type: 'goal/set' })}
        {...hov('objective')}
      >
        <span className="cpt-ring cpt-ring--gold">{done ? <SiteIcon name="check" size={20} /> : <SiteIcon name="target" size={20} />}</span>
        <span className="cpt-card__label">{done ? content.ui.objectivePlaced : content.ui.placeObjective}</span>
      </button>
      {!done ? <p className="cpt-hint">{content.ui.orMapObjective}</p> : null}
      <Feedback text={done ? t.feedback : ''} />
    </>
  )
}

/* ---------- שלב 2 — גבולות המערכה ---------- */
function Boundaries({ state, dispatch, hov }) {
  const t = content.steps.boundaries
  const both = state.space && state.time
  const items = [
    { id: 'space', label: t.space, icon: 'bounds', on: state.space, action: 'space/set', hover: 'area' },
    { id: 'time', label: t.time, icon: 'clock', on: state.time, action: 'time/set', hover: 'time' },
  ]
  return (
    <>
      <p className="cpt-text">{t.text}</p>
      <div className="cpt-cards" role="group" aria-label={t.title}>
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            className={`cpt-card cpt-select${it.on ? ' is-on' : ''}`}
            aria-pressed={it.on}
            onClick={() => dispatch({ type: it.action })}
            {...hov(it.hover)}
          >
            <span className="cpt-ring cpt-ring--teal">
              <SiteIcon name={it.icon} size={20} />
            </span>
            <span className="cpt-card__label">{it.label}</span>
            <span className="cpt-card__state">
              {it.on ? (
                <>
                  <SiteIcon name="check" size={16} />
                  {content.ui.selected}
                </>
              ) : null}
            </span>
          </button>
        ))}
      </div>
      {!state.space ? <p className="cpt-hint">{content.ui.orMapArea}</p> : null}
      <Feedback text={both ? t.feedback : ''} />
    </>
  )
}

/* ---------- שלב 3 — זיהוי תורפות ויכולות ---------- */
function Weaknesses({ state, dispatch, hov, onMark }) {
  const t = content.steps.weaknesses
  const all = allLayersOn(state)
  const found = state.weakFound
  const action = useRef(null)
  const wasAll = useRef(all)
  /* כשהשכבה השלישית נדלקת, כפתור הסימון מופיע — ונגלל אל תוך הפאנל */
  useEffect(() => {
    if (all && !wasAll.current && action.current) {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
      action.current.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
    }
    wasAll.current = all
  }, [all])
  return (
    <>
      <p className="cpt-text">{t.text}</p>
      <p className="cpt-instruction" id="cpt-layers-label">
        {t.instruction}
      </p>
      <div className="cpt-cards" role="group" aria-labelledby="cpt-layers-label">
        {t.layers.map((l) => {
          const on = state.layers[l.id]
          return (
            <button
              key={l.id}
              type="button"
              role="switch"
              aria-checked={on}
              className={`cpt-card cpt-switch cpt-switch--${l.id}${on ? ' is-on' : ''}`}
              onClick={() => dispatch({ type: 'layer/toggle', id: l.id })}
              {...hov(`layer:${l.id}`)}
            >
              <span className={`cpt-ring cpt-ring--${l.id === 'capabilities' ? 'gold' : l.id === 'connections' ? 'teal' : 'coral'}`}>
                <Icon name={LAYER_ICON[l.id]} size={20} />
              </span>
              <span className="cpt-card__label">{l.label}</span>
              <span className="cpt-switch__track" aria-hidden="true">
                <span className="cpt-switch__knob" />
              </span>
            </button>
          )
        })}
      </div>
      {/* אחרי הסימון הכפתור מפנה את מקומו לכרטיס "התצפית שלי" (כמו בתמונת
          הייחוס). מי שסימן בכפתור עצמו — המיקוד שלו עובר לכפתור ההמשך */}
      {all || found ? (
        <div className="cpt-observe cpt-appear">
          <p className="cpt-observe__label">
            <Icon name="note" size={20} />
            {content.ui.observation}
          </p>
          {!found ? (
            <>
              <button
                ref={action}
                type="button"
                className="cpt-card cpt-action cpt-action--coral"
                onClick={() => {
                  onMark()
                  dispatch({ type: 'weak/identify' })
                }}
                {...hov('weak')}
              >
                <span className="cpt-ring cpt-ring--coral">
                  <Icon name="warning" size={20} />
                </span>
                <span className="cpt-card__label">{content.ui.markWeakPoint}</span>
              </button>
              <p className="cpt-hint">{content.ui.orMapWeak}</p>
            </>
          ) : null}
          <Feedback text={found ? t.feedback : ''} tone="note" />
        </div>
      ) : (
        <Feedback text="" />
      )}
    </>
  )
}

/* ---------- שלב 4 — עיצוב הרעיון ---------- */
function Concept({ state, dispatch, hov }) {
  const t = content.steps.concept
  const solved = state.route === CORRECT_ROUTE
  const text = solved ? t.right : state.lastRoute ? t.wrong : ''
  return (
    <>
      <p className="cpt-text">{t.text}</p>
      <p className="cpt-instruction" id="cpt-routes-label">
        {t.instruction}
      </p>
      <ul className="cpt-cards cpt-routes" aria-labelledby="cpt-routes-label">
        {ROUTES.map((id) => {
          const r = content.routes[id]
          const tried = state.routeTried.includes(id)
          const right = solved && state.route === id
          return (
            <li key={id}>
              <button
                type="button"
                className={`cpt-card cpt-route${tried ? ' is-tried' : ''}${right ? ' is-right' : ''}${solved && !right ? ' is-muted' : ''}`}
                aria-disabled={solved || undefined}
                onClick={() => dispatch({ type: 'route/choose', id })}
                {...hov(`route:${id}`)}
              >
                <span className="cpt-route__letter" aria-hidden="true">
                  {r.letter}
                </span>
                <span className="cpt-route__text">
                  <span className="cpt-route__head">
                    <span className="cpt-route__name">{r.label}</span>
                    <span className="cpt-route__where">{r.where}</span>
                  </span>
                  {tried || right ? (
                    <span className="cpt-route__state">
                      {right ? <SiteIcon name="check" size={16} /> : null}
                      {right ? content.ui.routeRight : content.ui.routeTried}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <Feedback text={text} tone={solved ? 'good' : 'soft'} id={state.attempts} />
    </>
  )
}

/* ---------- הסיכום ---------- */
function Summary() {
  const t = content.summary
  const ring = { goal: 'gold', boundaries: 'teal', weaknesses: 'coral', concept: 'teal' }
  return (
    <>
      <ul className="cpt-summary">
        {t.rows.map((r) => (
          <li key={r.id} className={`cpt-summary__row cpt-summary__row--${r.id}`}>
            <span className={`cpt-ring cpt-ring--${ring[r.id]}`} aria-hidden="true">
              {r.icon === 'target' || r.icon === 'bounds' ? <SiteIcon name={r.icon} size={22} /> : <Icon name={r.icon} size={22} />}
            </span>
            <span className="cpt-summary__text">
              <strong>{r.title}</strong>
              <span>{r.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="cpt-statement">
        <span className="cpt-statement__icon" aria-hidden="true">
          <Icon name="lightbulb" size={30} />
        </span>
        <strong>{t.statement}</strong>
      </p>
    </>
  )
}
