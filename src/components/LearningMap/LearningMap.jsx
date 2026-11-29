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
      {/* שני ילדים ישירים לרשת: עמודת הטקסט כולה — הכותרת, קו הזהב
          וההסברים — כיחידה אחת, ולצדה האיור. כך שתיהן מתמרכזות אנכית
          זו מול זו; בשלושה ילדים נפרדים האיור היה מתמרכז ועמודת
          הטקסט נשארת נעוצה בראש, ומרכזיהן היו נבדלים ב-66 עד 141
          פיקסלים.

          הטקסט ראשון בסדר המקור: ב-RTL הטור הראשון הוא הימני, וכך גם
          בעמודה אחת במסך צר הכותרת והרשימה מקדימות את האיור. */}
      <div className="lmap__col">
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
              {/* שורה בלי מונח היא פסקה רגילה: שקופית 5 נפתחת בשתי פסקאות
                  שאין להן כותרת־מונח, ולפניהן אין מקף */}
                {row.term ? (
                  <>
                    <span className="lmap__term">{row.term}</span> —{' '}
                  </>
                ) : null}
                {row.text}
              </p>
              {/* שורה עם הסברים ודוגמה: רשימת תבליטים ומתחתיה הדוגמה */}
              {row.bullets ? (
                <ul className="lmap__bullets">
                  {row.bullets.map((b) => (
                    <li key={b.strong}>
                      <strong>{b.strong}</strong> {b.text}
                    </li>
                  ))}
                </ul>
              ) : null}
              {row.example ? (
                <p className="lmap__text lmap__example">
                  <strong>{row.example.label}</strong> {row.example.text}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="lmap__art">
        <img className="lmap__img" src={image} alt={alt} />
      </div>
    </div>
  )
}
