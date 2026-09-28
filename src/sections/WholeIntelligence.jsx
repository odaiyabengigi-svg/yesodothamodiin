import Icon from '../components/Icons/Icons'
import {
  byDomain,
  byLevel,
  byOutput,
  byPurpose,
  intelligenceCycle,
  wholeIntelligence,
} from '../data/chapter1'
import './sections.css'

/* שורת ההסבר של כל פן היא שמות תת-הסוגים שבתוכו, נקראים מקובצי
   הנתונים של חמשת המסכים שבאים אחרי המסך הזה בפרק. אין באתר משפט
   תקציר לכל פן — שדות ה-intel של ארבעה מהם ריקים — ואלה הם המשפטים
   הקצרים ביותר שהתוכן הקיים מאפשר. הם נקראים מן המקור ולא הועתקו
   לכאן, ולכן שינוי בקובץ הנתונים יופיע כאן מאליו.

   ה-"מודיעין " שבראש כל שם נגרע: הוא כבר נאמר בכותרת הפן שמעליו,
   ובלעדיו השורה קצרה ונקראת. */
const strip = (title) => title.replace(/^מודיעין\s+/, '')
const facets = (list) => list.map((x) => strip(x.title)).join(' · ')

/* מרכז ב-(50,50) ואליפסה של 34 על 27 ביחידות ה-viewBox, שהן אחוזים
   מן הבמה — צרה מקודמתה (38 על 30), ולכן חמשת הפנים קרובים יותר
   אל המעגל המרכזי. חמש הזוויות: 90 למעלה וכל אחת רחוקה מקודמתה ב-72 מעלות,
   ולכן הפנים מתפרשים סביב המרכז במרווחים שווים.

   אותם מספרים מזינים גם את הקווים שב-SVG וגם את מיקום הפנים
   ב-HTML, ולכן השניים אינם יכולים להיפרד זה מזה. */
const CX = 50
const CY = 50
const RX = 34
const RY = 27

const PLACES = [
  { id: 'd1', deg: 90, icon: 'target', facets: facets(byPurpose.items) },
  { id: 'd2', deg: 18, icon: 'ladder', facets: facets(byLevel.levels) },
  { id: 'd5', deg: -54, icon: 'grid', facets: facets(byDomain.domains) },
  { id: 'd4', deg: -126, icon: 'cycle', facets: facets(intelligenceCycle.stages) },
  { id: 'd3', deg: 162, icon: 'report', facets: facets(byOutput.items) },
]

/* ציר ה-y של המסך יורד, ולכן הסינוס נגרע ולא נוסף */
const at = (deg, rx, ry) => {
  const rad = (deg * Math.PI) / 180
  return { x: CX + rx * Math.cos(rad), y: CY - ry * Math.sin(rad) }
}

const NODES = PLACES.map((place) => {
  const item = wholeIntelligence.divisions.find((d) => d.id === place.id)
  return {
    ...place,
    title: item ? item.title : '',
    p: at(place.deg, RX, RY),
    /* הקו יוצא משפת העיגול המרכזי ונעצר לפני העיגול של הפן; שניהם
       אטומים, ולכן קצותיו נעלמים מתחתיהם ואינם נראים כקו קטוע */
    from: at(place.deg, 12, 9.5),
    to: at(place.deg, RX - 3, RY - 2.4),
  }
}).filter((n) => n.title)

export default function WholeIntelligence() {
  return (
    <section
      className="section section--white wint"
      id="whole-intelligence"
      aria-labelledby="whole-intelligence-title"
    >
      <div className="container wint__inner">
        <div className="wint__head">
          <h2 className="section-title" id="whole-intelligence-title">
            {wholeIntelligence.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          {wholeIntelligence.paragraphs.map((text, i) => (
            <p className="lead" key={i}>
              {text}
            </p>
          ))}
        </div>

        {/* שמות חמשת הפנים, שורות ההסבר ומילות המרכז הם טקסט אמיתי
            וגלוי; רק שכבת הקווים והטבעות מוסתרת מקוראי מסך. אין כאן
            לחיצה, מצב, מספור, חץ או אקורדיון. */}
        <div className="wint__map">
          <svg
            className="wint__web"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="presentation"
            aria-hidden="true"
            focusable="false"
          >
            {NODES.map((n) => (
              <line
                key={n.id}
                className="wint__spoke"
                x1={n.from.x.toFixed(2)}
                y1={n.from.y.toFixed(2)}
                x2={n.to.x.toFixed(2)}
                y2={n.to.y.toFixed(2)}
              />
            ))}
          </svg>

          <span className="wint__core">
            <span className="wint__coreIcon" aria-hidden="true">
              <Icon name="eye" size={34} />
            </span>
            <span className="wint__coreText">{wholeIntelligence.title}</span>
          </span>

          <ul className="wint__nodes">
            {NODES.map((n) => (
              <li
                className={`wint__node wint__node--${n.deg === 90 ? 'top' : 'out'}`}
                key={n.id}
                style={{ '--nx': `${n.p.x}%`, '--ny': `${n.p.y}%` }}
              >
                <span className="wint__dot" aria-hidden="true">
                  <Icon name={n.icon} size={24} />
                </span>
                <span className="wint__body">
                  <span className="wint__label">{n.title}</span>
                  <span className="wint__facets">{n.facets}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
