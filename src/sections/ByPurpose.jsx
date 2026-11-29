import { Fragment } from 'react'
import { byPurpose } from '../data/chapter1'
import './sections.css'

/**
 * "מודיעין לפי ייעוד" — שני הסוגים גלויים יחד, בשתי עמודות שוות:
 * מימין מודיעין חיובי (טורקיז), משמאל מודיעין שלילי (זהב מעומעם), וקו
 * אנכי עדין ביניהן. בראש כל עמודה המחשה קטנה של כיוון ההתבוננות — מאיתנו
 * אל האויב, או מן האויב אלינו — ומתחתיה ההגדרה, השאלות והדוגמה.
 * בתחתית — רצועת "בקיצור" שמציבה את שני המשפטים זה לצד זה.
 *
 * אין לשוניות, אקורדיון או לחיצה: כל המלל גלוי. אין ירוק ואדום — אין כאן
 * סוג "טוב" וסוג "רע", ולכן שני הצדדים מקבלים משקל חזותי זהה.
 */

/* **…** בתוך משפט ← <strong> */
function rich(text) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

/* אייקוני הקו של שני הסוגים (רשת 24×24) */
const GLYPHS = {
  /* משקפת — אנחנו מתבוננים החוצה, אל האויב */
  positive: (
    <>
      <circle {...S} cx="7" cy="15.5" r="3.5" />
      <circle {...S} cx="17" cy="15.5" r="3.5" />
      <path {...S} d="M4.2 13.4 6.3 6h3.2l.6 6.6M19.8 13.4 17.7 6h-3.2l-.6 6.6" />
      <path {...S} d="M10.5 14.5h3" />
    </>
  ),
  /* עין המופנית אל מגן — האויב מתבונן בנו, והמגן מסתיר ומגן */
  negative: (
    <>
      <path {...S} d="M1.8 9.5S3.9 6.2 7.2 6.2s5.4 3.3 5.4 3.3-2.1 3.3-5.4 3.3-5.4-3.3-5.4-3.3z" />
      <circle {...S} cx="7.2" cy="9.5" r="1.4" />
      <path {...S} d="M17.6 7.5 22.2 9.2v3.6c0 3-1.9 5.4-4.6 6.6-2.7-1.2-4.6-3.6-4.6-6.6V9.2z" />
    </>
  ),
}

/* כיוון ההתבוננות: מקור ← יעד. ב-RTL הקריאה מימין לשמאל, ולכן החץ פונה
   שמאלה — מן המקור אל היעד */
function Flow({ id, flow }) {
  return (
    <div className={`bp-flow bp-flow--${id}`} aria-hidden="true">
      <span className="bp-flow__icon">
        <svg viewBox="0 0 24 24" focusable="false">
          {GLYPHS[id]}
        </svg>
      </span>
      <span className="bp-flow__from">{flow.from}</span>
      <svg className="bp-flow__arrow" viewBox="0 0 64 12" focusable="false">
        <path d="M62 6H4M10 1 3.5 6 10 11" />
      </svg>
      <span className="bp-flow__to">{flow.to}</span>
    </div>
  )
}

export default function ByPurpose() {
  return (
    <section className="section section--white byPurpose" id="by-purpose" aria-labelledby="by-purpose-title">
      <div className="container bp">
        <header className="bp__head">
          <h2 className="section-title" id="by-purpose-title">
            {byPurpose.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <div className="bp__cols">
          {byPurpose.items.map((item) => (
            <article className={`bp-col bp-col--${item.id}`} key={item.id} aria-labelledby={`bp-${item.id}-title`}>
              <Flow id={item.id} flow={item.flow} />
              {/* כיוון ההתבוננות גם כטקסט לקורא המסך */}
              <p className="sr-only">{`${item.flow.from} ← ${item.flow.to}`}</p>
              <h3 className="bp-col__title" id={`bp-${item.id}-title`}>
                {item.title}
              </h3>
              <p className="bp-col__text">{rich(item.text)}</p>
              <p className="bp-col__asksLabel">{byPurpose.asksLabel}</p>
              <ul className="bp-col__asks">
                {item.asks.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
              <p className="bp-col__example">
                <strong>{byPurpose.exampleLabel}</strong> {item.example}
              </p>
            </article>
          ))}
        </div>

        <aside className="bp-sum" aria-labelledby="bp-sum-title">
          <h3 className="bp-sum__title" id="bp-sum-title">
            {byPurpose.summary.title}
          </h3>
          <div className="bp-sum__lines">
            {byPurpose.summary.lines.map((line) => (
              <p className={`bp-sum__line bp-sum__line--${line.id}`} key={line.id}>
                {line.lead}
                <span className="bp-sum__mark">{line.mark}</span>
                {line.end}
              </p>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}
