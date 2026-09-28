import ExpandCards from '../components/ExpandCards/ExpandCards'
import { adjacentFields } from '../data/chapter1'
import './sections.css'

/* שקופית 12 — הגורמים הנוספים שעוסקים ביצירת ידע לצד המודיעין.
   השקופית כולה לא הייתה באתר.

   ‏ExpandCards ולא alwaysOpen: הערת המצגת מבקשת במפורש שהתוכן ייפתח
   בלחיצה על הכותרת ("בלחיצה או האבר על גורם יראו את הטקסט"), ולכל
   גורם יש מלל ארוך. זהו הרכיב הקיים באתר לאותה התנהגות בדיוק, ולכן
   אין כאן רכיב חדש ואין CSS חדש. */
export default function AdjacentFields() {
  return (
    <section
      className="section section--cream"
      id="adjacent-fields"
      aria-labelledby="adjacent-fields-title"
    >
      <div className="container">
        <h2 className="section-title" id="adjacent-fields-title">
          {adjacentFields.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        {adjacentFields.paragraphs.map((text, i) => (
          <p className="lead" key={i}>
            {text}
          </p>
        ))}

        <ExpandCards items={adjacentFields.items} columns={2} />
      </div>
    </section>
  )
}
