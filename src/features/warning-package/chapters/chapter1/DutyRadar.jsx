/* ---------- "חובת ההתרעה האישית" — מכ"ם הרקע ----------
   קישוט רקע בלבד (aria-hidden), מאחורי התוכן:
   - מכ"ם גדול בצד שמאל, שמרכזו על שפת המקטע — רק חציו הימני נראה.
     שש טבעות טורקיז דקות, סימוני מדידה קטנים לאורך ההיקף, ואלומת סריקה
     אחת שקופה (טורקיז שמתחמם לזהב בשפה המובילה) לכיוון ימין-למעלה.
   - בתוך האלומה נקודת התרעה אחת בזהב מט, עם הילה רכה וקטנה. בלי קו או
     מסלול ממנה, בלי נקודות נוספות, בלי טקסט ובלי מספרים.
   - בפינה הימנית התחתונה: קשתות חלשות של מכ"ם נוסף, לאיזון.
   מערכת הקואורדינטות: המרכז ב-(0,0), הטבעת החיצונית ברדיוס 96. */
const RINGS = [16, 32, 48, 64, 80, 96]
const BEAM_FROM = -62 // מעלות (0 = ימינה, שלילי = למעלה)
const BEAM_TO = -30 // השפה המובילה של האלומה
const ALERT = { angle: -40, r: 62 }

const rad = (deg) => (deg * Math.PI) / 180
const pt = (deg, r) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r]
const f = (n) => Math.round(n * 100) / 100

function wedge(a0, a1, r) {
  const [x0, y0] = pt(a0, r)
  const [x1, y1] = pt(a1, r)
  return `M0 0 L${f(x0)} ${f(y0)} A${r} ${r} 0 0 1 ${f(x1)} ${f(y1)} Z`
}

/* סימוני ההיקף: קטן כל 3°, ארוך כל 15° */
const TICKS = Array.from({ length: 120 }, (_, i) => {
  const deg = i * 3
  const long = deg % 15 === 0
  const [x1, y1] = pt(deg, 96)
  const [x2, y2] = pt(deg, long ? 90.5 : 93.5)
  return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`
}).join(' ')

/* האלומה: גזרה אחת, עם מעבר צבע לרוחבה — שקוף בשפה האחורית, טורקיז
   באמצע וזהב עדין בשפה המובילה */
const BEAM = wedge(BEAM_FROM, BEAM_TO, 96)
const [g1x, g1y] = pt(BEAM_FROM, 64)
const [g2x, g2y] = pt(BEAM_TO, 64)

export function DutyRadar() {
  const [ax, ay] = pt(ALERT.angle, ALERT.r)
  const [lx, ly] = pt(BEAM_TO, 96)
  return (
    <div className="c1-radarBg" aria-hidden="true">
      <svg className="c1-radar" viewBox="-100 -100 200 200" focusable="false">
        <defs>
          <radialGradient id="c1-radar-fade" cx="0" cy="0" r="96" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.85" />
          </radialGradient>
          <mask id="c1-radar-beamMask">
            <circle r="96" fill="url(#c1-radar-fade)" />
          </mask>
          <linearGradient id="c1-radar-sweep" gradientUnits="userSpaceOnUse" x1={f(g1x)} y1={f(g1y)} x2={f(g2x)} y2={f(g2y)}>
            <stop offset="0" stopColor="#4fb7c9" stopOpacity="0" />
            <stop offset="0.65" stopColor="#4fb7c9" stopOpacity="0.12" />
            <stop offset="0.9" stopColor="#c7a33e" stopOpacity="0.2" />
            <stop offset="1" stopColor="#c7a33e" stopOpacity="0.28" />
          </linearGradient>
          <radialGradient id="c1-radar-halo">
            <stop offset="0" stopColor="#c7a33e" stopOpacity="0.5" />
            <stop offset="1" stopColor="#c7a33e" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* האלומה */}
        <g className="c1-radar__beam" mask="url(#c1-radar-beamMask)">
          <path d={BEAM} fill="url(#c1-radar-sweep)" />
        </g>
        <path className="c1-radar__edge" d={`M0 0 L${f(lx)} ${f(ly)}`} />

        {/* הטבעות וסימוני ההיקף */}
        {RINGS.map((r) => (
          <circle key={r} r={r} className={`c1-radar__ring${r === 96 ? ' c1-radar__ring--outer' : ''}`} />
        ))}
        <path className="c1-radar__ticks" d={TICKS} />

        {/* נקודת ההתרעה — אחת בלבד */}
        <circle cx={f(ax)} cy={f(ay)} r="5.5" fill="url(#c1-radar-halo)" />
        <circle cx={f(ax)} cy={f(ay)} r="1.5" className="c1-radar__alert" />
      </svg>

      {/* קשתות חלשות בפינה הימנית התחתונה */}
      <svg className="c1-radar c1-radar--corner" viewBox="-100 -100 200 200" focusable="false">
        {[40, 65, 90].map((r) => (
          <circle key={r} r={r} className="c1-radar__ring" />
        ))}
      </svg>
    </div>
  )
}
