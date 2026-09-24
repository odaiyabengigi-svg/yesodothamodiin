import mapImage from '../../assets/images/מחקר האסטרטגי מפה.png'

/* תרשים שלוש העדשות — האיור עצמו הוא קובץ ה-PNG המצורף, ולא ציור
   שנבנה כאן מחדש: שלושת המעגלים, מפת העולם, המזרח התיכון וישראל כבר
   נמצאים בתמונה. לקובץ ערוץ שקיפות אמיתי (ארבע פינותיו ריקות לגמרי),
   ולכן הוא מונח על גיליון הרקע של העמוד בלי מסגרת, כרטיס, רקע או צל.

   מעל התמונה מונחת שכבת SVG אחת ויחידה, ובה רק שלושת קווי החיבור אל
   ההסברים שמשמאל. מערכת הצירים שלה היא מידותיו הטבעיות של הקובץ —
   1254×1254 — ולכן כל נקודה כאן היא פיקסל בתמונה עצמה, והקווים
   נוגעים בטבעות בדיוק ולא בקירוב.

   שלוש הטבעות נמדדו מן הקובץ עצמו: נאספו פיקסלי הקו בזהב ובטורקיז
   והותאם להם מעגל בריבועים פחותים. המרכז המשותף יצא (626.4, 623.8)
   ושלושת הרדיוסים 580.5, 285.6 ו-94.4.

   התרשים דקורטיבי לחלוטין: שמות שלוש העדשות וההסברים כתובים כ-HTML
   אמיתי לצדו, ולכן הוא aria-hidden ובלי טקסט פנימי. אין בו קישור,
   לחיצה, מצב, אנימציה או hover, וגם אין בו pointer-events. */
const VIEW = 1254
const CX = 626.4
const CY = 623.8
const R_OUTER = 580.5
const R_MID = 285.6
const R_INNER = 94.4

const onRing = (r, deg) => {
  const rad = (deg * Math.PI) / 180
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) }
}

/* שלוש נקודות החיבור, מלמעלה למטה כסדר ההסברים שלצדן: העליונה על
   הטבעת החיצונית — "המערכת הבינלאומית"; האמצעית על הטבעת האמצעית —
   "המרחב המזרח־תיכוני"; והתחתונה על העיגול הפנימי — "המדינה או
   הארגון". הזוויות נבחרו כך שנקודות המגע מתרחקות מן השפה פנימה ככל
   שיורדים, ולכן שלושת הקווים אינם מצטלבים זה בזה. כל קו נעצר בנקודה
   עצמה: אין לו המשך מעברה ואין קו שחוצה את האיור מצד אל צד. */
const TAPS = [
  { r: R_OUTER, deg: 208, tone: 'outer' },
  { r: R_MID, deg: 180, tone: 'mid' },
  { r: R_INNER, deg: 152, tone: 'inner' },
]

/* קצה הקו יושב מחוץ ל-viewBox, על שפתה הימנית של עמודת ההסברים.
   המרווח בין העמודה לתמונה הוא 16 פיקסלים והתמונה רחבה 460, ולכן
   בצירי הקובץ הוא 16 × 1254 ÷ 460.

   שלושת הגבהים הם שישית, מחצית וחמש שישיות מגובה התמונה — בדיוק
   מרכזיהן של שלוש השורות השוות בעמודת ההסברים שלצדה. */
const RAIL_X = -43.6
const RAIL_Y = [VIEW / 6, VIEW / 2, (VIEW * 5) / 6]

export default function LensDiagram() {
  return (
    <div className="lensmap" aria-hidden="true">
      <img className="lensmap__img" src={mapImage} alt="" draggable="false" />

      <svg
        className="lensmap__links"
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        role="presentation"
        aria-hidden="true"
        focusable="false"
      >
        {TAPS.map((tap, i) => {
          const p = onRing(tap.r, tap.deg)
          const railY = RAIL_Y[i]
          const midX = (p.x + RAIL_X) / 2
          return (
            <g key={tap.tone} className={`lensmap__link lensmap__link--${tap.tone}`}>
              <path
                className="lensmap__leader"
                d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)} C ${midX.toFixed(1)} ${p.y.toFixed(1)}, ${midX.toFixed(1)} ${railY.toFixed(1)}, ${RAIL_X} ${railY.toFixed(1)}`}
              />
              <circle className="lensmap__tap" cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="11" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
