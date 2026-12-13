import { ui } from '../../data/ui'
import whoArt from '../../assets/four-ms/who.webp'
import whatArt from '../../assets/four-ms/what.webp'
import whenArt from '../../assets/four-ms/when.webp'
import whereArt from '../../assets/four-ms/where.webp'

/* ---------- "ארבעת המ״מים" (שקף 38) — מטריצה 2×2 של כרטיסי מידע ----------
   מימין לשמאל ומלמעלה למטה: מי? · מה? · מתי? · מקום. בכל כרטיס: התמונה
   (סדרה אחת — צילום בהיר על רקע מפה, אותו יחס), מילת השאלה הגדולה והסבר
   לצדה. הכרטיסים סטטיים: אין כפתור, אין מצב פתוח ואין תגובה ללחיצה או
   למעבר עכבר — כל המידע גלוי תמיד.

   השיוך לתמונה לפי השאלה עצמה, כך ששינוי סדר בנתונים לא יחליף תמונות. */
const ART = {
  'מי?': { src: whoArt, pos: '50% 50%', alt: ui.alt4m.who },
  'מה?': { src: whatArt, pos: '50% 50%', alt: ui.alt4m.what },
  'מתי?': { src: whenArt, pos: '50% 50%', alt: ui.alt4m.when },
  מקום: { src: whereArt, pos: '50% 50%', alt: ui.alt4m.where },
}

export default function FourMGrid({ items, label }) {
  return (
    <ul className="c2-4m" aria-label={label}>
      {items.map((item) => {
        const art = ART[item.q]
        return (
          <li key={item.q} className="c2-4m__card">
            <div className="c2-4m__media">
              {art ? <img src={art.src} alt={art.alt} width="589" height="246" loading="lazy" decoding="async" style={{ objectPosition: art.pos }} /> : null}
            </div>
            <div className="c2-4m__body">
              <h3 className="c2-4m__q">{item.q}</h3>
              <p className="c2-4m__text">{item.text}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
