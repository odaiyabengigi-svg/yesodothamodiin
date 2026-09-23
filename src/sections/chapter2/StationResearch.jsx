import Icon from '../../components/Icons/Icons'
import LensDiagram from './LensDiagram'
import { strategicResearch as sr } from '../../data/chapter2'
import './chapter2.css'

/* תחנה 9 — המחקר האסטרטגי.

   שתי עמודות: מימין כל התוכן הקורא — הגדרה, מטרה ומה בוחנים —
   כרצף אנכי נקי בלי כרטיסים ובלי מסגרות, ומשמאל המחשת שלוש העדשות.
   ב-RTL הטור הראשון בגריד הוא הימני, ולכן סדר המקור בלבד קובע.

   מה שמפריד בין שלושת חלקי הטקסט הוא קו אופקי דק ומרווח, ולא כרטיס:
   זה רצף אחד שנקרא מלמעלה למטה ולא שלושה פריטים נפרדים.

   אין כאן מצב, לחיצה, אקורדיון או אנימציה: כל התוכן גלוי עם טעינת
   העמוד. */
export default function StationResearch() {
  return (
    <section className="section section--cream" id={sr.id} aria-labelledby="ch2-research-title">
      <div className="container srch">
        <div className="srch__main">
          <h2 className="section-title" id="ch2-research-title">
            {sr.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="srch__opener">{sr.opener}</p>

          {sr.rows.map((r) => (
            <div className="srch__row" key={r.id}>
              <h3 className="srch__rowTitle">{r.label}</h3>
              <p className="srch__rowText">{r.text}</p>
            </div>
          ))}

          <div className="srch__row">
            <h3 className="srch__rowTitle">{sr.examineTitle}</h3>
            <ul className="srch__examine">
              {sr.examine.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* עמודת שלוש העדשות: כותרת, קו זהב, משפט ההסבר, ומתחתיהם
            התרשים ושלושת ההסברים שלצדו. ההסברים הם HTML אמיתי ולא
            טקסט בתוך ה-SVG — כדי שייבחרו, יתקרבו ויוקראו כרגיל. */}
        <div className="srch__lenses">
          <h3 className="srch__lensesTitle">{sr.lensesTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
          <p className="srch__lensesHint">{sr.lensesHint}</p>

          <div className="srch__figure">
            <LensDiagram />

            <ul className="srch__legend">
              {sr.lenses.map((l) => (
                <li className="srch__lens" key={l.id}>
                  <span className="srch__lensIcon" aria-hidden="true">
                    <Icon name={l.icon} size={22} />
                  </span>
                  <span className="srch__lensBody">
                    <span className="srch__lensTitle">{l.title}</span>
                    <span className="srch__lensText">{l.text}</span>
                    <span className="srch__lensExample">
                      <span className="term">{sr.exampleLabel}: </span>
                      {l.example}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
