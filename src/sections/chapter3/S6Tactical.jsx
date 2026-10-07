import IdentityCard from '../../components/IdentityCard/IdentityCard'
import OutputsMap from './OutputsMap'
import { tactical as tac } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 12–13 — מודיעין מבצעי / טקטי.
   כרטיס הזהות נושא את מטרתו, למי הוא מיועד, כיצד הוא ממלא את מטרתו,
   התוצרים והשאלות; חמש התפוקות יושבות מתחתיו במפת התפוקות.
   לכרטיס אין כותרת משלו בקובץ, ולכן הוא נפתח ישירות בשורות. */
export default function S6Tactical() {
  return (
    <section className="section section--paper" id={tac.id} aria-labelledby="ch3-tac-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-tac-title">
            {tac.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <div className="s3blocks">
          <IdentityCard data={tac} tone="teal" />

          {/* הכותרת מיושרת לימין כמו כל כותרת בפרק, והמפה ממורכזת מתחתיה */}
          <div className="tac__outputs">
            <h3 className="s3sub">{tac.outputsTitle}</h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <OutputsMap items={tac.outputs} core={tac.outputsCore} />
          </div>
        </div>
      </div>
    </section>
  )
}
