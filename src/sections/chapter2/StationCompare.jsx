import Icon from '../../components/Icons/Icons'
import { comparison } from '../../data/chapter2'
import './chapter2.css'

/* שקופיות 17–18 — סיכום.

   תוכן הטבלה המסכמת מוצג כרשימה פתוחה על רקע העמוד: בלי כרטיסיות,
   בלי מסגרות ובלי לחיצות. כל שורה בטבלה היא נושא — כותרת מודגשת עם
   אייקון קו, ומתחתיה ההסבר לכל אחת משתי הרמות. קו זהב דק מפריד בין
   נושא לנושא. */
export default function StationCompare() {
  const [nationalLabel, strategicLabel] = comparison.columns

  return (
    <section className="section section--white" id={comparison.id} aria-labelledby="ch2-compare-title">
      <div className="container">
        <header className="st__head">
          <h2 className="section-title" id="ch2-compare-title">
            {comparison.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <ul className="sumlist">
          {comparison.rows.map((r) => (
            <li className="sumlist__item" key={r.label}>
              <h3 className="sumlist__title">
                <span className="sumlist__icon" aria-hidden="true">
                  <Icon name={r.icon} size={24} />
                </span>
                {r.label}
              </h3>
              <dl className="sumlist__body">
                <div className="sumlist__row">
                  <dt>{nationalLabel}</dt>
                  <dd>{r.national}</dd>
                </div>
                <div className="sumlist__row">
                  <dt>{strategicLabel}</dt>
                  <dd>{r.strategic}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
