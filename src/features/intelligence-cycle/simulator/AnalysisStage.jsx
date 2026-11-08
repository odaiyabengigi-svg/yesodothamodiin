import { useEffect, useRef } from 'react'
import Icon from '../../../components/Icons/Icons'
import { research } from '../data/simulator'
import { currentItem, hypothesisById, itemById, researchPhase, roundFeedback, pictureCheck, sourceForItem } from './state'

/* שלב 3 — "בניית תמונת המצב": משימה אחת בכל פעם.
   בכל סבב (ידיעה אחת מתוך שש):
     א. איתור — לאיזה מוקד בזירה הידיעה נוגעת (הבחירה מדגישה את המוקד בזירה)
     ב. הסקה — מה אפשר להסיק ממנה (נחשף אחרי בחירת מוקד)
     המשוב מוצג בתוך הכרטיס אחרי "בדיקת הבחירה" (הכפתור הראשי של הלוח);
     ניסיון שגוי אינו מאפס דבר, והתשובה אינה נחשפת.
   אחרי כל הידיעות — ההשערה המסכמת והידיעות שתומכות בה; ואז כרטיס הסיום,
   שממנו הכפתור הראשי ממשיך להפצה. כל הבחירות — כפתורים אמיתיים, בלי גרירה. */
export default function AnalysisStage({ state, dispatch, readOnly }) {
  const phase = researchPhase(state)
  if (phase === 'complete' || readOnly) return <CompleteCard state={state} />
  if (phase === 'finalHypothesis') return <FinalCard state={state} dispatch={dispatch} />
  return <RoundCard state={state} dispatch={dispatch} />
}

/* ---------- סבב אחד: ידיעה → מוקד → מסקנה ---------- */
function RoundCard({ state, dispatch }) {
  const item = currentItem(state)
  const { index, location, conclusion } = state.analysis
  const total = research.items.length
  const done = state.results.round === 'good'
  const tried = state.results.round === 'off'
  const feedback = roundFeedback(state)
  const source = sourceForItem(state, item)
  const locationWrong = tried && location !== item.location
  const conclusionWrong = tried && !locationWrong

  return (
    <div className="icy-sim-round">
      <p className="icy-sim-round__counter">{research.counter(index + 1, total)}</p>
      <ol className="icy-sim-track" aria-label={research.trackLabel(state.analysis.completed.length, total)}>
        {research.items.map((it, i) => (
          <li key={it.id} className={`icy-sim-track__seg${i < index || (i === index && done) ? ' is-done' : i === index ? ' is-current' : ''}`}>
            <span className="sr-only">{research.counter(i + 1, total)}</span>
          </li>
        ))}
      </ol>

      {/* הידיעה */}
      <div className="icy-sim-report" key={item.id}>
        <span className="icy-sim-report__source" title={research.sourceLabel(source?.title ?? research.gapSource)}>
          <Icon name={source?.icon ?? 'search'} size={20} />
          <span className="sr-only">{research.sourceLabel(source?.title ?? research.gapSource)}. </span>
        </span>
        <p className="icy-sim-report__text">{item.text}</p>
      </div>

      {/* א. איתור */}
      <h4 className="icy-sim-part" id="icy-sim-locate">
        {research.locate}
      </h4>
      <div className="icy-sim-opts" role="group" aria-labelledby="icy-sim-locate">
        {item.options.map((id) => {
          const loc = research.locations[id]
          const selected = location === id
          return (
            <button
              key={id}
              type="button"
              className={['icy-sim-opt', selected && 'is-selected', selected && done && 'is-good', selected && locationWrong && 'is-warm'].filter(Boolean).join(' ')}
              aria-pressed={selected}
              disabled={done}
              onClick={() => dispatch({ type: 'locate', id })}
            >
              <span className="icy-sim-opt__mark" aria-hidden="true">
                {loc.poi ? (
                  <>
                    <svg viewBox="0 0 44 58" focusable="false">
                      <path d="M22 56C22 56 4 32.5 4 20a18 18 0 1 1 36 0c0 12.5-18 36-18 36Z" />
                    </svg>
                    <span>{loc.poi}</span>
                  </>
                ) : (
                  <i className="icy-sim-opt__route" />
                )}
              </span>
              <span className="icy-sim-opt__text">
                {loc.name}
                {loc.poi ? <span className="sr-only">, {research.pinLabel(loc.poi)}</span> : null}
              </span>
              <OptState selected={selected} good={selected && done} warm={selected && locationWrong} />
            </button>
          )
        })}
      </div>

      {/* ב. הסקה — נחשף אחרי בחירת מוקד */}
      {location ? (
        <div className="icy-sim-reveal">
          <h4 className="icy-sim-part" id="icy-sim-infer">
            {research.infer}
          </h4>
          <div className="icy-sim-opts" role="group" aria-labelledby="icy-sim-infer">
            {item.conclusions.map((c) => {
              const selected = conclusion === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  className={['icy-sim-opt', 'icy-sim-opt--text', selected && 'is-selected', selected && done && 'is-good', selected && conclusionWrong && 'is-warm'].filter(Boolean).join(' ')}
                  aria-pressed={selected}
                  disabled={done}
                  onClick={() => dispatch({ type: 'conclude', id: c.id })}
                >
                  <span className="icy-sim-opt__text">{c.text}</span>
                  <OptState selected={selected} good={selected && done} warm={selected && conclusionWrong} />
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      <Verdict feedback={feedback} />
    </div>
  )
}

/* מצב הכפתור אחרי בדיקה, לא בצבע בלבד: ✓ כשנכון, ~ כשכדאי לנסות שוב */
function OptState({ selected, good, warm }) {
  if (!selected || !(good || warm)) return null
  return (
    <span className="icy-sim-opt__state" aria-hidden="true">
      {good ? <Icon name="check" size={16} /> : '~'}
    </span>
  )
}

/* המשוב בתוך הכרטיס — aria-live; תמיד מוצג, גם כשריק, כדי שההכרזה תעבוד.
   הלוח נגלל בתוך עצמו, והכפתור הראשי דבוק לתחתיתו — לכן כשמשוב מופיע הלוח
   נגלל כך שהמשוב נראה מעל הכפתור (בלי תנועה כשהמשתמש ביקש להפחית תנועה) */
function Verdict({ feedback }) {
  const ref = useRef(null)
  const text = feedback?.text
  useEffect(() => {
    const el = ref.current
    const panel = el?.closest('.icy-sim-panel')
    if (!text || !panel) return
    const actions = panel.querySelector('.icy-sim-actions')
    const cover = actions ? actions.getBoundingClientRect().height : 0
    const over = el.getBoundingClientRect().bottom + 12 - (panel.getBoundingClientRect().bottom - cover)
    if (over > 0) panel.scrollBy({ top: over, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [text])
  return (
    <div className="icy-sim-verdict" role="status" aria-live="polite" ref={ref}>
      {feedback ? (
        <p className={`icy-sim-verdict__msg is-${feedback.tone}`}>
          <span className="icy-sim-verdict__icon" aria-hidden="true">
            {feedback.tone === 'good' ? <Icon name="check" size={16} /> : '~'}
          </span>
          <span>{feedback.text}</span>
        </p>
      ) : null}
    </div>
  )
}

/* ---------- ההשערה המסכמת והידיעות התומכות ---------- */
function FinalCard({ state, dispatch }) {
  const { hypothesis, supporting } = state.analysis
  const result = state.results.picture
  const check = result === 'off' ? pictureCheck(state) : null

  return (
    <div className="icy-sim-round icy-sim-final">
      <h4 className="icy-sim-final__title" id="icy-sim-hyp">
        {research.final.title}
      </h4>
      <p className="icy-sim-part__todo">{research.final.help}</p>
      <div className="icy-sim-opts" role="group" aria-labelledby="icy-sim-hyp">
        {research.final.hypotheses.map((h) => {
          const selected = hypothesis === h.id
          return (
            <button
              key={h.id}
              type="button"
              className={['icy-sim-opt', 'icy-sim-opt--big', selected && 'is-selected', selected && result === 'off' && 'is-warm'].filter(Boolean).join(' ')}
              aria-pressed={selected}
              onClick={() => dispatch({ type: 'chooseHypothesis', id: h.id })}
            >
              <span className="icy-sim-opt__text">{h.text}</span>
              <OptState selected={selected} warm={selected && result === 'off'} />
            </button>
          )
        })}
      </div>

      {hypothesis ? (
        <fieldset className="icy-sim-support icy-sim-reveal">
          <legend className="icy-sim-part">{research.final.supportTitle}</legend>
          <ul className="icy-sim-support__list">
            {research.items.map((it, i) => {
              const checked = supporting.includes(it.id)
              return (
                <li key={it.id}>
                  <label className={`icy-sim-support__row${checked ? ' is-selected' : ''}`}>
                    <input className="icy-sim-row__input" type="checkbox" checked={checked} onChange={() => dispatch({ type: 'toggleSupport', id: it.id })} />
                    <span className="icy-sim-row__box" aria-hidden="true">
                      {checked ? <Icon name="check" size={16} /> : null}
                    </span>
                    <span className="icy-sim-support__num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="icy-sim-support__text">{it.short}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      ) : null}

      <Verdict feedback={check ? { tone: 'warm', text: check.text } : null} />
    </div>
  )
}

/* ---------- תמונת המצב הושלמה ---------- */
function CompleteCard({ state }) {
  const h = hypothesisById(state.analysis.hypothesis)
  const n = state.analysis.supporting.filter((id) => itemById(id)?.supports).length
  return (
    <div className="icy-sim-round icy-sim-complete">
      <p className="icy-sim-complete__title">
        <Icon name="check" size={18} />
        {research.complete.title}
      </p>
      <p className="icy-sim-complete__text">{research.complete.text}</p>
      <ol className="icy-sim-flow" aria-label={research.complete.flow.join(' ← ')}>
        {research.complete.flow.map((step) => (
          <li key={step} className="icy-sim-flow__step">
            {step}
          </li>
        ))}
      </ol>
      {h ? (
        <p className="icy-sim-complete__picture">
          <strong>{h.text}</strong>
          <span>{research.complete.supportCount(n)}</span>
        </p>
      ) : null}
    </div>
  )
}
