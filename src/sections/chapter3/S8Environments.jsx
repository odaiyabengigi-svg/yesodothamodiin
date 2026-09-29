import SortExercise from '../../components/SortExercise/SortExercise'
import { environments as env } from '../../data/chapter3'
import './chapter3.css'

/* עמוד 15 — "בין סביבה אופרטיבית למבצעית- תרגול גרירה".
   בקובץ המקור העמוד הוא תרגול הגרירה בלבד — שתי קטגוריות ושנים-עשר
   מושגים — ולכן כותרת העמוד היא כותרת התרגול, והתרגול יושב ישירות
   מתחתיה ברכיב המיון הקיים. שני כרטיסי התיאור של הסביבות אינם
   בקובץ, ולכן ירדו. */
export default function S8Environments() {
  return (
    <section className="section section--cream" id={env.id} aria-labelledby="ch3-env-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-env-title">
            {env.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <SortExercise terms={env.exercise.terms} categories={env.exercise.categories} />
      </div>
    </section>
  )
}
