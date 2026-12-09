import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { Mark } from '../../components/parts'
import { markDone, useSaved } from '../../progress/progress'
import { ui } from '../../data/ui'

/* התרגולים של פרק 1 בתצוגה מדורגת. הלוגיקה היא זו של התרגולים הקיימים:
   אותם מזהים, אותו מבנה של תשובות שמורות ({ values, checked }) ואותו כלל
   השלמה (markDone) — כך שהתקדמות שכבר נשמרה אינה הולכת לאיבוד. מה
   שהשתנה הוא התצוגה בלבד: פריט אחד בכל פעם, ו"בדיקה" בסוף. */

const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x))
const clamp = (n, max) => Math.min(Math.max(Number(n) || 0, 0), max)

/* אפשרות בחירה גדולה: radio / checkbox אמיתי שמכסה את כל הכרטיס */
function Choice({ type, name, checked, onChange, num, children }) {
  return (
    <label className={`c1-opt${checked ? ' is-on' : ''}`}>
      <input type={type} name={name} checked={checked} onChange={onChange} />
      <span className={`c1-opt__box c1-opt__box--${type}`} aria-hidden="true" />
      {num != null ? <span className="c1-opt__num">{num}</span> : null}
      <span className="c1-opt__text">{children}</span>
    </label>
  )
}

/* פס התקדמות מקוטע: מקטע לכל פריט — מלא אם נענה, מסומן אם הוא הנוכחי */
function Ticks({ total, current, isDone, label }) {
  const done = Array.from({ length: total }, (_, k) => isDone(k))
  const count = done.filter(Boolean).length
  return (
    <div className="c1-ticks" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} aria-valuetext={ui.answeredOf(count, total)} aria-label={label}>
      {done.map((d, k) => (
        <span key={k} className={`c1-ticks__tick${d ? ' is-done' : ''}${k === current ? ' is-current' : ''}`} />
      ))}
    </div>
  )
}

/**
 * תרגול מדורג: היגד / נוסח אחד בכל פעם, עם פס התקדמות, "הקודם" ו"הבא".
 * הבחירות נשמרות במעבר בין הפריטים; "בדיקה" מופיע בפריט האחרון (או בכל
 * פריט, אחרי שכולם נענו). ניסיון לבדוק לפני שהכול נענה מציג את ההודעה
 * ומעביר אל הפריט הראשון שחסר. התשובות הנכונות אינן נחשפות לפני הבדיקה.
 *
 * rows: [{ text, options, correct: number[] }]
 * label — כותרת העמודה שבמצגת ("היגד" / "נוסח ההתרעה"), למונה.
 * optionsLabel — כותרת עמודת האפשרויות שבמצגת, אם יש.
 * multi — checkbox (כמה תשובות לפריט) במקום radio.
 * persist — false: התרגול מתחיל נקי בכל טעינה/רענון (התשובות נשמרות רק
 *   בזיכרון בזמן הביקור, וישנות נמחקות). סימון ההשלמה (markDone) נשאר.
 */
export function StatementStepper({ id, title, label, optionsLabel, rows, multi = false, showKey = true, persist = true }) {
  const name = useId()
  const [state, setState] = useSaved(id, { values: {}, checked: false, i: 0 }, { persist })
  const [nudge, setNudge] = useState(false)
  const head = useRef(null)
  const total = rows.length
  const i = clamp(state.i, total - 1)
  const row = rows[i]
  const valueOf = (k) => state.values[k] ?? []
  const missing = rows.map((_, k) => k).filter((k) => valueOf(k).length === 0)
  const complete = missing.length === 0
  const value = valueOf(i)

  useEffect(() => {
    if (complete && state.checked) markDone(id)
  }, [complete, state.checked, id])

  useEffect(() => {
    if (complete) setNudge(false)
  }, [complete])

  const move = (k) => {
    setState((s) => ({ ...s, i: k }))
    requestAnimationFrame(() => head.current?.focus({ preventScroll: true }))
  }

  const pick = (opt) =>
    setState((s) => {
      const cur = s.values[i] ?? []
      const next = multi ? (cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt].sort((a, b) => a - b)) : [opt]
      return { ...s, values: { ...s.values, [i]: next }, checked: false }
    })

  const check = () => {
    if (!complete) {
      setNudge(true)
      move(missing[0])
      return
    }
    setState((s) => ({ ...s, checked: true }))
  }

  const last = i === total - 1

  return (
    <div className="c1-step">
      <div className="c1-step__progress">
        <p className="c1-step__count" ref={head} tabIndex={-1}>
          {ui.itemOf(label, i + 1, total)}
        </p>
        <Ticks total={total} current={i} isDone={(k) => valueOf(k).length > 0} label={title} />
      </div>

      <fieldset key={i} className="c1-step__q">
        <legend className="c1-step__text">{row.text}</legend>
        {optionsLabel ? <p className="c1-step__optsLabel">{optionsLabel}</p> : null}
        <div className={`c1-opts c1-opts--${row.options.length}`}>
          {row.options.map((opt, k) => (
            <Choice key={k} type={multi ? 'checkbox' : 'radio'} name={`${name}-${i}`} checked={value.includes(k)} onChange={() => pick(k)}>
              {opt}
            </Choice>
          ))}
        </div>
      </fieldset>

      <div className="c1-step__nav">
        <button type="button" className="btn btn--ghost" disabled={i === 0} onClick={() => move(i - 1)}>
          <Icon name="chevron" size={18} className="c1-ico--prev" />
          {ui.prev}
        </button>
        {!last ? (
          <button type="button" className="btn" onClick={() => move(i + 1)}>
            {ui.next}
            <Icon name="chevron" size={18} className="c1-ico--next" />
          </button>
        ) : null}
        {last || complete ? (
          <button type="button" className={`btn c1-check${complete ? '' : ' is-waiting'}`} aria-disabled={!complete} onClick={check}>
            {ui.check}
          </button>
        ) : null}
      </div>

      <div className="c1-step__msg" aria-live="polite">
        {nudge && !complete ? <p className="c1-nudge">{ui.answerAllFirst}</p> : null}
      </div>

      <div className="c1-step__results" aria-live="polite">
        {state.checked && complete ? (
          <ol className="c1-results">
            {rows.map((r, k) => {
              const picked = valueOf(k)
              const ok = same(picked, r.correct)
              return (
                <li key={k} className={`c1-results__row${ok ? ' is-ok' : ' is-no'}`}>
                  <p className="c1-results__text">{r.text}</p>
                  <p className="c1-results__pick">
                    <span className="c1-results__label">{ui.yourAnswer}</span> {picked.map((p) => r.options[p]).join(', ')}
                  </p>
                  <p className="c1-results__mark">
                    <Mark ok={ok} />
                    {!ok && showKey ? (
                      <span className="c1-results__key">
                        {ui.correctAnswer} {r.correct.map((c) => r.options[c]).join(', ')}
                      </span>
                    ) : null}
                  </p>
                </li>
              )
            })}
          </ol>
        ) : null}
      </div>
    </div>
  )
}

/**
 * אזור 7 באוקטובר: שלוש המשימות שבשקפים 24–26, אחת בכל פעם, עם פס התקדמות
 * של שלושה שלבים ו"בדיקה" בסוף. כל משימה שומרת את תשובותיה תחת המזהה
 * הקיים שלה. למשימות 1 ו-2 אין במצגת מפתח תשובות — הבחירה נשמרת בלי
 * "נכון / לא נכון"; למשימה 3 יש במצגת משוב, והוא מוצג אחרי הבדיקה.
 *
 * tasks: [
 *   { id, slide, title, question, options },                       — בחירה אחת
 *   { id, slide, title, question, note, head, rows },              — כמה תשובות לכל ידיעה
 *   { id, slide, title, question, options, correct, feedback },    — כמה תשובות, עם משוב
 * ]
 * headingId — מזהה הכותרת של המקטע (הכותרת היא כותרת השקף של המשימה המוצגת).
 */
export function Oct7Tasks({ zoneId, headingId, tasks }) {
  const name = useId()
  const [taskA, taskB, taskC] = tasks
  const [a, setA] = useSaved(taskA.id, { values: {}, checked: false })
  const [b, setB] = useSaved(taskB.id, { values: {}, checked: false })
  const [c, setC] = useSaved(taskC.id, { values: {}, checked: false })
  const [savedStep, setStep] = useSaved(`${zoneId}-step`, 0)
  const [nudge, setNudge] = useState(false)
  const head = useRef(null)
  const step = clamp(savedStep, tasks.length - 1)

  const aValue = a.values[0] ?? []
  const cValue = c.values[0] ?? []
  const bValue = (r) => b.values[r] ?? []
  const done = [aValue.length > 0, taskB.rows.every((_, r) => bValue(r).length > 0), cValue.length > 0]
  const complete = done.every(Boolean)
  const cOk = c.checked ? same(cValue, taskC.correct) : null

  useEffect(() => {
    if (done[0]) markDone(taskA.id)
  }, [done[0], taskA.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (done[1]) markDone(taskB.id)
  }, [done[1], taskB.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (done[2] && c.checked) markDone(taskC.id)
  }, [done[2], c.checked, taskC.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (complete) setNudge(false)
  }, [complete])

  const go = (k, focus = true) => {
    setStep(k)
    if (focus) requestAnimationFrame(() => head.current?.focus({ preventScroll: true }))
  }

  /* קישור ישיר אל משימה (למשל מרשימת "נותרו תרגולים" שבסוף הפרק): המשימות
     אינן מקטעים נפרדים, ולכן העוגן שלהן פותח את המשימה וגולל אל האזור */
  useEffect(() => {
    const fromHash = () => {
      const k = tasks.findIndex((t) => `#${t.id}` === window.location.hash)
      if (k < 0) return
      setStep(k)
      document.getElementById(zoneId)?.scrollIntoView({ block: 'start' })
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneId])

  const check = () => {
    if (!complete) {
      setNudge(true)
      go(done.indexOf(false))
      return
    }
    setC((s) => ({ ...s, checked: true }))
  }

  const toggle = (list, opt) => (list.includes(opt) ? list.filter((x) => x !== opt) : [...list, opt].sort((x, y) => x - y))
  const last = step === tasks.length - 1
  const panelClass = (k) => `c1-stack__item c1-o7__task${k === step ? ' is-on' : ''}`
  const titleOf = (k) => (
    <h2 className="c1-title c1-o7__title" id={k === step ? headingId : undefined}>
      {tasks[k].title}
    </h2>
  )

  return (
    <div className="c1-o7">
      <div className="c1-o7__progress">
        <ol className="c1-o7__steps">
          {tasks.map((t, k) => (
            <li key={t.id} className={`c1-o7__step${k === step ? ' is-on' : ''}${done[k] ? ' is-done' : ''}`}>
              <button type="button" className="c1-o7__stepBtn" aria-current={k === step ? 'step' : undefined} aria-label={ui.taskOf(k + 1, tasks.length)} onClick={() => go(k)}>
                {done[k] ? <Icon name="check" size={18} /> : k + 1}
              </button>
            </li>
          ))}
        </ol>
        <p className="c1-o7__count" ref={head} tabIndex={-1}>
          {ui.taskOf(step + 1, tasks.length)}
        </p>
      </div>

      <div className="c1-stack c1-o7__stack">
        {/* משימה 1 — שקף 24: בחירה אחת מתוך שש */}
        <div className={panelClass(0)} data-source-slide={taskA.slide}>
          {titleOf(0)}
          <fieldset className="c1-o7__q">
            <legend className="c1-o7__question">{taskA.question}</legend>
            <div className="c1-opts c1-opts--stack">
              {taskA.options.map((opt, k) => (
                <Choice key={k} type="radio" name={`${name}-a`} checked={aValue.includes(k)} onChange={() => setA((s) => ({ ...s, values: { ...s.values, 0: [k] }, checked: false }))}>
                  {opt}
                </Choice>
              ))}
            </div>
          </fieldset>
          <div className="c1-o7__state" aria-live="polite">
            {done[0] ? (
              <p className="c1-saved">
                <Icon name="check" size={16} />
                {ui.saved}
              </p>
            ) : null}
          </div>
        </div>

        {/* משימה 2 — שקף 25: לכל ידיעה, אילו התרעות אפשר היה להוציא */}
        <div className={panelClass(1)} data-source-slide={taskB.slide}>
          {titleOf(1)}
          <p className="c1-o7__question">{taskB.question}</p>
          <p className="c1-o7__note">{taskB.note}</p>
          <div className="c1-o7__rows">
            <div className="c1-o7__rowsHead" aria-hidden="true">
              {taskB.head.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>
            {taskB.rows.map((row, r) => (
              /* role=group ולא fieldset: השורה היא grid (הידיעה מימין, האפשרויות
                 משמאל), ו-legend אינו משתתף בפריסה כזו */
              <div key={r} className="c1-o7__row" role="group" aria-labelledby={`${name}-b-${r}-label`}>
                {/* במסך צר אין שורת כותרות — כותרת העמודה מוצגת מעל כל תא */}
                <div className="c1-o7__cell">
                  <span className="c1-o7__cellLabel" aria-hidden="true">
                    {taskB.head[0]}
                  </span>
                  <p className="c1-o7__rowText" id={`${name}-b-${r}-label`}>
                    {row.text}
                  </p>
                </div>
                <div className="c1-o7__cell">
                  <span className="c1-o7__cellLabel" aria-hidden="true">
                    {taskB.head[1]}
                  </span>
                  <div className="c1-opts c1-opts--pair">
                  {row.options.map((opt, k) => (
                    <Choice
                      key={k}
                      type="checkbox"
                      name={`${name}-b-${r}`}
                      checked={bValue(r).includes(k)}
                      onChange={() => setB((s) => ({ ...s, values: { ...s.values, [r]: toggle(s.values[r] ?? [], k) }, checked: false }))}
                    >
                      {opt}
                    </Choice>
                  ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="c1-o7__state" aria-live="polite">
            {done[1] ? (
              <p className="c1-saved">
                <Icon name="check" size={16} />
                {ui.saved}
              </p>
            ) : null}
          </div>
        </div>

        {/* משימה 3 — שקף 26: כמה תשובות; המשוב שבמצגת מוצג אחרי הבדיקה */}
        <div className={panelClass(2)} data-source-slide={taskC.slide}>
          {titleOf(2)}
          <fieldset className="c1-o7__q">
            <legend className="c1-o7__question">{taskC.question}</legend>
            <div className="c1-opts c1-opts--stack">
              {taskC.options.map((opt, k) => (
                <Choice
                  key={k}
                  type="checkbox"
                  name={`${name}-c`}
                  num={k + 1}
                  checked={cValue.includes(k)}
                  onChange={() => setC((s) => ({ ...s, values: { ...s.values, 0: toggle(s.values[0] ?? [], k) }, checked: false }))}
                >
                  {opt}
                </Choice>
              ))}
            </div>
          </fieldset>
          <div className="c1-o7__state" aria-live="polite">
            {cOk == null ? null : (
              <>
                <Mark ok={cOk} />
                <p className="c1-o7__fb">{taskC.feedback}</p>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="c1-step__nav">
        <button type="button" className="btn btn--ghost" disabled={step === 0} onClick={() => go(step - 1)}>
          <Icon name="chevron" size={18} className="c1-ico--prev" />
          {ui.prev}
        </button>
        {!last ? (
          <button type="button" className="btn" onClick={() => go(step + 1)}>
            {ui.next}
            <Icon name="chevron" size={18} className="c1-ico--next" />
          </button>
        ) : (
          <button type="button" className={`btn c1-check${complete ? '' : ' is-waiting'}`} aria-disabled={!complete} onClick={check}>
            {ui.check}
          </button>
        )}
      </div>
      <div className="c1-step__msg" aria-live="polite">
        {nudge && !complete ? <p className="c1-nudge">{ui.answerAllFirst}</p> : null}
      </div>
    </div>
  )
}
