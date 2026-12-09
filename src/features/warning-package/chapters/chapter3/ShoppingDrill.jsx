import { useEffect, useId, useRef } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { Mark, Prose } from '../../components/parts'
import { markDone, useSaved } from '../../progress/progress'
import { ui } from '../../data/ui'

/* ---------- תרגול היציאה לקניות (שקפים 66–67) ----------
   לכל פעולה בוחרים סוג סימן (שלוש אפשרויות בשורה אחת), אחר כך מנמקים
   ("לאחר הבחירה, תתבקשו לנמק"), ורק אז "בדיקה".

   - לפני הבדיקה אפשר לשנות כל בחירה. אחרי הבדיקה הבחירות והנימוקים
     נעולים: בכל שורה ✓ או × על הבחירה, התשובה הנכונה מסומנת, ושורת
     תוצאה (אייקון וטקסט — לא צבע בלבד) במקום שמור מראש, בלי קפיצה.
   - המשוב של שקף 67 מוצג רק אם יש טעות — כפי שקובעת הערת השוליים שבשקף;
     כשהכול נכון — "כל התשובות נכונות". "נסו שוב" מאפס את הבחירות.
   - המצב אינו נשמר באחסון (persist: false): רענון פותח את התרגול נקי.
     רק "הושלם" נרשם בהתקדמות, אחרי בדיקה. */
export default function ShoppingDrill({ id, data, feedback }) {
  const name = useId()
  const [state, setState] = useSaved(id, { choices: {}, reasons: {}, checked: false }, { persist: false })
  const { choices, reasons, checked } = state
  const questions = data.questions
  const chosen = questions.every((_, i) => choices[i] != null)
  const reasoned = questions.every((_, i) => (reasons[i] ?? '').trim().length > 0)
  const ready = chosen && reasoned
  const wrong = questions.map((q, i) => choices[i] !== q.answer)
  const anyWrong = wrong.some(Boolean)
  const result = useRef(null)
  const first = useRef(null)

  useEffect(() => {
    if (checked) markDone(id)
  }, [checked, id])

  const check = () => {
    setState((s) => ({ ...s, checked: true }))
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true })
      result.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }

  const retry = () => {
    setState((s) => ({ ...s, choices: {}, checked: false }))
    requestAnimationFrame(() => first.current?.focus())
  }

  return (
    <div className={`c3-shop${checked ? ' is-checked' : ''}`}>
      <ol className="c3-qs">
        {questions.map((q, i) => {
          const qid = `${name}-q${i}`
          const picked = choices[i]
          const status = checked ? (wrong[i] ? 'no' : 'ok') : null
          return (
            <li key={q.text} className={`c3-q${status ? ` is-${status}` : ''}`}>
              <span className="c3-q__num" aria-hidden="true">
                {i + 1}
              </span>
              <p className="c3-q__text" id={qid}>
                {q.text}
              </p>
              <div className={`c3-q__opts wrn-opts${checked ? ' is-locked' : ''}`} role="radiogroup" aria-labelledby={qid}>
                {q.options.map((opt, j) => {
                  const on = picked === j
                  const mark = !checked ? null : on ? (wrong[i] ? 'no' : 'ok') : j === q.answer && wrong[i] ? 'key' : null
                  return (
                    <label key={opt} className={`wrn-opt c3-opt${on ? ' is-on' : ''}${mark ? ` is-${mark}` : ''}`}>
                      <input
                        ref={i === 0 && j === 0 ? first : undefined}
                        type="radio"
                        name={`${name}-${i}`}
                        checked={on}
                        disabled={checked}
                        onChange={() => setState((s) => (s.checked ? s : { ...s, choices: { ...s.choices, [i]: j } }))}
                      />
                      <span className="wrn-opt__box wrn-opt__box--radio" aria-hidden="true" />
                      <span className="wrn-opt__text">{opt}</span>
                      {mark ? (
                        <span className="wrn-opt__mark">
                          <Icon name={mark === 'no' ? 'close' : 'check'} size={16} />
                          <span className="sr-only">{mark === 'ok' ? ui.yourPickRight : mark === 'no' ? ui.yourPickWrong : ui.rightAnswer}</span>
                        </span>
                      ) : null}
                    </label>
                  )
                })}
              </div>
              {/* שורת התוצאה — מקומה שמור גם לפני הבדיקה */}
              <div className="c3-q__res" aria-live="polite">
                {status ? (
                  <>
                    <Mark ok={status === 'ok'} />
                    {status === 'no' ? (
                      <span className="c3-q__key">
                        {ui.correctAnswer} <strong>{q.options[q.answer]}</strong>
                      </span>
                    ) : null}
                  </>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>

      {/* הנימוק מתבקש אחרי הבחירה ("לאחר הבחירה, תתבקשו לנמק") */}
      {chosen || checked ? (
        <fieldset className="c3-reasons">
          <legend className="c3-reasons__title">{data.reasonTitle}</legend>
          <div className="c3-reasons__grid">
            {data.reasons.map((label, i) => (
              <label key={label} className="c3-field">
                <span className="c3-field__label">{label}</span>
                <textarea
                  rows={3}
                  value={reasons[i] ?? ''}
                  readOnly={checked}
                  onChange={(e) => {
                    const text = e.target.value
                    setState((s) => ({ ...s, reasons: { ...s.reasons, [i]: text } }))
                  }}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="c3-actions">
        {checked ? (
          <button type="button" className="btn btn--ghost" onClick={retry}>
            <Icon name="cycle" size={18} />
            {ui.tryAgain}
          </button>
        ) : (
          <>
            <button type="button" className="btn" disabled={!ready} aria-describedby={ready ? undefined : `${name}-hint`} onClick={check}>
              {data.check}
            </button>
            {ready ? null : (
              <span className="wrn-hint" id={`${name}-hint`}>
                {ui.reasonsFirst}
              </span>
            )}
          </>
        )}
      </div>

      <div className="c3-shop__result" ref={result} tabIndex={-1} aria-live="polite">
        {checked && !anyWrong ? (
          <p className="c3-allright">
            <span className="c3-allright__icon" aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            {ui.allCorrect}
          </p>
        ) : null}
        {checked && anyWrong ? (
          <section className="c3-fb" data-source-slide={feedback.slide} data-error-feedback="true">
            <h3 className="c3-fb__title">{feedback.title}</h3>
            <ul className="c3-fb__grid">
              {feedback.items.map((item, i) => (
                <li key={item.title} className={`c3-fb__item is-${wrong[i] ? 'no' : 'ok'}`}>
                  <div className="c3-fb__head">
                    <h4 className="c3-fb__name">{item.title}</h4>
                    <Mark ok={!wrong[i]} />
                  </div>
                  <p className="c3-fb__answer">
                    <Icon name="check" size={16} />
                    {item.answer}
                  </p>
                  <Prose paras={item.paras} className="c3-fb__text" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  )
}
