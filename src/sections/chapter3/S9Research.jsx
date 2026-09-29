import Icon from '../../components/Icons/Icons'
import { research as rs } from '../../data/chapter3'
import './chapter3.css'

/* עמוד 16 — המחקר האופרטיבי.
   ארבעת המישורים כארבעה כרטיסים קבועים. אין כאן לחיצה, מצב פתוח וסגור,
   חץ או אנימציה: ההגדרה המלאה של כל מישור מוצגת תמיד מתחת לראשי התיבות
   ולשמו המלא. לכן הכרטיס הוא div ולא button — הוא תוכן לקריאה ולא
   פקד — ואין לו aria-expanded, aria-controls או כיתוב הזמנה ללחוץ. */
export default function S9Research() {
  return (
    <section className="section section--white" id={rs.id} aria-labelledby="ch3-rs-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-rs-title">
            {rs.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          {rs.intro.map((text) => (
            <p className="lead" style={{ maxWidth: '880px' }} key={text}>
              {text}
            </p>
          ))}
          <p className="s3hint">{rs.hint}</p>
        </header>

        <ul className="abbrs">
          {rs.cards.map((c) => (
            <li key={c.id}>
              <div className="abbr">
                <span className="abbr__top">
                  <span className="abbr__icon">
                    <Icon name={c.icon} size={22} />
                  </span>
                  <span>
                    <span className="abbr__code">{c.abbr}</span>
                    <span className="abbr__title">{c.title}</span>
                  </span>
                </span>
                <span className="abbr__text">{c.text}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
