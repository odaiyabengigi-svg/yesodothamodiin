import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { byPurpose } from '../data/chapter1'
import purposeArt from '../assets/images/מודיעין לפי ייעוד תמונת רקע.png'
import purposeArtNegative from '../assets/images/תמונה פרק 1 מודיעין שלילי.png'
import './sections.css'

/* לכל ייעוד האיור שלו. המפתח הוא מזהה הטאב, ולכן אין כאן תנאי על
   שם או על סדר: טאב שאין לו איור משלו מקבל את איור ברירת המחדל. */
const PURPOSE_ART = {
  positive: purposeArt,
  negative: purposeArtNegative,
}

/**
 * "מודיעין לפי ייעוד" — רכיב אחד בשתי עמודות: התוכן מימין והאיור
 * משמאל, צמוד אליו.
 *
 * בתוכן: כותרת, קו זהב, שורת הנחיה, שורת טאבים על קו בסיס דק,
 * ומתחתיה ההסבר של הטאב שנבחר ותיבת הדוגמאות.
 *
 * קו הזהב של הטאבים הוא אלמנט אחד שנע ומתמתח בין הטאבים. מיקומו
 * ורוחבו נמדדים מן הטאב הפעיל ולא מחושבים מראש, ולכן הם מדויקים בכל
 * רוחב מסך ובכל אורך כיתוב.
 */
export default function ByPurpose() {
  const [open, setOpen] = useState(byPurpose.items[0].id)

  const rowRef = useRef(null)
  const [rule, setRule] = useState(null)

  /* קצה שמאל ורוחב של הטאב הפעיל. הטאב נקרא מן ה-DOM ולא מן ה-state,
     ולכן הפונקציה יציבה ואפשר לרשום את המאזינים פעם אחת בלבד. */
  const measure = useCallback(() => {
    const row = rowRef.current
    const btn = row?.querySelector('.pchoice.is-on')
    if (!row || !btn) return
    const r = row.getBoundingClientRect()
    const b = btn.getBoundingClientRect()
    setRule({ x: Math.round(b.left - r.left), w: Math.round(b.width) })
  }, [])

  useLayoutEffect(() => {
    measure()
  }, [measure, open])

  useLayoutEffect(() => {
    window.addEventListener('resize', measure)
    /* הגופן נטען אחרי הרינדור הראשון ומשנה את רוחב הכיתוב */
    if (document.fonts?.ready) document.fonts.ready.then(measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  return (
    <section
      className="section section--white byPurpose"
      id="by-purpose"
      aria-labelledby="by-purpose-title"
    >
      <div className="container purpose-layout">
        {/* הכותרת וההנחיה נפרשות מעל שתי העמודות ופותחות את המסך */}
        <header className="purpose__head">
          <h2 className="section-title" id="by-purpose-title">
            {byPurpose.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="purpose__hint">{byPurpose.hint}</p>
        </header>

        <div className="purpose">
          {/* שורת הטאבים — קומפקטית ומיושרת לימין, וקו זהב אחד שנע אל
              הטאב שנבחר ומקבל את רוחבו */}
          <div className="purpose__choice" ref={rowRef} role="tablist" aria-label={byPurpose.title}>
            {byPurpose.items.map((item) => {
              const isOpen = item.id === open
              return (
                <button
                  key={item.id}
                  className={`pchoice${isOpen ? ' is-on' : ''}`}
                  type="button"
                  role="tab"
                  id={`purpose-tab-${item.id}`}
                  aria-selected={isOpen}
                  aria-controls={`purpose-${item.id}`}
                  onClick={() => setOpen(item.id)}
                >
                  {item.title}
                </button>
              )
            })}

            <span
              className="purpose__rule"
              aria-hidden="true"
              style={
                rule === null
                  ? { opacity: 0 }
                  : { width: `${rule.w}px`, transform: `translateX(${rule.x}px)` }
              }
            />
          </div>

          {/* שני ההסברים יושבים באותו תא; הלא-פעיל מוסתר ב-visibility
              וממשיך לתרום לגובה, ולכן ההחלפה אינה משנה את גובה המסך */}
          <div className="purpose__body">
            {byPurpose.items.map((item) => {
              const isOpen = item.id === open
              return (
                <div
                  key={item.id}
                  className={`pbody${isOpen ? ' is-on' : ''}`}
                  id={`purpose-${item.id}`}
                  role="tabpanel"
                  aria-labelledby={`purpose-tab-${item.id}`}
                  aria-hidden={isOpen ? undefined : 'true'}
                >
                  {/* אין כאן כותרת חוזרת: שם הסוג כבר מופיע בטאב שנבחר,
                      וה-tabpanel נקרא ממנו ב-aria-labelledby */}
                  <p className="pbody__text">{item.text}</p>
                  <p className="pbody__example">
                    <span className="pbody__exampleLabel">{item.examplesLabel}: </span>
                    {item.examples}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* איור דקורטיבי בלבד — אינו מוסר מידע שאינו כתוב לצדו.

            שני האיורים מורכבים תמיד, זה מעל זה, ורק האטימות שלהם
            מתחלפת. כך שניהם נטענים ומפוענחים כבר בכניסה לעמוד, ואין
            הבהוב בלחיצה הראשונה על הטאב — ולכן גם ההחלפה עצמה היא
            מעבר אטימות חלק ולא החלפת src. */}
        <div className="purpose__visual" aria-hidden="true">
          {byPurpose.items.map((item) => (
            <img
              key={item.id}
              className={`purpose__art${item.id === open ? ' is-on' : ''}`}
              src={PURPOSE_ART[item.id] || purposeArt}
              alt=""
              decoding="async"
            />
          ))}
        </div>
      </div>
    </section>
  )
}
