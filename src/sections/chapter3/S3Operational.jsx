import Icon from '../../components/Icons/Icons'
import { operational as op } from '../../data/chapter3'
import opImage from '../../assets/images/תמונה מודיעין אופרטיבי.png'
import './chapter3.css'

/* עמודים 6–7 — מודיעין אופרטיבי.

   שני מסכי גלילה, כמו קודם: במסך הראשון מטרתו והצרכנים, ובשני הדרך
   שבה הוא ממלא את מטרתו, התוצרים והשאלות שהוא מנסה לענות עליהן.

   חמשת רכיבי הניתוח יושבים על הנתיב הקיים, לפי סדרם במשפט שבקובץ.
   בקובץ אין לרכיבים הסבר משלהם, ולכן הנתיב מוצג כמות שהוא — מספר ושם
   לכל תחנה — בלי אזור ההסבר שנפתח בלחיצה ובלי שורת ההנחיה שמעליו.
   השאלות יושבות ברשימת "שאלות מרכזיות" של הפרק (‎.qlist). */

/* פסקת הצרכנים נפתחת בצמד המילים הזה, וזה החלק היחיד בה שמודגש.
   הפיצול נעשה מן הטקסט שבנתונים ולא מנוסח מחדש: אם הפתיח ישתנה שם,
   הפסקה תוצג במלואה בלי הדגשה, ולא יופיע כאן טקסט שאינו מן הפרק. */
const NOTE_LEAD = 'בשנים האחרונות'
const noteRest = op.consumersNote.startsWith(NOTE_LEAD)
  ? op.consumersNote.slice(NOTE_LEAD.length)
  : null

export default function S3Operational() {
  return (
    <section className="section section--white opsec" id={op.id} aria-labelledby="ch3-op-title">
      <div className="container opsec__wrap">
        {/* ---------- מסך ראשון: מטרת המודיעין והצרכנים ---------- */}
        <div className="opscreen">
          <h2 className="section-title" id="ch3-op-title">
            {op.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />

          {/* המטרה — טקסט פתוח על הרקע, בלי כרטיס ובלי מלבן */}
          <p className="opsec__label">{op.purposeLabel}</p>
          <p className="opsec__purpose">{op.purpose}</p>

          {/* הכותרת יושבת מתחת לחלק הפותח ברוחב מלא, ולא לצדו */}
          <h3 className="opsec__sub opconsumers__title">{op.consumersTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />

          {/* הצרכנים בשורה אחת, מימין לשמאל, מופרדים בקו זהב דק.
              האייקון יושב מימין לשם — ב-RTL זהו הצד הפותח — והוא
              דקורטיבי בלבד: aria-hidden, בלי title, בלי לחיצה. */}
          <ul className="opconsumers">
            {op.consumers.map((c) => (
              <li className="opconsumer" key={c.id}>
                <span className="opconsumer__icon" aria-hidden="true">
                  <Icon name={c.icon} size={28} />
                </span>
                {c.title}
              </li>
            ))}
          </ul>

          <p className="opconsumers__note">
            {noteRest === null ? (
              op.consumersNote
            ) : (
              <>
                <strong className="opconsumers__lead">{NOTE_LEAD}</strong>
                {noteRest}
              </>
            )}
          </p>
        </div>

        {/* האיור — דקורטיבי בלבד: כל מה שהוא מראה כתוב ממילא בטקסט
            שלצדו, ולכן aria-hidden ובלי alt. אין עליו קישור, לחיצה
            או hover. */}
        <div className="opsec__art" aria-hidden="true">
          <img className="opsec__img" src={opImage} alt="" draggable="false" />
        </div>

        {/* המשך הנתיב אל המסך השני — בלי קו הפרדה אופקי */}
        <span className="opsec__thread" aria-hidden="true" />

        {/* ---------- מסך שני: כיצד המודיעין ממלא את מטרתו ---------- */}
        <div className="opscreen">
          <h3 className="opsec__sub opsec__sub--lead">{op.howTitle}</h3>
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
