import {
  byDomain,
  byLevel,
  byOutput,
  byPurpose,
  intelligenceCycle,
  wholeIntelligence,
} from '../data/chapter1'
import purposeImage from '../assets/images/whole-intelligence/card-purpose.webp'
import levelImage from '../assets/images/whole-intelligence/card-level.webp'
import domainImage from '../assets/images/whole-intelligence/card-domain.webp'
import processImage from '../assets/images/whole-intelligence/card-process.webp'
import outputImage from '../assets/images/whole-intelligence/card-output.webp'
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
   אינה נפתחת ב"·" */
const facets = (list) => list.map((x) => strip(x.title)).join(' · ')

/* אייקוני קו גדולים בזהב, רשת 48×48 — קישוט בלבד */
const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
const GLYPHS = {
  /* כוונת */
  target: (
    <>
      <circle {...L} cx="24" cy="24" r="15" />
      <circle {...L} cx="24" cy="24" r="7" />
      <circle cx="24" cy="24" r="1.6" fill="currentColor" />
      <path {...L} d="M24 4v8M24 36v8M4 24h8M36 24h8" />
    </>
  ),
  /* שכבות מדורגות */
  layers: (
    <>
      <path {...L} d="M24 8 41 16.5 24 25 7 16.5z" />
      <path {...L} d="m7 23.5 17 8.5 17-8.5" />
      <path {...L} d="m7 30.5 17 8.5 17-8.5" />
    </>
  ),
  /* גלובוס */
  globe: (
    <>
      <circle {...L} cx="24" cy="24" r="17" />
      <ellipse {...L} cx="24" cy="24" rx="7.5" ry="17" />
      <path {...L} d="M7.5 18h33M7.5 30h33M24 7v34" />
    </>
  ),
  /* תרשים תהליך / היררכי */
  flow: (
    <>
      <rect {...L} x="18" y="6" width="12" height="9" rx="2" />
      <rect {...L} x="5" y="33" width="12" height="9" rx="2" />
      <rect {...L} x="18" y="33" width="12" height="9" rx="2" />
      <rect {...L} x="31" y="33" width="12" height="9" rx="2" />
      <path {...L} d="M24 15v9M11 33v-9h26v9M24 24v9" />
    </>
  ),
  /* מסמך מסכם */
  report: (
    <>
      <path {...L} d="M13 5h15l8 8v30H13z" />
      <path {...L} d="M28 5v8h8" />
      <path {...L} d="M18 22h13M18 28h13M18 34h8" />
    </>
  ),
}

/* חמשת הכרטיסים, מימין לשמאל, בסדר שבו חמשת המסכים מופיעים בהמשך
   הפרק: ייעוד, רמה, תחום, תהליך ותפוקה.

   התמונות (720×600, src/assets/images/whole-intelligence) — קישוט בלבד,
   alt ריק. כולן הובהרו באותה צביעה (צללים כחולים-טורקיז, אורות קרם-זהב)
   כדי שייראו כסדרה אחת:
     ייעוד  — אנליסטית מול מסכי מפה       ("VISINT – מודיעין חזותי")
     רמה    — כוחות בשטח                  ("תמונה פרק 3")
     תחום   — לוויין, אנטנה וכלי טיס      ("מעגל המודיעין - פרק 2")
     תהליך  — מבט על על שולחן עבודה: צוות מסדר ומנתח מפות, תצלומי אוויר
              ומסמכים (מן המוקאפ של המסך)
     תפוקה  — מפות, תצלומים וניתוח קשרים  ("מעגל המודיעין - פרק 3") */
const CARDS = [
  { id: 'd1', list: byPurpose.items, image: purposeImage, glyph: 'target' },
  { id: 'd2', list: byLevel.levels, image: levelImage, glyph: 'layers' },
  { id: 'd5', list: byDomain.domains, image: domainImage, glyph: 'globe' },
  { id: 'd4', list: intelligenceCycle.stages, image: processImage, glyph: 'flow' },
  { id: 'd3', list: byOutput.items, image: outputImage, glyph: 'report' },
]
  .map((card) => {
    const item = wholeIntelligence.divisions.find((d) => d.id === card.id)
    return { ...card, title: item ? item.title : '', text: facets(card.list) }
  })
  .filter((card) => card.title)

export default function WholeIntelligence() {
  return (
    <section className="section section--white wint" id="whole-intelligence" aria-labelledby="whole-intelligence-title">
      <div className="container wint__inner">
        <div className="wint__head">
          <h2 className="section-title wint__title" id="whole-intelligence-title">
            {wholeIntelligence.title}
          </h2>
          <span className="gold-rule wint__rule" aria-hidden="true" />
          {wholeIntelligence.paragraphs.map((text, i) => (
            <p className="lead wint__lead" key={i}>
              {text}
            </p>
          ))}
        </div>

        {/* חמשת הכרטיסים גלויים כולם — מידע בלבד: אין בהם לחיצה, מצב,
            חץ או שינוי במעבר עכבר. התמונה והאייקון קישוט, בלי מספרים;
            הכותרת והפירוט הם הטקסט. */}
        <ol className="wint__cards">
          {CARDS.map((card) => (
            <li className="wint__card" key={card.id}>
              <span className="wint__media" aria-hidden="true">
                <img src={card.image} alt="" width="720" height="600" loading="lazy" decoding="async" />
              </span>
              <span className="wint__body">
                <span className="wint__label">{card.title}</span>
                <span className="wint__facets">{card.text}</span>
                <span className="wint__line" aria-hidden="true" />
                <svg className="wint__glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                  {GLYPHS[card.glyph]}
                </svg>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
