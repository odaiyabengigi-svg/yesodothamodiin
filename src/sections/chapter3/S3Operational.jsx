import { operational as op } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 6–7 — מודיעין אופרטיבי.

   מטרתו והצרכנים מוצגים במסך "רמות המודיעין" שמעליו (S2Levels), כפירוט
   של הרמה האופרטיבית. כאן ממשיך המקטע: הדרך שבה הוא ממלא את מטרתו,
   התוצרים והשאלות שהוא מנסה לענות עליהן.

   חמשת רכיבי הניתוח יושבים על הנתיב הקיים, לפי סדרם במשפט שבקובץ.
   בקובץ אין לרכיבים הסבר משלהם, ולכן הנתיב מוצג כמות שהוא — מספר ושם
   לכל תחנה — בלי אזור ההסבר שנפתח בלחיצה ובלי שורת ההנחיה שמעליו.
   השאלות יושבות ברשימת "שאלות מרכזיות" של הפרק (‎.qlist). */

export default function S3Operational() {
  return (
    <section className="section section--white opsec" id={op.id} aria-labelledby="ch3-op-title">
      <div className="container opsec__wrap">
        {/* ---------- כיצד המודיעין ממלא את מטרתו ---------- */}
        <div className="opscreen">
          <h3 className="opsec__sub opsec__sub--lead" id="ch3-op-title">
            {op.howTitle}
          </h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
          <p className="opsec__purpose">{op.howLead}</p>

          {/* הנתיב — שורת התחנות בלבד. שתי השורות שמתחתיה בגריד (קו הזהב
              ואזור ההסבר) נשארות ריקות כשאין הסברים, ולכן הגריד מצטמצם
              לשורה אחת. התחנות אינן כפתורים: אין בהן מה לפתוח. */}
          <div className="oppath" style={{ gridTemplateRows: 'auto' }}>
            <ol className="oppath__stops">
              {op.how.map((item, i) => (
                <li className="opstop" key={item.id}>
                  <span className="opstop__btn" style={{ cursor: 'default' }}>
                    <span className="opstop__num ltr-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="opstop__title">{item.title}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* סוף הנתיב — התוצר, כטקסט על הרקע */}
          <p className="opnote opnote--end">
            <span className="opnote__dot opnote__dot--gold" aria-hidden="true" />
            <span className="opnote__label">{op.outcomeLabel}</span>
            {op.outcome}
          </p>

          <h3 className="opsec__sub">{op.questionsTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
          <ol className="qlist">
            {op.questions.map((q, i) => (
              <li key={q}>
                <span className="qlist__mark ltr-num" aria-hidden="true">
                  {i + 1}
                </span>
                {q}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
