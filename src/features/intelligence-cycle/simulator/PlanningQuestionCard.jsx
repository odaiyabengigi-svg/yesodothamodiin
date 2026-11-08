import Icon from '../../../components/Icons/Icons'
import { planning } from '../data/simulator'
import { FitTag } from './parts'

/* כרטיס שאלה בשלב התכנון: שם, השאלה בשורה אחת, סימן בחירה, ומחוון קטן של
   המוקד שאליו הכרטיס קשור בזירה. הפקד עצמו הוא תיבת סימון אמיתית (מקלדת
   וקורא מסך); fit מופיע רק אחרי האישור. */
export default function PlanningQuestionCard({ id, title, description, mapTarget, selected, blocked, locked, fit, onSelect }) {
  return (
    <li className={['icy-sim-qcard', selected && 'is-selected', blocked && 'is-blocked', fit && `is-${fit}`].filter(Boolean).join(' ')}>
      <label className="icy-sim-qcard__label">
        <input className="icy-sim-row__input" type="checkbox" checked={selected} disabled={locked} aria-disabled={blocked || undefined} onChange={() => onSelect(id)} />
        <span className="icy-sim-qcard__check" aria-hidden="true">
          {selected ? <Icon name="check" size={16} /> : null}
        </span>
        <span className="icy-sim-qcard__body">
          <span className="icy-sim-qcard__title">{title}</span>
          <span className="icy-sim-qcard__desc">{description}</span>
        </span>
        <span className="icy-sim-qcard__target" title={planning.pinLabel(mapTarget)}>
          <svg viewBox="0 0 44 58" aria-hidden="true" focusable="false">
            <path d="M22 56C22 56 4 32.5 4 20a18 18 0 1 1 36 0c0 12.5-18 36-18 36Z" />
          </svg>
          <span>{mapTarget}</span>
          <span className="sr-only">, {planning.pinLabel(mapTarget)}</span>
        </span>
      </label>
      {fit ? <FitTag fit={fit} /> : null}
    </li>
  )
}
