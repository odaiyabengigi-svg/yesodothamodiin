import { comparison } from '../../data/chapter2'
import './ComparisonTable.css'

/** טבלת ההשוואה המלאה. כל השורות מוצגות תמיד — אין תצוגה קצרה, אין
    מצב פתוח וסגור ואין כפתור הרחבה.

    שני ה-tbody נשמרים ולא אוחדו לאחד: קו הזהב שמפריד ביניהם
    (‎.cmp__full) הוא שמסמן היכן נגמרים ארבעת המאפיינים הראשונים
    ומתחילה ההשוואה המפורטת. */
export default function ComparisonTable() {
  return (
    <div className="cmp__scroll">
      <table className="cmp__table">
        <caption className="sr-only">
          השוואה בין מודיעין לאומי למודיעין אסטרטגי
        </caption>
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
          {comparison.shortRows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.national}</td>
              <td>{r.strategic}</td>
            </tr>
          ))}
        </tbody>
        <tbody className="cmp__full">
          {comparison.fullRows.map((r) => (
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
