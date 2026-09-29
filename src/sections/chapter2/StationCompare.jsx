import ComparisonTable from '../../components/ComparisonTable/ComparisonTable'
import { comparison } from '../../data/chapter2'
import './chapter2.css'

/* שקופיות 17–18 — סיכום.

   בקובץ המקור הסיכום בנוי משש לחיצות, ואחת מהן — "טבלה" — פותחת את
   הטבלה המסכמת. תוכן חמש הלחיצות האחרות אינו בקובץ, ולכן כל אחת מהן
   היא קישור אל המקטע של הנושא שלה בפרק, ו"טבלה" מובילה אל הטבלה
   שמתחתיהן. הקישורים בנויים ברכיב הקיים של "רענון מהיר" שבסיכום
   המבחן, והטבלה היא טבלת ההשוואה הקיימת של הפרק. */
export default function StationCompare() {
  return (
    <section className="section section--white" id={comparison.id} aria-labelledby="ch2-compare-title">
      <div className="container">
        <header className="st__head">
          <h2 className="section-title" id="ch2-compare-title">
            {comparison.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <ul className="quiz__refreshList">
          {comparison.links.map((l) => (
            <li key={l.id}>
              <a className="quiz__refreshItem" href={l.to}>
                <span className="quiz__refreshName">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>

        {/* זרימת בלוקים רגילה ולא גריד: כך הטבלה נגללת בתוך המסגרת שלה
            במסך צר ואינה מרחיבה את העמוד. המרווח הוא המרווח שבין
            בלוקים בתחנות הפרק (‎.st__blocks). */}
        <div id={comparison.tableId} style={{ marginTop: 'clamp(22px, 3vw, 34px)' }}>
          <ComparisonTable />
        </div>
      </div>
    </section>
  )
}
