import Icon from '../../../components/Icons/Icons'
import { simUi } from '../data/simulator'
import SimIcon from './icons'

/* אזור המשוב — aria-live. tone: good / weak / off / info. המשוב אומר מה
   משמעות הבחירה, לא רק נכון/לא נכון. */
export default function FeedbackPanel({ feedback }) {
  return (
    <div className="icy-sim-feedback" aria-live="polite">
      {feedback ? (
        <p className={`icy-sim-feedback__msg is-${feedback.tone}`}>
          <span className="icy-sim-feedback__icon" aria-hidden="true">
            {feedback.tone === 'info' ? <SimIcon name="info" size={20} /> : feedback.tone === 'good' ? <Icon name="check" size={16} /> : feedback.tone === 'off' ? <Icon name="close" size={16} /> : '~'}
          </span>
          <span className="icy-sim-feedback__text">
            {feedback.tone !== 'info' ? <strong className="icy-sim-feedback__label">{simUi[feedback.tone]}</strong> : null} {feedback.text}
          </span>
        </p>
      ) : null}
    </div>
  )
}
