import { chapterOpening, lessonMap } from '../data/chapter1'
import './sections.css'

/* שקופיות 2 ו-3 — "הקדמה" ו"מה נלמד?" — במסך אחד וברצף תוכן אחד.
   שתיהן קודמות לסרטון הפתיחה (שקופית 4), ולכן הן יושבות כאן ולא
   כבלוק "מטרת הפרק" שמעל הנגן: סדר השקופיות שבקובץ הוא שקובע.

   מקטע אחד ולא שניים: אין ביניהם כרטיסייה, רקע נפרד או קו הפרדה —
   רק מרווח. שלושת הנושאים הם מפת השיעור ולא כפתורים — הערת המצגת
   מבקשת במפורש ש"לא יראה כמו כפתור" — ולכן הם בלוקים פתוחים בלי
   לחיצה ובלי מצב פתיחה. כל המחלקות קיימות באתר ואין כאן CSS חדש. */
export default function ChapterIntro() {
  return (
    <section
      className="section section--white"
      id="chapter-intro"
      aria-labelledby="chapter-intro-title"
    >
      <div className="container">
        <header className="gateHead">
          <h2 className="section-title" id="chapter-intro-title">
            {chapterOpening.introTitle}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          {chapterOpening.paragraphs.map((text, i) => (
            <p className="lead" key={i}>
              {text}
            </p>
          ))}
        </header>

        {/* החלק השני של אותו מסך. המרווח שמעליו נקבע ב-chapter1.css
            ולא כאן, כדי שהטיפוגרפיה תישאר של האתר. */}
        <div className="ch1lesson">
          <h3 className="section-title" id="lesson-map-title">
            {lessonMap.title}
          </h3>
          <span className="gold-rule" aria-hidden="true" />

          <div className="openGrid openGrid--3">
            {lessonMap.doors.map((door) => (
              <article key={door.id}>
                <h4 className="openBlock__title">{door.title}</h4>
                <span className="gold-rule gold-rule--sm" aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
