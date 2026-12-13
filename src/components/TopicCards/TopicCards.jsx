import { Link } from 'react-router-dom'
import { topicCards } from '../../data/chapter1'
import { motifStyle } from '../../data/backgrounds'
import './TopicCards.css'

/* שלוש הכניסות לקורס. כל כרטיס הוא התצלום עצמו מקצה לקצה, ועליו
   הצללה רכה בתחתיתו ובפינה הימנית-התחתונה מספר הפרק ושמו בלבד.
   אין אזור לבן בתוך הכרטיס.
   אין CTA פנימי ואין חץ: הכרטיס כולו הוא הקישור, ולכן סימן פעולה
   נוסף היה כפילות של מה שכבר קיים בכל שטחו.

   הרקע — הרקע הקבוע של האתר: אותו class ‏(hasMotif) ואותו משתנה
   (‎--page-motif, מ-motifStyle) של עמודי הפרקים, עם הגיליון שמשובץ לדף
   הבית ב-data/backgrounds.js. הוא חל על הרצועה הזאת בלבד, ולא על מסך
   הפתיחה שמעליה. */
export default function TopicCards() {
  return (
    <section className="section hasMotif" id="topics" aria-label="פרקי הקורס" style={motifStyle('home')}>
      <div className="container">
        <ul className="topics">
          {topicCards.map((card) => {
            const body = (
              <>
                <div className="topic__media">
                  <img
                    className="topic__img"
                    src={card.src}
                    alt={card.alt}
                    loading="lazy"
                    style={{ objectPosition: card.position, filter: card.filter }}
                  />
                  {/* הצללה רכה בתחתית הכרטיס — היא מתחילה מתחת לאמצעו
                      ומתחזקת בהדרגה, ולכן אין קו מפגש חד */}
                  <span className="topic__shade" aria-hidden="true" />
                </div>
                <div className="topic__body">
                  <span className="topic__kicker">{card.caption}</span>
                  <h3 className="topic__title">{card.title}</h3>
                </div>
              </>
            )
            return (
              <li key={card.id}>
                {card.to ? (
                  <Link className="topic" to={card.to}>
                    {body}
                  </Link>
                ) : (
                  <div className="topic topic--soon">{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
