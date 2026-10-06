import Icon from '../Icons/Icons'
import './IdentityCard.css'

/**
 * "כרטיס זהות" — שפה גרפית אחידה לרמות המודיעין (תחנות 3 ו-6).
 * השורות והשאלות לדוגמה מוצגות תמיד, מיד עם טעינת העמוד.
 *
 * השאלות היו קודם מאחורי כפתור "לחשיפת השאלה". הלחיצה לא הוסיפה
 * דבר — אין כאן תשובה שנחשפת, רק נוסח השאלה — ולכן היא הוסרה יחד עם
 * הכפתור, החץ והרמז שהסביר ללחוץ. הרכיב הזה משותף לכל הפרקים, ולכן
 * זהו המקום היחיד שבו השינוי נדרש.
 *
 * layout='card' — הכרטיס הסגור: משטח לבן, מסגרת וצל.
 * layout='open' — פריסה פתוחה: אותו תוכן ואותה התנהגות, בלי מעטפת.
 *   התוכן יושב ישירות על רקע העמוד ומופרד בקווים דקים בלבד.
 *
 * padNumbers — מספור השאלות בשתי ספרות (01, 02, 03) במקום 1, 2, 3.
 *   כבוי כברירת מחדל, ולכן שאר הכרטיסים באתר אינם מושפעים.
 */
export default function IdentityCard({ data, tone = 'navy', layout = 'card', padNumbers = false }) {
  return (
    <div className={`idcard idcard--${tone} idcard--${layout}`}>
      {/* כותרת הכרטיס והשורות מותנות בנתונים, כמו אזור השאלות: כרטיס
          בלי כותרת אינו מרנדר כותרת ריקה עם קו זהב מתחתיה, וכרטיס שכל
          תוכנו הוא שאלות אינו מרנדר רשימת שורות ריקה */}
      {data.cardTitle ? (
        <div className="idcard__head">
          <h3 className="idcard__title">{data.cardTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
        </div>
      ) : null}

      {data.rows?.length ? (
        <dl className="idcard__rows">
          {data.rows.map((row) => (
            <div className="idcard__row" key={row.id}>
              <dt className="idcard__label">
                <span className="idcard__icon">
                  <Icon name={row.icon} size={20} />
                </span>
                {row.label}
              </dt>
              <dd className="idcard__text">{row.text}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {/* אזור השאלות מותנה בנתונים: כרטיס שאין לו שאלות אינו מרנדר
          אותו כלל — לא כותרת, לא רשימה ולא המעטפת עם המרווח שלה.
          כך אין צורך בדגל נוסף, והכרטיס בפרק 3 אינו מושפע. */}
      {data.questions?.length ? (
        <div className="idcard__questions">
          <h4 className="idcard__qTitle">{data.questionsTitle}</h4>
          {/* המספר הוא סימון סידורי בלבד, והרשימה כבר מוסרת את המניין
              לקורא מסך — ולכן הוא מוסתר מן הנגישות ואינו נקרא פעמיים */}
          <ul className="idcard__qList">
            {data.questions.map((q, i) => (
              <li className="idcard__q" key={q}>
                <span className="idcard__qNum ltr-num" aria-hidden="true">
                  {padNumbers ? String(i + 1).padStart(2, '0') : i + 1}
                </span>
                <p className="idcard__qText">{q}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
