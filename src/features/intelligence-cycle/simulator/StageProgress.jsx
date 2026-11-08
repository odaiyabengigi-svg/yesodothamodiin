import Icon from '../../../components/Icons/Icons'
import { simUi, stages } from '../data/simulator'
import { canView, isStageDone } from './state'

/* ארבעת השלבים כ-progress — מימין לשמאל: מספר בעיגול קטן, שם השלב מתחתיו,
   וקו מחבר עדין בין השלבים. הושלם: טורקיז ו-✓; נוכחי: זהב; טרם נפתח:
   ניטרלי. במסך הפתיחה שלב 1 כבר נוכחי (בלי ✓) — הוא הבא בתור. המצב נמסר
   גם בטקסט. שלב שהושלם לחיץ — צפייה. */
export default function StageProgress({ state, onView }) {
  return (
    <nav className="icy-sim-progress" aria-label={simUi.progressLabel}>
      <ol>
        {stages.map((s, i) => {
          const done = isStageDone(state, s.id)
          const current = !done && (state.furthestStage === s.id || (state.furthestStage === 'brief' && i === 0))
          const status = done ? 'done' : current ? 'current' : 'locked'
          const viewing = state.currentStage === s.id
          const inner = (
            <>
              <span className="icy-sim-progress__mark" aria-hidden="true">
                {done ? <Icon name="check" size={18} /> : i + 1}
              </span>
              <span className="icy-sim-progress__label">{s.label}</span>
              <span className="sr-only"> — {done ? simUi.stateDone : current ? simUi.stateCurrent : simUi.stateLocked}</span>
            </>
          )
          return (
            <li key={s.id} className={`icy-sim-progress__item is-${status}${viewing ? ' is-viewing' : ''}`}>
              {canView(state, s.id) ? (
                <button type="button" aria-current={viewing ? 'step' : undefined} onClick={() => onView(s.id)}>
                  {inner}
                </button>
              ) : (
                <span>{inner}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
