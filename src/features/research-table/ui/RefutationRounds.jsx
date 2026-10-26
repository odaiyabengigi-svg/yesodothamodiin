import { useEffect, useRef } from 'react'
import { draft } from '../content'
import { canChoose, hypothesisStates, NONE, useResearch } from '../state'
import Icon from './icons'

const sci = draft.scientific
const g = sci.game
const FEEDBACK_ID = 'rt-rounds-feedback'

/**
 * "סבבי הפרכה" — הפעילות של הגישה המדעית.
 *
 * ידיעה אחת בכל סבב. השאלה: איזו אפשרות הידיעה מפריכה? ארבע תשובות —
 * שלוש האפשרויות ו"אינה מפריכה אף אפשרות". אפשר לענות כאן או בלחיצה על
 * האפשרות בשולחן האור; שתי הדרכים שולחות את אותה פעולה (rounds/answer).
 * אפשרות שהופרכה נשארת על השולחן, חלשה ועם חותמת "הופרכה", ואינה ניתנת
 * לבחירה בסבבים הבאים. תשובה שגויה אינה פוסלת דבר. בסוף — האפשרות
 * שנותרה מוארת בטורקיז.
 */
export default function RefutationRounds() {
  const { state, dispatch } = useResearch()
  const r = state.scientific
  const hyp = hypothesisStates(r)
  const total = sci.hypotheses.length
  const activeCount = sci.hypotheses.filter((h) => hyp[h.id] !== 'refuted').length
  const report = sci.reports[r.currentEvidenceIndex]
  const label = (id) => sci.hypotheses.find((h) => h.id === id)?.label
  const nextRef = useRef(null)
  const topRef = useRef(null)

  /* אחרי תשובה נכונה המיקוד עובר ל"לידיעה הבאה"; בסבב חדש — לראש הסבב */
  useEffect(() => {
    if (r.isAnswered) nextRef.current?.focus({ preventScroll: true })
  }, [r.isAnswered])
  const firstRound = useRef(true)
  useEffect(() => {
    if (firstRound.current) {
      firstRound.current = false
      return
    }
    topRef.current?.focus({ preventScroll: true })
  }, [r.currentEvidenceIndex, r.isCompleted])

  const hover = (id) => dispatch({ type: 'rounds/hover', id })

  if (r.isCompleted) {
    const standing = sci.hypotheses.filter((h) => hyp[h.id] === 'standing')
    return (
      <div className="rt-rounds">
        <h4 className="rt-rounds__title" tabIndex={-1} ref={topRef}>
          {g.title}
        </h4>
        <p className="rt-rounds__meta">{g.active(activeCount, total)}</p>

        <ul className="rt-rounds__final">
          {sci.hypotheses.map((h) => (
            <li key={h.id} className={`rt-final rt-final--${hyp[h.id]}`}>
              <span className="rt-final__name">
                <strong>{h.label}</strong> {h.text}
              </span>
              {hyp[h.id] === 'refuted' ? <span className="rt-stamp-text">{g.refuted}</span> : <Icon name="check" size={18} />}
            </li>
          ))}
        </ul>

        {standing.length ? <p className="rt-rounds__remains">{g.remains}</p> : null}
        <p className="rt-rounds__lesson">{g.lesson}</p>

        <div className="rt-rounds__actions">
          <button type="button" className="btn rt-rounds__btn" onClick={() => dispatch({ type: 'rounds/reset' })}>
            {g.retry}
          </button>
          <button type="button" className="btn btn--ghost rt-rounds__btn" onClick={() => dispatch({ type: 'back' })}>
            {draft.ui.back}
          </button>
        </div>
      </div>
    )
  }

  const feedbackText =
    r.feedback === 'correct' ? g.correct(label(r.selectedHypothesis)) : r.feedback === 'neutral' ? g.neutral : r.feedback === 'wrong' ? g.wrong : ''

  const option = (id, text, sub) => {
    const refuted = id !== NONE && hyp[id] === 'refuted'
    const pressed = r.selectedHypothesis === id
    const disabled = !canChoose(r, id)
    return (
      <li key={id}>
        <button
          type="button"
          className={`rt-option${pressed ? ' is-pressed' : ''}${pressed && r.feedback === 'wrong' ? ' is-wrong' : ''}${refuted ? ' is-refuted' : ''}`}
          aria-pressed={pressed}
          aria-describedby={FEEDBACK_ID}
          disabled={disabled}
          onClick={() => dispatch({ type: 'rounds/answer', choice: id })}
          onPointerEnter={() => id !== NONE && hover(id)}
          onPointerLeave={() => hover(null)}
          onFocus={() => id !== NONE && hover(id)}
          onBlur={() => hover(null)}
        >
          <span className="rt-option__text">
            <strong>{text}</strong>
            {sub ? <span>{sub}</span> : null}
          </span>
          {refuted ? <span className="rt-stamp-text">{g.refuted}</span> : null}
        </button>
      </li>
    )
  }

  return (
    <div className="rt-rounds">
      <p className="rt-question">
        <Icon name="question" size={20} />
        {sci.question}
      </p>

      <div className="rt-rounds__bar">
        <h4 className="rt-rounds__title" tabIndex={-1} ref={topRef}>
          {g.title} · {g.progress(r.currentEvidenceIndex + 1, sci.reports.length)}
        </h4>
        <p className="rt-rounds__meta">{g.active(activeCount, total)}</p>
      </div>

      {/* הידיעה הנוכחית — אחת בכל פעם */}
      <blockquote className="rt-evidence" key={report.id}>
        <span className="rt-evidence__label">{report.label}</span>
        <p>{report.text}</p>
      </blockquote>

      <fieldset className="rt-options">
        <legend className="rt-options__ask">{g.ask}</legend>
        <ul>
          {sci.hypotheses.map((h) => option(h.id, h.label, h.text))}
          {option(NONE, g.none)}
        </ul>
      </fieldset>

      {/* המשוב — תמיד באותו מקום, בתוך זרימת התוכן */}
      <p className={`rt-rounds__feedback${r.feedback ? ` is-${r.feedback}` : ''}`} id={FEEDBACK_ID} aria-live="polite">
        {feedbackText}
      </p>

      {r.isAnswered ? (
        <button type="button" className="btn rt-rounds__btn" ref={nextRef} onClick={() => dispatch({ type: 'rounds/next' })}>
          {r.currentEvidenceIndex + 1 < sci.reports.length ? g.next : g.finish}
          <Icon name="arrow" size={18} />
        </button>
      ) : null}
    </div>
  )
}
