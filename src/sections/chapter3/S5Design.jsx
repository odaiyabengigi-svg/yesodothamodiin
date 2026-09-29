import FillBlanks from '../../components/FillBlanks/FillBlanks'
import { design } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 10–11 — תפקיד המודיעין האופרטיבי בעיצוב המערכה.

   שלושת חלקי התחנה יושבים זה מתחת לזה ונקראים בגלילה אנכית רגילה,
   כמו בשאר האתר: שתי יחידות ידע, שתי יחידות נוספות, ואחריהן התרגול.
   אין כאן קרוסלה, מסילה, שקופיות, נקודות ניווט, מונה שלבים, כפתורי
   "הקודם" ו"הבא" או החלקה — ולכן גם אין state, refs ומאזיני מקלדת
   ומגע. כל התוכן מוצג מיד.

   ב-RTL העמודה הראשונה היא הימנית, ולכן סדר הקריאה — שורה אחר שורה,
   מימין לשמאל — הוא סדר המשפטים בקובץ. לעמוד אין כותרות משנה, ולכן
   יחידה בלי כותרת אינה מרנדרת כותרת ריקה או קו זהב. */
const PARTS = [
  ['d1', 'd2'],
  ['d3', 'd4'],
]

const blockOf = (id) => design.blocks.find((b) => b.id === id)

/* יחידת ידע — כותרת וקו זהב קצר כשיש כותרת, ומלל. בלי כרטיס, מסגרת,
   רקע או צל. */
function Unit({ id }) {
  const block = blockOf(id)
  if (!block) return null
  return (
    <article className="dsgn__unit">
      {block.title ? (
        <>
          <h3 className="dsgn__unitTitle">{block.title}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
        </>
      ) : null}
      {block.paragraphs.map((text) => (
        <p className="dsgn__text" key={text}>
          {text}
        </p>
      ))}
    </article>
  )
}

export default function S5Design() {
  return (
    <section className="section section--white dsgn" id={design.id} aria-labelledby="ch3-design-title">
      <div className="container dsgn__wrap">
        <header className="s3head dsgn__head">
          <h2 className="section-title" id="ch3-design-title">
            {design.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        {/* שלושת החלקים, במרווח אנכי אחיד ביניהם */}
        <div className="dsgn__parts">
          {PARTS.map((ids) => (
            <div className="knowledge-grid" key={ids.join('-')}>
              {ids.map((id) => (
                <Unit id={id} key={id} />
              ))}
            </div>
          ))}

          <div className="s3exercise dsgn__exercise">
            <h3 className="s3sub">{design.exercise.title}</h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <FillBlanks
              bank={design.exercise.bank}
              sentences={design.exercise.sentences}
              hint={design.exercise.hint}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
