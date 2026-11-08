import Icon from '../../../components/Icons/Icons'
import { simUi } from '../data/simulator'

/** תג דרגת התאמה — סמל ומילה, לא צבע בלבד */
export function FitTag({ fit }) {
  return (
    <span className={`icy-sim-tag is-${fit}`}>
      {fit === 'good' ? <Icon name="check" size={14} /> : fit === 'off' ? <Icon name="close" size={14} /> : <span aria-hidden="true">~</span>}
      {simUi[fit]}
    </span>
  )
}

/**
 * בחירה יחידה מתוך רשימה — כפתורי רדיו אמיתיים. result — תוצאת הבדיקה של
 * הבחירה הנוכחית (good ננעל; off פתוח לבחירה אחרת).
 */
export function ChoiceList({ legend, name, options, value, result, locked, onChange }) {
  return (
    <fieldset className="icy-sim-choices">
      <legend className="icy-sim-choices__legend">{legend}</legend>
      {options.map((o) => {
        const selected = value === o.id
        const fit = selected ? result : null
        return (
          <label key={o.id} className={['icy-sim-row', 'icy-sim-choice', selected && 'is-selected', fit && `is-${fit}`].filter(Boolean).join(' ')}>
            <input className="icy-sim-row__input" type="radio" name={name} checked={selected} disabled={locked} onChange={() => onChange(o.id)} />
            <span className="icy-sim-row__box icy-sim-row__box--dot" aria-hidden="true" />
            <span className="icy-sim-row__text">{o.text}</span>
            {fit ? <FitTag fit={fit} /> : null}
          </label>
        )
      })}
    </fieldset>
  )
}

/** שורת המשימה שבראש כל שלב: המשימה, מה עושים, למה זה חשוב */
export function StageBrief({ stage }) {
  return (
    <dl className="icy-sim-brief">
      <div>
        <dt>{simUi.taskLabel}</dt>
        <dd>{stage.task}</dd>
      </div>
      <div>
        <dt>{simUi.todoLabel}</dt>
        <dd>{stage.todo}</dd>
      </div>
      <div>
        <dt>{simUi.whyLabel}</dt>
        <dd>{stage.why}</dd>
      </div>
    </dl>
  )
}
