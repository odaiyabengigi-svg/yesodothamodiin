import Icon from '../components/Icons/Icons'
import { uniqueTraits } from '../data/chapter1'
import './sections.css'

/* שקופית 13 — מאפייני עבודת המודיעין.

   חלק סטטי לחלוטין, כמו עמוד בתדריך: כל שבעת המאפיינים והסבריהם גלויים
   בו-זמנית, בלי לחיצה, בחירה או מעבר. שתי עמודות — ארבעה מאפיינים בימנית
   ושלושה בשמאלית — עם קו זהב דק ביניהן. כל מאפיין הוא רשומה פתוחה:
   אייקון קווי, מספר (01–07), כותרת והסבר מלא, וקו הפרדה עדין מתחתיו.

   הרשימה אחת (ol), ולכן סדר הקריאה וסדר קורא המסך הוא 1–7; החלוקה לשתי
   עמודות היא של ה-CSS בלבד (grid-auto-flow: column). התוכן — הכותרות
   וההסברים — בא מן הנתונים כמות שהוא. */
const pad = (n) => String(n).padStart(2, '0')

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
          {uniqueTraits.items.map((item, i) => (
            <li className="trait" key={item.id}>
              <span className="trait__icon" aria-hidden="true">
                <Icon name={item.icon} size={22} />
              </span>
              <div className="trait__body">
                <h3 className="trait__title">
                  <span className="trait__num ltr-num" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  {item.title2 || item.title}
                </h3>
                <p className="trait__text">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
