import Icon from '../components/Icons/Icons'
import { knowingUnderstanding, infoVsKnowledge } from '../data/chapter1'
/* שתי הגרפיקות הן שני חלקי האיור "ידיעה להבנה.png", חתוכים ממנו בלי שינוי:
   הנקודות המפוזרות (ידיעה) וקווי המפה עם המסלול (הבנה) */
import knowingImage from '../assets/images/knowing-understanding/knowing-dots.webp'
import understandingImage from '../assets/images/knowing-understanding/understanding-map.webp'
import iknImage from '../assets/images/between-information-and-knowledge.png'
import './sections.css'

/* שקופיות 6 ו-7 — "בין ידיעה לבין הבנה" ו"בין מידע לידע".
   שני המסכים לא היו קודם באתר: מסך "מודיעין כמערכת לומדת" הציג את
   חמש השורות הקצרות בלבד, וכל מלל שתי השקופיות האלה לא הופיע כלל.

   "בין ידיעה לבין הבנה": שני אזורים שווים זה לצד זה — מימין "ידיעה",
   משמאל "הבנה" — ובכל אחד כותרת, הסבר וגרפיקה משלו מתחתיו (הנקודות
   המפוזרות / קווי המפה), עם קו אנכי דק ביניהם. כיוון הקריאה ב-RTL הוא
   גם כיוון התהליך, מן הנקודות המפוזרות אל קווי המפה. אין כאן כרטיס,
   מסגרת, רקע, צל או נקודת לחיצה. */
export default function KnowledgeLayers() {
  const [knowing, understanding] = knowingUnderstanding.layers

  const side = (layer, image) => (
    <div className={`kl__side kl__side--${layer.id}`} key={layer.id}>
      <h3 className="kl__term">
        {/* האייקון ראשון בסדר המקור, ולכן ב-RTL הוא מימין לכותרת */}
        <span className="kl__icon" aria-hidden="true">
          <Icon name={layer.icon} size={24} />
        </span>
        {layer.term}
      </h3>
      <p className="kl__text">{layer.text}</p>
      {/* הגרפיקה ממחישה את ההסבר שמעליה ואינה מוסיפה עליו — קישוט בלבד */}
      <img className="kl__img" src={image} alt="" aria-hidden="true" />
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
            {side(knowing, knowingImage)}
            {side(understanding, understandingImage)}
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
