/* ההמחשות של פרק 1. הגרפיקה עצמה (SVG) היא קישוט בלבד (aria-hidden) ואין
   בה טקסט; כל כיתוב הוא טקסט HTML חי מ-data/chapter-1.js, ממוקם מעל
   התרשים באחוזים — ולכן נשאר חד, נבחר ונקרא בכל גודל מסך. */

/* ---------- תרשים הפער: המציאות מול הערכת המציאות ----------
   שני קווים שמתחילים יחד בתחתית התרשים ועולים עם הזמן. קו רציף — המציאות;
   קו מקווקו — הערכת המציאות. בתחילה הם צמודים; בשליש התחתון נפתח ביניהם
   פער נקודתי שנסגר (הפתעה מצבית — "תחתית האיור מתארת הפתעה מצבית"),
   ובהמשך ההערכה מתרחקת מן המציאות התרחקות עמוקה ומתמשכת (הפתעה בסיסית). */
const W = 420
const H = 470
const TOP = 70
const BASE = 440
const BLIP = 0.3
const WIDE = 0.94

const yOf = (u) => BASE - u * (BASE - TOP)
const smooth = (t) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}
const xReality = (u) => 210 + 108 * u ** 1.6
const gapAt = (u) => 3 + 22 * Math.exp(-(((u - BLIP) / 0.05) ** 2)) + 219 * smooth((u - 0.44) / 0.56) ** 1.15
const xAssess = (u) => xReality(u) - gapAt(u)

const STEPS = 80
const us = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS)
const pt = (x, y) => `${x.toFixed(1)},${y.toFixed(1)}`
const REALITY_PATH = `M${us.map((u) => pt(xReality(u), yOf(u))).join(' L')}`
const ASSESS_PATH = `M${us.map((u) => pt(xAssess(u), yOf(u))).join(' L')}`
const GAP_AREA = `M${us.map((u) => pt(xReality(u), yOf(u))).join(' L')} L${[...us].reverse().map((u) => pt(xAssess(u), yOf(u))).join(' L')} Z`

const pos = (x, y) => ({ left: `${((x / W) * 100).toFixed(2)}%`, top: `${((y / H) * 100).toFixed(2)}%` })

/* סוגר שמסמן פער: קו אופקי בין שני הקווים, עם שתי שנתות בקצותיו */
function Span({ u, className }) {
  const y = yOf(u)
  const a = xAssess(u)
  const r = xReality(u)
  return (
    <g className={className}>
      <line x1={a} y1={y} x2={r} y2={y} />
      <line x1={a} y1={y - 6} x2={a} y2={y + 6} />
      <line x1={r} y1={y - 6} x2={r} y2={y + 6} />
    </g>
  )
}

/**
 * labels — הכיתובים שבשקף, כל אחד במקומו בתרשים:
 *   basic · situational · trends ("שתי מגמות") · reality · assessment · failure
 * stages + active — רצועות השלבים של מודל לניר (מלמטה למעלה) והשלב המודגש.
 * title — כותרת הכיתובים שבשקף ("הכיתובים באיור" / "הכיתובים בתרשים").
 */
export function GapFigure({ labels = {}, stages, active, title, titleId, describedBy }) {
  const bandH = stages ? (BASE - TOP) / stages.length : 0
  const blipY = yOf(BLIP)
  const forkU = 0.47
  const lowU = 0.14
  const sideU = 0.66

  return (
    <figure className={`c1-gap${stages ? ' c1-gap--staged' : ''}`} aria-labelledby={title ? titleId : undefined} aria-describedby={describedBy}>
      {title ? (
        <figcaption className="c1-gap__title" id={titleId}>
          {title}
        </figcaption>
      ) : null}
      <div className="c1-gap__plot">
        {/* רצועות השלבים (מלמטה למעלה): כל רצועה נמשכת גם מתחת לשם השלב
            שמימין לתרשים, כך ששם השלב והחלק שלו בתרשים הם שורה אחת. במסך
            צר אין מקום לשמות — הרצועה מסומנת במספר השלב, כמו בציר שמעל */}
        {stages ? (
          <ol className="c1-gap__stages" aria-hidden="true">
            {stages.map((name, i) => (
              <li
                key={name}
                className={`c1-gap__stage${i === active ? ' is-on' : ''}`}
                style={{ top: `${(((BASE - (i + 1) * bandH + 2) / H) * 100).toFixed(2)}%`, height: `${(((bandH - 4) / H) * 100).toFixed(2)}%` }}
              >
                <span className="c1-gap__stageName">{name}</span>
                <span className="c1-gap__stageNum">{i + 1}</span>
              </li>
            ))}
          </ol>
        ) : null}
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <path className="c1-gap__area" d={GAP_AREA} />
          <path className="c1-gap__line c1-gap__line--assess" d={ASSESS_PATH} />
          <path className="c1-gap__line c1-gap__line--reality" d={REALITY_PATH} />
          <Span u={BLIP} className="c1-gap__span" />
          <Span u={WIDE} className="c1-gap__span" />
          {/* קווי הובלה קצרים מן הכיתובים שלצד הקווים */}
          {labels.trends ? <line className="c1-gap__lead" x1={xReality(forkU) + 5} y1={yOf(forkU)} x2={xReality(forkU) + 16} y2={yOf(forkU)} /> : null}
          {labels.reality ? (
            <line
              className="c1-gap__lead"
              x1={xReality(stages ? sideU : lowU) + 5}
              y1={yOf(stages ? sideU : lowU)}
              x2={xReality(stages ? sideU : lowU) + 16}
              y2={yOf(stages ? sideU : lowU)}
            />
          ) : null}
          {labels.assessment ? <line className="c1-gap__lead" x1={xAssess(sideU) - 5} y1={yOf(sideU)} x2={xAssess(sideU) - 16} y2={yOf(sideU)} /> : null}
          <circle className="c1-gap__dot" cx="210" cy={BASE} r="5.5" />
          <circle className="c1-gap__dot" cx={xReality(1)} cy={TOP} r="4.5" />
          <circle className="c1-gap__dot c1-gap__dot--assess" cx={xAssess(1)} cy={TOP} r="4.5" />
        </svg>

        <ul className="c1-gap__labels">
          {labels.failure ? (
            <li className="c1-gap__label c1-gap__label--failure" style={pos(207, 32)}>
              {labels.failure}
            </li>
          ) : null}
          {labels.basic ? (
            <li className="c1-gap__label c1-gap__label--gap" style={pos((xAssess(0.84) + xReality(0.84)) / 2, yOf(0.84))}>
              {labels.basic}
            </li>
          ) : null}
          {labels.situational ? (
            <li className="c1-gap__label c1-gap__label--gap c1-gap__label--left" style={pos(xAssess(BLIP) - 14, blipY)}>
              {labels.situational}
            </li>
          ) : null}
          {labels.trends ? (
            <li className="c1-gap__label c1-gap__label--right" style={pos(xReality(forkU) + 20, yOf(forkU))}>
              {labels.trends}
            </li>
          ) : null}
          {labels.assessment ? (
            <li className="c1-gap__label c1-gap__label--assess c1-gap__label--left" style={pos(xAssess(sideU) - 20, yOf(sideU))}>
              {labels.assessment}
            </li>
          ) : null}
          {labels.reality ? (
            <li className="c1-gap__label c1-gap__label--right" style={pos(xReality(stages ? sideU : lowU) + 20, yOf(stages ? sideU : lowU))}>
              {labels.reality}
            </li>
          ) : null}
        </ul>
      </div>
    </figure>
  )
}

/* ---------- סמלי שתי ההפתעות (בכפתורי העדשות) ----------
   אותו תרשים בזעיר אנפין: התרחקות מתמשכת (בסיסית) או פער נקודתי (מצבית). */
export function LensGlyph({ kind }) {
  return (
    <svg className="c1-lens__glyph" viewBox="0 0 72 48" aria-hidden="true" focusable="false">
      {kind === 'basic' ? (
        <>
          <path className="c1-lens__glyphReal" d="M40 44 C41 30 46 16 57 5" />
          <path className="c1-lens__glyphAssess" d="M40 44 C39 30 30 16 13 5" />
        </>
      ) : (
        <>
          <path className="c1-lens__glyphReal" d="M45 45 C46 31 48 17 52 4" />
          <path className="c1-lens__glyphAssess" d="M39 45 L39.6 36 C40 31 27 31 27 25 C27 19 41.5 20 42.5 15 L45.5 4" />
        </>
      )}
    </svg>
  )
}

/* ---------- לוחות מקרי הבוחן ----------
   לכל אירוע לוח וקטורי מאופק בשפת תמונות הלומדה: רקע נייבי, קווי גובה
   דקים, מוטיב קווי אחד וסימן זהב יחיד. בלי טקסט, בלי תצלומים, בלי
   תיאור גרפי של האירוע עצמו. */
const PLATE = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }

function Contours() {
  return (
    <g className="c1-plate__contours" {...PLATE}>
      <path d="M-6 26c22-10 38 6 58-2s30-18 52-12 40 2 62-8" />
      <path d="M-6 44c26-12 40 8 64-2s34-16 56-10 30 6 52-4" />
      <path d="M-6 88c24-8 44 10 66 2s30-14 54-8 34 4 52-6" />
      <path d="M-6 104c30-10 48 6 70 0s36-12 58-6 26 2 44-4" />
    </g>
  )
}

const MOTIFS = [
  /* כוננות רותם (1960): תעלה, וכוחות שחוצים אותה מזרחה אל המדבר */
  <g key="rotem" {...PLATE}>
    <path className="c1-plate__line" d="M52 14c-3 14 4 26 0 40s5 28 1 42" />
    <path className="c1-plate__line" d="M60 14c-3 14 4 26 0 40s5 28 1 42" />
    <path className="c1-plate__faint" d="M74 78c12-7 22 5 34-1s20-8 34-3" />
    <path className="c1-plate__faint" d="M82 92c10-5 18 4 28 0s16-6 28-2" />
    <rect className="c1-plate__line" x="20" y="36" width="16" height="9" />
    <rect className="c1-plate__line" x="22" y="58" width="16" height="9" />
    <rect className="c1-plate__gold" x="86" y="45" width="18" height="10" />
    <path className="c1-plate__line" d="M40 50h38m-7-5 7 5-7 5" />
  </g>,
  /* התפרקות ברית המועצות (1989–1991): גוש אחד שמתפרק לחלקים */
  <g key="ussr" {...PLATE}>
    <rect className="c1-plate__line" x="88" y="30" width="22" height="16" />
    <rect className="c1-plate__line" x="88" y="50" width="22" height="16" />
    <rect className="c1-plate__line" x="88" y="70" width="22" height="16" />
    <rect className="c1-plate__line" x="114" y="30" width="22" height="16" />
    <rect className="c1-plate__line" x="114" y="50" width="22" height="16" />
    <rect className="c1-plate__line" x="114" y="70" width="22" height="16" />
    <rect className="c1-plate__line" x="58" y="26" width="22" height="16" transform="rotate(-4 69 34)" />
    <rect className="c1-plate__gold" x="56" y="50" width="22" height="16" />
    <rect className="c1-plate__line" x="60" y="74" width="22" height="16" transform="rotate(5 71 82)" />
    <rect className="c1-plate__faint" x="24" y="20" width="22" height="16" transform="rotate(-9 35 28)" />
    <rect className="c1-plate__faint" x="20" y="50" width="22" height="16" transform="rotate(6 31 58)" />
    <rect className="c1-plate__faint" x="26" y="80" width="22" height="16" transform="rotate(12 37 88)" />
  </g>,
  /* 11 בספטמבר (2001): קו רקיע ושני מגדלים, וסימן יחיד בשמיים */
  <g key="sept11" {...PLATE}>
    <path className="c1-plate__faint" d="M14 92h132" />
    <path className="c1-plate__faint" d="M20 92V70h12v22m6 0V60h10v32m54 0V66h12v26m6 0V74h10v18" />
    <rect className="c1-plate__line" x="62" y="24" width="14" height="68" />
    <rect className="c1-plate__line" x="84" y="24" width="14" height="68" />
    <path className="c1-plate__faint" d="M66 34h6m-6 10h6m-6 10h6m-6 10h6m-6 10h6m16-40h6m-6 10h6m-6 10h6m-6 10h6m-6 10h6" />
    <circle className="c1-plate__goldDot" cx="128" cy="30" r="3.5" />
    <circle className="c1-plate__faint" cx="128" cy="30" r="9" />
  </g>,
  /* לוב על סף יכולת גרעינית (2003): סמל האטום מעל קו דיונות */
  <g key="libya" {...PLATE}>
    <ellipse className="c1-plate__line" cx="80" cy="48" rx="34" ry="13" />
    <ellipse className="c1-plate__line" cx="80" cy="48" rx="34" ry="13" transform="rotate(60 80 48)" />
    <ellipse className="c1-plate__line" cx="80" cy="48" rx="34" ry="13" transform="rotate(120 80 48)" />
    <circle className="c1-plate__goldDot" cx="80" cy="48" r="5" />
    <path className="c1-plate__faint" d="M10 98c18-9 30 3 46-2s26-10 44-5 28 4 50-4" />
  </g>,
  /* הבחירות לרשות הפלסטינית (2006): קלפי ופתק */
  <g key="vote" {...PLATE}>
    <path className="c1-plate__line" d="M44 54h72v38H44z" />
    <path className="c1-plate__line" d="M38 54h84" />
    <path className="c1-plate__line" d="M66 54h28" strokeWidth="3.4" />
    <path className="c1-plate__gold" d="M70 20h20v26H70z" transform="rotate(8 80 33)" />
    <path className="c1-plate__faint" d="M56 70h48M56 80h30" />
  </g>,
]

export function CasePlate({ index }) {
  return (
    <svg className="c1-plate" viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect className="c1-plate__bg" width="160" height="110" />
      <Contours />
      {MOTIFS[index % MOTIFS.length]}
    </svg>
  )
}

/* ---------- מצפן "התרעה והפתעה" ----------
   איור קישוטי (aria-hidden) לצד שתי העדשות: טבעת עם עינית, ורד רוחות,
   עיגול מקווקו בטורקיז, סוגרי כוונת בפינות ומחוג זהב/נייבי. המחוג פונה
   לכיוון אחר לכל אחת משתי ההפתעות (turn = האינדקס של העדשה שנבחרה). */
const CX = 130
const CY = 165
const at = (deg, r) => [CX + r * Math.sin((deg * Math.PI) / 180), CY - r * Math.cos((deg * Math.PI) / 180)]
const kite = (deg, len, half) => [at(deg - 90, half), at(deg, len), at(deg + 90, half), [CX, CY]].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const ROSE = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => ({ deg, long: deg % 90 === 0 }))
const BRACKET = 112
const NEEDLE_TURN = [0, -78]

export function SurpriseCompass({ turn = 0 }) {
  const b = BRACKET
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]
  return (
    <svg className="c1-compass" viewBox="0 0 260 300" aria-hidden="true" focusable="false">
      {/* סוגרי כוונת בפינות */}
      {corners.map(([sx, sy]) => {
        const x = CX + sx * b
        const y = CY + sy * b
        return <path key={`${sx}${sy}`} className="c1-compass__aim" d={`M${x} ${y - sy * 16} L${x} ${y} L${x - sx * 16} ${y}`} />
      })}
      {/* צלבי כוונה משני הצדדים ומתחת */}
      {[
        [10, CY],
        [250, CY],
        [CX, 292],
      ].map(([x, y]) => (
        <path key={`${x}-${y}`} className="c1-compass__cross" d={`M${x - 8} ${y} H${x + 8} M${x} ${y - 8} V${y + 8}`} />
      ))}
      {/* עינית וצוואר */}
      <circle className="c1-compass__ring" cx={CX} cy={44} r={13} />
      <circle className="c1-compass__thin" cx={CX} cy={44} r={8} />
      <rect className="c1-compass__ring" x={CX - 9} y={57} width={18} height={12} rx={2.5} />
      {/* גוף המצפן */}
      <circle className="c1-compass__face" cx={CX} cy={CY} r={96} />
      <circle className="c1-compass__thin" cx={CX} cy={CY} r={88} />
      {[0, 90, 180, 270].map((deg) => {
        const [x1, y1] = at(deg, 88)
        const [x2, y2] = at(deg, 79)
        return <line key={deg} className="c1-compass__tick" x1={x1} y1={y1} x2={x2} y2={y2} />
      })}
      <circle className="c1-compass__dash" cx={CX} cy={CY} r={62} />
      <circle className="c1-compass__inner" cx={CX} cy={CY} r={42} />
      {/* ורד הרוחות */}
      {ROSE.map(({ deg, long }) => (
        <polygon key={deg} className="c1-compass__rose" points={kite(deg, long ? 74 : 44, long ? 9 : 7)} />
      ))}
      {/* המחוג */}
      <g className="c1-compass__needle" style={{ transform: `rotate(${NEEDLE_TURN[turn] ?? 0}deg)` }}>
        <polygon className="c1-compass__north" points={kite(45, 80, 8)} />
        <polygon className="c1-compass__south" points={kite(225, 80, 8)} />
      </g>
      <circle className="c1-compass__hub" cx={CX} cy={CY} r={9} />
      <circle className="c1-compass__pin" cx={CX} cy={CY} r={3} />
    </svg>
  )
}
