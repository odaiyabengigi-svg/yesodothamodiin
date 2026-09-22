import { chapter3Meta, opener } from '../../data/chapter3'
import openerImage from '../../assets/images/פרק 3 פתיח.png'
import './chapter3.css'

/* מסך התוכן הראשון של הפרק, מיד אחרי מסך הפתיחה. שני טורים: מימין
   הכותרת, כיתוב העל ושתי פסקאות ההקדמה, ומשמאל האיור. שם הפרק
   והשורה הקצרה יושבים במסך הפתיחה שלפניו, ולכן אינם חוזרים כאן.

   האיור דקורטיבי: שני המושגים שמופיעים בו — מודיעין אסטרטגי ומודיעין
   מבצעי — כתובים ממילא בטקסט שלצידו, ולכן הוא נמסר כ-aria-hidden ובלי
   alt, במקום להמציא לו תיאור שאינו מן הפרק. */
export default function S1Opener() {
  return (
    <section
      className="section section--cream ch3op"
      id={opener.id}
      aria-label={chapter3Meta.introLabel}
    >
      <div className="container ch3op__inner">
        <div className="ch3op__text">
          {/* כותרת העמוד של המסך — אותו סגנון של כותרות העמוד בשאר הפרק
              (.section-title + קו הזהב שמתחתיה) */}
          <h2 className="section-title ch3op__title">
            {opener.title}
          </h2>
          <span className="gold-rule ch3op__titleRule" aria-hidden="true" />

          <p className="ch3op__overline">
            {chapter3Meta.introOverline}
            <span className="ch3op__overlineRule" aria-hidden="true" />
          </p>

          {chapter3Meta.intro.map((paragraph, i) => (
            <p className="ch3op__para" key={i}>
              {paragraph}
            </p>
          ))}
        </div>

        <div className="ch3op__art" aria-hidden="true">
          <img className="ch3op__img" src={openerImage} alt="" />
        </div>
      </div>
    </section>
  )
}
