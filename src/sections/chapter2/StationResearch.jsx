import Icon from '../../components/Icons/Icons'
import { strategicResearch as sr } from '../../data/chapter2'
import './chapter2.css'

/* שלוש העדשות — תוכן קבוע ולא אקורדיון. שם העדשה, ההסבר והדוגמה
   מוצגים יחד עם טעינת העמוד: אין כאן תשובה שממתינה לחשיפה אלא שלוש
   נקודות מבט שנועדו להיקרא ברצף.

   הכרטיס הוא article ולא button: אין בו פעולה, ואסור שקורא מסך או
   מקלדת יציעו אותו כדבר לחיץ. האייקון דקורטיבי — שם העדשה כתוב
   לצדו — ולכן הוא מוסתר מן הנגישות. */
function Lenses() {
  return (
    <ul className="lenses">
      {sr.lenses.map((l) => (
        <li key={l.id}>
          <article className="lens">
            <span className="lens__top">
              <span className="lens__ring" aria-hidden="true">
                <Icon name={l.icon} size={26} />
              </span>
              <h4 className="lens__title">{l.title}</h4>
            </span>

            <div className="lens__body">
              <p className="lens__text">{l.text}</p>
              <p className="lens__example">
                <span className="term">{sr.exampleLabel}: </span>
                {l.example}
              </p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  )
}

export default function StationResearch() {
  return (
    <section className="section section--cream" id={sr.id} aria-labelledby="ch2-research-title">
      <div className="container">
        <header className="st__head">
          <h2 className="section-title" id="ch2-research-title">
            {sr.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="lead st__intro">{sr.opener}</p>
        </header>

        <div className="st__blocks">
          <div className="openGrid openGrid--2">
            {sr.rows.map((r) => (
              <article key={r.id}>
                <h3 className="openBlock__title">{r.label}</h3>
                <span className="gold-rule gold-rule--sm" aria-hidden="true" />
                <p>{r.text}</p>
              </article>
            ))}
          </div>

          <div>
            <h3 className="openBlock__title">{sr.examineTitle}</h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <ul className="examine">
              {sr.examine.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="block__title">{sr.lensesTitle}</h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <p className="st__hint">{sr.lensesHint}</p>
            <div style={{ marginTop: '18px' }}>
              <Lenses />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
