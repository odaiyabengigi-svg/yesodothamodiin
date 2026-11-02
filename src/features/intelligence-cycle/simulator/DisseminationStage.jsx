import Icon from '../../../components/Icons/Icons'
import { dissemination } from '../data/simulator'
import { ChoiceList, ResultTag } from './parts'

/* שלב 4 — הפצה והנגשה: התאמה בין שני טורים — הצרכנים, והתוצר שכל אחד
   מהם צריך. ההתאמה נעשית בבחירה (רשימה נפתחת אמיתית לכל צרכן), כך
   שהיא עובדת במקלדת, במגע ובקורא מסך בלי גרירה. אחרי התאמה נכונה —
   שאלת ההשמטה. */
export default function DisseminationStage({ state, dispatch, readOnly }) {
  const { disseminationMatches: matches, matchMarks: marks } = state
  const matchLocked = readOnly || state.matchResult === 'ok'
  const { omission } = dissemination

  return (
    <>
      <div className="icy-sim-match">
        <p className="icy-sim-match__head" aria-hidden="true">
          <span>{dissemination.consumerHead}</span>
          <span>{dissemination.productHead}</span>
        </p>
        <ul className="icy-sim-list">
          {dissemination.consumers.map((c) => {
            const id = `icy-sim-match-${c.id}`
            const mark = marks[c.id]
            return (
              <li
                key={c.id}
                className={['icy-sim-row', 'icy-sim-matchRow', mark === true && 'is-correct', mark === false && 'is-wrong']
                  .filter(Boolean)
                  .join(' ')}
              >
                <label className="icy-sim-matchRow__consumer" htmlFor={id}>
                  {c.text}
                </label>
                <span className="icy-sim-matchRow__link" aria-hidden="true" />
                <span className="icy-sim-select">
                  <select
                    id={id}
                    className="icy-sim-select__input"
                    value={matches[c.id] ?? ''}
                    disabled={matchLocked}
                    onChange={(e) => dispatch({ type: 'match', consumer: c.id, product: e.target.value || null })}
                  >
                    <option value="">{dissemination.placeholder}</option>
                    {dissemination.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.text}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" size={18} className="icy-sim-select__chevron" />
                </span>
                {mark !== undefined ? <ResultTag ok={mark} /> : null}
              </li>
            )
          })}
        </ul>
      </div>

      {state.matchResult === 'ok' ? (
        <ChoiceList
          legend={omission.question}
          name="icy-sim-omission"
          options={omission.options}
          value={state.omission}
          result={state.omissionResult}
          locked={readOnly || state.omissionResult === 'ok'}
          onChange={(id) => dispatch({ type: 'chooseOmission', id })}
        />
      ) : null}
    </>
  )
}
