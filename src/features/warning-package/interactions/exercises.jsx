import { useEffect, useId, useRef } from 'react'
import Icon from '../../../components/Icons/Icons'
import { Live, Mark, OptionGroup, Prose } from '../components/parts'
import { markDone, useSaved } from '../progress/progress'
import { ui } from '../data/ui'

/* התרגולים של הלומדה. כולם בנויים מ-radio / checkbox / button אמיתיים,
   שומרים את התשובות (useSaved) ואינם מאפסים אותן אחרי משוב. המשוב הוא
   רק מה שיש במצגת: תרגול שבמצגת אין לו מפתח תשובות (keyed=false) שומר
   את הבחירה ואינו מציג "נכון / לא נכון". */

const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

/**
 * שורות בחירה: לכל שורה (היגד / ידיעה / אירוע / שאלה) קבוצת אפשרויות.
 * rows: [{ label?, text?, paras?, options, optionsLabel?, correct?: number[] }]
 * multi — checkbox (כמה תשובות) במקום radio.
 * keyed — יש במצגת מפתח תשובות: כפתור "בדיקה" ומשוב לכל שורה.
 * showKey — להציג את התשובה שבמצגת ליד שורה שגויה.
 * feedback — משפט המשוב של המצגת, מוצג אחרי הבדיקה.
 */
export function ChoiceRows({ id, rows, multi = false, keyed = false, showKey = true, layout = 'inline', numbered = false, feedback, legendOf, head }) {
  const name = useId()
  const [state, setState] = useSaved(id, { values: {}, checked: false })
  const valueOf = (i) => state.values[i] ?? []
  const complete = rows.every((_, i) => valueOf(i).length > 0)

  useEffect(() => {
    if (complete && (!keyed || state.checked)) markDone(id)
  }, [complete, keyed, state.checked, id])

  const set = (i, v) => setState((s) => ({ values: { ...s.values, [i]: [].concat(v) }, checked: false }))

  return (
    <div className={`wrn-rows wrn-rows--${layout}`}>
      {head ? (
        <div className="wrn-rows__head" aria-hidden="true">
          {head.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
      ) : null}
      <div className="wrn-rows__list">
        {rows.map((row, i) => {
          const value = valueOf(i)
          const ok = keyed && state.checked ? same(value, row.correct) : null
          return (
            <div key={i} className={`wrn-row${ok == null ? '' : ok ? ' is-ok' : ' is-no'}`}>
              {row.label || row.paras ? (
                <div className="wrn-row__text">
                  {row.label ? <p className="wrn-row__label">{row.label}</p> : null}
                  {row.paras ? <Prose paras={row.paras} /> : null}
                </div>
              ) : null}
              <OptionGroup
                name={`${name}-${i}`}
                legend={legendOf ? legendOf(row) : row.text}
                legendClass={row.paras ? 'wrn-opts__legend wrn-opts__legend--small' : 'wrn-row__legend'}
                options={row.options}
                multi={multi}
                numbered={numbered}
                layout={layout}
                value={multi ? value : value[0] ?? null}
                onChange={(v) => set(i, v)}
              />
              <Live className="wrn-row__result">
                {ok == null ? null : (
                  <>
                    <Mark ok={ok} />
                    {!ok && showKey ? (
                      <span className="wrn-row__key">
                        {ui.correctAnswer} {row.correct.map((c) => row.options[c]).join(', ')}
                      </span>
                    ) : null}
                  </>
                )}
              </Live>
            </div>
          )
        })}
      </div>

      {keyed ? (
        <div className="wrn-actions">
          <button type="button" className="btn" disabled={!complete} onClick={() => setState((s) => ({ ...s, checked: true }))}>
            {ui.check}
          </button>
          {!complete ? <span className="wrn-hint">{ui.answerAllFirst}</span> : null}
        </div>
      ) : null}
      <Live>
        {keyed && state.checked && feedback ? <p className="wrn-fb">{feedback}</p> : null}
        {!keyed && complete ? (
          <p className="wrn-saved">
            <Icon name="check" size={16} />
            {ui.saved}
          </p>
        ) : null}
      </Live>
    </div>
  )
}

/**
 * תרגול מושגי יסוד (שקפים 32–33): אירוע אחד בכל פעם, באותה פריסה של
 * QuizStepper (מונה, פס התקדמות, שורות בחירה אנכיות, מעבר קדימה ואחורה).
 * לכל אירוע מוצגת ההוראה של השקף שלו.
 *
 * בחירה → "בדיקת תשובה" → משוב (נכון / לא מדויק + התשובה הנכונה וההסבר)
 * באזור קבוע מתחת לאפשרויות. לפני הבדיקה אפשר לשנות בחירה; אחריה
 * האפשרויות נעולות, ו"לאירוע הבא" נפתח (גם אחרי טעות). מעבר בין אירועים
 * מאפס בחירה ומשוב. המצב אינו נשמר באחסון (persist: false) — רענון פותח
 * את התרגול מחדש באירוע הראשון. רק "הושלם" נרשם בהתקדמות, אחרי בדיקת
 * האירוע האחרון.
 */
export function PagedChoice({ id, pages, terms }) {
  const name = useId()
  const [state, setState] = useSaved(id, { i: 0, value: null, checked: false }, { persist: false })
  const events = pages.flatMap((p, pi) => p.events.map((event, ei) => ({ ...event, key: `${pi}-${ei}`, intro: p.intro, slide: p.slide })))
  const total = events.length
  const at = state.i
  const event = events[at]
  const last = at === total - 1
  const { value, checked } = state
  const ok = checked && value === event.answer
  const answered = at + (checked ? 1 : 0)
  const term = terms[event.answer]
  /* המילה "אירוע" נלקחת מן התווית שבמצגת ("אירוע 1:") */
  const word = event.label.replace(/[\s\d:]+$/, '')
  const head = useRef(null)
  const result = useRef(null)

  useEffect(() => {
    if (last && checked) markDone(id)
  }, [last, checked, id])

  const move = (i) => {
    setState({ i, value: null, checked: false })
    requestAnimationFrame(() => head.current?.focus())
  }

  const check = () => {
    setState((s) => ({ ...s, checked: true }))
    /* הכפתור נעלם — המיקוד עובר למשוב, כדי שלא ייפול לראש העמוד */
    requestAnimationFrame(() => result.current?.focus())
  }

  const marks = checked ? (ok ? { [value]: 'ok' } : { [value]: 'no', [event.answer]: 'key' }) : undefined

  /* המשוב המלא (גם בגרסת הטעות, הארוכה יותר) מוצב בלתי נראה באותו תא של
     האזור, כך שגובה האזור קבוע מראש והמסך אינו קופץ בבדיקה */
  const feedback = (isOk, ref) => (
    <div className={`wrn-check__fb wrn-check__fb--${isOk ? 'ok' : 'no'}`} ref={ref} tabIndex={ref ? -1 : undefined}>
      <span className="wrn-check__icon" aria-hidden="true">
        <Icon name={isOk ? 'check' : 'close'} size={18} />
      </span>
      <div className="wrn-check__body">
        <p className="wrn-check__title">{isOk ? ui.conceptRight(term) : ui.conceptWrong(term)}</p>
        {isOk ? null : <p className="wrn-check__why">{event.why}</p>}
      </div>
    </div>
  )

  return (
    <div className="wrn-quiz" data-source-slide={event.slide}>
      <div className="wrn-quiz__progress">
        <p className="wrn-quiz__count" ref={head} tabIndex={-1}>
          {ui.itemOf(word, at + 1, total)}
        </p>
        <div className="wrn-quiz__bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={ui.answeredOf(answered, total)}>
          <span style={{ inlineSize: `${(answered / total) * 100}%` }} />
        </div>
      </div>

      <p className="wrn-instr">{event.intro}</p>
      <div className="wrn-quiz__paras">
        {event.paras.map((para) => (
          <p key={para} className="wrn-quiz__text">
            {para}
          </p>
        ))}
      </div>
      <OptionGroup
        key={event.key}
        name={`${name}-${event.key}`}
        legend={event.optionsLabel}
        legendClass="wrn-opts__legend wrn-opts__legend--small"
        options={event.options}
        layout="stack"
        value={value}
        marks={marks}
        locked={checked}
        onChange={(v) => setState((s) => (s.checked ? s : { ...s, value: v }))}
      />

      <div className="wrn-check">
        <div className="wrn-check__ghost" aria-hidden="true">
          {feedback(false)}
        </div>
        {checked ? null : (
          <div className="wrn-check__action">
            {/* הכפתור מופיע רק אחרי בחירה; מקומו שמור מראש */}
            <button type="button" className={`btn${value == null ? ' wrn-check__btn--idle' : ''}`} disabled={value == null} onClick={check}>
              {ui.checkAnswer}
            </button>
          </div>
        )}
        <Live className="wrn-check__live">{checked ? feedback(ok, result) : null}</Live>
      </div>

      <div className="wrn-actions">
        <button type="button" className="btn btn--ghost" disabled={at === 0} onClick={() => move(at - 1)}>
          {ui.prevEvent}
        </button>
        <button type="button" className="btn" disabled={last || !checked} onClick={() => move(at + 1)}>
          {ui.nextEvent}
        </button>
        {last && checked ? (
          <p className="wrn-saved">
            <Icon name="check" size={16} />
            {ui.exerciseDone}
          </p>
        ) : null}
      </div>
    </div>
  )
}

/**
 * תרגול עשר השאלות (שקפים 44–53): שאלה אחת בכל פעם, פס התקדמות, מעבר
 * קדימה ואחורה בלי לאפס תשובות. בסיום — המשוב שבמצגת בלבד: לכל שאלה
 * "התשובה המסומנת" כפי שהיא כתובה בשקף, וסימון אם הבחירה תואמת.
 */
export function QuizStepper({ id, questions }) {
  const name = useId()
  const [state, setState] = useSaved(id, { answers: {}, i: 0, finished: false })
  const total = questions.length
  const question = questions[state.i]
  const missing = questions.map((_, i) => i + 1).filter((n) => state.answers[n - 1] == null)
  const answered = total - missing.length
  const head = useRef(null)
  const focusHead = () => requestAnimationFrame(() => head.current?.focus())

  useEffect(() => {
    if (state.finished) markDone(id)
  }, [state.finished, id])

  const move = (i) => {
    setState((s) => ({ ...s, i }))
    focusHead()
  }

  if (state.finished) {
    return (
      <div className="wrn-quiz">
        <ol className="wrn-quiz__review" ref={head} tabIndex={-1}>
          {questions.map((q, i) => {
            const picked = state.answers[i]
            return (
              <li key={q.slide} className="wrn-quiz__reviewItem" data-source-slide={q.slide}>
                <p className="wrn-quiz__reviewText">{q.text}</p>
                <p className="wrn-quiz__reviewPick">
                  <span className="wrn-quiz__reviewLabel">{ui.yourAnswer}</span> {q.options[picked]}
                  <Mark ok={picked === q.answer} />
                </p>
                <p className="wrn-quiz__reviewNote">{q.answerNote}</p>
              </li>
            )
          })}
        </ol>
        <div className="wrn-actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setState((s) => ({ ...s, finished: false }))
              focusHead()
            }}
          >
            {ui.backToQuestions}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="wrn-quiz" data-source-slide={question.slide}>
      <div className="wrn-quiz__progress">
        <p className="wrn-quiz__count" ref={head} tabIndex={-1}>
          {ui.questionOf(state.i + 1, total)}
        </p>
        <div className="wrn-quiz__bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={`${answered} / ${total}`}>
          <span style={{ inlineSize: `${(answered / total) * 100}%` }} />
        </div>
      </div>

      {question.prompt ? <p className="wrn-instr">{question.prompt}</p> : null}
      <p className="wrn-quiz__text">{question.text}</p>
      <OptionGroup
        key={state.i}
        name={`${name}-${state.i}`}
        legend={question.optionsLabel}
        legendClass="wrn-opts__legend wrn-opts__legend--small"
        options={question.options}
        layout="stack"
        value={state.answers[state.i] ?? null}
        onChange={(v) => setState((s) => ({ ...s, answers: { ...s.answers, [s.i]: v } }))}
      />

      <div className="wrn-actions">
        <button type="button" className="btn btn--ghost" disabled={state.i === 0} onClick={() => move(state.i - 1)}>
          {ui.prevQuestion}
        </button>
        {state.i < total - 1 ? (
          <button type="button" className="btn" onClick={() => move(state.i + 1)}>
            {ui.nextQuestion}
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={missing.length > 0}
            onClick={() => {
              setState((s) => ({ ...s, finished: true }))
              focusHead()
            }}
          >
            {ui.finish}
          </button>
        )}
      </div>
      <Live>{state.i === total - 1 && missing.length > 0 ? <p className="wrn-hint">{ui.unanswered(missing)}</p> : null}</Live>
    </div>
  )
}

/**
 * חמשת מקרי הבוחן (שקפים 18–23): בחירה חזותית, וכל אירוע נפתח באזור קריאה
 * רחב מתחת לכרטיסים (לא חלון קופץ). ההוראה במצגת: לבחור שני אירועים
 * לפחות — התרגול מסומן כהושלם אחרי שנפתחו שניים.
 */
export function CaseStudies({ id, cases, minimum = 2 }) {
  const panelId = useId()
  const [state, setState] = useSaved(id, { opened: [], current: null })
  const reader = useRef(null)
  const current = state.current == null ? null : cases[state.current]

  useEffect(() => {
    if (state.opened.length >= minimum) markDone(id)
  }, [state.opened.length, minimum, id])

  const open = (i) => {
    setState((s) => ({ opened: s.opened.includes(i) ? s.opened : [...s.opened, i], current: i }))
    requestAnimationFrame(() => {
      reader.current?.focus({ preventScroll: true })
      reader.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }

  return (
    <div className="wrn-cases">
      <ul className="wrn-cases__grid">
        {cases.map((c, i) => {
          const on = state.current === i
          const read = state.opened.includes(i)
          return (
            <li key={c.slide}>
              <button type="button" className={`wrn-case${on ? ' is-on' : ''}${read ? ' is-read' : ''}`} aria-expanded={on} aria-controls={panelId} onClick={() => open(i)}>
                <span className="wrn-case__num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="wrn-case__name">{c.name}</span>
                {read ? (
                  <span className="wrn-case__read">
                    <Icon name="check" size={14} />
                    {ui.caseRead}
                  </span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="wrn-cases__count" aria-live="polite">
        {ui.casesOpened(state.opened.length, cases.length)}
      </p>

      <div className="wrn-cases__reader" id={panelId} ref={reader} tabIndex={-1} role="region" aria-label={current?.title}>
        {current ? (
          <article key={current.slide} className="wrn-caseDoc" data-source-slide={current.slide}>
            <header className="wrn-caseDoc__head">
              <h3 className="wrn-caseDoc__title">{current.title}</h3>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setState((s) => ({ ...s, current: null }))}>
                {ui.closeCase}
              </button>
            </header>
            {current.parts.map((part) => (
              <section key={part.title} className="wrn-caseDoc__part">
                <h4 className="wrn-caseDoc__partTitle">{part.title}</h4>
                <Prose paras={part.paras} />
              </section>
            ))}
          </article>
        ) : null}
      </div>
    </div>
  )
}

/**
 * תרגול היציאה לקניות (שקפים 66–67): בחירת סוג הסימן לכל פעולה, אחר כך
 * נימוק, ורק אז "בדיקה". המשוב של שקף 67 מוצג רק אם יש טעות — כפי
 * שקובעת הערת השוליים שבשקף.
 */
export function ShoppingExercise({ id, data, feedback }) {
  const name = useId()
  const [state, setState] = useSaved(id, { choices: {}, reasons: {}, checked: false })
  const chosen = data.questions.every((_, i) => state.choices[i] != null)
  const reasoned = data.questions.every((_, i) => (state.reasons[i] ?? '').trim().length > 0)
  const ready = chosen && reasoned
  const wrong = data.questions.map((q, i) => state.choices[i] !== q.answer)
  const anyWrong = wrong.some(Boolean)

  useEffect(() => {
    if (state.checked) markDone(id)
  }, [state.checked, id])

  return (
    <div className="wrn-shop">
      <div className="wrn-rows wrn-rows--inline">
        <div className="wrn-rows__list">
          {data.questions.map((q, i) => (
            <div key={i} className={`wrn-row${state.checked ? (wrong[i] ? ' is-no' : ' is-ok') : ''}`}>
              <OptionGroup
                name={`${name}-${i}`}
                legend={q.text}
                legendClass="wrn-row__legend"
                options={q.options}
                value={state.choices[i] ?? null}
                onChange={(v) => setState((s) => ({ ...s, choices: { ...s.choices, [i]: v }, checked: false }))}
              />
              <Live className="wrn-row__result">{state.checked ? <Mark ok={!wrong[i]} /> : null}</Live>
            </div>
          ))}
        </div>
      </div>

      {/* הנימוק מתבקש אחרי הבחירה ("לאחר הבחירה, תתבקשו לנמק") */}
      {chosen ? (
        <fieldset className="wrn-reasons">
          <legend className="wrn-sub">{data.reasonTitle}</legend>
          {data.reasons.map((label, i) => (
            <label key={i} className="wrn-field">
              <span className="wrn-field__label">{label}</span>
              <textarea
                rows={2}
                value={state.reasons[i] ?? ''}
                onChange={(e) => {
                  const text = e.target.value
                  setState((s) => ({ ...s, reasons: { ...s.reasons, [i]: text } }))
                }}
              />
            </label>
          ))}
        </fieldset>
      ) : null}

      <div className="wrn-actions">
        <button type="button" className="btn" disabled={!ready} onClick={() => setState((s) => ({ ...s, checked: true }))}>
          {data.check}
        </button>
        {!ready ? <span className="wrn-hint">{ui.reasonsFirst}</span> : null}
      </div>

      <Live>
        {state.checked && anyWrong ? (
          <section className="wrn-shopFb" data-source-slide={feedback.slide} data-error-feedback="true">
            <h3 className="wrn-sub">{feedback.title}</h3>
            <div className="wrn-shopFb__grid">
              {feedback.items.map((item) => (
                <div key={item.title} className="wrn-shopFb__item">
                  <h4 className="wrn-shopFb__title">{item.title}</h4>
                  <p className="wrn-shopFb__answer">{item.answer}</p>
                  <Prose paras={item.paras} />
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </Live>
    </div>
  )
}

/**
 * תרגול הטיסה לחו"ל (שקף 68): הלומד כותב פעולה מתאימה לכל סעיף, ורק אחרי
 * שכתב — נחשפת הדוגמה וההסבר שבמצגת.
 */
export function FlightExercise({ id, items }) {
  const [state, setState] = useSaved(id, { texts: {}, shown: {} })

  useEffect(() => {
    if (items.every((_, i) => state.shown[i])) markDone(id)
  }, [state.shown, items, id])

  return (
    <ol className="wrn-flight">
      {items.map((item, i) => {
        const text = state.texts[i] ?? ''
        const shown = !!state.shown[i]
        return (
          <li key={i} className="wrn-flight__item">
            <label className="wrn-field">
              <span className="wrn-field__label wrn-field__label--strong">{item.prompt}</span>
              <input
                type="text"
                value={text}
                aria-label={`${item.prompt} ${ui.yourText}`}
                onChange={(e) => {
                  const value = e.target.value
                  setState((s) => ({ ...s, texts: { ...s.texts, [i]: value } }))
                }}
              />
            </label>
            {shown ? null : (
              <div className="wrn-actions">
                <button type="button" className="btn btn--sm" disabled={!text.trim()} onClick={() => setState((s) => ({ ...s, shown: { ...s.shown, [i]: true } }))}>
                  {ui.reveal}
                </button>
                {!text.trim() ? <span className="wrn-hint">{ui.writeFirst}</span> : null}
              </div>
            )}
            <Live>
              {shown ? (
                <div className="wrn-flight__answer">
                  <p className="wrn-flight__line">
                    {item.prompt} <strong>{item.answer}</strong>
                  </p>
                  <Prose paras={item.paras} />
                </div>
              ) : null}
            </Live>
          </li>
        )
      })}
    </ol>
  )
}

