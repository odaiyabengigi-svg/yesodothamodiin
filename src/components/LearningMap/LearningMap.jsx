import './LearningMap.css'

/**
 * "מודיעין כמערכת לומדת" — שתי עמודות קבועות, בלי שום אינטראקציה.
 *
 * עד כה היה כאן מסך שהאיור הוא הרקע שלו, וחמשת ההסברים היו מוסתרים
 * מאחורי נקודות לחיצה שעליו. ההסברים הם תוכן הלימוד עצמו, ולכן הם
 * מוצגים עכשיו כרשימה קבועה: מימין הכותרת והרשימה, משמאל האיור.
 *
 * אין כאן state, refs, מאזינים או מדידות: כל מנגנון הנקודות, התגיות
 * וההסבר הצף ירד, ואיתו גם קוד היישור שמנע מהתגיות לחרוג מן המסך.
 *
 * האיור עצמו כבר חתוך ונקי בקובץ — בלי החוקר שמול המסכים ובלי עיגולי
 * הזהב הדקורטיביים — ולכן אין עליו יותר אף שכבה: לא נקודות, לא כתמי
 * הסתרה ולא כיתובים.
 */
export default function LearningMap({ image, alt, title, titleId, rows }) {
  return (
    <div className="lmap">
      {/* שלושה ילדים ישירים לרשת ולא שניים: הכותרת יושבת בשורה משלה,
          והרשימה והאיור חולקים את השורה שמתחתיה. כך מרכז האיור מיושר
          למרכז הרשימה ולא למרכז הטור כולו — הכותרת אינה נספרת.

          הטקסט ראשון בסדר המקור: ב-RTL הטור הראשון הוא הימני, וכך גם
          בעמודה אחת במסך צר הכותרת והרשימה מקדימות את האיור. */}
      <header className="lmap__head">
        <h2 className="lmap__title" id={titleId}>
          {title}
        </h2>
        <span className="lmap__rule" aria-hidden="true" />
      </header>

      <ul className="lmap__list">
        {rows.map((row) => (
          <li className="lmap__row" key={row.key}>
            <p className="lmap__text">
              <span className="lmap__term">{row.term}</span> — {row.text}
            </p>
          </li>
        ))}
      </ul>

      <div className="lmap__art">
        <img className="lmap__img" src={image} alt={alt} />
      </div>
    </div>
  )
}
