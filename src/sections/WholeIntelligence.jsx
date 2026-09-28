import { wholeIntelligence } from '../data/chapter1'
import './sections.css'

/* שקופית 16 — "המודיעין השלם": חמש הדרכים שבהן נהוג לחלק את המודיעין,
   והן גם חמשת המסכים שבאים אחריה בפרק.

   כמו במפת השיעור שבפתיחה, הערת המצגת מבקשת ש"הגרפיקה לא נראית
   ככפתורים לחיצים אלא יותר כמו מפת שיעור", ולכן חמשת הפריטים הם
   בלוקים פתוחים בלי לחיצה. המחלקות קיימות באתר ואין כאן CSS חדש. */
export default function WholeIntelligence() {
  return (
    <section
      className="section section--white"
      id="whole-intelligence"
      aria-labelledby="whole-intelligence-title"
    >
      <div className="container">
        <h2 className="section-title" id="whole-intelligence-title">
          {wholeIntelligence.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        {wholeIntelligence.paragraphs.map((text, i) => (
          <p className="lead" key={i}>
            {text}
          </p>
        ))}

        <p className="lead">{wholeIntelligence.listLead}</p>

        <div className="openGrid openGrid--3">
          {wholeIntelligence.divisions.map((d) => (
            <article key={d.id}>
              <h3 className="openBlock__title">{d.title}</h3>
              <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
