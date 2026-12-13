/* ---------- המחשות הקו של פרק 2 ----------
   שלוש המחשות באותה שפה: קו כחול-כהה, נגיעת טורקיז אחת, נקודת זהב אחת,
   ורקע של קווי גובה עדינים. אין בהן טקסט — את התיאור נושא aria-label
   (data/ui.js). כל ההמחשות באותו viewBox ובאותם עוביי קו, כך שבכל מקום
   בפרק הן נראות כחלק מאותה מערכת.

   הצבעים מגיעים מ-CSS (‎.c2-art__*), לא מן הקובץ — כך הם תמיד מן הפלטה. */

const VB = '0 0 360 280'

/* קווי גובה עדינים ברקע — אותה "מפה" בכל ההמחשות */
function Topo() {
  return (
    <g className="c2-art__topo">
      <path d="M-10 228c46-22 82-8 122-24s70-58 118-50 84 44 140 30" />
      <path d="M-10 250c52-16 96-2 140-18s76-46 122-40 70 34 118 26" />
      <path d="M-10 40c40 18 86 6 128 20s60 42 104 40 78-34 148-22" />
      <path d="M-10 18c48 12 90-2 132 12s70 34 112 32 70-24 136-16" />
    </g>
  )
}

/* דמות בקו: ראש וכתפיים, ממורכזת על (x, y) */
function Person({ x, y }) {
  return (
    <g className="c2-art__line">
      <circle cx={x} cy={y - 11} r="10" />
      <path d={`M${x - 19} ${y + 22}a19 17 0 0 1 38 0`} />
    </g>
  )
}

/* ---- "התרעה כשפה משותפת": קמ״ן (מימין, עין) ומפקד (משמאל, כוכב) ----
   שני קווי שיח מחברים ביניהם — אחד לכל כיוון — ועל הקו העליון נקודת
   ההתרעה בזהב: השפה המשותפת היא מה שעובר על הקו. */
export function SharedLanguageArt({ label }) {
  return (
    <svg className="c2-art" viewBox={VB} role="img" aria-label={label} focusable="false">
      <Topo />
      {/* קווי השיח */}
      <path className="c2-art__link" d="M224 132Q180 96 136 132" />
      <path className="c2-art__link c2-art__link--back" d="M136 156Q180 192 224 156" />
      <path className="c2-art__teal" d="M142 128.5l-8.5 3.5 6 6.5" />
      <path className="c2-art__line c2-art__thin" d="M218 159.5l8.5-3.5-6-6.5" />
      {/* נקודת ההתרעה */}
      <circle className="c2-art__goldHalo" cx="180" cy="114" r="22" />
      <circle className="c2-art__goldRing" cx="180" cy="114" r="13" />
      <circle className="c2-art__gold" cx="180" cy="114" r="6" />
      {/* שני הצמתים */}
      <circle className="c2-art__node" cx="268" cy="144" r="42" />
      <circle className="c2-art__node" cx="92" cy="144" r="42" />
      <Person x={268} y={146} />
      <Person x={92} y={146} />
      {/* תג קמ״ן: עין */}
      <circle className="c2-art__badge c2-art__badge--teal" cx="298" cy="110" r="13" />
      <path className="c2-art__teal" d="M289 110q9-8 18 0q-9 8-18 0z" />
      <circle className="c2-art__tealDot" cx="298" cy="110" r="2.4" />
      {/* תג מפקד: כוכב */}
      <circle className="c2-art__badge c2-art__badge--navy" cx="62" cy="110" r="13" />
      <path className="c2-art__star" d="M62 102.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" />
      {/* שורות מידע מתחת לכל צומת */}
      <g className="c2-art__bars">
        <path d="M244 210h48M252 222h32" />
        <path d="M68 210h48M76 222h32" />
      </g>
    </svg>
  )
}

/* ---- "ארבעת המ״מים" כמצפן (שקף 38: "יהוו מצפן למחקר המודיעיני") ----
   ארבע זרועות, ובקצה כל אחת צומת — ארבעת הרכיבים; במרכז נקודת הזהב. */
export function CompassArt({ label }) {
  const ends = [
    [180, 52],
    [268, 140],
    [180, 228],
    [92, 140],
  ]
  return (
    <svg className="c2-art" viewBox={VB} role="img" aria-label={label} focusable="false">
      <Topo />
      <circle className="c2-art__ring" cx="180" cy="140" r="88" />
      <circle className="c2-art__line c2-art__thin" cx="180" cy="140" r="56" />
      <path className="c2-art__line c2-art__thin" d="M180 64V216M104 140H256" />
      <path className="c2-art__needle" d="M180 140l38-38-14 30z" />
      <path className="c2-art__needle c2-art__needle--back" d="M180 140l-38 38 14-30z" />
      {ends.map(([x, y], i) => (
        <circle key={i} className={`c2-art__end${i === 0 ? ' c2-art__end--lead' : ''}`} cx={x} cy={y} r="11" />
      ))}
      <circle className="c2-art__goldHalo" cx="180" cy="140" r="18" />
      <circle className="c2-art__gold" cx="180" cy="140" r="6" />
    </svg>
  )
}

/* מגן קטן בתוך צומת */
function Shield({ x, y }) {
  return <path className="c2-art__shield" d={`M${x} ${y - 8.5}l7.5 3v5.5c0 5-3.6 8.4-7.5 10-3.9-1.6-7.5-5-7.5-10v-5.5z`} />
}

/* ---- "האחריות על מדרג ההתרעה": שלושה דרגים מחוברים ----
   שלוש שכבות זהות — לכל דרג אחריות בגזרתו (מגן). משמאל קו רציף עם חצים
   כלפי מטה: כל דרג מחויב למה שמעלה הדרג שמעליו. מימין, בין המגנים, קווי
   שיח מקווקווים לשני הכיוונים — השיח הבין-דרגי. בראש — נקודת זהב. */
export function ResponsibilityArt({ label }) {
  const tiers = [62, 140, 218]
  return (
    <svg className="c2-art" viewBox={VB} role="img" aria-label={label} focusable="false">
      <Topo />
      {/* קו המחויבות כלפי מטה */}
      <path className="c2-art__line c2-art__spine" d="M46 62V218" />
      {tiers.map((y, i) => (
        <g key={y}>
          <path className="c2-art__line c2-art__thin" d={`M46 ${y}H70`} />
          <circle className={i ? 'c2-art__joint' : 'c2-art__joint c2-art__joint--top'} cx="46" cy={y} r="5" />
        </g>
      ))}
      <path className="c2-art__line" d="M40 118l6 9 6-9M40 196l6 9 6-9" />
      {/* שלושת הדרגים */}
      {tiers.map((y, i) => (
        <g key={y}>
          <rect className={`c2-art__tier${i === 0 ? ' c2-art__tier--top' : ''}`} x="70" y={y - 26} width="236" height="52" rx="12" />
          <g className="c2-art__bars">
            <path d={`M100 ${y - 6}h118M100 ${y + 7}h78`} />
          </g>
          <circle className={`c2-art__seal c2-art__seal--${i}`} cx="270" cy={y} r="17" />
          <Shield x={270} y={y} />
        </g>
      ))}
      {/* שיח בין הדרגים — מקווקו, לשני הכיוונים */}
      <path className="c2-art__link" d="M270 81V121M270 159V199" />
      <path className="c2-art__teal" d="M265 87l5-7 5 7M265 115l5 7 5-7M265 165l5-7 5 7M265 193l5 7 5-7" />
      {/* נקודת זהב בראש */}
      <circle className="c2-art__goldHalo" cx="318" cy="40" r="13" />
      <circle className="c2-art__gold" cx="318" cy="40" r="5" />
      <path className="c2-art__goldLine" d="M306 48l-20 8" />
    </svg>
  )
}

/* ---- "הסמכות של הרמות הכפופות": רמה ממונה ושתי רמות כפופות ----
   לכל רמה גזרה (מעגל). הרמה הכפופה הימנית מעלה את המדרג בגזרתה (חיצי
   זהב) — סמכות שנשמרת לה גם מעבר לרמה הממונה. בתחתית שעון: המדרג
   מתוקף לפי מידע עדכני ובהערכת המצב. */
export function AuthorityArt({ label }) {
  return (
    <svg className="c2-art" viewBox={VB} role="img" aria-label={label} focusable="false">
      <Topo />
      {/* הגזרות */}
      <circle className="c2-art__zone c2-art__zone--top" cx="180" cy="80" r="60" />
      <circle className="c2-art__zone" cx="96" cy="196" r="46" />
      <circle className="c2-art__zone c2-art__zone--raised" cx="264" cy="196" r="46" />
      {/* קווי הכפיפות */}
      <path className="c2-art__line c2-art__thin" d="M168 94 106 184M192 94l62 90" />
      {/* הרמה הממונה */}
      <circle className="c2-art__chief" cx="180" cy="80" r="16" />
      <circle className="c2-art__chiefRing" cx="180" cy="80" r="22" />
      {/* הרמות הכפופות */}
      <circle className="c2-art__sub" cx="96" cy="196" r="12" />
      <circle className="c2-art__sub c2-art__sub--raised" cx="264" cy="196" r="12" />
      {/* העלאת המדרג בגזרה הכפופה */}
      <path className="c2-art__goldLine c2-art__goldLine--bold" d="M254 172l10-9 10 9M254 160l10-9 10 9" />
      {/* שעון התיקוף */}
      <circle className="c2-art__node" cx="180" cy="236" r="17" />
      <path className="c2-art__line" d="M180 226v10l7 5" />
      <path className="c2-art__teal" d="M203 230a24 24 0 0 0-8-14" />
      <path className="c2-art__teal" d="M193 212l2.5 4.6 4.6-2.4" />
    </svg>
  )
}
