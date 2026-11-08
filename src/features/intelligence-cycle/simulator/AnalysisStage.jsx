import { useEffect, useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { research } from '../data/simulator'
import { ChoiceList, FitTag } from './parts'
import { collectedEvidence } from './state'

/* שלב 3 — מחקר והערכה, בשלושה חלקים, וכל חלק שהושלם מתקפל לשורה אחת
   (כך הלוח אינו נמתח לגלילה ארוכה):
   א. מיון הידיעות לשלוש קטגוריות — ידיעה אחת בכל פעם: לחיצה על אחת
      משלוש הקטגוריות, או גרירת הידיעה אליה, ממיינת אותה ועוברת לבאה.
      שורת המספרים מראה את כל הידיעות (אותם מספרים שעל הזירה) ומאפשרת
      לחזור לכל אחת. אחרי בדיקה — הסמן קופץ לידיעה הראשונה שסווגה לא נכון.
   ב. זיהוי השינוי המשמעותי ביותר (אחרי מיון נכון).
   ג. בחירת הערכה (אחרי זיהוי נכון) — הנכונה תלויה בחוזק האיסוף. */
export default function AnalysisStage({ state, dispatch, readOnly }) {
  const ids = collectedEvidence(state)
  const sorted = state.results.sort === 'good'
  const changed = state.results.change === 'good'
  const sortLocked = readOnly || sorted
  const [dragging, setDragging] = useState(null)
  const [over, setOver] = useState(null)
  const [showSort, setShowSort] = useState(false)
  const [cursor, setCursor] = useState(() => ids.find((id) => !state.classified[id]) ?? ids[0])
  const current = ids.includes(cursor) ? cursor : ids[0]

  /* אחרי בדיקה שנכשלה — אל הידיעה הראשונה שסומנה כשגויה */
  useEffect(() => {
    if (state.results.sort !== 'off') return
    const wrong = ids.find((id) => state.marks[id] === false)
    if (wrong) setCursor(wrong)
    // רק כשתוצאת הבדיקה משתנה — לא בכל רינדור, כדי שאפשר יהיה לנווט בין הידיעות
  }, [state.results.sort])

  /* מיון הידיעה הנוכחית, ומעבר לידיעה הבאה שטרם מוינה */
  const assign = (id, category) => {
    dispatch({ type: 'classify', id, category })
    const next = ids.find((x) => x !== id && !state.classified[x])
    if (next) setCursor(next)
  }

  const count = (cat) => ids.filter((id) => state.classified[id] === cat).length

  const dropProps = (catId) =>
    sortLocked
      ? {}
      : {
          onDragOver: (ev) => {
            if (!dragging) return
            ev.preventDefault()
            ev.dataTransfer.dropEffect = 'move'
            if (over !== catId) setOver(catId)
          },
          onDragLeave: () => over === catId && setOver(null),
          onDrop: (ev) => {
            ev.preventDefault()
            const id = ev.dataTransfer.getData('text/plain') || dragging
            if (id) assign(id, catId)
            setDragging(null)
            setOver(null)
          },
        }

  const change = research.partB.options.find((o) => o.id === state.analysis.centralChange)

  return (
    <>
      <h4 className="icy-sim-part">{research.partA.title}</h4>
      {sorted && !showSort ? (
        <p className="icy-sim-done">
          <Icon name="check" size={16} />
          <span>{research.sortDone(count('fact'), count('assessment'), count('gap'))}</span>
          <button type="button" className="icy-sim-link" onClick={() => setShowSort(true)}>
            {research.showSort}
          </button>
        </p>
      ) : (
        <>
          <p className="icy-sim-part__todo">{research.partA.todo}</p>
          {/* שלוש הקטגוריות — כפתורים וגם אזורי שחרור לגרירה */}
          <div className="icy-sim-bins" role="group" aria-label={research.sortInto(research.evidenceLabel(ids.indexOf(current) + 1))}>
            {research.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`icy-sim-bin is-${c.id}${over === c.id ? ' is-over' : ''}${state.classified[current] === c.id ? ' is-selected' : ''}`}
                aria-pressed={state.classified[current] === c.id}
                disabled={sortLocked}
                onClick={() => assign(current, c.id)}
                {...dropProps(c.id)}
              >
                <span className="icy-sim-bin__title">
                  {c.label}
                  <small>{c.hint}</small>
                </span>
                <span className="icy-sim-bin__count" aria-hidden="true">
                  {count(c.id)}
                </span>
              </button>
            ))}
          </div>

          {/* הידיעה הנוכחית */}
          {(() => {
            const n = ids.indexOf(current) + 1
            const mark = state.marks[current]
            return (
              <div
                className={['icy-sim-ev', 'is-current', mark === true && 'is-good', mark === false && 'is-off', dragging === current && 'is-dragging'].filter(Boolean).join(' ')}
                draggable={!sortLocked}
                onDragStart={(ev) => {
                  ev.dataTransfer.effectAllowed = 'move'
                  ev.dataTransfer.setData('text/plain', current)
                  setDragging(current)
                }}
                onDragEnd={() => {
                  setDragging(null)
                  setOver(null)
                }}
                aria-live="polite"
              >
                <span className="icy-sim-num" aria-hidden="true">
                  {n}
                </span>
                <span className="icy-sim-ev__text">
                  <span className="sr-only">{research.evidenceLabel(n)}: </span>
                  {research.evidence[current].text}
                  {mark !== undefined ? <FitTag fit={mark ? 'good' : 'off'} /> : null}
                </span>
              </div>
            )
          })()}

          {/* כל הידיעות: מספר, וצבע הקטגוריה שנבחרה — לחיצה חוזרת לידיעה */}
          <ol className="icy-sim-evnav">
            {ids.map((id, i) => {
              const cat = research.categories.find((c) => c.id === state.classified[id])
              const mark = state.marks[id]
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={['icy-sim-evchip', cat && `is-${cat.id}`, id === current && 'is-current', mark === false && 'is-off'].filter(Boolean).join(' ')}
                    aria-current={id === current ? 'true' : undefined}
                    aria-label={research.chipLabel(i + 1, cat?.label, mark)}
                    onClick={() => setCursor(id)}
                  >
                    {i + 1}
                  </button>
                </li>
              )
            })}
          </ol>
        </>
      )}

      {sorted ? (
        changed && change ? (
          <>
            <h4 className="icy-sim-part">{research.partB.title}</h4>
            <p className="icy-sim-done">
              <Icon name="check" size={16} />
              <span>{change.text}</span>
            </p>
          </>
        ) : (
          <ChoiceList
            legend={research.partB.title}
            name="icy-sim-change"
            options={research.partB.options}
            value={state.analysis.centralChange}
            result={state.results.change}
            locked={readOnly || changed}
            onChange={(id) => dispatch({ type: 'chooseChange', id })}
          />
        )
      ) : null}

      {changed ? (
        <ChoiceList
          legend={research.partC.title}
          name="icy-sim-assess"
          options={research.partC.options}
          value={state.analysis.assessment}
          result={state.results.assess}
          locked={readOnly || state.results.assess === 'good'}
          onChange={(id) => dispatch({ type: 'chooseAssessment', id })}
        />
      ) : null}
    </>
  )
}
