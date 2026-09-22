import { useId, useState } from 'react'
import { byLevel } from '../data/chapter1'
import nationalImage from '../assets/images/level-national.webp'
import strategicImage from '../assets/images/level-strategic.webp'
import systemicImage from '../assets/images/level-systemic.webp'
import operationalImage from '../assets/images/level-operational.webp'
import './sections.css'

/* תמונה לכל רמה, לפי המזהה שבנתונים. התמונות דקורטיביות: הן ממחישות
   את מה שכתוב בכרטיס ואינן מוסיפות מידע, ולכן alt ריק.

   הקבצים הם גרסאות webp ברוחב 820px של המקור: בכרטיס הן מוצגות
   ברוחב של כ-350px לכל היותר, וארבעת קובצי ה-PNG המקוריים שקלו יחד
   9.6 מגה-בייט — כל החלפת רמה הייתה מחכה להורדה של קובץ שלם. */
const LEVEL_IMAGES = {
  national: nationalImage,
  strategic: strategicImage,
  systemic: systemicImage,
  operational: operationalImage,
}

function DownArrow() {
  return (
    <span className="ladder__arrow" aria-hidden="true">
      <svg viewBox="0 0 12 30" width="12" height="26" focusable="false">
        <path
          d="M6 1v26M1.5 22 6 27l4.5-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

export default function ByLevel() {
  const uid = useId()
  const [active, setActive] = useState(byLevel.levels[0].id)

  return (
    <section className="section section--cream" id="by-level" aria-labelledby="by-level-title">
      <div className="container">
        <h2 className="section-title" id="by-level-title">
          {byLevel.title}
        </h2>
        <span className="gold-rule" aria-hidden="true" />
        <p className="lead">{byLevel.intro}</p>

        <div className="ladder">
          <ol className="ladder__list">
            {byLevel.levels.map((l, i) => (
              <li className="ladder__item" key={l.id}>
                <button
                  type="button"
                  className={`ladder__btn${l.id === active ? ' is-active' : ''}`}
                  aria-expanded={l.id === active}
                  aria-controls={`${uid}-panel`}
                  onClick={() => setActive(l.id)}
                >
                  <span className="ladder__step ltr-num">{i + 1}</span>
                  <span className="ladder__name">{l.title}</span>
                </button>
                {i < byLevel.levels.length - 1 ? <DownArrow /> : null}
              </li>
            ))}
          </ol>

          <div className="ladder__panel">
            {/* הכרטיס חצוי: הטקסט מימין והתמונה משמאל.

                ארבעת הטקסטים וארבע התמונות נשארים ב-DOM ויושבים זה על
                זה באותו תא. גובה הכרטיס נקבע לפי הארוך שבהם, ולכן הוא
                אחיד בכל ארבע הרמות ואף מילה אינה נחתכת — בלי לנחש מספר
                קבוע. מה שאינו פעיל מוסתר ב-visibility, שמוציא אותו גם
                מעץ הנגישות, ולכן ה-aria-live מקריא רק את הרמה שנבחרה. */}
            <div
              className="card card--pad ladder__card"
              id={`${uid}-panel`}
              role="region"
              aria-live="polite"
            >
              <div className="ladder__textStack">
                {byLevel.levels.map((level) => {
                  const on = level.id === active
                  return (
                    <div
                      className={`ladder__text${on ? ' is-on' : ''}`}
                      key={level.id}
                      aria-hidden={on ? undefined : 'true'}
                    >
                      <div className="ladder__card-main">
                        <span className="kicker">רמת מודיעין</span>
                        <h3 className="card-title">{level.title}</h3>
                        <span className="gold-rule gold-rule--sm" aria-hidden="true" />
                        <p>{level.text}</p>
                      </div>

                      {/* ההבחנה המרכזית — טקסט חופשי בתחתית הכרטיס: ללא מסגרת,
                          רקע, צל או פינות מעוגלות. ההפרדה מההסבר נעשית בקו זהב
                          קצר בלבד. */}
                      <div className="ladder__note">
                        <span
                          className="gold-rule gold-rule--sm ladder__note-rule"
                          aria-hidden="true"
                        />
                        <span className="ladder__note-label">{byLevel.callout.label}</span>
                        <p>{byLevel.callout.text}</p>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="ladder__media" aria-hidden="true">
                {byLevel.levels.map((level) => (
                  <img
                    className={`ladder__img${level.id === active ? ' is-on' : ''}`}
                    key={level.id}
                    src={LEVEL_IMAGES[level.id]}
                    alt=""
                    decoding="async"
                  />
                ))}
                <span className="ladder__mediaFade" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
