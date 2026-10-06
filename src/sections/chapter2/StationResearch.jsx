import Icon from '../../components/Icons/Icons'
import LensDiagram from './LensDiagram'
import { strategicResearch as sr } from '../../data/chapter2'
import './chapter2.css'

/* שקופית 11 — המחקר האסטרטגי, בשני שלבים זה מתחת לזה.

   למעלה: מימין מהו המחקר האסטרטגי — שתי שורות הפתיחה, מטרתו, למי הוא
   מיועד, כיצד הוא ממלא את מטרתו ומה הניתוח בוחן — כרצף אנכי שקווים
   דקים מפרידים בין חלקיו, ומשמאל האיור העגול, ממורכז מולו.

   למטה: שלוש הזוויות שמהן מתבצע הניתוח, בשלוש עמודות שוות שקווים
   אנכיים דקים מפרידים ביניהן. ב-RTL הטור הראשון בגריד הוא הימני,
   ולכן סדר המקור — סדר הקובץ — הוא גם הסדר מימין לשמאל.

   בלי כרטיסים, רקעים, מסגרות או צללים, ובלי מצב, לחיצה, אקורדיון או
   אנימציה: כל התוכן גלוי עם טעינת העמוד. */
export default function StationResearch() {
  return (
    <section className="section section--cream" id={sr.id} aria-labelledby="ch2-research-title">
      <div className="container srch">
        <div className="srch__top">
          <div className="srch__main">
            <h2 className="section-title" id="ch2-research-title">
              {sr.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {sr.openers.map((text) => (
              <p className="srch__opener" key={text}>
                {text}
              </p>
            ))}

            {sr.rows.map((r) => (
              <div className="srch__row" key={r.id}>
                <h3 className="srch__rowTitle">
                  <span className="srch__icon" aria-hidden="true">
                    <Icon name={r.icon} size={20} />
                  </span>
                  {r.label}
                </h3>
                <p className="srch__rowText">{r.text}</p>
              </div>
            ))}

            <div className="srch__row">
              <h3 className="srch__rowTitle">
                <span className="srch__icon" aria-hidden="true">
                  <Icon name={sr.examineIcon} size={20} />
                </span>
                {sr.examineTitle}
              </h3>
              <ul className="srch__examine">
                {sr.examine.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="srch__art">
            <LensDiagram />
          </div>
        </div>

        <div className="srch__lenses">
          <h3 className="srch__lensesTitle">{sr.lensesTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />

          <ul className="srch__cols">
            {sr.lenses.map((l) => (
              <li className="srch__col" key={l.id}>
                <h4 className="srch__colTitle">
                  <span className="srch__icon" aria-hidden="true">
                    <Icon name={l.icon} size={20} />
                  </span>
                  {l.title}
                </h4>
                <p className="srch__colText">{l.text}</p>
                <p className="srch__colText">{l.example}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
