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
 * מונה ופס התקדמות של תרגול מדורג — אותו רכיב בשני התרגולים: מקטע אחד לכל
 * פריט; מלא = פריט שהושלם, נייבי = הפריט הנוכחי. label — "אירוע 2 מתוך 4"
 * / "שאלה 3 מתוך 10"; המונה מקבל את המיקוד במעבר בין פריטים.
 */
function QuizProgress({ label, total, current, isDone, headRef, valueNow, valueLabel }) {
  return (
    <div className="wrn-quiz__progress">
      <p className="wrn-quiz__count" ref={headRef} tabIndex={-1}>
        {label}
      </p>
      <div className="wrn-quiz__bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={valueNow} aria-label={valueLabel}>
        {Array.from({ length: total }, (_, k) => (
          <span key={k} className={`wrn-quiz__seg${isDone(k) ? ' is-done' : ''}${k === current ? ' is-current' : ''}`} />
        ))}
      </div>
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

  /* מבנה: מונה ופס · תרחיש (ההוראה והאירוע) · תשובה (אפשרויות, בדיקה ומשוב)
     · מעבר. במסך רחב התרחיש מימין והתשובה משמאלו. */
  return (
    <div className="wrn-quiz wrn-quiz--split" data-source-slide={event.slide}>
      <QuizProgress
        label={ui.itemOf(word, at + 1, total)}
        total={total}
        current={at}
        isDone={(k) => k < answered}
        headRef={head}
        valueNow={answered}
        valueLabel={ui.answeredOf(answered, total)}
      />

      <div className="wrn-quiz__case">
        <p className="wrn-instr">{event.intro}</p>
        <div className="wrn-quiz__paras">
          {event.paras.map((para) => (
            <p key={para} className="wrn-quiz__text">
              {para}
            </p>
          ))}
        </div>
      </div>

      <div className="wrn-quiz__answer">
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
      <div className="wrn-quiz wrn-quiz--review">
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

  /* פס ההתקדמות לפי מספר השאלה: המקטעים שלפני השאלה הנוכחית מלאים. מספר
     התשובות שנענו נשאר בתווית הנגישה של הפס. */
  return (
    <div className="wrn-quiz wrn-quiz--split" data-source-slide={question.slide}>
      <QuizProgress
        label={ui.questionOf(state.i + 1, total)}
        total={total}
        current={state.i}
        isDone={(k) => k < state.i}
        headRef={head}
        valueNow={state.i + 1}
        valueLabel={`${ui.questionOf(state.i + 1, total)} · ${ui.answeredOf(answered, total)}`}
      />

      <div className="wrn-quiz__case">
        {question.prompt ? <p className="wrn-instr">{question.prompt}</p> : null}
        <p className="wrn-quiz__text">{question.text}</p>
      </div>

      <div className="wrn-quiz__answer">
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
      </div>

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
