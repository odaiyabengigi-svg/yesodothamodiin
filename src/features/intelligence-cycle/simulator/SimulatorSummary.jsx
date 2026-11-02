import Icon from '../../../components/Icons/Icons'
import { loop, PRACTICE_TARGET, summary } from '../data/simulator'
import { TASKS } from './state'

/* אחרי שלב 4: קודם סגירת המעגל — התוצר הועבר, ומקבל ההחלטות שואל שאלה
   חדשה שמחזירה את ההדגשה ל"תכנון והכוונה" (הקשת בחיווי השלבים) — ואחר
   כך הסיכום.

   "המשיכו לתרגול המסכם" הוא קישור לעוגן של התרגול הקיים בעמוד, ולא
   תרגול חדש. */
export default function SimulatorSummary({ state, onRetry }) {
  if (!state.loopDone) {
    return (
      <div className="icy-sim-loop">
        <blockquote className="icy-sim-loop__ask">
          <p className="icy-sim-loop__by">{loop.askedBy}</p>
          <p className="icy-sim-loop__q">{loop.question}</p>
        </blockquote>
        <p className="icy-sim-loop__explain">{loop.explain}</p>
      </div>
    )
  }

  return (
    <div className="icy-sim-summary">
      <ul className="icy-sim-summary__list">
        {summary.points.map((p) => (
          <li key={p}>
            <span className="icy-sim-summary__check" aria-hidden="true">
              <Icon name="check" size={16} />
            </span>
            {p}
          </li>
        ))}
      </ul>
      <p className="icy-sim-summary__score">{summary.score(state.score, TASKS.length)}</p>
      <div className="icy-sim-actions">
        <a className="btn" href={`#${PRACTICE_TARGET}`}>
          {summary.toPractice}
          <Icon name="chevron" size={20} className="icy-sim-forward" />
        </a>
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          <Icon name="cycle" size={20} />
          {summary.again}
        </button>
      </div>
    </div>
  )
}
