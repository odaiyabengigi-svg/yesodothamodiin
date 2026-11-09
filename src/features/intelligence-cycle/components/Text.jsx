import CycleDiagram from './CycleDiagram'
import Icon from '../../../components/Icons/Icons'
import { bidi } from './Bidi'

/* פיצול מונח בתחילת שורה, לצורך הדגשה בלבד — הטקסט עצמו אינו משתנה.
   sep הוא המפריד שבמקור: נקודתיים ("BIG DATA:") וסוגריים (") –") נשארים
   בחלק המודגש; קו מפריד (" - ") עובר לחלק שאחריו. */
export function splitTerm(text, sep) {
  if (!sep) return [null, text]
  const i = text.indexOf(sep)
  if (i < 0) return [null, text]
  const keep = /^[:)]/.test(sep) ? 1 : 0
  return [text.slice(0, i + keep), text.slice(i + keep)]
}

/* הדגשת מונחים בתוך פסקה (marks) — תצוגה בלבד: הטקסט נשאר אותו טקסט,
   רק המונחים שנמסרו עטופים ב-strong */
export function Marked({ text, marks }) {
  if (!marks?.length) return bidi(text)
  const escape = (m) => m.replace(/[.*+?^${}()|[\]\\]/g, (c) => '\\' + c)
  const re = new RegExp(`(${marks.map(escape).join('|')})`)
  return text.split(re).map((part, i) => (marks.includes(part) ? <strong className="icy-mark" key={i}>{bidi(part)}</strong> : <span key={i}>{bidi(part)}</span>))
}

export function Term({ text, sep, className = 'icy-term' }) {
  const [term, rest] = splitTerm(text, sep)
  if (!term) return bidi(text)
  return (
    <>
      <strong className={className}>{bidi(term)}</strong>
      {bidi(rest)}
    </>
  )
}

/* בלוקי התוכן של מסכי ההסבר. כל בלוק הוא שורה או קבוצת שורות מן השקף,
   בסדר שלהן; הסוג קובע רק את ההצגה. */
export function Blocks({ blocks }) {
  return blocks.map((b, i) => <Block key={i} block={b} />)
}

function Block({ block: b }) {
  switch (b.t) {
    case 'lead':
      return <p className="lead icy-lead">{bidi(b.text)}</p>
    case 'p':
      return <p className="icy-p">{b.marks ? <Marked text={b.text} marks={b.marks} /> : bidi(b.text)}</p>
    case 'line':
      return <p className="icy-line">{bidi(b.text)}</p>
    case 'colHead':
      return <p className="icy-colHead">{bidi(b.text)}</p>
    case 'note':
      return (
        <p className="icy-note">
          <Term text={b.text} sep={b.term} className="icy-note__label" />
        </p>
      )
    case 'ol':
    case 'ul': {
      const Tag = b.t
      return (
        <Tag className={`icy-list icy-list--${b.t}${b.layout ? ` icy-list--${b.layout}` : ''}`}>
          {b.items.map((item, i) => (
            <li key={item}>
              {b.icons?.[i] ? (
                <span className="icy-list__icon" aria-hidden="true">
                  <Icon name={b.icons[i]} size={22} />
                </span>
              ) : null}
              <span className="icy-list__text">
                <Term text={item} sep={b.term} />
              </span>
            </li>
          ))}
        </Tag>
      )
    }
    case 'cols':
      if (b.layout === 'levels') return <LevelCols cols={b.cols} />
      return (
        <div className="icy-cols">
          {b.cols.map((col, i) => (
            <div className="icy-col" key={i}>
              <Blocks blocks={col} />
            </div>
          ))}
        </div>
      )
    case 'summary': {
      /* פס הסיכום: תחילת המשפט (lead) בזהב, ושאר המשפט כפי שהוא */
      const rest = b.lead && b.text.startsWith(b.lead) ? b.text.slice(b.lead.length) : null
      return (
        <p className="icy-summary">
          {rest === null ? (
            bidi(b.text)
          ) : (
            <>
              <strong className="icy-summary__lead">{bidi(b.lead)}</strong>
              {bidi(rest)}
            </>
          )}
        </p>
      )
    }
    case 'cycle':
      return <CycleDiagram highlight={b.highlight} title="מעגל המודיעין" className="icy-asideCycle" />
    default:
      return null
  }
}

/* שני טורי "רמות" (שקף 14): בכל טור — כותרת (head, תחילת המשפט הפותח),
   קו זהב, שאר המשפט הפותח כפסקת פתיחה, ושאר הפסקאות כרשימת תבליטים.
   הטקסט והסדר כבמקור; רק המקף שבין הכותרת לשאר המשפט מתחלף בשבירת שורה */
function LevelCols({ cols }) {
  return (
    <div className="icy-levels">
      {cols.map((col, i) => {
        const [head, ...rest] = col
        const title = head.head && head.text.startsWith(head.head) ? head.head : head.text
        const intro = title === head.text ? '' : head.text.slice(title.length).replace(/^\s*–\s*/, '')
        return (
          <section className="icy-level" key={i} aria-labelledby={`icy-level-${i}`}>
            <h3 className="icy-level__title" id={`icy-level-${i}`}>
              {bidi(title)}
            </h3>
            <span className="icy-level__rule" aria-hidden="true" />
            {intro ? <p className="icy-level__intro">{bidi(intro)}</p> : null}
            <ul className="icy-level__list">
              {rest.map((p) => (
                <li key={p.text}>{bidi(p.text)}</li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
