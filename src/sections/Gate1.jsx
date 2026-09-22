import LearningMap from '../components/LearningMap/LearningMap'
import { gate1, learningMap } from '../data/chapter1'
import learningImage from '../assets/images/מודיעין כמערכת לומדת חתוך.png'
import './sections.css'

/* שער 1 — "מודיעין כמערכת לומדת".
   שתי עמודות קבועות: מימין הכותרת וחמשת ההסברים, משמאל האיור. כל מלל
   השער — שני הצדדים ושלושת הרבדים — נשמר ב-data/chapter1.js ומוצג
   כאן במלואו, בלי לחיצה.

   האיור הוא הקובץ החתוך: הוא נגמר לפני החוקר שמול המסכים, ועיגולי
   הזהב הדקורטיביים הוסרו מן הפיקסלים עצמם ולא בשכבה מעליהם. */
export default function Gate1() {
  return (
    <section className="section section--learning" id="gate-1" aria-labelledby="gate-1-title">
      <div className="container lmap__wrap">
        <LearningMap
          image={learningImage}
          alt={learningMap.alt}
          title={gate1.learningSystem.title}
          titleId="gate-1-title"
          rows={learningMap.rows}
        />
      </div>
    </section>
  )
}
