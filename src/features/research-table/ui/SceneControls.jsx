import { draft, STATIONS } from '../content'
import { isComplete, useResearch } from '../state'
import Icon from './icons'

const ui = draft.ui

/**
 * מה שנשאר בתוך אזור התלת־ממד מלבד שמות התחנות: ההנחיה הקצרה במצב
 * הסקירה, וכפתורי הניווט והחזרה בתוך תחנה. כל השאר — מתחת לסצנה.
 */
export default function SceneControls() {
  const { state, dispatch } = useResearch()
  const { mode } = state

  if (mode === 'overview') {
    const all = STATIONS.every((s) => isComplete(state, s))
    return (
      <div className="rt-controls rt-controls--overview">
        <p className="rt-hint">
          <Icon name="mouse" size={26} />
          <span className="rt-hint__text">{draft.overview.instruction}</span>
          <span className="rt-hint__keys">{draft.overview.keys}</span>
        </p>
        {all ? (
          <button type="button" className="rt-ctl rt-ctl--cta" onClick={() => dispatch({ type: 'summary' })}>
            {ui.toSummary}
          </button>
        ) : null}
      </div>
    )
  }

  const i = STATIONS.indexOf(mode)
  const go = (k) => dispatch({ type: 'open', station: STATIONS[(i + k + STATIONS.length) % STATIONS.length] })
  return (
    <nav className="rt-controls" aria-label={ui.nav}>
      <button type="button" className="rt-ctl" onClick={() => dispatch({ type: 'back' })}>
        {ui.back}
        <Icon name="arrow" size={20} />
      </button>
      {i >= 0 ? (
        <div className="rt-stepper">
          <button type="button" className="rt-ctl rt-ctl--icon" aria-label={ui.prev} onClick={() => go(-1)}>
            <Icon name="arrow" size={20} className="rt-flip" />
          </button>
          <span className="rt-count">
            <span dir="ltr" aria-hidden="true">
              <b>{i + 1}</b> / {STATIONS.length}
            </span>
            <span className="sr-only">{ui.station(i + 1, STATIONS.length)}</span>
          </span>
          <button type="button" className="rt-ctl rt-ctl--icon" aria-label={ui.next} onClick={() => go(1)}>
            <Icon name="arrow" size={20} />
          </button>
        </div>
      ) : null}
    </nav>
  )
}
