import { planning } from '../data/simulator'
import PlanningQuestionCard from './PlanningQuestionCard'
import { questionById } from './state'

/* שלב 1 — חמישה כרטיסי שאלה; כל כרטיס שנבחר מדליק את המוקד והאזור שלו
   בזירה (TerrainScene קורא את state.selectedQuestions). הבדיקה — רק עם
   האישור; עד אז הכרטיסים במצב "נבחר" בלבד. */
export default function PlanningStage({ state, dispatch, readOnly, onNotice }) {
  const { selectedQuestions } = state
  const result = state.results.planning
  const locked = readOnly || result === 'good' || result === 'weak'
  const full = selectedQuestions.length >= planning.required

  return (
    <>
      <div className="icy-sim-pick">
        <h4 className="icy-sim-pick__title">{planning.heading}</h4>
        <p className="icy-sim-pick__count" aria-live="polite">
          {planning.counter(selectedQuestions.length, planning.required)}
        </p>
      </div>
      <ul className="icy-sim-qcards">
        {planning.questions.map((q) => {
          const selected = selectedQuestions.includes(q.id)
          const blocked = !selected && full && !locked
          return (
            <PlanningQuestionCard
              key={q.id}
              id={q.id}
              title={q.title}
              description={q.text}
              mapTarget={q.poi}
              selected={selected}
              blocked={blocked}
              locked={locked}
              fit={selected && result ? questionById(q.id).fit : null}
              onSelect={(id) => (blocked ? onNotice(planning.limit) : dispatch({ type: 'toggleQuestion', id }))}
            />
          )
        })}
      </ul>
    </>
  )
}
