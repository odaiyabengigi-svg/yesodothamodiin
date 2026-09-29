import { summary as sm } from '../../data/chapter3'
import '../../components/Quiz/Quiz.css'
import './chapter3.css'

/* עמודים 25–26 — סיכום.

   בקובץ המקור הסיכום בנוי מלחיצות, ואחת מהן — "טבלה" — פותחת את
   הטבלה המסכמת. תוכן הלחיצות האחרות אינו בקובץ, ולכן כל אחת מהן היא
   קישור אל המקטע של הנושא שלה בפרק, ו"טבלה" מובילה אל הטבלה שמתחתיהן.
   הקישורים בנויים ברכיב הקיים של "רענון מהיר" (Quiz.css) — אותם
   קישורים שבסיכום של פרק 2 — והטבלה היא טבלת הסיכום הקיימת של הפרק. */
export default function S12Summary() {
  const t = sm.table

  return (
    <section className="section section--cream" id={sm.id} aria-labelledby="ch3-sum-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-sum-title">
            {sm.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <ul className="quiz__refreshList">
          {sm.links.map((l) => (
            <li key={l.id}>
              <a className="quiz__refreshItem" href={l.to}>
                <span className="quiz__refreshName">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>

        {/* זרימת בלוקים רגילה ולא גריד: כך הטבלה נגללת בתוך המסגרת שלה
            במסך צר ואינה מרחיבה את העמוד. המרווח הוא המרווח שבין
            בלוקים בתחנות הפרק (‎.s3blocks). */}
        <div id={sm.tableId} style={{ marginTop: 'clamp(22px, 3vw, 34px)' }}>
          <div className="t3wrap">
            <table className="t3">
              <caption className="sr-only">{sm.title}</caption>
              <thead>
                <tr>
                  {t.columns.map((c) => (
                    <th scope="col" key={c}>
                      {/* התא הפינתי ריק כמו בקובץ; שמו נמסר לקורא המסך בלבד */}
                      {c || <span className="sr-only">מאפיין</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td>{r.operational}</td>
                    <td>{r.tactical}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* במובייל הטבלה מוצגת ככרטיסי השוואה */}
          <div className="t3cards">
            {t.rows.map((r) => (
              <article className="t3card" key={r.label}>
                <span className="t3card__label">{r.label}</span>
                <div className="t3card__row">
                  <span className="t3card__col">{t.columns[1]}</span>
                  <span className="t3card__val">{r.operational}</span>
                </div>
                <div className="t3card__row">
                  <span className="t3card__col">{t.columns[2]}</span>
                  <span className="t3card__val">{r.tactical}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
