import { Fragment, useId, useState } from 'react'
import Icon from '../Icons/Icons'
import './ScenarioPicker.css'

/**
 * תרגול תרחישים: בכל תרחיש עונים על שאלה אחת או יותר.
 * המשוב של כל שאלה נפתח רק אחרי הבחירה בה.
 *
 * scenario.questions — השאלות של התרחיש, כל אחת עם נוסח (prompt),
 * אפשרויות ותשובה נכונה. תרחיש בלי רשימה כזו הוא שאלה אחת: בחירה
 * מתוך options, כפי שהרכיב עבד עד כה.
 */
export default function ScenarioPicker({ scenarios, options, hint }) {
  const uid = useId()
  const [answers, setAnswers] = useState({})

  return (
    <div className="scen">
      {hint ? <p className="scen__hint muted">{hint}</p> : null}

      <ol className="scen__list">
        {scenarios.map((s, i) => {
          const questions = s.questions || [{ id: 'q', options, correct: s.correct, why: s.why }]
          return (
            <li className="scen__item" key={s.id}>
              <div className="scen__head">
                <span className="scen__num ltr-num">{i + 1}</span>
                <p className="scen__text">{s.text}</p>
              </div>

              {questions.map((q) => {
                const key = `${s.id}:${q.id}`
                const picked = answers[key]
                const isCorrect = picked === q.correct
                return (
                  <Fragment key={q.id}>
                    <fieldset className="scen__options">
                      {/* נוסח השאלה הוא ה-legend של קבוצת האפשרויות שלה.
                          בלי נוסח — הקבוצה מתוארת לקורא המסך בלבד. */}
                      <legend className={q.prompt ? 'term' : 'sr-only'}>
                        {q.prompt || `בחרו דרג לתרחיש מספר ${i + 1}`}
                      </legend>
                      {q.options.map((o) => {
                        const state = picked
                          ? o === q.correct
                            ? ' is-correct'
                            : o === picked
                              ? ' is-wrong'
                              : ''
                          : ''
                        return (
                          <label className={`scen__opt${picked === o ? ' is-picked' : ''}${state}`} key={o}>
                            <input
                              type="radio"
                              name={`${uid}-${key}`}
                              checked={picked === o}
                              disabled={Boolean(picked)}
                              onChange={() => setAnswers((a) => ({ ...a, [key]: o }))}
                            />
                            <span>{o}</span>
                          </label>
                        )
                      })}
                    </fieldset>

                    {picked ? (
                      <div className={`scen__feedback${isCorrect ? ' is-correct' : ' is-wrong'}`}>
                        <span className="scen__feedbackTitle">
                          <Icon name={isCorrect ? 'check' : 'close'} size={16} />
                          {isCorrect ? 'תשובה נכונה' : `התשובה הנכונה: ${q.correct}`}
                        </span>
                        {q.why ? <p>{q.why}</p> : null}
                      </div>
                    ) : null}
                  </Fragment>
                )
              })}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
