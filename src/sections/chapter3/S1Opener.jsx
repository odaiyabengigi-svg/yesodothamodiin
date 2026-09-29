import { opener } from '../../data/chapter3'
import openerImage from '../../assets/images/פרק 3 פתיח.png'
import './chapter3.css'

/* עמודים 3–4 — "הקדמה" ו"מה נלמד?" — במסך התוכן הראשון של הפרק, מיד
   אחרי מסך הפתיחה. שני טורים: מימין הכותרת, שתי שורות ההקדמה ומתחתיהן
   "מה נלמד?" ושמונת הנושאים, ומשמאל האיור. שם הפרק והשורה הקצרה יושבים
   במסך הפתיחה שלפניו, ולכן אינם חוזרים כאן.

   "מה נלמד?" בנוי כמו כותרות המשנה של הפרק (‎.opsec__sub וקו הזהב
   הקצר שמתחתיה), והנושאים ברשימת התבליטים של האתר (‎.bullets).

   האיור דקורטיבי: שני המושגים שמופיעים בו — מודיעין אסטרטגי ומודיעין
   מבצעי — כתובים ממילא בטקסט שלצידו, ולכן הוא נמסר כ-aria-hidden ובלי
   alt, במקום להמציא לו תיאור שאינו מן הפרק. */
export default function S1Opener() {
  return (
    <section className="section section--cream ch3op" id={opener.id} aria-labelledby="ch3-opener-title">
      <div className="container ch3op__inner">
        <div className="ch3op__text">
          {/* כותרת העמוד של המסך — אותו סגנון של כותרות העמוד בשאר הפרק
              (.section-title + קו הזהב שמתחתיה) */}
          <h2 className="section-title ch3op__title" id="ch3-opener-title">
            {opener.title}
          </h2>
          <span className="gold-rule ch3op__titleRule" aria-hidden="true" />

          {opener.paragraphs.map((paragraph) => (
            <p className="ch3op__para" key={paragraph}>
              {paragraph}
            </p>
          ))}

          <h3 className="opsec__sub">{opener.lessonsTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
          <ul className="bullets">
            {opener.lessons.map((lesson) => (
              <li key={lesson}>{lesson}</li>
            ))}
          </ul>
        </div>

        <div className="ch3op__art" aria-hidden="true">
          <img className="ch3op__img" src={openerImage} alt="" />
        </div>
      </div>
    </section>
  )
}
