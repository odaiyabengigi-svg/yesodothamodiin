import Icon from '../components/Icons/Icons'
import { adjacentFields } from '../data/chapter1'
import './sections.css'

/* סדר הגורמים על הציר, מלמעלה למטה. הניסוחים והאייקונים הם אלה
   שבקובץ הנתונים; כאן נקבע רק הסדר שבו הם מופיעים, ולכן הנתונים
   עצמם משותפים ואינם משתנים. */
const AXIS_ORDER = ['institutes', 'academia', 'journalism', 'citizens', 'business']

/* שקופית 12 — הגורמים הנוספים שעוסקים ביצירת ידע לצד המודיעין.

   חמשת הגורמים יושבים לאורך ציר אנכי אחד, לסירוגין משני צדיו:
   הראשון מימין, השני משמאל וכן הלאה. לציר נקודת התחלה ונקודת סיום,
   והוא מתחיל רק מתחת לכותרת ולפסקאות הפתיחה — אינו עולה מעליהן
   ואינו נוגע במקטע שלפניו.

   הכותרת, ההסבר המלא וכל חמשת הגורמים גלויים עם טעינת העמוד: אין
   כאן כפתור, חץ, אקורדיון, מצב פתיחה או נקודת לחיצה, וגם לא כרטיס,
   מסגרת או מלבן לבן סביב התוכן — רק העיגול שסביב האייקון. */
export default function AdjacentFields() {
  const items = AXIS_ORDER.map((id) => adjacentFields.items.find((i) => i.id === id)).filter(Boolean)

  return (
    <section
      className="section section--cream adjx"
      id="adjacent-fields"
      aria-labelledby="adjacent-fields-title"
    >
      {/* המפריד שבין המקטע הקודם למקטע הזה — קו וקישוט בלבד, בלי תוכן */}
      <span className="adjx__sep" aria-hidden="true">
        <span className="adjx__sepGem" />
      </span>

      <div className="container">
        <h2 className="section-title" id="adjacent-fields-title">
          {adjacentFields.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        {adjacentFields.paragraphs.map((text, i) => (
          <p className="lead adjx__lead" key={i}>
            {text}
          </p>
        ))}

        <div className="adjx__track">
          <span className="adjx__cap adjx__cap--start" aria-hidden="true" />

          <ol className="adjx__items">
            {items.map((item) => (
              <li className="adjx__item" key={item.id}>
                <span className="adjx__node" aria-hidden="true">
                  <Icon name={item.icon} size={24} />
                </span>
                <div className="adjx__body">
                  <h3 className="adjx__title">{item.title}</h3>
                  <p className="adjx__text">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <span className="adjx__cap adjx__cap--end" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
