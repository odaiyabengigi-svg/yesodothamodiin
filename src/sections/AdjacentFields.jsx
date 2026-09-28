import ExpandCards from '../components/ExpandCards/ExpandCards'
import { adjacentFields } from '../data/chapter1'
import './sections.css'

/* שקופית 12 — הגורמים הנוספים שעוסקים ביצירת ידע לצד המודיעין.
   השקופית כולה לא הייתה באתר.

   ‏alwaysOpen: חמשת הגורמים נועדו להיקרא ברצף, והלחיצה רק הסתירה
   אותם. הווריאנט הזה כבר קיים ב-ExpandCards ומשמש בשלושה מקטעים
   אחרים באתר: הכרטיס הוא article ולא button, ולכן אין בו לחיצה,
   מצב פתיחה, חץ, סמן יד או מיקוד מקלדת, ואפקט הריחוף מנוטרל בו
   במפורש. הכותרת, קו הזהב והטקסט המלא מוצגים יחד עם טעינת העמוד,
   וגובה כל כרטיס נגזר מן הטקסט שבו. אין כאן רכיב חדש ואין CSS חדש. */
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

        <ExpandCards items={adjacentFields.items} columns={2} alwaysOpen />
      </div>
    </section>
  )
}
