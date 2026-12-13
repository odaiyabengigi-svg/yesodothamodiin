import { useId, useState } from 'react'
import { OptionGroup } from '../../components/parts'
import { ui } from '../../data/ui'
import readinessArt from '../../assets/readiness-forces.webp'
import '../../styles/c2-readiness.css'

/* ---------- "מוכנות הכוחות" (שקף 36) ----------
   מימין: פסקת הפתיחה (ב-Chapter2.jsx, מחוץ לרכיב), הכותרת ושני המצבים
   שבשקף (גבוהה / נמוכה) כבחירה אמיתית (radio) — כל שורה לחיצה. משמאל:
   צילום שממחיש מידע מודיעיני, זמן ומוכנות. בתחתית: שתי הפסקאות של השקף
   (גם הן ב-Chapter2.jsx).

   הרכיב מציג את העמודה הימנית ואת הצילום; הפריסה של כל המקטע — פתיחה,
   בחירה, צילום ופסקאות — נעשית ב-c2-readiness.css, כך ש-Chapter2.jsx
   אינו משתנה. "נמוכה" נבחרת בכניסה (לפי הנחיית העיצוב של המשתמש,
   2026-12-13); אפשר לעבור בין המצבים בעכבר ובמקלדת. הבחירה אינה נשמרת
   באחסון. */
export default function ReadinessGauge({ title, levels }) {
  const name = useId()
  const [level, setLevel] = useState(1)

  return (
    <div className={`c2-ready c2-ready--${level === 0 ? 'high' : 'low'}`}>
      <div className="c2-ready__pick">
        <OptionGroup
          name={name}
          legend={title}
          legendClass="c2-ready__title"
          layout="stack"
          options={levels.map((l) => (
            <span key={l.label} className="c2-ready__opt">
              <strong>{l.label}</strong> <span>{l.text}</span>
            </span>
          ))}
          value={level}
          onChange={setLevel}
        />
      </div>

      <figure className="c2-ready__art">
        <img src={readinessArt} alt={ui.altReadiness} width="1200" height="900" loading="lazy" decoding="async" />
      </figure>
    </div>
  )
}
