import Icon from '../../../components/Icons/Icons'
import { loop, simUi, stages } from '../data/simulator'
import { canView, isStageDone } from './state'

/* חיווי ארבעת השלבים — פס אופקי. המספר מופיע פעם אחת, בעיגול.

   הושלם — טורקיז ו-✓ במקום המספר; אפשר ללחוץ ולחזור אליו.
   פעיל — זהב וקשת זהב סביב העיגול.
   טרם נפתח — כחול־אפור ומסגרת מקווקוות; אינו כפתור.
   המצב נמסר גם בטקסט נסתר, כדי שלא יהיה תלוי בצבע בלבד.

   בסגירת המעגל (furthestStage === 'summary') נמתחת קשת מן השלב הרביעי
   חזרה אל "תכנון והכוונה", וההדגשה עוברת אליו: מעגל חדש מתחיל. */
export default function CycleProgress({ state, onView }) {
  const looping = state.furthestStage === 'summary'

  return (
    <nav className={`icy-sim-progress${looping ? ' is-looping' : ''}`} aria-label={simUi.progressLabel}>
      <ol className="icy-sim-progress__list">
        {stages.map((stage, i) => {
          const done = isStageDone(state, stage.id)
          const active = !done && stage.id === state.furthestStage
          const loopStart = looping && i === 0
          const viewing = stage.id === state.currentStage
          const prevDone = i > 0 && isStageDone(state, stages[i - 1].id)
          const status = done ? 'done' : active ? 'active' : 'locked'
          const statusText = [
            done ? simUi.stateDone : active ? simUi.stateCurrent : simUi.stateLocked,
            loopStart ? loop.newCycle : null,
          ]
            .filter(Boolean)
            .join(', ')

          const content = (
            <>
              <span className="icy-sim-step__dot" aria-hidden="true">
                {done && !loopStart ? <Icon name="check" size={22} /> : i + 1}
              </span>
              <span className="icy-sim-step__label">{stage.label}</span>
              <span className="sr-only"> — {statusText}</span>
            </>
          )

          return (
            <li
              key={stage.id}
              className={[
                'icy-sim-step',
                `is-${status}`,
                viewing && 'is-viewing',
                loopStart && 'is-loop',
                prevDone && 'after-done',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {canView(state, stage.id) ? (
                <button
                  type="button"
                  className="icy-sim-step__node"
                  aria-current={viewing ? 'step' : undefined}
                  onClick={() => onView(stage.id)}
                >
                  {content}
                </button>
              ) : (
                <span className="icy-sim-step__node">{content}</span>
              )}
            </li>
          )
        })}
      </ol>
      {looping ? <span className="icy-sim-progress__loop" aria-hidden="true" /> : null}
    </nav>
  )
}
