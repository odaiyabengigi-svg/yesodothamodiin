import { Fragment } from 'react'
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

/* השמות מחוברים ב-" · " כמו קודם, אלא שהרווח שלפני הנקודה אינו נשבר,
   ולכן אף שורה אינה נפתחת ב"·".

   במפה עצמה השורה נשברת לשתיים במקום שבו הן יוצאות שוות ככל האפשר,
   ותמיד בין שני תת-סוגים ולא באמצע שם; שורה קצרה נשארת אחת. השבירה
   נעשית כאן ולא בדפדפן, כדי שרוחב הכיתוב יהיה בדיוק רוחב השורה הארוכה
   שבו — וכך הכיתוב נצמד אל העיגול שלו בשני צדי המפה. */
const SEP = ' ·'
const join = (names) => names.join(`${SEP} `)

const facetLines = (list) => {
  const names = list.map((x) => strip(x.title))
  if (names.length < 3 && join(names).length <= 24) return [join(names)]

  const diff = (k) => Math.abs(join(names.slice(0, k)).length - join(names.slice(k)).length)
  let cut = 1
  for (let k = 2; k < names.length; k += 1) {
    if (diff(k) < diff(cut)) cut = k
  }
  return [join(names.slice(0, cut)) + SEP, join(names.slice(cut))]
}

/* חמשת הפנים יושבים על מעגל אחד, 72 מעלות זה מזה: ייעוד למעלה (90),
   רמה מימין (18), תחום מימין למטה (‎-54), תהליך משמאל למטה (‎-126)
   ותפוקה משמאל (162). הרכיב נותן לכל פן רק את הכיוון שלו — הקוסינוס
   והסינוס של הזווית — והגיליון מכפיל אותם ברדיוס אחד (‎--wint-r),
   ולכן המרחק מן המרכז זהה לכל החמישה. אותה זווית מסובבת גם את הקו של
   הפן, ולכן הקו והעיגול אינם יכולים להיפרד זה מזה. */
const PLACES = [
  { id: 'd1', deg: 90, icon: 'target', list: byPurpose.items },
  { id: 'd2', deg: 18, icon: 'ladder', list: byLevel.levels },
  { id: 'd5', deg: -54, icon: 'grid', list: byDomain.domains },
  { id: 'd4', deg: -126, icon: 'cycle', list: intelligenceCycle.stages },
  { id: 'd3', deg: 162, icon: 'report', list: byOutput.items },
]

/* הכיתוב יוצא החוצה מן המרכז: מעל הפן העליון, ומימין או משמאל לפנים
   שבצדדים — ולכן קו לעולם אינו חוצה טקסט */
const sideOf = (deg, cos) => (deg === 90 ? 'top' : cos > 0 ? 'right' : 'left')

const NODES = PLACES.map((place) => {
  const item = wholeIntelligence.divisions.find((d) => d.id === place.id)
  const rad = (place.deg * Math.PI) / 180
  const cos = Math.cos(rad)
  return {
    ...place,
    title: item ? item.title : '',
    lines: facetLines(place.list),
    side: sideOf(place.deg, cos),
    cos: cos.toFixed(4),
    sin: Math.sin(rad).toFixed(4),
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
            וגלוי; רק הקווים מוסתרים מקוראי מסך. אין כאן לחיצה, מצב,
            מספור, חץ או אקורדיון. */}
        <div className="wint__map">
          {NODES.map((n) => (
            <span className="wint__spoke" aria-hidden="true" key={n.id} style={{ '--deg': n.deg }} />
          ))}

          <span className="wint__core">
            <span className="wint__coreIcon" aria-hidden="true">
              <Icon name="eye" size={34} />
            </span>
            <span className="wint__coreText">{wholeIntelligence.title}</span>
          </span>

          <ul className="wint__nodes">
            {NODES.map((n) => (
              <li
                className={`wint__node wint__node--${n.side}`}
                key={n.id}
                style={{ '--cos': n.cos, '--sin': n.sin }}
              >
                <span className="wint__dot" aria-hidden="true">
                  <Icon name={n.icon} size={24} />
                </span>
                <span className="wint__body">
                  <span className="wint__label">{n.title}</span>
                  <span className="wint__facets">
                    {n.lines.map((line, i) => (
                      <Fragment key={line}>
                        {i > 0 ? ' ' : null}
                        <span className="wint__facetLine">{line}</span>
                      </Fragment>
                    ))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
