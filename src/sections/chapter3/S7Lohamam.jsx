import { lohamam as lm } from '../../data/chapter3'
import lohamamImage from '../../assets/images/לוחממ פרק 3.png'
import './chapter3.css'

/* עמוד 14 — לוחמ"מ.

   המקטע בנוי בשתי עמודות: כל התוכן מימין והתצלום משמאל. ב-RTL הטור
   הראשון בגריד הוא הימני, ולכן סדר המקור בלבד קובע. הכותרת וגוף
   הטקסט הם שני פריטים נפרדים ברשת — כך התצלום יכול להיכנס ביניהם
   במסך צר בלי לשנות דבר בתוכן עצמו.

   שלושת משפטי העמוד — ההגדרה, הדרישה מאמ"ן וההישג המרכזי — יושבים
   בשלושת המקומות הקיימים: הפסקה שמתחת לכותרת, גוף התוכן, והמקטע
   הפתוח שמתחתיו. כותרות המשנה ושורת "שימו לב" אינן בקובץ, ולכן ירדו.

   התצלום דקורטיבי: הוא מראה את מה שכתוב לצדו, ולכן הוא נמסר
   כ-aria-hidden ובלי alt. אין עליו כיתוב, אין נקודות לחיצה ואין
   מצב hover. */
export default function S7Lohamam() {
  return (
    <section className="section section--white" id={lm.id} aria-labelledby="ch3-lm-title">
      <div className="container lm__wrap">
        <header className="s3head">
          <h2 className="section-title" id="ch3-lm-title">
            {lm.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="lead" style={{ maxWidth: '860px' }}>
            {lm.definition}
          </p>
        </header>

        <div className="lm__art" aria-hidden="true">
          <img className="lm__img" src={lohamamImage} alt="" />
        </div>

        <div className="s3blocks">
          <article className="lm__how">
            <p>{lm.body}</p>
          </article>

          {/* ההישג המרכזי — מקטע פתוח על רקע העמוד: בלי כרטיס, מסגרת,
              רקע או צל. ההפרדה ממה שמעליו היא קו אופקי דק ומרווח. */}
          <section className="lm__achieve">
            <p className="lm__achieveText">{lm.achievement}</p>
          </section>
        </div>
      </div>
    </section>
  )
}
