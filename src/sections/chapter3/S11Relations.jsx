import ExpandCards from '../../components/ExpandCards/ExpandCards'
import { relations as rel } from '../../data/chapter3'
import './chapter3.css'

/* עמוד 19 — יחסי קמ"ן-מפקד באזורים המבצעיים. משפט הפתיחה של העמוד
   יושב מתחת לכותרת, וארבעת ההיבטים מתחתיו. בלוק "הקרבה המקצועית
   הנכונה" שהיה בתחתית המקטע אינו בקובץ, ולכן ירד. */
export default function S11Relations() {
  return (
    <section className="section section--white" id={rel.id} aria-labelledby="ch3-rel-title">
      <div className="container">
        <header className="s3head">
          <h2 className="section-title" id="ch3-rel-title">
            {rel.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="lead" style={{ maxWidth: '880px' }}>
            {rel.intro}
          </p>
        </header>

        {/* ארבעת ההיבטים פתוחים תמיד: האייקון, הכותרת וההסבר המלא
            מוצגים יחד, בלי כפתור, חץ, מצב פתיחה או פאנל משותף מתחת
            לרשת. */}
        <ExpandCards items={rel.items} columns={2} alwaysOpen />
      </div>
    </section>
  )
}
