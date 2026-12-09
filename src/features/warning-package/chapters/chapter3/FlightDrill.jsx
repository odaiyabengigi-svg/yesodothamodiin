import { useEffect, useId } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { Prose } from '../../components/parts'
import { markDone, useSaved } from '../../progress/progress'
import { ui } from '../../data/ui'

/* ---------- תרגול הטיסה לחו"ל (שקף 68) ----------
   הלומד כותב פעולה מתאימה לכל סעיף, ורק אחרי שכתב נחשפים הדוגמה וההסבר
   שבמצגת. אין כאן "נכון / לא נכון": התשובה חופשית, והמצגת נותנת דוגמה
   ולא מפתח — המשוב הוא הדוגמה עצמה, לצד מה שהלומד כתב (שנשאר נעול).

   - שדה וכפתור באותה שורה; Enter בשדה מציג את התשובה.
   - ההנחיה "כתבו תשובה…" מוצגת פעם אחת, ומקושרת לכל כפתור מושבת.
   - המצב אינו נשמר באחסון (persist: false): רענון פותח את התרגול נקי. */
export default function FlightDrill({ id, items }) {
  const name = useId()
  const hintId = `${name}-hint`
  const [state, setState] = useSaved(id, { texts: {}, shown: {} }, { persist: false })

  useEffect(() => {
    if (items.every((_, i) => state.shown[i])) markDone(id)
  }, [state.shown, items, id])

  return (
    <div className="c3-flight">
      <p className="c3-flight__hint" id={hintId}>
        <Icon name="report" size={18} />
        {ui.writeFirst}
      </p>
      <ol className="c3-flight__list">
        {items.map((item, i) => {
          const text = state.texts[i] ?? ''
          const shown = !!state.shown[i]
          const inputId = `${name}-${i}`
          const reveal = (e) => {
            e.preventDefault()
            if (!text.trim()) return
            setState((s) => ({ ...s, shown: { ...s.shown, [i]: true } }))
          }
          return (
            <li key={item.prompt} className={`c3-flight__item${shown ? ' is-shown' : ''}`}>
              <span className="c3-flight__num" aria-hidden="true">
                {i + 1}
              </span>
              <form className="c3-flight__body" onSubmit={reveal}>
                <label className="c3-flight__label" htmlFor={inputId}>
                  {item.prompt}
                </label>
                <div className="c3-flight__row">
                  <input
                    id={inputId}
                    type="text"
                    value={text}
                    readOnly={shown}
                    autoComplete="off"
                    aria-describedby={shown ? undefined : hintId}
                    onChange={(e) => {
                      const value = e.target.value
                      setState((s) => ({ ...s, texts: { ...s.texts, [i]: value } }))
                    }}
                  />
                  {shown ? null : (
                    <button type="submit" className="btn btn--sm" disabled={!text.trim()} aria-describedby={hintId}>
                      {ui.reveal}
                    </button>
                  )}
                </div>
                <div className="c3-flight__live" aria-live="polite">
                  {shown ? (
                    <div className="c3-flight__answer">
                      <p className="c3-flight__line">
                        {item.prompt} <strong>{item.answer}</strong>
                      </p>
                      <Prose paras={item.paras} />
                    </div>
                  ) : null}
                </div>
              </form>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
