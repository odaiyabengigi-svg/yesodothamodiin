import { useId, useState } from 'react'
import IdentityCard from '../../components/IdentityCard/IdentityCard'
import { strategic } from '../../data/chapter2'
import './chapter2.css'

const board = strategic.board

/* הטבעות שסביב העיגול המרכזי. שתיהן קווים דקים בלבד — בלי מילוי,
   בלי צל ובלי גרדיאנט — ושתיהן נפתחות בארבע נקודות, בדיוק בכיוונים
   שבהם יושבים ארבעת הנושאים.

   הפתחים נוצרים ב-stroke-dasharray: אורך הקשת ואחריו אורך הפתח,
   וההיסט מזיז את התבנית בחצי פתח, כך שהפתח מתמרכז על 0° (ומכאן גם
   על 90°, 180° ו-270°). המידות נגזרות מהיקף המעגל, ולכן הן נשארות
   מדויקות בכל גודל תצוגה. */
/* קשת ההדגשה יושבת בין שתי הטבעות, ואורכה במעלות */
const HIGHLIGHT_R = 137
const HIGHLIGHT_ARC = 34

function Rings({ angle }) {
  const ring = (r, gap) => {
    const c = 2 * Math.PI * r
    /* מסלול העיגול ב-SVG מתחיל בשעה 3 ומתקדם עם כיוון השעון, וכל
       מחזור בתבנית הוא רבע היקף. ההיסט שמציב את הפתח במרכז הרבע הוא
       אורך הקו ועוד חצי פתח — ובלעדיו הפתחים נופלים כ-19 מעלות לפני
       ארבעת הכיוונים שבהם יושבים הנושאים. */
    return { r, dash: `${c / 4 - gap} ${gap}`, offset: c / 4 - gap / 2 }
  }
  /* הפתחים רחבים דיים כדי שכיתוב הנושא ייכנס לתוכם: כ-19 מעלות בכל
     אחת מארבע הנקודות. אורך הפתח נגזר מרדיוס הטבעת, ולכן שתי הטבעות
     נפתחות באותה זווית בדיוק. */
  const inner = ring(122, 40)
  const outer = ring(152, 50)

  return (
    <svg className="sboard__rings" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <circle
        className="sboard__ring sboard__ring--inner"
        cx="200"
        cy="200"
        r={inner.r}
        strokeDasharray={inner.dash}
        strokeDashoffset={inner.offset}
      />
      <circle
        className="sboard__ring sboard__ring--outer"
        cx="200"
        cy="200"
        r={outer.r}
        strokeDasharray={outer.dash}
        strokeDashoffset={outer.offset}
      />

      {/* הדגשת הנושא הפעיל: קשת קצרה בטורקיז שסוגרת את הפתח שבו הוא
          יושב. pathLength=360 מאפשר לחשוב במעלות — קשת של 34 מעלות
          שממורכזת על זווית הנושא.

          הזווית שמגיעה לכאן היא הזווית המצטברת ולא זווית הנושא עצמו,
          והיא רק גדלה. ההיסט הוא הזווית בסימן הפוך, ומסלול העיגול
          ב-SVG מתקדם עם כיוון השעון — ולכן היסט שקטן והולך מסובב את
          הקשת עם כיוון השעון, תמיד. */}
      <circle
        className="sboard__ring sboard__ring--active"
        cx="200"
        cy="200"
        r={HIGHLIGHT_R}
        pathLength="360"
        strokeDasharray={`${HIGHLIGHT_ARC} ${360 - HIGHLIGHT_ARC}`}
        strokeDashoffset={HIGHLIGHT_ARC / 2 - angle}
      />
    </svg>
  )
}

/* שקופיות 8–9 — מודיעין אסטרטגי.
   מקטע פתוח, בלי כרטיס, מסגרת, צל או רקע משלו: שתי עמודות על רקע
   העמוד — התרשים המעגלי מימין ושכבת הידע משמאל, מופרדים בקו זהב
   אנכי דק. ארבעת הנושאים שעל המעגל הם ארבעת חלקי השקופית, ומתחת
   לשתי העמודות — השאלות שהמודיעין האסטרטגי מנסה לענות עליהן, באזור
   השאלות של כרטיס הזהות (אותו אזור שבתחנת "מודיעין לאומי"). במסך צר
   הכול נערם: כותרת, תרשים, שכבת הידע והשאלות. */
export default function StationStrategic() {
  const uid = useId()
  const [open, setOpen] = useState(board.nodes[0].id)
  /* הזווית המצטברת של קשת ההדגשה, בנפרד מן הנושא הפעיל. היא אינה
     מתאפסת בלחיצה ואינה נגזרת מן הנושא: בכל בחירה מוסיפים לה את
     המרחק עם כיוון השעון בלבד, ולכן היא רק גדלה והקשת לעולם אינה
     חוזרת לאחור. הערך מטפס מעל 360 ככל שמסתובבים, וזה תקין —
     stroke-dashoffset מחזורי, ותבנית הקו חוזרת על עצמה בכל 360. */
  const [turn, setTurn] = useState(board.nodes[0].angle)
  const active = board.nodes.find((n) => n.id === open) || board.nodes[0]

  /* המרחק מן הזווית הנוכחית אל הנושא שנבחר, תמיד עם כיוון השעון.
     הנושאים יושבים על 270°, 0°, 90° ו-180°, כלומר מטרה ← צרכנים ←
     דרך ← תוצרים ← וחזרה למטרה, והשארית ב-360 מחזירה תמיד ערך
     בתחום [0,360) — גם כשהמסלול הקצר נראה כמו סיבוב לאחור.

     setTurn בצורתו הפונקציונלית הוא שמחזיק גם רצף לחיצות מהיר: כל
     לחיצה נמדדת מול התוצאה של קודמתה ולא מול ערך שהספיק להתיישן,
     ולכן אין קפיצה, חזרה לאחור או איפוס. לחיצה חוזרת על הנושא הפעיל
     נותנת מרחק 0 והקשת נשארת במקומה. */
  const select = (node) => {
    setOpen(node.id)
    setTurn((prev) => prev + ((((node.angle - prev) % 360) + 360) % 360))
  }

  return (
    <section className="section section--white" id={strategic.id} aria-labelledby="ch2-strategic-title">
      <div className="container">
        <div className="sboard">
          <header className="sboard__head">
            <p className="sboard__kicker">{board.kicker}</p>
            <h2 className="section-title sboard__title" id="ch2-strategic-title">
              {board.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {board.intro ? <p className="sboard__intro">{board.intro}</p> : null}
          </header>

          {/* התרשים: העיגול המרכזי, שתי הטבעות וארבעת הנושאים סביבן.
              הנושאים הם הבורר עצמו — לחיצה על נושא מחליפה את הפאנל
              שבעמודה השמאלית, וקשת ההדגשה נעה אליו. מעליו הנחיית
              השימוש, ושניהם יחד הם תא אחד ברשת — כך העמודה השמאלית
              נשארת לצדם. */}
          <div className="sboard__visual">
            <p className="sboard__hint" id={`${uid}-hint`}>
              {board.hint}
            </p>
            <div
              className="sboard__diagram"
              role="tablist"
              aria-label={board.title}
              aria-describedby={`${uid}-hint`}
            >
              <div className="sboard__circle">
                <Rings angle={turn} />
                <p className="sboard__center">{board.centerLabel}</p>
              </div>

              {board.nodes.map((n) => {
                const isOpen = n.id === open
                return (
                  <button
                    type="button"
                    role="tab"
                    id={`${uid}-${n.id}-tab`}
                    aria-selected={isOpen}
                    aria-controls={`${uid}-panel`}
                    className={`sboard__node sboard__node--${n.pos}${isOpen ? ' is-on' : ''}`}
                    key={n.id}
                    onClick={() => select(n)}
                  >
                    <span className="sboard__nodeTitle">{n.title}</span>
                    {n.sub ? <span className="sboard__nodeSub">{n.sub}</span> : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="sboard__side">
            {/* שכבת הידע — פתוחה, בלי כרטיס ובלי מסגרת. בכל רגע מוצג
                הנושא שנבחר בלבד. */}
            <div
              className="sboard__panel"
              id={`${uid}-panel`}
              role="tabpanel"
              aria-labelledby={`${uid}-${active.id}-tab`}
              /* key מאלץ רינדור חדש בכל החלפה, וכך ההופעה העדינה
                 מתנגנת מחדש */
              key={active.id}
            >
              <h3 className="sboard__panelTitle">
                {active.title}
                {active.sub ? <span className="sboard__panelSub"> — {active.sub}</span> : null}
              </h3>
              {active.lead ? <p className="sboard__panelLead">{active.lead}</p> : null}

              {active.points?.length ? (
                <ul className="sboard__points">
                  {active.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : null}

              {active.after ? <p className="sboard__panelLead">{active.after}</p> : null}

              {/* הדוגמה יושבת בשורה המופרדת בקו דק שבתחתית שכבת הידע */}
              {active.note ? (
                <p className="sboard__panelQ">
                  <span className="sboard__panelQLabel">{active.note.label} </span>
                  {active.note.text}
                </p>
              ) : null}
            </div>

          </div>

          {/* השאלות — ברוחב שתי העמודות, מתחתיהן */}
          <div style={{ gridColumn: '1 / -1' }}>
            <IdentityCard
              data={{ questionsTitle: strategic.questionsTitle, questions: strategic.questions }}
              layout="open"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
