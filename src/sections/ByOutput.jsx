import Icon from '../components/Icons/Icons'
import { byOutput } from '../data/chapter1'
/* שלוש התמונות — חיתוכים זהים (466×227) מתמונת ההשראה של המסך, כקבצים
   מקומיים: בלי קישור חיצוני ובלי Base64, כדי שיעבדו גם ברשת סגורה */
import realityImage from '../assets/images/by-output/intelligence-reality.webp'
import influenceImage from '../assets/images/by-output/intelligence-influence.webp'
import combatImage from '../assets/images/by-output/intelligence-combat.webp'
import './sections.css'

const IMAGES = { clarify: realityImage, influence: influenceImage, combat: combatImage }

/**
 * "מודיעין לפי תפוקה" — שלוש עמודות שוות, מימין לשמאל: לבירור המציאות,
 * להשפעה על המציאות וללחימה. בראש כל עמודה תמונה, ומתחתיה אייקון,
 * כותרת, קו זהב, ההסבר ואזור דוגמה נפרד בתחתית.
 *
 * העמודות חולקות את שורות הרשת (subgrid), ולכן התמונות, הכותרות ואזורי
 * הדוגמה מתחילים באותו קו בשלוש העמודות, גם כשאורך הטקסט שונה. התמונות
 * קישוט בלבד (alt ריק) — הכותרת שמתחתן אומרת את מה שהן מראות.
 */
export default function ByOutput() {
  return (
    <section className="section section--white byOutput" id="by-output" aria-labelledby="by-output-title">
      <div className="container">
        <h2 className="section-title" id="by-output-title">
          {byOutput.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />

        <div className="outGrid">
          {byOutput.items.map((item) => (
            <article className="outCol" key={item.id} aria-labelledby={`by-output-${item.id}`}>
              {/* קו ההפרדה האנכי — לאורך אזור הטקסט בלבד, מתחת לתמונות */}
              <span className="outCol__line" aria-hidden="true" />
              <img className="outCol__img" src={IMAGES[item.id]} alt="" width="466" height="227" loading="lazy" decoding="async" />
              <span className="outCol__icon" aria-hidden="true">
                <Icon name={item.icon} size={28} />
              </span>
              <h3 className="outCol__title" id={`by-output-${item.id}`}>
                {item.title}
              </h3>
              <span className="outCol__rule" aria-hidden="true" />
              <p className="outCol__text">{item.text}</p>
              <p className="outCol__example">
                <strong className="example-label">{item.exampleLabel}:</strong> {item.example}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
