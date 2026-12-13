import { useId, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { ui } from '../../data/ui'
import whoArt from '../../assets/four-ms/who.jpg'
import whatArt from '../../assets/four-ms/what.jpg'
import whenArt from '../../assets/four-ms/when.jpg'
import whereArt from '../../assets/four-ms/where.jpg'

/* ---------- "ארבעת המ״מים" (שקף 38) — מטריצה 2×2 אינטראקטיבית ----------
   מימין לשמאל ומלמעלה למטה: מי? · מה? · מתי? · מקום. בכל כרטיס: התמונה
   (אותו סגנון, אותו יחס), הכותרת הגדולה וההסבר — ההסבר גלוי תמיד, כך שאין
   מידע שמוסתר מאחורי לחיצה.

   לחיצה על כרטיס פותחת אותו: התמונה מתקרבת מעט, ואזור ההסבר הופך לנייבי
   עם טקסט בהיר — ההסבר בולט יותר. כרטיס אחד פתוח בכל פעם; לחיצה חוזרת
   סוגרת. בכניסה אף כרטיס אינו פתוח.

   הכותרת היא הכפתור עצמו (aria-pressed), ושטח הלחיצה שלו נמתח על כל
   הכרטיס; ההסבר מקושר אליו ב-aria-describedby. התמונה מחוץ לכפתור, עם alt
   משלה. השיוך לתמונה לפי השאלה עצמה, כך ששינוי סדר בנתונים לא יחליף
   תמונות. */
const ART = {
  'מי?': { src: whoArt, pos: '30% 50%', alt: ui.alt4m.who },
  'מה?': { src: whatArt, pos: '36% 55%', alt: ui.alt4m.what },
  'מתי?': { src: whenArt, pos: '42% 55%', alt: ui.alt4m.when },
  מקום: { src: whereArt, pos: '34% 52%', alt: ui.alt4m.where },
}

export default function FourMGrid({ items, label }) {
  const base = useId()
  const [open, setOpen] = useState(null)

  return (
    <ul className="c2-4m" aria-label={label}>
      {items.map((item, i) => {
        const art = ART[item.q]
        const on = open === i
        const textId = `${base}-${i}`
        return (
          <li key={item.q} className={`c2-4m__card${on ? ' is-on' : ''}`}>
            <div className="c2-4m__media">
              {art ? <img src={art.src} alt={art.alt} width="1080" height="720" loading="lazy" decoding="async" style={{ objectPosition: art.pos }} /> : null}
            </div>
            <div className="c2-4m__body">
              <h3 className="c2-4m__q">
                <button type="button" className="c2-4m__btn" aria-pressed={on} aria-describedby={textId} onClick={() => setOpen(on ? null : i)}>
                  {item.q}
                </button>
              </h3>
              <p className="c2-4m__text" id={textId}>
                {item.text}
              </p>
              <span className="c2-4m__mark" aria-hidden="true">
                <Icon name="chevron" size={18} />
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
