import Icon from '../../../components/Icons/Icons'
import { planning } from '../data/simulator'
import { FitTag } from './parts'
import { questionById } from './state'

/* שלב 1 — בחירת שלוש שאלות. כל שאלה שנבחרת מדגישה מוקד על הזירה. אחרי
   בדיקה: תג לכל שאלה שנבחרה — מתאים / חלקי / לא מתאים. */
export default function PlanningStage({ state, dispatch, readOnly, onNotice }) {
  const { selectedQuestions } = state
  const result = state.results.planning
  const locked = readOnly || result === 'good' || result === 'weak'
  const full = selectedQuestions.length >= planning.required

  return (
    <>
      <fieldset className="icy-sim-fieldset">
        <legend className="sr-only">{planning.confirm}</legend>
        <ul className="icy-sim-list">
          {planning.questions.map((q) => {
            const selected = selectedQuestions.includes(q.id)
            const blocked = !selected && full && !locked
            const fit = selected && result ? questionById(q.id).fit : null
            return (
              <li key={q.id} className={['icy-sim-row', selected && 'is-selected', blocked && 'is-blocked', fit && `is-${fit}`].filter(Boolean).join(' ')}>
                <label className="icy-sim-row__label">
                  <input
                    className="icy-sim-row__input"
                    type="checkbox"
                    checked={selected}
                    disabled={locked}
                    aria-disabled={blocked || undefined}
                    onChange={() => (blocked ? onNotice(planning.limit) : dispatch({ type: 'toggleQuestion', id: q.id }))}
                  />
                  <span className="icy-sim-row__box" aria-hidden="true">
                    {selected ? <Icon name="check" size={16} /> : null}
                  </span>
                  <span className="icy-sim-row__text">{q.text}</span>
                  <span className="icy-sim-row__poi" aria-hidden="true">
                    {q.poi}
                  </span>
                </label>
                {fit ? <FitTag fit={fit} /> : null}
              </li>
            )
          })}
        </ul>
      </fieldset>
      <p className="icy-sim-count">{planning.counter(selectedQuestions.length, planning.required)}</p>
    </>
  )
}
