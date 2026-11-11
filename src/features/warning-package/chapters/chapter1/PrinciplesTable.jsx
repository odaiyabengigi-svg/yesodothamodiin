import { useEffect, useRef, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { markDone } from '../../progress/progress'
import { ui } from '../../data/ui'
import '../../styles/c1-principles-table.css'

/* "תרגול מסכם – ארבעת עקרונות הביטחון של ישראל" (שקף 6) כטבלה אחת:
   ההיגדים בשורות, ארבעת העקרונות בעמודות, וכל הסימונים גלויים יחד.

   התרגול מתחיל ריק בכל כניסה: בחירות המשתמש ({ values: { [שורה]:
   [אינדקסי עקרונות] }, checked }) הן מצב מקומי של הרכיב בלבד — אינן
   נטענות מן האחסון ואינן נשמרות בו, ולכן ניסיון קודם אינו מופיע שוב
   כסימונים. נשמר רק שהתרגול הושלם (markDone אחרי בדיקה של טבלה מלאה),
   לצורך מצב הפרק. התשובה הנכונה של כל שורה (row.correct) משמשת לבדיקה
   בלבד, ושורה נכונה רק כשהבחירה זהה לה בדיוק.

   מבנה אחד לכל המסכים: טבלת HTML אמיתית בדסקטופ, ובמסך צר אותה טבלה
   מוצגת (ב-CSS) כבלוק לכל היגד עם ארבע אפשרויות בגריד 2×2 — אותם
   נתונים ואותו מצב, בלי רכיב כפול.

   statementLabel — כותרת עמודת ההיגדים כפי שהיא במצגת ("היגד")
   principles: [{ id, label }] — ארבע העמודות, לפי סדר האפשרויות במצגת
   rows: [{ id, statement, correct: number[] }] */
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

export default function PrinciplesTable({ id, caption, statementLabel, principles, rows }) {
  const [state, setState] = useState({ values: {}, checked: false })
  const rowRefs = useRef([])
  const valueOf = (r) => state.values[r] ?? []
  const answered = rows.filter((_, r) => valueOf(r).length > 0).length
  const complete = answered === rows.length
  const checked = state.checked && complete
  const results = rows.map((row, r) => same(valueOf(r), row.correct))
  const allCorrect = checked && results.every(Boolean)

  useEffect(() => {
    if (complete && state.checked) markDone(id)
  }, [complete, state.checked, id])

  const toggle = (r, p) => {
    if (checked) return
    setState((s) => {
      const cur = s.values[r] ?? []
      const next = cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p].sort((a, b) => a - b)
      return { ...s, values: { ...s.values, [r]: next }, checked: false }
    })
  }

  const check = () => {
    if (!complete) return
    setState((s) => ({ ...s, checked: true }))
    const firstWrong = results.indexOf(false)
    if (firstWrong >= 0) requestAnimationFrame(() => rowRefs.current[firstWrong]?.focus())
  }

  /* "נסו שוב": המשוב יורד, הבחירות נשארות לתיקון */
  const retry = () => {
    setState((s) => ({ ...s, checked: false }))
    requestAnimationFrame(() => rowRefs.current[results.indexOf(false)]?.focus())
  }

  const cellState = (r, p) => {
    if (!checked) return ''
    const picked = valueOf(r).includes(p)
    const right = rows[r].correct.includes(p)
    if (picked) return right ? ' is-correct' : ' is-incorrect'
    return right ? ' is-missed' : ''
  }

  return (
    <div className={`pt${checked ? ' is-checked' : ''}`}>
      <p className="pt__progress" aria-live="polite">
        {ui.rowsDoneOf(answered, rows.length)}
      </p>

      <div className="exercise-table-wrapper">
        <table className="security-principles-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{statementLabel}</th>
              {principles.map((p) => (
                <th key={p.id} scope="col">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={row.id} className={checked ? (results[r] ? 'is-correct' : 'is-incorrect') : undefined}>
                <th
                  scope="row"
                  tabIndex={-1}
                  ref={(el) => {
                    rowRefs.current[r] = el
                  }}
                >
                  <span className="pt__statement">{row.statement}</span>
                  {checked ? (
                    <span className={`row-feedback ${results[r] ? 'is-correct' : 'is-incorrect'}`}>
                      <Icon name={results[r] ? 'check' : 'close'} size={14} />
                      {results[r] ? ui.correct : ui.incorrect}
                    </span>
                  ) : null}
                </th>
                {principles.map((p, pi) => {
                  const on = valueOf(r).includes(pi)
                  const st = cellState(r, pi)
                  return (
                    <td key={p.id}>
                      <label className={`answer-cell${on ? ' is-on' : ''}${st}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggle(r, pi)}
                          aria-disabled={checked || undefined}
                          aria-label={`${row.statement} – ${p.label}`}
                        />
                        <span className="answer-cell__control" aria-hidden="true" />
                        {/* שם העיקרון — גלוי רק בתצוגת המסך הצר, שבה אין כותרות עמודה */}
                        <span className="answer-cell__name" aria-hidden="true">
                          {p.label}
                        </span>
                      </label>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pt__actions">
        {checked && !allCorrect ? (
          <button type="button" className="btn pt__btn" onClick={retry}>
            {ui.tryAgain}
          </button>
        ) : (
          <button type="button" className="btn pt__btn" disabled={!complete || checked} onClick={check}>
            {ui.check}
          </button>
        )}
        {!complete ? <span className="pt__hint">{ui.answerAllFirst}</span> : null}
        <p className="pt__result" aria-live="polite">
          {allCorrect ? (
            <span className="pt__success">
              <Icon name="check" size={18} />
              {ui.allCorrect}
            </span>
          ) : null}
        </p>
      </div>
    </div>
  )
}
