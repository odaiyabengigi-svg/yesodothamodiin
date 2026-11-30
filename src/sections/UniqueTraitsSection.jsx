import Icon from '../components/Icons/Icons'
import { uniqueTraits } from '../data/chapter1'
import './sections.css'
import structuredMethod from '../assets/images/intelligence-characteristics/structured-method.webp'
import valuesEthics from '../assets/images/intelligence-characteristics/values-ethics.webp'
import blueSide from '../assets/images/intelligence-characteristics/blue-side-understanding.webp'
import advancedCapabilities from '../assets/images/intelligence-characteristics/advanced-capabilities.webp'
import responsibility from '../assets/images/intelligence-characteristics/responsibility.webp'
import decisionMakers from '../assets/images/intelligence-characteristics/decision-makers.webp'
import practicalRelevance from '../assets/images/intelligence-characteristics/practical-relevance.webp'

/* תמונת ההמחשה של כל מאפיין, לפי המזהה שלו בנתונים — קבצים מקומיים בלבד */
const TRAIT_ART = {
  t1: { src: structuredMethod, alt: 'תרשים תהליך על שולחן עבודה' },
  t2: { src: valuesEthics, alt: 'מאזניים ומגן המסמלים אתיקה' },
  t3: { src: blueSide, alt: 'מפת תכנון על שולחן דיונים' },
  t4: { src: advancedCapabilities, alt: 'לוויין ומערכות איסוף מידע' },
  t5: { src: responsibility, alt: 'מסמך החלטה עם סימון אישור' },
  t6: { src: decisionMakers, alt: 'חדר תדריכים למקבלי החלטות' },
  t7: { src: practicalRelevance, alt: 'מפה ומצפן לתכנון מעשי' },
}

/* שקופית 13 — מאפייני עבודת המודיעין.

   רכיב סטטי לחלוטין: כל שבעת המאפיינים והסבריהם גלויים בו-זמנית, בלי
   לחיצה, בחירה, אנימציה או מעבר. כל מאפיין הוא פס תוכן אופקי, והפסים
   מסודרים זה מתחת לזה. בכל פס, מימין לשמאל: פס הדגשה אנכי דק בטורקיז,
   אייקון קווי קטן, הכותרת, ההסבר המלא ותמונת המחשה קטנה. אין מספרים.

   הרשימה אחת (ol) — סדר הקריאה וסדר קורא המסך הוא סדר הנתונים. התוכן
   — הכותרות וההסברים — בא מן הנתונים כמות שהוא. */
export default function UniqueTraitsSection() {
  return (
    <section className="section section--cream traits" id="unique-traits" aria-labelledby="unique-traits-title">
      <div className="container">
        <h2 className="section-title traits__title" id="unique-traits-title">
          {uniqueTraits.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        <p className="lead traits__intro">{uniqueTraits.intro}</p>

        <ol className="traits__list">
          {uniqueTraits.items.map((item) => (
            <li className="trait" key={item.id}>
              <span className="trait__icon" aria-hidden="true">
                <Icon name={item.icon} size={22} />
              </span>
              <div className="trait__body">
                <h3 className="trait__title">{item.title2 || item.title}</h3>
                <p className="trait__text">{item.text}</p>
              </div>
              {TRAIT_ART[item.id] && (
                <img
                  className="trait__art"
                  src={TRAIT_ART[item.id].src}
                  alt={TRAIT_ART[item.id].alt}
                  width="160"
                  height="85"
                  loading="lazy"
                  decoding="async"
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
