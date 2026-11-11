import {
  byDomain,
  byLevel,
  byOutput,
  byPurpose,
  intelligenceCycle,
  wholeIntelligence,
} from '../data/chapter1'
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
   ייעוד, רמה, תחום, תהליך ותפוקה. לכל שורה תמונה משלה (בלי אייקון).

   התמונות הן חיתוכים רוחביים (720×260) מנכסים קיימים בפרויקט
   (src/assets/images/whole-intelligence) — קישוט בלבד, alt ריק:
     ייעוד  — חוקרת מול מסכי תמונת מצב   ("VISINT – מודיעין חזותי")
     רמה    — כוחות בשטח                 ("תמונה פרק 3")
     תחום   — לוויין, אנטנה וכלי טיס     ("מעגל המודיעין - פרק 2")
     תהליך  — עמדת איסוף ומסכי ניתוח     ("1. SIGINT – מודיעין אותות")
     תפוקה  — תצלומי אוויר וסימון מטרה   ("מעגל המודיעין - פרק 3") */
const ROWS = [
  { id: 'd1', list: byPurpose.items, image: purposeImage },
  { id: 'd2', list: byLevel.levels, image: levelImage },
  { id: 'd5', list: byDomain.domains, image: domainImage },
  { id: 'd4', list: intelligenceCycle.stages, image: processImage },
  { id: 'd3', list: byOutput.items, image: outputImage },
]
  .map((row) => {
    const item = wholeIntelligence.divisions.find((d) => d.id === row.id)
    return { ...row, title: item ? item.title : '', text: facets(row.list) }
  })
  .filter((row) => row.title)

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

        {/* חמש הקטגוריות כרשימה אנכית אחת: בכל שורה התמונה משמאל,
            והכותרת וההסבר מימין. השורות הן מידע בלבד — אין כאן לחיצה,
            מצב, מספור, אייקון או אנימציה. התמונות קישוט (alt ריק). */}
        <ul className="wint__rows">
          {ROWS.map((row) => (
            <li className="wint__row" key={row.id}>
              <span className="wint__body">
                <span className="wint__label">{row.title}</span>
                <span className="wint__facets">{row.text}</span>
              </span>
              <img className="wint__media" src={row.image} alt="" width="720" height="260" loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
