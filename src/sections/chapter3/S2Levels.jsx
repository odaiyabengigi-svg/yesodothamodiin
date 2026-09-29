import { levels } from '../../data/chapter3'
import './chapter3.css'

/* עמוד 5 — רמות המודיעין.

   ארבע הרמות בסולם המדרגות שכבר קיים בפרק (‎.rungs — "סולם הדרגים"
   שהיה במקטע "מודיעין למטרות"): ארבע מדרגות בשורה אחת, מן הגבוהה
   אל הנמוכה. הרמה הראשונה בקובץ — המודיעין הלאומי — היא המדרגה
   הגבוהה, ולכן המחלקה rung--N נספרת מן הסוף והסדר נשאר סדר הקובץ.
   בקובץ יש לכל רמה שם בלבד, ולכן אין כאן שכבת הסבר. */
export default function S2Levels() {
  const last = levels.items.length - 1

  return (
    <section className="section section--white" id={levels.id} aria-labelledby="ch3-levels-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-levels-title">
            {levels.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <ol className="rungs">
          {levels.items.map((item, i) => (
            <li className={`rung rung--${last - i}`} key={item.id}>
              {item.title}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
