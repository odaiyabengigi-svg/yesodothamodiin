import { useCallback, useEffect, useState } from 'react'
import { draft } from '../content'
import { ANSWERS, correctAnswer, hypothesisStates, reportTarget, scenePlacements, useResearch } from '../state'
import useCardDrag from './useCardDrag'
import Icon from './icons'

const sci = draft.scientific
const FEEDBACK_ID = 'rt-sort-feedback'
const TARGET_ICON = { supports: 'check', refutes: 'close', neutral: 'question' }

/** ההסבר שמוצג אחרי הבדיקה — נגזר מן היחס של הידיעה לאפשרויות */
function explanation(r) {
  const h = reportTarget(r)
  return h ? sci.feedback[r.relation[h.id]](r.label, h.label) : `${r.label} — ${sci.status.unknown}`
}

/**
 * הפעילות של הגישה המדעית: ארבע ידיעות, שלושה יעדים — תומכת, סותרת,
 * אינה מספיקה להכרעה.
 *
 * שתי דרכים לשייך ידיעה, ופונקציה אחת שמבצעת את השיוך (assign):
 * - גרירה (useCardDrag): עכבר, מגע ועט.
 * - לחיצה: על ידיעה (היא נבחרת, aria-pressed) ואז על יעד. במקלדת — Tab,
 *   ואז Enter או רווח. Escape מבטל את הבחירה.
 * אחרי שכל הידיעות שויכו מופיע "בדיקה"; התוצאה מוצגת כאן ובשולחן האור.
 */
export default function SortActivity() {
  const { state, dispatch } = useResearch()
  const { answers, picked, checked, last } = state.scientific
  const [note, setNote] = useState(null)

  const assign = useCallback(
    (report, target) => {
      setNote(null)
      dispatch({ type: 'assign', report, answer: target === 'tray' ? null : target })
    },
    [dispatch],
  )
  const onDragChange = useCallback((on) => dispatch({ type: 'drag', on }), [dispatch])
  const { bind, ignoreClick } = useCardDrag({ onDrop: assign, onDragChange })

  /* הודעה מקומית ("בחרו קודם ידיעה") מתבטלת ברגע שמשהו משתנה */
  useEffect(() => setNote(null), [picked, last, checked])

  const R = (id) => sci.reports.find((r) => r.id === id)
  const all = sci.reports.every((r) => answers[r.id])
  const correctCount = sci.reports.filter((r) => answers[r.id] === correctAnswer(r)).length
  const allCorrect = checked && correctCount === sci.reports.length
  const hyp = hypothesisStates(scenePlacements(state.scientific))

  /* לחיצה על יעד (או על הכותרת שלו): משייכת את הידיעה הנבחרת */
  const choose = (target) => {
    if (picked) assign(picked, target)
    else if (target !== 'tray') setNote(sci.pickFirst)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && picked) {
      /* Escape מבטל קודם את הבחירה; רק אחריה הוא מחזיר לשולחן */
      e.preventDefault()
      dispatch({ type: 'pick', id: null })
    }
  }

  let message = sci.keyboard
  if (note) message = note
  else if (picked) message = sci.picked(R(picked).label)
  else if (last) message = last.answer ? sci.assigned(R(last.report).label, sci.targets[last.answer]) : sci.returned(R(last.report).label)

  const verdictOf = (r) => (checked && answers[r.id] ? (answers[r.id] === correctAnswer(r) ? 'right' : 'wrong') : null)

  /* כרטיס ידיעה. ברשימה — הטקסט המלא; בתוך יעד — "שבב" קצר (התווית
     והכותרת הקצרה), כדי ששלושת היעדים יישארו גלויים ב-panel הצר. אותו
     כפתור, אותה גרירה ואותה בחירה בשני המקרים. */
  const card = (r, compact = false) => {
    const verdict = verdictOf(r)
    return (
      <li key={r.id}>
        <button
          type="button"
          id={`rt-card-${r.id}`}
          className={`rt-card${compact ? ' rt-card--chip' : ''}${picked === r.id ? ' is-picked' : ''}${verdict ? ` is-${verdict}` : ''}`}
          aria-pressed={picked === r.id}
          aria-describedby={FEEDBACK_ID}
          {...bind(r.id)}
          onClick={() => {
            if (ignoreClick()) return
            dispatch({ type: 'pick', id: r.id })
          }}
        >
          {verdict ? (
            <span className="rt-card__mark">
              <Icon name={verdict === 'right' ? 'check' : 'question'} size={14} />
              <span className="sr-only">{verdict === 'right' ? sci.correct : sci.review}</span>
            </span>
          ) : null}
          <span className="rt-card__label">{r.label}</span>
          <span className="rt-card__text">{compact ? r.short : r.text}</span>
        </button>
      </li>
    )
  }

  const tray = sci.reports.filter((r) => !answers[r.id])

  return (
    <div className="rt-sort" onKeyDown={onKeyDown}>
      <p className="rt-question">
        <Icon name="question" size={20} />
        {sci.question}
      </p>

      <h5 className="rt-minihead">{sci.hypothesesTitle}</h5>
      <ul className="rt-hyps">
        {sci.hypotheses.map((h) => (
          <li key={h.id} className={`rt-hyp rt-hyp--${checked ? hyp[h.id] : 'open'}`}>
            <strong>{h.label}</strong>
            <span>{h.text}</span>
          </li>
        ))}
      </ul>

      {/* הידיעות שטרם שויכו — גם יעד: שחרור כאן מחזיר ידיעה לרשימה */}
      <div
        className={`rt-tray${picked && answers[picked] ? ' is-ready' : ''}`}
        data-rt-drop="tray"
        onClick={(e) => !e.target.closest('.rt-card') && picked && answers[picked] && choose('tray')}
      >
        <h5 className="rt-minihead">{sci.reportsTitle}</h5>
        {tray.length ? <ul className="rt-cards">{tray.map((r) => card(r))}</ul> : <p className="rt-zone__empty">{sci.trayEmpty}</p>}
      </div>

      <div className="rt-zones">
        {ANSWERS.map((t) => {
          const inside = sci.reports.filter((r) => answers[r.id] === t)
          return (
            <div
              key={t}
              className={`rt-zone rt-zone--${t}${picked ? ' is-ready' : ''}`}
              data-rt-drop={t}
              onClick={(e) => !e.target.closest('.rt-card') && !e.target.closest('.rt-zone__btn') && picked && choose(t)}
            >
              <button type="button" className="rt-zone__btn" aria-describedby={FEEDBACK_ID} onClick={() => choose(t)}>
                <Icon name={TARGET_ICON[t]} size={18} />
                {sci.targets[t]}
              </button>
              {inside.length ? <ul className="rt-cards">{inside.map((r) => card(r, true))}</ul> : <p className="rt-zone__empty">{sci.dropHere}</p>}
            </div>
          )
        })}
      </div>

      <p className="rt-sort__feedback" id={FEEDBACK_ID} aria-live="polite">
        {message}
      </p>

      {all && !checked ? (
        <button type="button" className="btn rt-check" onClick={() => dispatch({ type: 'check' })}>
          {sci.check}
        </button>
      ) : null}

      {checked ? (
        <div className="rt-result-block" aria-live="polite">
          <p className={`rt-score${allCorrect ? ' is-done' : ''}`}>{sci.score(correctCount, sci.reports.length)}</p>
          {/* הסבר קצר לכל ידיעה: נכון בטורקיז, ולתשובה שגויה — התשובה וההסבר */}
          <ul className="rt-explains">
            {sci.reports.map((r) => {
              const v = verdictOf(r)
              return (
                <li key={r.id} className={`rt-explain is-${v}`}>
                  <Icon name={v === 'right' ? 'check' : 'question'} size={16} />
                  <span>
                    <b>
                      {r.label} · {v === 'right' ? sci.correct : sci.review}
                    </b>
                    {v === 'wrong' ? ` — ${sci.answerIs(sci.targets[correctAnswer(r)])}` : null}
                    <br />
                    {explanation(r)}
                  </span>
                </li>
              )
            })}
          </ul>
          {!allCorrect ? (
            <button type="button" className="btn btn--ghost rt-check" onClick={() => dispatch({ type: 'retry' })}>
              {sci.retry}
            </button>
          ) : null}

          <h5 className="rt-minihead">{sci.resultsTitle}</h5>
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
          </ul>
          {allCorrect ? <p className="rt-done">{sci.conclusion}</p> : null}
        </div>
      ) : null}

      <h5 className="rt-minihead">{sci.explainTitle}</h5>
      {sci.explain.map((p) => (
        <p className="rt-text" key={p}>
          {p}
        </p>
      ))}
    </div>
  )
}
