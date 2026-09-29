import { comparison } from '../../data/chapter2'
import './ComparisonTable.css'

/** טבלת הסיכום של פרק 2 — "פופאפ מסכם" שבקובץ המקור. כל השורות
    מוצגות תמיד — אין תצוגה קצרה, אין מצב פתוח וסגור ואין כפתור הרחבה.

    כל שש השורות יושבות ב-tbody אחד: קו הזהב שהפריד בעבר בין
    המאפיינים הראשונים להשוואה המפורטת (‎.cmp__full) סימן חלוקה שאינה
    קיימת בטבלה שבקובץ. */
export default function ComparisonTable() {
  return (
    <div className="cmp__scroll">
      <table className="cmp__table">
        <caption className="sr-only">{comparison.title}</caption>
        <thead>
          <tr>
            <th scope="col" className="cmp__corner">
              <span className="sr-only">מאפיין</span>
            </th>
            {comparison.columns.map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {comparison.rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.national}</td>
              <td>{r.strategic}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
