/* ---------- מודל לניר — עדשת התצפית ----------
   שתי שכבות מפה בתוך עדשת תצפית עגולה: "הערכת המודיעין" (כחול כהה) ו"המציאות"
   (טורקיז). שני מסלולים יוצאים מאותה נקודה; ככל שמתקדמים בארבעת השלבים,
   שכבת המציאות והמסלול שלה מתרחקים משכבת ההערכה, שנשארת במקומה — ההערכה
   אינה מתעדכנת.

   - שלב 1: השכבות כמעט חופפות, המסלולים זה על גבי זה, יעד משותף בעיגול זהב.
   - שלב 2: המסלול הטורקיזי נפרד בהדרגה, והיעד שלו זז מעט.
   - שלב 3: הפער ברור; סימני מידע לאורך המסלול הטורקיזי, וקו זהב בין היעדים.
   - שלב 4: יעדים שונים לגמרי; סוגר זהב בין היעדים וטבעת התרעה סביב יעד
     המציאות.

   אותה עדשה לכל השלבים — רק המיקום של שכבת המציאות, המסלול והסימונים משתנה,
   במעבר רך (‎c1-lanir-lens.css). התוויות והמשפט שמתחת לעדשה הם HTML.
   גודל האיור קבוע, ולכן החלפת שלב אינה מזיזה דבר בעמוד. */

/* מלל האיור — תוויות השכבות והמשפט של כל שלב */
const LABELS = { assessment: 'הערכת המודיעין', reality: 'המציאות' }
const CAPTIONS = [
  'ההערכה והמציאות עדיין חופפות',
  'נוצר פער ראשוני בין ההערכה למציאות',
  'המידע החדש קיים, אך ההערכה עדיין אינה משתנה',
  'הפער נחשף ונדרשת הערכה מחודשת של המציאות',
]

const W = 640
const H = 500
const C = [372, 250] // מרכז העדשה
const R = 212 // רדיוס העדשה

/* שכבת המפה — מקבילית (שכבת המציאות היא אותה צורה, מוזזת) */
const QUAD = [
  [312, 116],
  [520, 116],
  [482, 336],
  [256, 336],
]
const START = [278, 318] // נקודת המוצא המשותפת
const TARGET_A = [472, 142] // היעד של הערכת המודיעין
const ROUTE_A = 'M278 318 C304 278 342 256 364 228 C392 193 434 174 472 142'

/* לכל שלב: הזזת שכבת המציאות, היעד שלה והמסלול אליו (אותו מבנה פקודות
   בכל המסלולים, כדי שהמעבר ביניהם יהיה רציף) */
const STAGES = [
  { shift: [12, 18], target: TARGET_A, route: ROUTE_A },
  { shift: [26, 34], target: [508, 176], route: 'M278 318 C305 280 346 262 372 236 C404 206 470 196 508 176' },
  { shift: [40, 50], target: [536, 226], route: 'M278 318 C307 284 354 272 388 254 C430 232 494 236 536 226' },
  { shift: [54, 66], target: [548, 284], route: 'M278 318 C310 290 362 290 400 284 C446 278 504 296 548 284' },
]

const f = (n) => Math.round(n * 10) / 10
const pts = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')

/* קווי גובה: לולאות גליות סביב "גבעה", בלי אקראיות */
function blob(cx, cy, r, amp, phase) {
  const n = 40
  let d = ''
  for (let i = 0; i <= n; i += 1) {
    const a = (i / n) * Math.PI * 2
    const rr = r + amp * Math.sin(a * 3 + phase) + amp * 0.6 * Math.sin(a * 5 - phase * 1.7)
    d += `${i ? 'L' : 'M'}${f(cx + rr * Math.cos(a) * 1.25)} ${f(cy + rr * Math.sin(a) * 0.82)}`
  }
  return `${d}Z`
}

const hill = (cx, cy, from, to, step, amp, phase) => {
  const out = []
  for (let r = from; r <= to; r += step) out.push(blob(cx, cy, r, amp + r * 0.04, phase + r * 0.013))
  return out.join(' ')
}

const MAP_CONTOURS = [hill(300, 372, 24, 132, 18, 3, 0.4), hill(468, 168, 16, 104, 17, 2.6, 1.9), hill(200, 150, 30, 90, 20, 3, 3.1)].join(' ')
const LAYER_CONTOURS = [hill(330, 300, 14, 120, 13, 2.4, 2.2), hill(470, 168, 12, 80, 12, 2, 0.8)].join(' ')
const BG_CONTOURS = [hill(372, 250, 236, 330, 26, 6, 1.2), hill(80, 440, 40, 140, 24, 4, 2.5), hill(600, 60, 30, 120, 24, 4, 0.2)].join(' ')

/* מחט כיוון: משולש צר מנקודת המוצא אל היעד */
function needle([tx, ty], len = 58, half = 4.2) {
  const [sx, sy] = START
  const dx = tx - sx
  const dy = ty - sy
  const l = Math.hypot(dx, dy)
  const ux = dx / l
  const uy = dy / l
  return `M${f(sx - uy * half)} ${f(sy + ux * half)} L${f(sx + ux * len)} ${f(sy + uy * len)} L${f(sx + uy * half)} ${f(sy - ux * half)} Z`
}

/* הקו המוביל מן התווית אל השפה השמאלית של שכבה (מוזזת ב-shift) */
const edgeX = (y, [ox, oy]) => QUAD[0][0] - (QUAD[0][0] - QUAD[3][0]) * ((y - oy - QUAD[0][1]) / (QUAD[3][1] - QUAD[0][1])) + ox
/* השכבות והמסלולים מוזזים מעט שמאלה-מטה ומוגדלים פי 1.1 סביב מרכז העדשה,
   כדי שימלאו אותה; T ממיר נקודה לאותה מערכת (לקצות הקווים המובילים) */
const SCALE = 1.1
const NUDGE = [-14, 14]
const CONTENT_T = `translate(${C[0]} ${C[1]}) scale(${SCALE}) translate(${-C[0] + NUDGE[0]} ${-C[1] + NUDGE[1]})`
const T = ([x, y]) => [f(C[0] + (x + NUDGE[0] - C[0]) * SCALE), f(C[1] + (y + NUDGE[1] - C[1]) * SCALE)]
const LEAD_A_Y = 226
const LEAD_R_Y = 314
const LABEL_X = 148 // הקצה הימני של התוויות — משמאל למסגרת העדשה
const leadA = T([edgeX(212, [0, 0]) + 2, 212])
const leadR = (shift) => T([edgeX(292, shift) + 2, 292])
const leader = (y, [ex, ey]) => `M26 ${y} L${LABEL_X} ${y} L${ex} ${ey}`

/* נקודה על עקומת בזייה — לסימני המידע לאורך המסלול */
function onCurve(route, seg, t) {
  const n = route.match(/-?\d+(\.\d+)?/g).map(Number)
  const p0 = seg === 0 ? [n[0], n[1]] : [n[6], n[7]]
  const k = seg === 0 ? 2 : 8
  const [p1, p2, p3] = [
    [n[k], n[k + 1]],
    [n[k + 2], n[k + 3]],
    [n[k + 4], n[k + 5]],
  ]
  const u = 1 - t
  return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i])
}

/* הסוגר בין שני היעדים — מוסט החוצה (ימינה-מעלה) מן הקו שביניהם */
function bracket([ax, ay], [bx, by], off = 20, tick = 9) {
  const l = Math.hypot(bx - ax, by - ay)
  const nx = (by - ay) / l
  const ny = -(bx - ax) / l
  const a = [ax + nx * off, ay + ny * off]
  const b = [bx + nx * off, by + ny * off]
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return `M${f(a[0] - nx * tick)} ${f(a[1] - ny * tick)} L${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])} L${f(b[0] - nx * tick)} ${f(b[1] - ny * tick)} M${f(m[0])} ${f(m[1])} L${f(m[0] + nx * 7)} ${f(m[1] + ny * 7)}`
}

const PIN = 'M0 0 C-3 -6 -10 -11 -10 -18 A10 10 0 1 1 10 -18 C10 -11 3 -6 0 0 Z'

function Pin({ at, className, style }) {
  return (
    <g className={className} style={{ transform: `translate(${at[0]}px, ${at[1]}px)`, ...style }}>
      <path d={PIN} />
      <circle cx="0" cy="-18" r="3.8" className="c1-scope__pinEye" />
    </g>
  )
}

export function LanirLens({ stage, title, titleId }) {
  const s = STAGES[stage] ?? STAGES[0]
  const [ox, oy] = s.shift
  const info = stage === 2 ? [onCurve(s.route, 1, 0.22), onCurve(s.route, 1, 0.55), onCurve(s.route, 0, 0.8)] : []
  const lead = leadR(s.shift)

  return (
    <figure className={`c1-scope is-stage-${stage + 1}`} aria-labelledby={title ? titleId : undefined}>
      {title ? (
        <figcaption className="c1-scope__title" id={titleId}>
          {title}
        </figcaption>
      ) : null}

      <div className="c1-scope__plot">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="c1-scope-clip">
              <circle cx={C[0]} cy={C[1]} r={R - 5} />
            </clipPath>
            <clipPath id="c1-scope-quad">
              <polygon points={pts(QUAD)} />
            </clipPath>
            <radialGradient id="c1-scope-glass" cx="45%" cy="40%" r="62%">
              <stop offset="0" stopColor="#fbf7ee" />
              <stop offset="0.75" stopColor="#f3ead8" />
              <stop offset="1" stopColor="#e9dcc0" />
            </radialGradient>
            <radialGradient id="c1-scope-bgfade" cx="50%" cy="50%" r="55%">
              <stop offset="0.45" stopColor="#fff" stopOpacity="1" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id="c1-scope-bgmask">
              <rect width={W} height={H} fill="url(#c1-scope-bgfade)" />
            </mask>
            <linearGradient id="c1-scope-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e2c77a" />
              <stop offset="0.5" stopColor="#c7a33e" />
              <stop offset="1" stopColor="#9d7c27" />
            </linearGradient>
          </defs>

          {/* קווי גובה עדינים על השולחן, מסביב לעדשה */}
          <path className="c1-scope__bgLines" d={BG_CONTOURS} mask="url(#c1-scope-bgmask)" />

          {/* העדשה: זכוכית בהירה, מפה טקטית עם קווי גובה */}
          <circle cx={C[0]} cy={C[1]} r={R} fill="url(#c1-scope-glass)" />
          <g clipPath="url(#c1-scope-clip)">
            <path className="c1-scope__mapLines" d={MAP_CONTOURS} />
            <path className="c1-scope__river" d="M150 214 C196 230 214 196 252 204 C290 212 298 250 336 248" />

            {/* השכבות והמסלולים — מוגדלים מעט וממורכזים בעדשה (CONTENT_T) */}
            <g transform={CONTENT_T}>
            {/* שכבת המציאות — זזה בין השלבים */}
            <g className="c1-scope__reality" style={{ transform: `translate(${ox}px, ${oy}px)` }}>
              <polygon className="c1-scope__sheet c1-scope__sheet--reality" points={pts(QUAD)} />
              <path className="c1-scope__sheetLines c1-scope__sheetLines--reality" d={LAYER_CONTOURS} clipPath="url(#c1-scope-quad)" />
            </g>

            {/* שכבת הערכת המודיעין — קבועה */}
            <polygon className="c1-scope__sheet c1-scope__sheet--assess" points={pts(QUAD)} />
            <path className="c1-scope__sheetLines c1-scope__sheetLines--assess" d={LAYER_CONTOURS} clipPath="url(#c1-scope-quad)" />

            {/* הפער בין היעדים: שלב 3 — קו זהב; שלב 4 — סוגר זהב */}
            <path className="c1-scope__gapLine" d={`M${TARGET_A[0]} ${TARGET_A[1]} L${STAGES[2].target[0]} ${STAGES[2].target[1]}`} style={{ opacity: stage === 2 ? 1 : 0 }} />
            <path className="c1-scope__bracket" d={bracket(TARGET_A, STAGES[3].target)} style={{ opacity: stage === 3 ? 1 : 0 }} />

            {/* המסלולים: הטורקיזי מתחת, הכחול המקווקו מעליו */}
            <path className="c1-scope__route c1-scope__route--reality" d={s.route} style={{ d: `path("${s.route}")` }} />
            <path className="c1-scope__route c1-scope__route--assess" d={ROUTE_A} />

            {/* סימני מידע לאורך המסלול הטורקיזי (שלב 3) */}
            <g className="c1-scope__info" style={{ opacity: stage === 2 ? 1 : 0 }}>
              {info.map(([x, y], i) => (
                <rect key={i} x={f(x) - 4} y={f(y) - 4} width="8" height="8" transform={`rotate(45 ${f(x)} ${f(y)})`} />
              ))}
            </g>

            {/* היעדים */}
            <g className="c1-scope__shared" style={{ opacity: stage === 0 ? 1 : 0 }}>
              <circle cx={TARGET_A[0]} cy={TARGET_A[1]} r="12" className="c1-scope__sharedRing" />
              <circle cx={TARGET_A[0]} cy={TARGET_A[1]} r="5.5" className="c1-scope__sharedDot" />
            </g>
            <g className="c1-scope__alert" style={{ opacity: stage === 3 ? 1 : 0 }}>
              <circle cx={STAGES[3].target[0]} cy={STAGES[3].target[1]} r="16" />
              <circle cx={STAGES[3].target[0]} cy={STAGES[3].target[1]} r="25" className="c1-scope__alertOuter" />
            </g>
            <Pin at={s.target} className="c1-scope__pin c1-scope__pin--reality" style={{ opacity: stage === 0 ? 0 : 1 }} />
            <Pin at={TARGET_A} className="c1-scope__pin c1-scope__pin--assess" />

            {/* מחטי הכיוון בנקודת המוצא — כל אחת אל היעד של השכבה שלה */}
            <path className="c1-scope__needle c1-scope__needle--reality" d={needle(s.target)} style={{ d: `path("${needle(s.target)}")` }} />
            <path className="c1-scope__needle c1-scope__needle--assess" d={needle(TARGET_A)} />
            <circle cx={START[0]} cy={START[1]} r="8" className="c1-scope__hub" />
            </g>
          </g>

          {/* מסגרת העדשה וסימוני הכוונת */}
          <circle cx={C[0]} cy={C[1]} r={R} className="c1-scope__rim" />
          <circle cx={C[0]} cy={C[1]} r={R - 11} className="c1-scope__rimInner" />
          <path className="c1-scope__ticks" d={`M${C[0]} ${C[1] - R - 16} V${C[1] - R + 16} M${C[0]} ${C[1] + R - 16} V${C[1] + R + 16} M${C[0] - R - 16} ${C[1]} H${C[0] - R + 16} M${C[0] + R - 16} ${C[1]} H${C[0] + R + 16}`} />

          {/* הקווים מן התוויות אל השכבות */}
          <path className="c1-scope__lead c1-scope__lead--assess" d={leader(LEAD_A_Y, leadA)} />
          <circle className="c1-scope__leadDot c1-scope__leadDot--assess" cx={leadA[0]} cy={leadA[1]} r="3.2" />
          <path className="c1-scope__lead c1-scope__lead--reality" d={leader(LEAD_R_Y, lead)} style={{ d: `path("${leader(LEAD_R_Y, lead)}")` }} />
          <circle className="c1-scope__leadDot c1-scope__leadDot--reality c1-scope__move" cx="0" cy="0" r="3.2" style={{ transform: `translate(${lead[0]}px, ${lead[1]}px)` }} />

          {/* מצפן קטן לצד העדשה */}
          <g className="c1-scope__compass" transform="translate(588 436)">
            <circle r="7" cy="-42" className="c1-scope__compassLoop" />
            <circle r="36" fill="url(#c1-scope-gold)" />
            <circle r="30" className="c1-scope__compassFace" />
            <circle r="26" className="c1-scope__compassTicks" />
            <path className="c1-scope__compassStar" d="M0 -24 L4 -4 L24 0 L4 4 L0 24 L-4 4 L-24 0 L-4 -4 Z" />
            <path className="c1-scope__compassNorth" d="M0 -24 L4 -4 L0 0 L-4 -4 Z" />
            <circle r="3" fill="url(#c1-scope-gold)" />
          </g>
        </svg>

        <span className="c1-scope__label c1-scope__label--assess" style={{ top: `${((LEAD_A_Y - 14) / H) * 100}%` }}>
          {LABELS.assessment}
        </span>
        <span className="c1-scope__label c1-scope__label--reality" style={{ top: `${((LEAD_R_Y - 14) / H) * 100}%` }}>
          {LABELS.reality}
        </span>
      </div>

      {/* המשפט של כל שלב — כולם באותו תא, רק של השלב הנבחר נראה */}
      <div className="c1-scope__captions" aria-live="polite">
        {CAPTIONS.map((text, i) => (
          <p key={text} className={`c1-scope__caption${i === stage ? ' is-on' : ''}`} aria-hidden={i === stage ? undefined : 'true'}>
            {text}
          </p>
        ))}
      </div>
    </figure>
  )
}
