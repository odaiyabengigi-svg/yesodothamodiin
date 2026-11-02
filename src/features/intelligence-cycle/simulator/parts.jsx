import Icon from '../../../components/Icons/Icons'
import { simUi } from '../data/simulator'

/** תג "נכון" / "לא מדויק" ליד פריט שנבדק — סמל ומילה, לא צבע בלבד */
export function ResultTag({ ok }) {
  return (
    <span className={`icy-sim-tag ${ok ? 'is-ok' : 'is-off'}`}>
      <Icon name={ok ? 'check' : 'close'} size={14} />
      {ok ? simUi.correct : simUi.incorrect}
    </span>
  )
}

/**
 * בחירה יחידה מתוך רשימה (המסקנה בשלב המחקר, ההשמטה בשלב ההפצה) — כפתורי
 * רדיו אמיתיים בתוך fieldset. result היא תוצאת הבדיקה של הבחירה הנוכחית:
 * נכונה ננעלת עם ✓, שגויה מסומנת ב-✗ ונשארת פתוחה לבחירה אחרת.
 */
export function ChoiceList({ legend, name, options, value, result, locked, onChange }) {
  return (
    <fieldset className="icy-sim-choices">
      <legend className="icy-sim-choices__legend">{legend}</legend>
      {options.map((o) => {
        const selected = value === o.id
        const verdict = selected ? result : null
        return (
          <label
            key={o.id}
            className={[
              'icy-sim-row',
              'icy-sim-choice',
              selected && 'is-selected',
              verdict === 'ok' && 'is-correct',
              verdict === 'off' && 'is-wrong',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <input
              className="icy-sim-row__input"
              type="radio"
              name={name}
              checked={selected}
              disabled={locked}
              onChange={() => onChange(o.id)}
            />
            <span className="icy-sim-row__box icy-sim-row__box--dot" aria-hidden="true" />
            <span className="icy-sim-row__text">{o.text}</span>
            {verdict ? <ResultTag ok={verdict === 'ok'} /> : null}
          </label>
        )
      })}
    </fieldset>
  )
}
