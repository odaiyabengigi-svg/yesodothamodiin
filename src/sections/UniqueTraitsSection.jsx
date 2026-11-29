import Icon from '../components/Icons/Icons'
import { uniqueTraits } from '../data/chapter1'
import './sections.css'

/* שקופית 13 — מאפייני עבודת המודיעין.

   רכיב סטטי לחלוטין: כל שבעת המאפיינים והסבריהם גלויים בו-זמנית, בלי
   לחיצה, בחירה, אנימציה או מעבר. כל מאפיין הוא פס תוכן אופקי, והפסים
   מסודרים זה מתחת לזה. בכל פס, מימין לשמאל: פס הדגשה אנכי דק בטורקיז,
   אייקון קווי קטן, הכותרת וההסבר המלא. אין מספרים.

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
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
