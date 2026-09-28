import Icon from '../components/Icons/Icons'
import { wholeIntelligence } from '../data/chapter1'
import './sections.css'

/* חמש הדרכים לחלוקת עולם המודיעין, כמפת קשרים: "מודיעין" במרכז
   וחמשת הפנים סביבו בחמישון קבוע, כל אחד מחובר אל המרכז בקו דק.

   המיקומים והרדיוסים נתונים כאן ולא בגיליון הסגנון, משום שהם חשבון
   גאומטרי אחד: מרכז ב-(50,50) ורדיוס 34 ביחידות ה-viewBox, וזווית
   לכל פן — מלמעלה ובכיוון השעון. שני הקבצים קוראים מאותם מספרים,
   ולכן הקווים והעיגולים אינם יכולים להיפרד זה מזה.

   השמות עצמם מגיעים מקובץ הנתונים ולא נכתבו כאן מחדש. */
const C = 50
const R = 34
/* זווית מתמטית לכל פן: 90 היא למעלה, וכל פן רחוק מקודמו ב-72 מעלות */
const PLACES = [
  { id: 'd1', deg: 90, icon: 'target' },
  { id: 'd2', deg: 18, icon: 'ladder' },
  { id: 'd5', deg: -54, icon: 'globe' },
  { id: 'd4', deg: -126, icon: 'gear' },
  { id: 'd3', deg: 162, icon: 'chart' },
]

/* ציר ה-y של המסך יורד, ולכן הסינוס נגרע ולא נוסף */
const at = (deg, radius) => {
  const rad = (deg * Math.PI) / 180
  return { x: C + radius * Math.cos(rad), y: C - radius * Math.sin(rad) }
}

const NODES = PLACES.map((place) => {
  const item = wholeIntelligence.divisions.find((d) => d.id === place.id)
  const p = at(place.deg, R)
  /* הקו יוצא משפת העיגול המרכזי ונעצר לפני העיגול הקטן; שני העיגולים
     אטומים, ולכן קצותיו נעלמים מתחתיהם ואינם נראים כקו קטוע */
  const from = at(place.deg, 13.5)
  const to = at(place.deg, 29)
  return { ...place, title: item ? item.title : '', p, from, to }
}).filter((n) => n.title)

export default function WholeIntelligence() {
  return (
    <section
      className="section section--white wint"
      id="whole-intelligence"
      aria-labelledby="whole-intelligence-title"
    >
      <div className="container wint__inner">
        <div className="wint__text">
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

        {/* התרשים דקורטיבי בחלקו בלבד: שמות חמשת הפנים ומילת המרכז הם
            טקסט אמיתי וניתן לקריאה, ורק שכבת הקווים והטבעות מוסתרת
            מקוראי מסך. אין כאן לחיצה, מצב או אנימציה. */}
        <div className="wint__map">
          <svg
            className="wint__web"
            viewBox="0 0 100 100"
            role="presentation"
            aria-hidden="true"
            focusable="false"
          >
            {/* טבעות המידע סביב המרכז — שקופות ודקות מאוד */}
            <circle className="wint__ring" cx={C} cy={C} r="20" />
            <circle className="wint__ring" cx={C} cy={C} r="26.5" />
            <circle className="wint__ring wint__ring--far" cx={C} cy={C} r={R} />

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
            <span className="wint__coreText">מודיעין</span>
          </span>

          <ul className="wint__nodes">
            {NODES.map((n) => (
              <li
                className="wint__node"
                key={n.id}
                style={{ '--nx': `${n.p.x}%`, '--ny': `${n.p.y}%` }}
              >
                <span className="wint__dot" aria-hidden="true">
                  <Icon name={n.icon} size={20} />
                </span>
                <span className="wint__label">{n.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
