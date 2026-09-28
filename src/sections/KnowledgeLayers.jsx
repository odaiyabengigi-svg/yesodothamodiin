import Icon from '../components/Icons/Icons'
import { knowingUnderstanding, infoVsKnowledge } from '../data/chapter1'
import knowImage from '../assets/images/ידיעה להבנה.png'
import iknImage from '../assets/images/between-information-and-knowledge.png'
import './sections.css'

/* שקופיות 6 ו-7 — "בין ידיעה לבין הבנה" ו"בין מידע לידע".
   שני המסכים לא היו קודם באתר: מסך "מודיעין כמערכת לומדת" הציג את
   חמש השורות הקצרות בלבד, וכל מלל שתי השקופיות האלה לא הופיע כלל.

   "בין ידיעה לבין הבנה" בנוי כשורה אופקית אחת ולא ככרטיסיות: מימין
   "ידיעה", במרכז האיור, ומשמאל "הבנה" — וכך כיוון הקריאה ב-RTL הוא
   גם כיוון התהליך שהאיור מראה, מן הנקודות המפוזרות אל קווי המפה.
   אין כאן כרטיס, מסגרת, רקע, צל או נקודת לחיצה. */
export default function KnowledgeLayers() {
  const [knowing, understanding] = knowingUnderstanding.layers

  const side = (layer) => (
    <div className="kl__side" key={layer.id}>
      <h3 className="kl__term">
        {/* האייקון ראשון בסדר המקור, ולכן ב-RTL הוא מימין לכותרת */}
        <span className="kl__icon" aria-hidden="true">
          <Icon name={layer.icon} size={24} />
        </span>
        {layer.term}
      </h3>
      <p className="kl__text">{layer.text}</p>
    </div>
  )

  return (
    <>
      <section
        className="section section--white"
        id="knowing-understanding"
        aria-labelledby="knowing-understanding-title"
      >
        <div className="container kl">
          <header className="kl__head">
            <h2 className="section-title" id="knowing-understanding-title">
              {knowingUnderstanding.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            <p className="kl__lead">{knowingUnderstanding.lead}</p>
          </header>

          <div className="kl__row">
            {side(knowing)}

            <div className="kl__art">
              <img className="kl__img" src={knowImage} alt={knowingUnderstanding.art.alt} />
            </div>

            {side(understanding)}
          </div>

          <p className="kl__note">
            <span className="kl__noteLabel">{knowingUnderstanding.callout.label}</span>
            <span className="kl__noteText">{knowingUnderstanding.callout.text}</span>
          </p>
        </div>
      </section>

      <section
        className="section section--paper"
        id="info-knowledge"
        aria-labelledby="info-knowledge-title"
      >
        <div className="container ikn">
          <div className="ikn__text">
            <h2 className="section-title" id="info-knowledge-title">
              {infoVsKnowledge.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {infoVsKnowledge.paragraphs.map((text, i) => (
              <p className="lead" key={i}>
                {text}
              </p>
            ))}
          </div>

          {/* האיור מלווה את הטקסט ואינו חוזר עליו, ולכן הוא נמסר עם
              תיאור נגיש ולא כ-aria-hidden */}
          <div className="ikn__art">
            <img
              className="ikn__img"
              src={iknImage}
              alt="המחשה של מעבר מנתונים מפוזרים לידע ברור ומגובש"
            />
          </div>
        </div>
      </section>
    </>
  )
}
