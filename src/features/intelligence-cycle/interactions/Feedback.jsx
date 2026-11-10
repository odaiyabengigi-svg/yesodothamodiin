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

/* התקדמות של תרגול מדורג: מונה גלוי ("שאלה 3 מתוך 10") ולצדו נקודות —
   הנוכחית מודגשת, שנענו נכון/לא נכון צבועות. אותו רכיב בכל התרגולים. */
export function StepDots({ index, total, results = [] }) {
  const label = ui.progressOf(Math.min(index + 1, total), total)
  return (
    <div className="icy-dots" role="group" aria-label={label}>
      <span className="icy-dots__label">{label}</span>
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
