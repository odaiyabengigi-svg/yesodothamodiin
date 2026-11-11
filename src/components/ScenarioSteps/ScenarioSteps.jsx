import { useId, useRef, useState } from 'react'
import Icon from '../Icons/Icons'
import './ScenarioSteps.css'

/**
 * מסך התרגול "המערכה והקשר הייחודי": כותרת, התרחיש באזור פתיחה בהיר,
 * שורת התקדמות, ומתחתיה כרטיס אחד שמציג שאלה אחת בכל פעם.
 *
 * הסדר בכל שאלה: בוחרים תשובה (שורות radio רחבות) ← "בדיקת תשובה" ←
 * הבחירה ננעלת, מסומן אם היא נכונה, ונפתח המשוב ← "לשאלה הבאה".
 * שום דבר אינו נחשף לפני הלחיצה על "בדיקת תשובה", ואי אפשר להתקדם לפני
 * הבדיקה.
 *
 * התוכן — התרחיש, השאלות, שתי התשובות, הסימון הנכון והמשוב — בא כולו
 * מן הנתונים (strip, exercise) ואינו משתנה כאן. הבחירות והבדיקות נשמרות
 * ב-state, ולכן חזרה לשאלה קודמת מציגה אותה כפי שנענתה.
 */
export default function ScenarioSteps({ strip, exercise }) {
  const { options } = exercise
  const name = useId()
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState({})
  const [checked, setChecked] = useState({})
  const [finished, setFinished] = useState(false)
  const cardRef = useRef(null)

  const total = options.length
  const current = options[i]
  const picked = answers[current.id]
  const isChecked = !!checked[current.id]
  const isRight = picked === current.correct
  const isLast = i === total - 1
  const correctCount = options.filter((o) => checked[o.id] && answers[o.id] === o.correct).length

  const choices = [
    { value: true, label: exercise.yesLabel },
    { value: false, label: exercise.noLabel },
  ]

  /* במעבר בין שאלות המיקוד עובר אל הכרטיס, כדי שקורא מסך ומקלדת
     ימשיכו מן השאלה החדשה ולא מכפתור שכבר התחלף */
  const go = (index) => {
    setI(index)
    window.requestAnimationFrame(() => cardRef.current?.focus({ preventScroll: true }))
  }

  return (
    <div className="sstrip">
      <h3 className="sstrip__title">{strip.title}</h3>

      {/* ---------- התרחיש ---------- */}
      <div className="sstrip__scenario">
        {[].concat(strip.text).map((text) => (
          <p className="sstrip__text" key={text}>
            {text}
          </p>
        ))}
      </div>

      {/* ---------- התקדמות ---------- */}
      <div className="sstep__progress">
        <p className="sstep__count">
          שאלה <span className="ltr-num">{i + 1}</span> מתוך <span className="ltr-num">{total}</span>
        </p>
        <span
          className="sstep__bar"
          role="progressbar"
          aria-label="התקדמות בתרגול"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={i + 1}
        >
          <span style={{ inlineSize: `${((i + 1) / total) * 100}%` }} />
        </span>
      </div>

      {/* ---------- כרטיס השאלה ---------- */}
      <div className="sstep" ref={cardRef} tabIndex={-1}>
        <fieldset className="sstep__field" disabled={isChecked}>
          <legend className="sstep__question">{current.text}</legend>
          {exercise.stepPrompt ? <p className="sstep__prompt">{exercise.stepPrompt}</p> : null}

          <div className="sstep__choices">
            {choices.map((choice) => {
              const on = picked === choice.value
              const state = isChecked && on ? (isRight ? ' is-right' : ' is-wrong') : ''
              return (
                <label key={choice.label} className={`sstep__choice${on ? ' is-picked' : ''}${state}`}>
                  <input
                    type="radio"
                    name={`${name}-${current.id}`}
                    checked={on}
                    onChange={() => setAnswers((a) => ({ ...a, [current.id]: choice.value }))}
                  />
                  <span className="sstep__radio" aria-hidden="true" />
                  <span className="sstep__choiceText">{choice.label}</span>
                  {state ? (
                    <span className="sstep__mark" aria-hidden="true">
                      <Icon name={isRight ? 'check' : 'close'} size={18} />
                    </span>
                  ) : null}
                </label>
              )
            })}
          </div>
        </fieldset>

        {!isChecked ? (
          <div className="sstep__actions">
            <button
              className="btn sstep__check"
              type="button"
              disabled={picked === undefined}
              onClick={() => setChecked((c) => ({ ...c, [current.id]: true }))}
            >
              בדיקת תשובה
            </button>
          </div>
        ) : null}

        {/* המשוב — נפתח רק אחרי הבדיקה; האזור קיים תמיד כדי שיוכרז */}
        <div aria-live="polite">
          {isChecked ? (
            <div className={`sstep__why${isRight ? ' is-right' : ' is-wrong'}`}>
              <span className="sstep__whyHead">
                <Icon name={isRight ? 'check' : 'close'} size={17} />
                {isRight ? 'נכון' : 'לא מדויק'}
              </span>
              {current.why ? <p className="sstep__whyText">{current.why}</p> : null}
            </div>
          ) : null}
        </div>

        {isChecked || i > 0 ? (
          <div className="sstep__nav">
            {isChecked && !isLast ? (
              <button className="btn sstep__next" type="button" onClick={() => go(i + 1)}>
                לשאלה הבאה <span aria-hidden="true">←</span>
              </button>
            ) : null}
            {isChecked && isLast && !finished ? (
              <button className="btn sstep__next" type="button" onClick={() => setFinished(true)}>
                סיום התרגול
              </button>
            ) : null}
            {i > 0 ? (
              <button className="sstep__prev" type="button" onClick={() => go(i - 1)}>
                <span aria-hidden="true">→</span> לשאלה הקודמת
              </button>
            ) : null}
          </div>
        ) : null}

        {/* הסיכום — כמו קודם, אחרי השאלה האחרונה */}
        <div aria-live="polite">
          {finished && isLast ? (
            <p className="sstep__score">
              סיימתם את התרחיש. סימנתם נכון <span className="ltr-num">{correctCount}</span> מתוך{' '}
              <span className="ltr-num">{total}</span> שאלות.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
