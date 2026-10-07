import MiniCheck from '../../components/MiniCheck/MiniCheck'
import { officerAndLeader as ol, quickCheck } from '../../data/chapter2'
import './chapter2.css'

/* שקופית 7 — "בין מודיעין לקברניט- תרגול".

   בקובץ המקור הנושא הזה הוא התרגול בלבד, ולכן זה כל תוכן התחנה:
   הכותרת וקו הזהב, מיושרים לימין כמו בשאר התחנות, ומתחתם שתי שאלות
   התרגול ברכיב התרגול הקיים של הפרק (MiniCheck). אין כאן איור. */
export default function StationOfficer() {
  return (
    <section className="section section--paper" id={ol.id} aria-labelledby="ch2-officer-title">
      <div className="container">
        <header className="st__head">
          <h2 className="section-title" id="ch2-officer-title">
            {ol.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <MiniCheck data={quickCheck} />
      </div>
    </section>
  )
}
