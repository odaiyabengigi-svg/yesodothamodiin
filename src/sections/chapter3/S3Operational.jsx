import { operational as op } from '../../data/chapter3'
import AnalysisWheel from './AnalysisWheel'
import './chapter3.css'

/* עמודים 6–7 — מודיעין אופרטיבי.

   מטרתו והצרכנים מוצגים במסך "רמות המודיעין" שמעליו (S2Levels), כפירוט
   של הרמה האופרטיבית. כאן ממשיך המקטע: הדרך שבה הוא ממלא את מטרתו,
   התוצרים והשאלות שהוא מנסה לענות עליהן.

   חמשת רכיבי הניתוח מוצגים כתרשים עגול וכרשימה שלצדו (AnalysisWheel),
   לפי סדרם במשפט שבקובץ. בקובץ אין לרכיבים הסבר משלהם, ולכן הם תוכן
   מידע בלבד — בלי לחיצה ובלי מצב בחירה. אין מספרים באזור: לא בתרשים,
   לא ברשימה ולא בשאלות. */

export default function S3Operational() {
  return (
    <section className="section section--white opsec" id={op.id} aria-labelledby="ch3-op-title">
      <div className="container opsec__wrap">
        {/* ---------- כיצד המודיעין ממלא את מטרתו ---------- */}
        <div className="opscreen">
          {/* הכותרת הראשית של המקטע, מעל התרשים — באותו עיצוב של שאר
              כותרות הפרק, וקו זהב קצר מתחתיה */}
          <header className="s3head opsec__head">
            <h2 className="section-title" id="ch3-op-title">
              {op.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
          </header>

          <AnalysisWheel items={op.how}>
            {/* כותרת משנה — מעט קטנה מן הכותרת הראשית */}
            <h3 className="opsec__sub opsec__sub--lead" id="ch3-op-how">
              {op.howTitle}
            </h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <p className="opsec__purpose">{op.howLead}</p>
          </AnalysisWheel>

          {/* התוצר — טקסט על הרקע, סימון זהב חלול וקו הפרדה דק מתחתיו */}
          <p className="opnote opnote--out">
            <span className="opnote__dot opnote__dot--gold" aria-hidden="true" />
            <span className="opnote__label">{op.outcomeLabel}</span>
            {op.outcome}
          </p>

          <h3 className="opsec__sub">{op.questionsTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
          {/* דוגמאות סטטיות: בקובץ אין לשאלות תשובה, ולכן הן רשימה רגילה
              — בלי לחיצה, חץ או מצב — ולפני כל אחת סימן שאלה דקורטיבי */}
          <ul className="oqlist" aria-label="שאלות לדוגמה">
            {op.questions.map((q) => (
              <li key={q}>
                <span className="oqlist__mark" aria-hidden="true">
                  ?
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
