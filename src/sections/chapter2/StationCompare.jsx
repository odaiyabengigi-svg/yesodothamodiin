import Icon from '../../components/Icons/Icons'
import { comparison } from '../../data/chapter2'
import './chapter2.css'

/* שקופיות 17–18 — סיכום.

   טבלת השוואה אחת: עמודת הנושאים מימין, ולצדה מודיעין לאומי ומודיעין
   אסטרטגי — כך שכל שורה משווה את שתי הרמות זו מול זו. קווים דקים בזהב
   בהיר בלבד, בלי רשת כהה; כל התוכן גלוי ובלי לחיצות.

   המעטפת היא שגוללת לרוחב במסך צר, ולא העמוד: הטבלה אינה מתכווצת אל
   מתחת לרוחב שבו המשפטים נקראים בנוחות. */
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

        {/* ‏tabIndex: המעטפת נגללת במסך צר, ולכן היא צריכה להיות נגישה
            למקלדת; role ו-aria-label נותנים לה שם כשהיא מקבלת פוקוס */}
        <div className="cmpx" role="region" aria-labelledby="ch2-compare-title" tabIndex={0}>
          <table className="cmpx__table">
            <colgroup>
              <col className="cmpx__colTopic" />
              <col className="cmpx__colLevel" />
              <col className="cmpx__colLevel" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">{comparison.topicLabel}</th>
                <th scope="col">{nationalLabel}</th>
                <th scope="col">{strategicLabel}</th>
              </tr>
            </thead>
            <tbody>
              {comparison.rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">
                    <span className="cmpx__topic">
                      <span className="cmpx__icon" aria-hidden="true">
                        <Icon name={r.icon} size={22} />
                      </span>
                      {r.label}
                    </span>
                  </th>
                  {/* data-label — שם העמודה, שמוצג בתוך התא כשהטבלה
                      נפרשת בטלפון לכרטיס לכל נושא */}
                  <td data-label={nationalLabel}>{r.national}</td>
                  <td data-label={strategicLabel}>{r.strategic}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
