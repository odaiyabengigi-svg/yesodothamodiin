import { Fragment, useRef, useState } from 'react'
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

/* **…** בתוך משפט ← <strong> */
function rich(text) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))
}

/**
 * "מודיעין לפי ייעוד" — רכיב אחד בשתי עמודות: התוכן מימין והאיור
 * משמאל, צמוד אליו.
 *
 * בתוכן: כותרת, קו זהב, שורת הנחיה, שני כפתורי לשוניות, ומתחתיהם
 * ההסבר של הלשונית שנבחרה ותיבת הדוגמאות. הלשוניות נראות לחיצות:
 * מסגרת ורקע לכל אחת, הפעילה בזהב. חצי המקלדת עוברים ביניהן.
 */
export default function ByPurpose() {
  const [open, setOpen] = useState(byPurpose.items[0].id)

  const tabRefs = useRef([])

  /* חצי המקלדת עוברים בין הלשוניות (ב-RTL חץ שמאלה — הבאה), ובוחרים בה */
  const onKey = (e, i) => {
    const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const n = byPurpose.items.length
    const next = (i + step + n) % n
    setOpen(byPurpose.items[next].id)
    tabRefs.current[next]?.focus()
  }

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
          {byPurpose.hint && <p className="purpose__hint">{byPurpose.hint}</p>}
        </header>

        <div className="purpose">
          {/* שני כפתורי לשוניות, מיושרים לימין */}
          <div className="purpose__choice" role="tablist" aria-label={byPurpose.title}>
            {byPurpose.items.map((item, i) => {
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
                  tabIndex={isOpen ? 0 : -1}
                  ref={(el) => {
                    tabRefs.current[i] = el
                  }}
                  onClick={() => setOpen(item.id)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  {item.title}
                </button>
              )
            })}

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
                  <p className="pbody__text">{rich(item.text)}</p>
                  <p className="pbody__asksLabel">{byPurpose.asksLabel}</p>
                  <ul className="pbody__asks">
                    {item.asks.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                  <p className="pbody__example">
                    <span className="pbody__exampleLabel">{byPurpose.exampleLabel}</span> {item.example}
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
