import ExpandCards from '../components/ExpandCards/ExpandCards'
import ResearchTableSection from '../features/research-table/ResearchTableSection'
import { choosingApproach } from '../data/chapter1'
import './sections.css'

export default function ApproachesSection() {
  return (
    <>
      {/* "גישות לבירור המציאות במחקר מודיעיני" — חדר המחקר התלת־ממדי.
          בלי WebGL הוא חוזר לתצוגת הלשוניות, עם אותו טקסט */}
      <ResearchTableSection />

      <section className="section section--paper" id="choosing-approach" aria-labelledby="choosing-title">
        <div className="container">
          <h2 className="section-title" id="choosing-title">
            {choosingApproach.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          {choosingApproach.intro ? (
            <p className="lead" style={{ maxWidth: '760px', marginBottom: '30px' }}>
              {choosingApproach.intro}
            </p>
          ) : null}

          {/* ארבעת הגורמים גלויים במלואם: אין כאן תשובה שממתינה לחשיפה,
              אלא ארבעה הסברים שנועדו להיקרא ברצף */}
          {/* הדוגמה שבכל כרטיס ("לדוגמה, …") מוצגת בשורה נפרדת מן ההסבר */}
          <ExpandCards items={choosingApproach.factors} columns={2} alwaysOpen separateExample />
        </div>
      </section>
    </>
  )
}
