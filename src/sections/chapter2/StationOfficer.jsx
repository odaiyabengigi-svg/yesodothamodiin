import MiniCheck from '../../components/MiniCheck/MiniCheck'
import { officerAndLeader as ol, quickCheck } from '../../data/chapter2'
import './chapter2.css'

/* שקופית 7 — "בין מודיעין לקברניט- תרגול".

   בקובץ המקור הנושא הזה הוא התרגול בלבד, ולכן זה תוכן התחנה: הבמה
   שבראשה — שתי הדמויות פונות אל אותו מסמך — נשארה כאיור של שני הצדדים,
   ומתחתיה שתי שאלות התרגול, ברכיב התרגול הקיים של הפרק (MiniCheck).
   משפטי ההסבר שהיו על הבמה ושני אזורי ההעמקה שמתחתיה אינם בקובץ, ולכן
   ירדו; שמות שתי הדמויות נשארו. */

/* דיוקן קו — פרופיל אחד משמש את שתי הדמויות: הוא מצויר פונה שמאלה,
   והדמות שבצד השני מתהפכת ב-CSS. מה שמבדיל ביניהן הוא הלבוש בלבד:
   כתפייה עם דרגות לקמ"ן, דש חליפה ועניבה לקברניט.
   הגולגולת היא קשת של מעגל אחד (מרכז 108,82 · רדיוס 46), והפנים,
   הלסת והסנטר נתלים עליה — כך הפרופורציות נשמרות בכל גודל תצוגה. */
function ProfileArt({ variant }) {
  return (
    <svg className="of__art" viewBox="0 0 200 250" aria-hidden="true" focusable="false">
      <path
        className="of__artLine"
        d="M108 36
           A 46 46 0 0 1 120 126
           C112 130 102 142 88 146 C78 149 70 146 66 140
           C60 130 58 118 62 110
           C63 107 57 105 51 103 C46 102 44 100 47 96
           L64 84 C65 81 63 79 63 77 C63 72 64 69 65 66
           A 46 46 0 0 1 108 36 Z"
      />
      {/* אוזן, קו שיער וגבה */}
      <path className="of__artLine of__artLine--thin" d="M104 82 C112 81 117 88 116 96 C115 104 110 108 104 107" />
      <path className="of__artLine of__artLine--thin" d="M67 62 C76 46 92 38 110 39" />
      <path className="of__artLine of__artLine--thin" d="M62 80 C68 76 74 76 79 79" />
      {/* צוואר */}
      <path className="of__artLine" d="M86 148 C87 159 87 170 87 180" />
      <path className="of__artLine" d="M124 133 C130 149 129 165 127 180" />

      {variant === 'kaman' ? (
        <>
          {/* מדים — צווארון עומד, כתפיים וכתפייה עם דרגות */}
          <path className="of__artLine" d="M87 180 C66 187 40 200 26 250" />
          <path className="of__artLine" d="M127 180 C151 187 175 200 187 250" />
          <path
            className="of__artLine of__artLine--thin"
            d="M87 180 C94 194 104 201 113 200 C121 199 126 191 127 180"
          />
          <path className="of__artLine of__artLine--thin" d="M62 189 L48 198 L53 209 L67 200 Z" />
          <path className="of__artLine of__artLine--thin" d="M55 195 L59 201" />
          <path className="of__artLine of__artLine--thin" d="M59 193 L63 199" />
        </>
      ) : (
        <>
          {/* חליפה — כתפיים, דש פתוח, צווארון חולצה ועניבה */}
          <path className="of__artLine" d="M87 180 C64 187 38 200 24 250" />
          <path className="of__artLine" d="M127 180 C153 187 177 200 189 250" />
          <path className="of__artLine" d="M87 180 C94 196 100 216 102 250" />
          <path className="of__artLine" d="M127 180 C121 195 116 216 114 250" />
          <path className="of__artLine of__artLine--thin" d="M96 196 C104 211 109 231 110 250" />
          <path className="of__artLine of__artLine--thin" d="M112 202 L121 210 L117 250 L106 246 Z" />
        </>
      )}
    </svg>
  )
}

/** המסמך המשותף — שני הצדדים מסתכלים על אותו נייר. */
function DocArt() {
  return (
    <svg className="of__doc" viewBox="0 0 72 88" aria-hidden="true" focusable="false">
      <path className="of__docLine" d="M4 6 h44 l20 20 v56 a2 2 0 0 1-2 2 H6 a2 2 0 0 1-2-2 V8 a2 2 0 0 1 2-2 Z" />
      <path className="of__docLine" d="M48 6 v18 a2 2 0 0 0 2 2 h18" />
      <path className="of__docLine of__docLine--text" d="M17 40 h30" />
      <path className="of__docLine of__docLine--text" d="M17 51 h38" />
      <path className="of__docLine of__docLine--text" d="M17 62 h38" />
      <path className="of__docLine of__docLine--text" d="M17 73 h22" />
    </svg>
  )
}

/** דמות אחת על הבמה: הדיוקן, קו החיבור אל המסמך והשם. */
function Figure({ side }) {
  return (
    <figure className={`of__fig of__fig--${side.id}`}>
      <div className="of__portrait">
        <ProfileArt variant={side.id} />
        <span className="of__link" aria-hidden="true">
          <span className="of__linkDot" />
        </span>
      </div>
      <figcaption className="of__cap">
        <h3 className="of__figName">{side.title}</h3>
      </figcaption>
    </figure>
  )
}

export default function StationOfficer() {
  const [kaman, kabarnit] = ol.sides

  return (
    <section className="section section--paper" id={ol.id} aria-labelledby="ch2-officer-title">
      <div className="container">
        {/* הבמה: שתי הדמויות פונות אל אותו מסמך. במרכז — המסמך בלבד,
            בלי עיגול, מסגרת, רקע או צל סביבו. */}
        <div className="of__stage">
          <Figure side={kaman} />

          <div className="of__core">
            <span className="of__axis of__axis--top" aria-hidden="true">
              <span className="of__axisDot" />
            </span>
            <DocArt />
            <span className="of__axis of__axis--bottom" aria-hidden="true">
              <span className="of__axisDot" />
            </span>
          </div>

          <Figure side={kabarnit} />
        </div>

        {/* הכותרת יושבת בין הבמה לתרגול, ממורכזת מתחת לבמה: היא כותרת
            התרגול שמתחתיה */}
        <header className="of__head">
          <h2 className="section-title" id="ch2-officer-title">
            {ol.title}
          </h2>
        </header>

        <MiniCheck data={quickCheck} />
      </div>
    </section>
  )
}
