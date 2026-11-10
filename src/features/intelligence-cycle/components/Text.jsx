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
      if (b.layout === 'band') return <Band text={b.text} />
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
      if (b.layout === 'factors') return <Factors items={b.items} sep={b.term} />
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

/* ---------- שלושת הגורמים (שקף 6) ----------
   שלושה אזורים פתוחים בשורה אחת, מימין לשמאל, ושברון זהב דק ביניהם:
   אייקון קווי בראש, הכותרת (תחילת השורה עד הנקודתיים), קו זהב קצר, ושאר
   השורה. הטקסט והסדר כבמקור; האייקונים לפי סדר הגורמים. */
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
const FACTOR_ICONS = [
  /* BIG DATA — שכבות מידע וגרף עולה */
  <>
    <path {...S} d="M12 3.6 4.2 7.6 12 11.6l7.8-4L12 3.6Z" />
    <path {...S} d="m4.2 11.4 7.8 4 7.8-4" />
    <path {...S} className="icy-factor__accent" d="M5 20.4h14" />
    <path {...S} className="icy-factor__accent" d="M7.4 20.4v-3M12 20.4v-4.6M16.6 20.4v-6.2" />
    <circle className="icy-factor__dot" cx="19.8" cy="7.6" r="1.3" />
  </>,
  /* התמחויות חדשות — אנשים ברשת מקצועית */
  <>
    <circle {...S} cx="12" cy="6.2" r="2.4" />
    <circle {...S} cx="5" cy="16.2" r="2.4" />
    <circle {...S} cx="19" cy="16.2" r="2.4" />
    <path {...S} className="icy-factor__accent" d="m10.1 8.1-3.8 5.8M13.9 8.1l3.8 5.8M7.4 16.2h9.2" />
    <circle className="icy-factor__dot" cx="12" cy="16.2" r="1.3" />
  </>,
  /* מודיעין ככלי הכרחי — מצפן ומטרה */
  <>
    <circle {...S} cx="12" cy="12" r="8.4" />
    <circle {...S} className="icy-factor__accent" cx="12" cy="12" r="4.6" />
    <path {...S} d="M12 3.6v2M12 18.4v2M3.6 12h2M18.4 12h2" />
    <path {...S} className="icy-factor__accent" d="m14.6 9.4-1.6 4-4 1.6 1.6-4 4-1.6Z" />
    <circle className="icy-factor__dot" cx="12" cy="12" r="1.2" />
  </>,
]

function Factors({ items, sep }) {
  return (
    <ol className="icy-factors">
      {items.map((item, i) => {
        const [term, rest] = splitTerm(item, sep)
        return (
          <li className="icy-factor" key={item}>
            <span className="icy-factor__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                {FACTOR_ICONS[i] ?? FACTOR_ICONS[0]}
              </svg>
            </span>
            {term ? (
              <>
                <strong className="icy-factor__title">{bidi(term)}</strong>
                <span className="icy-factor__rule" aria-hidden="true" />
                <span className="icy-factor__text">{bidi(rest)}</span>
              </>
            ) : (
              <span className="icy-factor__text">{bidi(item)}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* פס סיכום בהיר: רקע טורקיז חיוור, קו זהב בצד ההתחלה, ואייקון המעגל */
function Band({ text }) {
  return (
    <p className="icy-band">
      <span className="icy-band__icon" aria-hidden="true">
        <Icon name="cycle" size={26} />
      </span>
      <span className="icy-band__text">{bidi(text)}</span>
    </p>
  )
}
