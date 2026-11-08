import { useEffect, useId, useRef, useState } from 'react'
import Screen, { ScreenHead } from '../components/Screen'
import OptionList from '../interactions/OptionList'
import { Actions, StepDots, Verdict } from '../interactions/Feedback'
import { MatchStep } from './FillScreens'
import { markExercise } from '../progress/progress'
import { ui } from '../data/ui'
import { bidi } from '../components/Bidi'

const tid = (s) => `${s.id}-title`

/* נכונות תשובה: בחירה יחידה — אותו אינדקס; מרובה — אותה קבוצה בדיוק */
export function isRight(value, correct) {
  if (!Array.isArray(correct)) return value === correct
  const v = [...(value ?? [])].sort().join()
  return v === [...correct].sort().join()
}

const answered = (value, multi) => (multi ? (value ?? []).length > 0 : value != null)

/* מעבר שלב: המיקוד עובר לראש השלב החדש, והכרטיס נגלל אליו אם יצא מן
   המסך — אחרת הלומד נשאר מתחת לשאלה שכבר אינה מוצגת */
function useStepFocus(index) {
  const refs = useRef([])
  /* רק שינוי אמיתי של השלב מזיז מיקוד — לא הטעינה, וגם לא ההרצה הכפולה
     של אפקטים במצב StrictMode */
  const last = useRef(index)
  useEffect(() => {
    if (last.current === index) return
    last.current = index
    const el = refs.current[index]
    if (!el) return
    el.focus({ preventScroll: true })
    const top = el.getBoundingClientRect().top
    const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    if (top < line || top > window.innerHeight * 0.6) el.scrollIntoView({ block: 'start' })
  }, [index])
  return refs
}

/* ---------- שאלה בודדת (שקף 7) ובחירה מרובה למחשבה (שקף 29) ---------- */
export function ChoiceScreen({ screen: s }) {
  const multi = Array.isArray(s.correct)
  const [value, setValue] = useState(multi ? [] : null)
  const [checked, setChecked] = useState(false)
  const ok = checked && isRight(value, s.correct)

  const check = () => {
    setChecked(true)
    markExercise(s.id)
  }
  const again = () => {
    setValue(multi ? [] : null)
    setChecked(false)
  }

  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      {s.body ? s.body.map((p) => <p className="icy-p" key={p}>{bidi(p)}</p>) : null}
      <div className="icy-quiz">
        {s.question ? <p className="icy-quiz__q">{bidi(s.question)}</p> : null}
        <OptionList
          options={s.options}
          multi={multi}
          value={value}
          onChange={setValue}
          checked={checked}
          correct={s.correct}
          numbered={s.numbered}
          legend={s.optionsLabel}
          variant={multi ? 'grid' : 'rows'}
        />
        <Actions>
          {!checked ? (
            <button type="button" className="btn" disabled={!answered(value, multi)} onClick={check}>
              {ui.check}
            </button>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={again}>
              {ui.again}
            </button>
          )}
        </Actions>
        <div className="icy-quiz__result" aria-live="polite">
          {checked ? <Verdict ok={ok} /> : null}
        </div>
      </div>
    </Screen>
  )
}

/* ---------- חידון הפתקיות (שקפים 9–12) ----------
   ארבעה שלבים — שלב לכל שקף. בכל שלב בוחרים את כל הפתקיות של שלב אחד
   במעגל, בודקים, ועוברים הלאה. */
export function NotesQuizScreen({ screen: s }) {
  const total = s.steps.length
  const [index, setIndex] = useState(0)
  const [values, setValues] = useState(() => s.steps.map(() => []))
  const [checked, setChecked] = useState(() => s.steps.map(() => false))
  const [done, setDone] = useState(false)
  const refs = useStepFocus(done ? -1 : index)
  const results = s.steps.map((st, i) => (checked[i] ? isRight(values[i], st.correct) : undefined))

  const setValue = (i, v) => setValues((prev) => prev.map((x, k) => (k === i ? v : x)))
  const check = (i) => setChecked((prev) => prev.map((x, k) => (k === i ? true : x)))
  const next = () => {
    if (index < total - 1) setIndex(index + 1)
    else {
      setDone(true)
      markExercise(s.id)
    }
  }
  const again = () => {
    setValues(s.steps.map(() => []))
    setChecked(s.steps.map(() => false))
    setIndex(0)
    setDone(false)
  }

  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className="icy-quiz icy-quiz--steps">
        <StepDots index={done ? total : index} total={total} results={results} />
        {s.steps.map((st, i) => (
          <div
            key={st.slide}
            className="icy-step"
            data-source-slide={st.slide}
            hidden={done || i !== index}
            tabIndex={-1}
            ref={(el) => {
              refs.current[i] = el
            }}
          >
            <p className="icy-p">{st.intro[0]}</p>
            <p className="icy-quiz__q">{st.intro[1]}</p>
            <OptionList
              options={st.notes}
              multi
              value={values[i]}
              onChange={(v) => setValue(i, v)}
              checked={checked[i]}
              correct={st.correct}
              variant="notes"
            />
            <Actions>
              {!checked[i] ? (
                <button type="button" className="btn" disabled={!values[i].length} onClick={() => check(i)}>
                  {ui.check}
                </button>
              ) : (
                <button type="button" className="btn" onClick={next}>
                  {i < total - 1 ? ui.next : ui.finish}
                </button>
              )}
            </Actions>
            <div className="icy-quiz__result" aria-live="polite">
              {checked[i] ? <Verdict ok={results[i]} /> : null}
            </div>
          </div>
        ))}
        {done ? <Done onAgain={again} /> : null}
      </div>
    </Screen>
  )
}

/* סיום תרגול מדורג */
export function Done({ onAgain, children }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="icy-done" tabIndex={-1} ref={ref}>
      {children}
      <p className="icy-done__text">{ui.done}</p>
      <Actions>
        <button type="button" className="btn btn--ghost" onClick={onAgain}>
          {ui.again}
        </button>
      </Actions>
    </div>
  )
}

/* ---------- תרגול מדורג — "אני רק שאלונת" (57–58) ותרגולי הסיכום
   (66–75, 80–84) ----------
   שאלה אחת בכל פעם. "שאלה N/10" שמעל השאלה הוא הכיתוב שבמקור; בתרגול
   שאין בו כיתוב כזה, ההתקדמות מוצגת בנקודות. */
export function StepsQuizScreen({ screen: s }) {
  const total = s.steps.length
  const [index, setIndex] = useState(0)
  const [values, setValues] = useState(() => s.steps.map(() => null))
  const [results, setResults] = useState(() => s.steps.map(() => undefined))
  const [done, setDone] = useState(false)
  const [round, setRound] = useState(0)
  const refs = useStepFocus(done ? -1 : index)
  const labelled = s.steps.every((st) => st.label)

  const setValue = (i, v) => setValues((prev) => prev.map((x, k) => (k === i ? v : x)))
  const settle = (i, ok) => setResults((prev) => prev.map((x, k) => (k === i ? ok : x)))
  const next = () => {
    if (index < total - 1) setIndex(index + 1)
    else {
      setDone(true)
      markExercise(s.id)
    }
  }
  const again = () => {
    setValues(s.steps.map(() => null))
    setResults(s.steps.map(() => undefined))
    setIndex(0)
    setDone(false)
    setRound((r) => r + 1)
  }

  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className="icy-quiz icy-quiz--steps">
        {!labelled ? <StepDots index={done ? total : index} total={total} results={results} /> : null}
        {s.steps.map((st, i) => {
          const checked = results[i] !== undefined
          return (
            <div
              key={`${round}-${i}`}
              className="icy-step"
              data-source-slide={st.slide}
              hidden={done || i !== index}
              tabIndex={-1}
              ref={(el) => {
                refs.current[i] = el
              }}
            >
              {st.label ? <p className="icy-step__label">{st.label}</p> : null}
              <h3 className="icy-quiz__q icy-quiz__q--head">{bidi(st.question)}</h3>
              {st.note ? <p className="icy-quiz__note">{st.note}</p> : null}
              {st.type === 'match' ? (
                <MatchStep step={st} onSettle={(ok) => settle(i, ok)} settled={checked} onNext={next} last={i === total - 1} />
              ) : (
                <>
                  <OptionList
                    options={st.options}
                    value={values[i]}
                    onChange={(v) => setValue(i, v)}
                    checked={checked}
                    correct={st.correct}
                    legend={st.optionsLabel}
                    glyphs
                  />
                  <Actions>
                    {!checked ? (
                      <button
                        type="button"
                        className="btn"
                        disabled={values[i] == null}
                        onClick={() => settle(i, values[i] === st.correct)}
                      >
                        {ui.check}
                      </button>
                    ) : (
                      <button type="button" className="btn" onClick={next}>
                        {i < total - 1 ? ui.next : ui.finish}
                      </button>
                    )}
                  </Actions>
                  <div className="icy-quiz__result" aria-live="polite">
                    {checked ? <Verdict ok={results[i]} /> : null}
                  </div>
                </>
              )}
            </div>
          )
        })}
        {done ? <Done onAgain={again} /> : null}
      </div>
    </Screen>
  )
}

/* ---------- נכון / לא נכון (שקף 85) ---------- */
export function TrueFalseScreen({ screen: s }) {
  const name = useId()
  const [values, setValues] = useState(() => s.statements.map(() => null))
  const [checked, setChecked] = useState(false)
  const all = values.every((v) => v != null)
  const ok = checked && s.statements.every((st, i) => values[i] === st.answer)

  const set = (i, v) => setValues((prev) => prev.map((x, k) => (k === i ? v : x)))

  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="lead icy-lead">{s.instructions}</p>
      <div className="icy-quiz">
        <ul className="icy-tf">
          {s.statements.map((st, i) => {
            const state = checked ? (values[i] === st.answer ? 'is-ok' : 'is-off') : ''
            return (
              <li className={`icy-tf__row ${state}`} key={st.text}>
                <p className="icy-tf__text" id={`${name}-${i}`}>
                  {st.text}
                </p>
                <div className="icy-seg" role="radiogroup" aria-labelledby={`${name}-${i}`}>
                  {[true, false].map((v) => {
                    const sel = values[i] === v
                    const right = checked && st.answer === v
                    return (
                      <label
                        key={String(v)}
                        className={`icy-seg__opt${sel ? ' is-selected' : ''}${right ? ' is-correct' : ''}${
                          checked && sel && !right ? ' is-wrong' : ''
                        }`}
                      >
                        <input
                          type="radio"
                          className="icy-seg__input"
                          name={`${name}-${i}`}
                          checked={sel}
                          disabled={checked}
                          onChange={() => set(i, v)}
                        />
                        {v ? s.labels.true : s.labels.false}
                        {right ? <span className="sr-only"> — {ui.correct}</span> : null}
                      </label>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>
        <Actions>
          {!checked ? (
            <button
              type="button"
              className="btn"
              disabled={!all}
              onClick={() => {
                setChecked(true)
                markExercise(s.id)
              }}
            >
              {ui.check}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setValues(s.statements.map(() => null))
                setChecked(false)
              }}
            >
              {ui.again}
            </button>
          )}
        </Actions>
        <div className="icy-quiz__result" aria-live="polite">
          {checked ? <Verdict ok={ok} /> : null}
        </div>
      </div>
    </Screen>
  )
}

/* ---------- סוגי האיסוף (שקף 45) ----------
   עשר שאלות, כל אחת עם ארבעת הסוגים שבהנחיה. אחרי הבדיקה כל שורה מסומנת,
   ו"חלק ג': תשובות" — מפתח התשובות שבשקף — מוצג כולו, כפי שהוא. לשאלה 5
   אין אפשרויות בקובץ; התשובה שלה נחשפת בלחיצה. */
export function ClassifyScreen({ screen: s }) {
  const name = useId()
  const [head, ...rest] = s.title.split(s.titleSplit)
  const total = s.questions.length
  const [values, setValues] = useState(() => s.questions.map(() => null))
  const [checked, setChecked] = useState(false)
  const [shown, setShown] = useState(false)
  /* שאלה אחת בכל פעם; הבחירות נשמרות במעבר בין השאלות */
  const [index, setIndex] = useState(0)
  const refs = useStepFocus(index)
  const graded = s.questions.map((q, i) => (q.correct == null ? null : i)).filter((i) => i != null)
  const all = graded.every((i) => values[i] != null)
  const ok = checked && graded.every((i) => values[i] === s.questions[i].correct)
  const missing = graded.filter((i) => values[i] == null).map((i) => i + 1)

  const set = (i, v) => setValues((prev) => prev.map((x, k) => (k === i ? v : x)))
  const again = () => {
    setValues(s.questions.map(() => null))
    setChecked(false)
    setShown(false)
    setIndex(0)
  }

  /* מצב כל שאלה — לשורת המספרים */
  const stateOf = (i) => {
    const q = s.questions[i]
    if (q.correct == null) return shown || checked ? 'is-done' : ''
    if (values[i] == null) return ''
    if (!checked) return 'is-done'
    return values[i] === q.correct ? 'is-ok' : 'is-off'
  }
  const stateText = (i) => {
    const st = stateOf(i)
    return st === 'is-ok' ? ui.correct : st === 'is-off' ? ui.incorrect : st === 'is-done' ? ui.answered : ui.unanswered
  }

  const q = s.questions[index]
  const last = index === total - 1

  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={head} sub={rest.join(s.titleSplit)} />
      <div className="icy-quiz icy-stepper">
        <div className="icy-stepper__top">
          <p className="icy-stepper__count">{ui.progressOf(index + 1, total)}</p>
          <div className="icy-stepper__bar" aria-hidden="true">
            <span style={{ width: `${((index + 1) / total) * 100}%` }} />
          </div>
          <ol className="icy-stepper__jump" aria-label={ui.questionsNav}>
            {s.questions.map((_, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={['icy-stepper__num', stateOf(i), i === index && 'is-current'].filter(Boolean).join(' ')}
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={`${ui.progressOf(i + 1, total)} — ${stateText(i)}`}
                  onClick={() => setIndex(i)}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="icy-stepper__card" key={index}>
          <p className="icy-stepper__q" id={`${name}-${index}`} tabIndex={-1} ref={(el) => (refs.current[index] = el)}>
            <span className="icy-classify__num">{index + 1}.</span> {bidi(q.question)}
          </p>
          {q.correct == null ? (
            <div className="icy-classify__reveal">
              {shown || checked ? (
                <p className="icy-classify__answer">{bidi(s.answers[index])}</p>
              ) : (
                <button type="button" className="btn btn--ghost" onClick={() => setShown(true)}>
                  {ui.reveal}
                </button>
              )}
            </div>
          ) : (
            <div className="icy-stepper__opts" role="radiogroup" aria-labelledby={`${name}-${index}`}>
              {s.choices.map((c, k) => {
                const sel = values[index] === k
                const right = checked && q.correct === k
                return (
                  <label
                    key={c}
                    className={`icy-stepper__opt${sel ? ' is-selected' : ''}${right ? ' is-correct' : ''}${checked && sel && !right ? ' is-wrong' : ''}`}
                  >
                    <input type="radio" className="icy-seg__input" name={`${name}-${index}`} checked={sel} disabled={checked} onChange={() => set(index, k)} />
                    <span className="icy-stepper__mark" aria-hidden="true" />
                    {c}
                    {right ? <span className="sr-only"> — {ui.correct}</span> : null}
                  </label>
                )
              })}
            </div>
          )}
          {checked && q.correct != null ? <Verdict ok={values[index] === q.correct} /> : null}
        </div>

        <div className="icy-stepper__nav">
          <button type="button" className="btn btn--ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            {ui.prev}
          </button>
          {!last ? (
            <button type="button" className="btn" onClick={() => setIndex(index + 1)}>
              {ui.next}
            </button>
          ) : !checked ? (
            <button
              type="button"
              className="btn"
              disabled={!all}
              onClick={() => {
                setChecked(true)
                markExercise(s.id)
              }}
            >
              {ui.check}
            </button>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={again}>
              {ui.again}
            </button>
          )}
        </div>
        {last && !checked && missing.length ? <p className="icy-stepper__hint">{ui.answerAll(missing)}</p> : null}

        <div className="icy-quiz__result" aria-live="polite">
          {checked ? <Verdict ok={ok} /> : null}
        </div>
        {checked ? (
          <section className="icy-key" aria-labelledby={`${name}-key`}>
            <h3 className="icy-key__title" id={`${name}-key`}>
              {s.answersTitle}
            </h3>
            <ol className="icy-key__list">
              {s.answers.map((a, i) => (
                <li key={i}>{bidi(a)}</li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </Screen>
  )
}
