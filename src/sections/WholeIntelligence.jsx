import Icon from '../components/Icons/Icons'
import {
  byDomain,
  byLevel,
  byOutput,
  byPurpose,
  intelligenceCycle,
  wholeIntelligence,
} from '../data/chapter1'
import coreImage from '../assets/images/whole-intelligence/core.webp'
import purposeImage from '../assets/images/whole-intelligence/row-purpose.webp'
import levelImage from '../assets/images/whole-intelligence/row-level.webp'
import domainImage from '../assets/images/whole-intelligence/row-domain.webp'
import processImage from '../assets/images/whole-intelligence/row-process.webp'
import outputImage from '../assets/images/whole-intelligence/row-output.webp'
import './sections.css'

/* שורת ההסבר של כל פן היא שמות תת-הסוגים שבתוכו, נקראים מקובצי
   הנתונים של חמשת המסכים שבאים אחרי המסך הזה בפרק. אין באתר משפט
   תקציר לכל פן — שדות ה-intel של ארבעה מהם ריקים — ואלה הם המשפטים
   הקצרים ביותר שהתוכן הקיים מאפשר. הם נקראים מן המקור ולא הועתקו
   לכאן, ולכן שינוי בקובץ הנתונים יופיע כאן מאליו.

   ה-"מודיעין " שבראש כל שם נגרע: הוא כבר נאמר בכותרת הפן שמעליו,
   ובלעדיו השורה קצרה ונקראת. */
const strip = (title) => title.replace(/^מודיעין\s+/, '')

/* השמות מחוברים ב-" · ", והרווח שלפני הנקודה אינו נשבר — ולכן אף שורה
   אינה נפתחת ב"·" כשהטקסט נשבר לשתי שורות בשורת תוכן צרה. */
const facets = (list) => list.map((x) => strip(x.title)).join(' · ')

/* חמש השורות, מלמעלה למטה, בסדר שבו חמשת המסכים מופיעים בהמשך הפרק:
   ייעוד, רמה, תחום, תהליך ותפוקה. לכל שורה אייקון ותמונה משלה.

   התמונות הן חיתוכים רוחביים (720×260) מנכסים קיימים בפרויקט
   (src/assets/images/whole-intelligence) — קישוט בלבד, alt ריק:
     ייעוד  — חוקרת מול מסכי תמונת מצב   ("VISINT – מודיעין חזותי")
     רמה    — כוחות בשטח                 ("תמונה פרק 3")
     תחום   — לוויין, אנטנה וכלי טיס     ("מעגל המודיעין - פרק 2")
     תהליך  — עמדת איסוף ומסכי ניתוח     ("1. SIGINT – מודיעין אותות")
     תפוקה  — תצלומי אוויר וסימון מטרה   ("מעגל המודיעין - פרק 3")
   רקע המעגל המרכזי — כדור הארץ בלילה ("תמונה פרק 2"). */
const ROWS = [
  { id: 'd1', icon: 'target', list: byPurpose.items, image: purposeImage },
  { id: 'd2', icon: 'ladder', list: byLevel.levels, image: levelImage },
  { id: 'd5', icon: 'grid', list: byDomain.domains, image: domainImage },
  { id: 'd4', icon: 'cycle', list: intelligenceCycle.stages, image: processImage },
  { id: 'd3', icon: 'report', list: byOutput.items, image: outputImage },
]
  .map((row) => {
    const item = wholeIntelligence.divisions.find((d) => d.id === row.id)
    return { ...row, title: item ? item.title : '', text: facets(row.list) }
  })
  .filter((row) => row.title)

/* המרחק של כל שורה מן השורה האמצעית (0, 1 או 2) — לפיו הגיליון מזיז את
   השורה לאורך הקשת שמקיפה את המעגל המרכזי */
const MIDDLE = (ROWS.length - 1) / 2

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

        {/* הקומפוזיציה: המוקד העגול משמאל, וחמש שורות התוכן מימין. שמות
            חמשת הפנים, שורות ההסבר ומילות המוקד הם טקסט אמיתי וגלוי; רק
            הקשת, הנקודות, קווי החיבור והתמונות מוסתרים מקוראי מסך. אין
            כאן לחיצה, מצב, מספור או אקורדיון. */}
        <div className="wint__stage">
          <div className="wint__hub">
            <span className="wint__arc" aria-hidden="true" />
            <span className="wint__core">
              <img className="wint__coreBg" src={coreImage} alt="" width="880" height="880" decoding="async" />
              <span className="wint__coreIcon" aria-hidden="true">
                <Icon name="eye" size={52} />
              </span>
              <span className="wint__coreText">{wholeIntelligence.title}</span>
            </span>
          </div>

          <ul className="wint__rows">
            {ROWS.map((row, i) => (
              <li className="wint__row" key={row.id} data-k={Math.abs(i - MIDDLE)}>
                <span className="wint__shape" aria-hidden="true">
                  <span className="wint__media">
                    <img src={row.image} alt="" width="720" height="260" loading="lazy" decoding="async" />
                  </span>
                </span>
                <span className="wint__dot" aria-hidden="true">
                  <Icon name={row.icon} size={26} />
                </span>
                <span className="wint__body">
                  <span className="wint__label">{row.title}</span>
                  <span className="wint__facets">{row.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
