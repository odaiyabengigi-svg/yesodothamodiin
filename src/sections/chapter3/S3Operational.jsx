import { operational as op } from '../../data/chapter3'
import AnalysisWheel from './AnalysisWheel'
import './chapter3.css'

/* עמודים 6–7 — מודיעין אופרטיבי.

   מטרתו והצרכנים מוצגים במסך "רמות המודיעין" שמעליו (S2Levels), כפירוט
   של הרמה האופרטיבית. כאן ממשיך המקטע: הדרך שבה הוא ממלא את מטרתו,
   התוצרים והשאלות שהוא מנסה לענות עליהן.

   חמשת רכיבי הניתוח מוצגים כתרשים עגול וכרשימה שלצדו (AnalysisWheel),
   לפי סדרם במשפט שבקובץ. בקובץ אין לרכיבים הסבר משלהם, ולכן הבחירה
   רק מדגישה את הרכיב — אין אזור הסבר שנפתח. אין מספרים באזור: לא
   בתרשים, לא ברשימה ולא בשאלות. */

export default function S3Operational() {
  return (
    <section className="section section--white opsec" id={op.id} aria-labelledby="ch3-op-title">
      <div className="container opsec__wrap">
        {/* ---------- כיצד המודיעין ממלא את מטרתו ---------- */}
        <div className="opscreen">
          <AnalysisWheel items={op.how}>
            <h3 className="opsec__sub opsec__sub--lead" id="ch3-op-title">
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
          {/* השאלות אינן נפתחות — בקובץ אין להן תשובה — ולכן הן שורות
              טקסט ולא כפתורים; החץ שבקצה דקורטיבי */}
          <ul className="oqlist">
            {op.questions.map((q) => (
              <li key={q}>
                <span>{q}</span>
                <svg className="oqlist__chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="m14 7-5 5 5 5" />
                </svg>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
