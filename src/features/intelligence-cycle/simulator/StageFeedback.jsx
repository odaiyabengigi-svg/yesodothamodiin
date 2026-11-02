import Icon from '../../../components/Icons/Icons'
import { simUi } from '../data/simulator'
import SimIcon from './icons'

/* אזור המשוב של השלב — aria-live="polite". האזור עצמו קיים תמיד (גם ריק),
   כדי שקורא מסך יקריא כל משוב חדש שנכנס אליו.

   feedback: { tone: 'ok' | 'off' | 'info', text } — ok/off אחרי בדיקה (עם
   סמל ומילה: "נכון" / "לא מדויק"), info להנחיה קצרה (למשל "בחרו עוד
   שאלה אחת"). */
export default function StageFeedback({ feedback }) {
  return (
    <div className="icy-sim-feedback" aria-live="polite">
      {feedback ? (
        <p className={`icy-sim-feedback__msg is-${feedback.tone}`}>
          <span className="icy-sim-feedback__icon" aria-hidden="true">
            {feedback.tone === 'info' ? (
              <SimIcon name="info" size={20} />
            ) : (
              <Icon name={feedback.tone === 'ok' ? 'check' : 'close'} size={16} />
            )}
          </span>
          <span className="icy-sim-feedback__text">
            {feedback.tone !== 'info' ? (
              <strong className="icy-sim-feedback__label">
                {feedback.tone === 'ok' ? simUi.correct : simUi.incorrect}
              </strong>
            ) : null}{' '}
            {feedback.text}
          </span>
        </p>
      ) : null}
    </div>
  )
}
