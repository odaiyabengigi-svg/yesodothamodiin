import Icon from '../components/Icons/Icons'
import { knowingUnderstanding, infoVsKnowledge } from '../data/chapter1'
import iknImage from '../assets/images/between-information-and-knowledge.png'
import './sections.css'

/* שקופיות 6 ו-7 — "בין ידיעה לבין הבנה" ו"בין מידע לידע".
   שני המסכים לא היו קודם באתר: מסך "מודיעין כמערכת לומדת" הציג את
   חמש השורות הקצרות בלבד, וכל מלל שתי השקופיות האלה לא הופיע כלל.

   שני מקטעים נפרדים ולא אחד: לכל שקופית כותרת משלה בקובץ המקור, וכל
   אחת נקראת כיחידה. המחלקות קיימות באתר (.openGrid, .openBlock__icon,
   .openBlock__title, .section-title, .gold-rule, .lead), ואין כאן CSS
   חדש. האייקונים נדרשו בהערת המצגת של שקופית 6 ("לעצב אייקונים
   מתאימים למושגים ידיעה והבנה") ונלקחו מערכת האייקונים הקיימת. */
export default function KnowledgeLayers() {
  return (
    <>
      <section
        className="section section--white"
        id="knowing-understanding"
        aria-labelledby="knowing-understanding-title"
      >
        <div className="container">
          <h2 className="section-title" id="knowing-understanding-title">
            {knowingUnderstanding.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="lead">{knowingUnderstanding.lead}</p>

          <div className="openGrid openGrid--2">
            {knowingUnderstanding.layers.map((layer) => (
              <article key={layer.id}>
                <span className="openBlock__icon" aria-hidden="true">
                  <Icon name={layer.icon} size={26} />
                </span>
                <h3 className="openBlock__title">{layer.term}</h3>
                <span className="gold-rule gold-rule--sm" aria-hidden="true" />
                <p>{layer.text}</p>
              </article>
            ))}
          </div>

          <div className="remember">
            <h3 className="remember__title">{knowingUnderstanding.callout.label}</h3>
            <p className="remember__text">{knowingUnderstanding.callout.text}</p>
          </div>
        </div>
      </section>

      <section
        className="section section--paper"
        id="info-knowledge"
        aria-labelledby="info-knowledge-title"
      >
        <div className="container ikn">
          <div className="ikn__text">
            <h2 className="section-title" id="info-knowledge-title">
              {infoVsKnowledge.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {infoVsKnowledge.paragraphs.map((text, i) => (
              <p className="lead" key={i}>
                {text}
              </p>
            ))}
          </div>

          {/* האיור מלווה את הטקסט ואינו חוזר עליו, ולכן הוא נמסר עם
              תיאור נגיש ולא כ-aria-hidden */}
          <div className="ikn__art">
            <img
              className="ikn__img"
              src={iknImage}
              alt="המחשה של מעבר מנתונים מפוזרים לידע ברור ומגובש"
            />
          </div>
        </div>
      </section>
    </>
  )
}
