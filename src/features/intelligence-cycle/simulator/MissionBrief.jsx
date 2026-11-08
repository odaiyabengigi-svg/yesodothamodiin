import Icon from '../../../components/Icons/Icons'
import { brief, PRACTICE_TARGET, stages, summary } from '../data/simulator'
import { TASKS } from './state'

/* מסך הכניסה לסימולטור, בתוך הפרק: המשימה בקצרה ותמונת המצב הראשונית,
   וכפתור שפותח את הסימולטור במסך מלא — האלמנט המרכזי בלוח. אחרי יציאה
   באמצע: "חזרה לסימולטור". אחרי סיום: המשך לתרגול, או ניסיון נוסף.
   entryRef — הפוקוס חוזר לכאן כשיוצאים מן המסך המלא. */
export default function MissionBrief({ state, entryRef, onEnter, onRetry }) {
  if (state.finished) {
    return (
      <div className="icy-sim-mission">
        <p className="icy-sim-mission__text" role="status">
          <span>{summary.finished}</span>
          <span>{summary.score(state.score, TASKS.length)}</span>
        </p>
        <div className="icy-sim-actions icy-sim-mission__actions">
          <a className="btn icy-sim-primary icy-sim-start" href={`#${PRACTICE_TARGET}`} ref={entryRef}>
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

  const started = state.furthestStage !== 'brief'
  const current = stages.find((s) => s.id === state.furthestStage)?.label

  return (
    <div className="icy-sim-mission">
      <p className="icy-sim-mission__text">
        {brief.text.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
      <div className="icy-sim-mission__scenario">
        <p className="icy-sim-mission__label">{brief.scenarioLabel}</p>
        <p>
          {brief.scenario.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>
      </div>
      {started && current ? <p className="icy-sim-mission__status">{brief.inProgress(current)}</p> : null}
      <div className="icy-sim-actions icy-sim-mission__actions">
        <button type="button" className="btn icy-sim-primary icy-sim-start" onClick={onEnter} ref={entryRef}>
          {started ? brief.resume : brief.start}
          <Icon name="chevron" size={20} className="icy-sim-forward" />
        </button>
      </div>
    </div>
  )
}
