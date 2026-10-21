import CycleDiagram from './CycleDiagram'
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
      return <p className="icy-p">{bidi(b.text)}</p>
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
          {b.items.map((item) => (
            <li key={item}>
              <span className="icy-list__text">
                <Term text={item} sep={b.term} />
              </span>
            </li>
          ))}
        </Tag>
      )
    }
    case 'cols':
      return (
        <div className="icy-cols">
          {b.cols.map((col, i) => (
            <div className="icy-col" key={i}>
              <Blocks blocks={col} />
            </div>
          ))}
        </div>
      )
    case 'cycle':
      return <CycleDiagram highlight={b.highlight} title="מעגל המודיעין" className="icy-asideCycle" />
    default:
      return null
  }
}
