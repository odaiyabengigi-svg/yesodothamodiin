import { chapterOpening, lessonMap } from '../data/chapter1'
import './sections.css'

/* שקופיות 2 ו-3 — "הקדמה" ו"מה נלמד?".
   שתיהן קודמות לסרטון הפתיחה (שקופית 4), ולכן הן יושבות כאן ולא
   כבלוק "מטרת הפרק" שמעל הנגן: סדר השקופיות שבקובץ הוא שקובע.

   שלושת הנושאים ב"מה נלמד?" הם מפת השיעור ולא כפתורים — הערת המצגת
   מבקשת במפורש ש"לא יראה כמו כפתור" — ולכן הם בלוקים פתוחים בלי
   לחיצה ובלי מצב פתיחה. כל המחלקות קיימות באתר ואין כאן CSS חדש. */
export default function ChapterIntro() {
  return (
    <>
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
        </div>
      </section>

      <section className="section section--paper" id="lesson-map" aria-labelledby="lesson-map-title">
        <div className="container">
          <h2 className="section-title" id="lesson-map-title">
            {lessonMap.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="lead">{lessonMap.hint}</p>

          <div className="openGrid openGrid--3">
            {lessonMap.doors.map((door) => (
              <article key={door.id}>
                <h3 className="openBlock__title">{door.title}</h3>
                <span className="gold-rule gold-rule--sm" aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
