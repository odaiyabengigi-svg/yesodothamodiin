import { intro } from '../../data/chapter2'
/* הקובץ חתוך לאזור החי של האיור — החוקר, המסכים, כדור הארץ, הלוויין
   והרכס — בלי חצי הקובץ הריק שמימינם, ובגודל שבו הוא באמת מוצג. */
import openerImage from '../../assets/images/ch2-opener.webp'
import './chapter2.css'

/* שקופיות 2–3 — "הקדמה" ו"מה נלמד?" — במסך התוכן הראשון של הפרק, מיד
   אחרי מסך הפתיחה. שני טורים בלבד: מימין הטקסט — כותרת המסך, שתי
   שורות ההקדמה ומתחתיהן "מה נלמד?" וחמשת הנושאים — ומשמאל איור חדר
   המחקר: החוקר מול מסכי המצב, הגלובוס, הלוויין וקו הרכס.

   "מה נלמד?" יושב במקום שבו ישבה "מטרת הפרק", באותם סגנונות: הכותרת
   ב-‎.ch2op__goalLabel, והרשימה ב-‎.ch2op__goalText — קו הזהב האנכי
   שליד הפסקה עובר עכשיו לצד חמשת הנושאים.

   האיור דקורטיבי בלבד: כל מה שהוא מוסר כבר כתוב לצדו, ולכן הוא נמסר
   כ-aria-hidden ובלי alt — במקום להמציא לו תיאור שאינו מן הפרק. */
export default function StationIntro() {
  return (
    <section className="section section--cream ch2op" id={intro.id} aria-labelledby="ch2-intro-title">
      <div className="container ch2op__inner">
        <div className="ch2op__text">
          <h2 className="ch2op__title" id="ch2-intro-title">
            {intro.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          {intro.paragraphs.map((text) => (
            <p className="ch2op__lead" key={text}>
              {text}
            </p>
          ))}

          <h3 className="ch2op__goalLabel">{intro.lessonsTitle}</h3>
          <ul className="ch2op__goalText">
            {intro.lessons.map((lesson) => (
              <li key={lesson}>{lesson}</li>
            ))}
          </ul>
        </div>

        <div className="ch2op__art" aria-hidden="true">
          <img className="ch2op__img" src={openerImage} alt="" />
        </div>
      </div>
    </section>
  )
}
