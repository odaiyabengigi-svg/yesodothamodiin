import Icon from '../../../components/Icons/Icons'
import { ui } from '../data/ui'

/* שורת התוצאה שאחרי בדיקה — סמל ומילה אחת. המשוב עצמו, כשיש במקור,
   מוצג מתחתיה כפי שהוא. */
export function Verdict({ ok }) {
  return (
    <p className={`icy-verdict ${ok ? 'is-ok' : 'is-off'}`}>
      <span className="icy-verdict__icon" aria-hidden="true">
        <Icon name={ok ? 'check' : 'close'} size={16} />
      </span>
      {ok ? ui.correct : ui.incorrect}
    </p>
  )
}

/* נקודות ההתקדמות של תרגול מדורג — בלי מספרים גלויים (אין מספור מסכים
   שאינו במקור); המיקום נמסר לקוראי מסך בלבד. */
export function StepDots({ index, total, results = [] }) {
  return (
    <div className="icy-dots" role="img" aria-label={ui.progressOf(index + 1, total)}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={[
            'icy-dots__dot',
            i === index && 'is-current',
            results[i] === true && 'is-ok',
            results[i] === false && 'is-off',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      ))}
    </div>
  )
}

/* אזור הפעולות של תרגול: כפתור ראשי אחד, ולפעמים כפתור משני */
export function Actions({ children }) {
  return <div className="icy-actions">{children}</div>
}
