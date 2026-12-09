import { Fragment, useId } from 'react'
import Icon from '../../../components/Icons/Icons'
import { ui } from '../data/ui'

/* אבני הבניין המשותפות של שלושת הפרקים: מקטע תוכן, כותרת משנה, פסקאות,
   אזור סרטון, משוב, טבלה וקישורי נושאים. כל הטקסט מגיע מקובצי הפרקים;
   כאן רק המבנה. */

/** טקסט עם **הדגשה** כפי שהיא מסומנת במצגת */
export function rich(text) {
  if (!text.includes('**')) return text
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))
}

/** פסקאות רצופות, כל אחת כפי שהיא במצגת */
export function Prose({ paras, className = '' }) {
  return (
    <div className={`wrn-prose${className ? ` ${className}` : ''}`}>
      {paras.map((p, i) => (
        <p key={i}>{rich(p)}</p>
      ))}
    </div>
  )
}

/**
 * מקטע תוכן — יחידת גלילה אחת בפרק. נושא את מספרי השקפים שמהם נלקח
 * (data-source-slides), ומסומן למעקב ההתקדמות (data-section).
 * title — כותרת השקף (h2). מקטע בלי כותרת במצגת מקבל label נגיש בלבד.
 */
export function Section({ id, slides, title, label, className = '', children }) {
  const titleId = `${id}-title`
  return (
    <section
      id={id}
      className={`wrn-sec${className ? ` ${className}` : ''}`}
      data-section={id}
      data-source-slides={[].concat(slides).join(',')}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
    >
      {title ? (
        <header className="wrn-head">
          <h2 className="section-title wrn-title" id={titleId}>
            {title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>
      ) : null}
      {children}
    </section>
  )
}

/** כותרת משנה בתוך מקטע (כותרת של שקף נוסף באותו מקטע) */
export function SubHead({ children, id }) {
  return (
    <h3 className="wrn-sub" id={id}>
      {children}
    </h3>
  )
}

/**
 * אזור סרטון ביחס 16:9, ישירות על רקע העמוד. במצגת אין קובצי וידאו,
 * ולכן המסגרת היא placeholder: שם הסרטון כפי שהוא בשקף (אם יש) ושורת
 * מערכת שהסרטון יתווסף. data-missing-media מסמן אותה לבדיקות.
 */
export function VideoArea({ title, slide }) {
  const name = title ?? ui.videoUntitled
  return (
    <figure className="wrn-video" role="img" aria-label={`${name} — ${ui.videoPending}`} data-missing-media="video" data-source-slide={slide}>
      <div className="wrn-video__frame">
        <span className="wrn-video__play" aria-hidden="true">
          <Icon name="play" size={30} />
        </span>
        <span className="wrn-video__caption">
          {title ? <span className="wrn-video__name">{title}</span> : null}
          <span className="wrn-video__pending">{ui.videoPending}</span>
        </span>
      </div>
    </figure>
  )
}

/** סימן נכון / לא מדויק — צורה וטקסט, לא צבע בלבד */
export function Mark({ ok }) {
  return (
    <span className={`wrn-mark wrn-mark--${ok ? 'ok' : 'no'}`}>
      <Icon name={ok ? 'check' : 'close'} size={16} />
      <span>{ok ? ui.correct : ui.incorrect}</span>
    </span>
  )
}

/** אזור משוב חי: קיים תמיד ב-DOM, כדי שקוראי מסך יכריזו על מה שמתווסף אליו */
export function Live({ children, className = '' }) {
  return (
    <div className={`wrn-live${className ? ` ${className}` : ''}`} aria-live="polite">
      {children}
    </div>
  )
}

/**
 * טבלת HTML נגישה. תאים ריקים במצגת נשארים ריקים. הטבלה נגללת לרוחב
 * בתוך המסגרת שלה בלבד (אזור ממוקד-מקלדת), כך שהעמוד עצמו אינו נגלל.
 */
export function DataTable({ caption, head, rows, className = '' }) {
  return (
    <div className={`wrn-tableWrap${className ? ` ${className}` : ''}`} role="region" aria-label={`${caption} — ${ui.tableScroll}`} tabIndex={0}>
      <table className="wrn-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** רשימת נושאים שכל אחד מהם קישור למקטע שלו בפרק ("לחצו על כל נושא להרחבה") */
export function TopicLinks({ title, items }) {
  const id = useId()
  return (
    <nav className="wrn-topics" aria-labelledby={title ? id : undefined}>
      {title ? (
        <h3 className="wrn-sub" id={id}>
          {title}
        </h3>
      ) : null}
      <ul className="wrn-topics__list">
        {items.map((item) => (
          <li key={item.text}>
            <a className="wrn-topics__link" href={`#${item.to}`}>
              <span>{item.text}</span>
              <Icon name="chevron" size={18} className="wrn-topics__arrow" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* סימון של אפשרות אחרי בדיקה: צבע, אייקון וטקסט נגיש — לא צבע בלבד */
const OPT_MARK = {
  ok: { icon: 'check', label: () => ui.yourPickRight },
  no: { icon: 'close', label: () => ui.yourPickWrong },
  key: { icon: 'check', label: () => ui.rightAnswer },
}

/**
 * קבוצת בחירה אמיתית: radio או checkbox בתוך fieldset, מעוצבים ככרטיסי בחירה.
 * marks — אחרי בדיקה: { [אינדקס]: 'ok' | 'no' | 'key' } (בחירה נכונה /
 * בחירה שגויה / התשובה הנכונה שלא נבחרה). locked — האפשרויות נעולות.
 */
export function OptionGroup({ name, legend, legendClass = '', options, multi = false, value, onChange, layout = 'inline', numbered = false, marks, locked = false }) {
  const selected = multi ? value ?? [] : value == null ? [] : [value]
  const toggle = (i) => {
    if (locked) return
    if (!multi) return onChange(i)
    onChange(selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i].sort((a, b) => a - b))
  }
  return (
    <fieldset className={`wrn-opts wrn-opts--${layout}${locked ? ' is-locked' : ''}`} disabled={locked}>
      <legend className={legendClass || 'wrn-opts__legend'}>{legend}</legend>
      <div className="wrn-opts__list">
        {options.map((opt, i) => {
          const on = selected.includes(i)
          const mark = marks?.[i] ? OPT_MARK[marks[i]] : null
          return (
            <label key={i} className={`wrn-opt${on ? ' is-on' : ''}${mark ? ` is-${marks[i]}` : ''}`}>
              <input type={multi ? 'checkbox' : 'radio'} name={name} checked={on} onChange={() => toggle(i)} />
              <span className={`wrn-opt__box wrn-opt__box--${multi ? 'check' : 'radio'}`} aria-hidden="true" />
              {numbered ? <span className="wrn-opt__num">{i + 1}</span> : null}
              <span className="wrn-opt__text">{opt}</span>
              {mark ? (
                <span className="wrn-opt__mark">
                  <Icon name={mark.icon} size={16} />
                  <span className="sr-only">{mark.label()}</span>
                </span>
              ) : null}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
