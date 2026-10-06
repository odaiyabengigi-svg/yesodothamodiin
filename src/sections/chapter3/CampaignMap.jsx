import Icon from '../../components/Icons/Icons'
import useHubGeometry from '../../hooks/useHubGeometry'

/* מפת עיצוב המערכה — מסך "תפקיד המודיעין האופרטיבי בעיצוב המערכה".

   "עיצוב המערכה" במעגל שבמרכז, וארבע היחידות סביבו כארבעה רבעים של
   אותה מפה: מימין למעלה ולמטה, משמאל למעלה ולמטה. ב-RTL הטור הראשון
   ברשת הוא הימני, ולכן סדר ה-DOM — סדר הקריאה — הוא סדר המשפטים
   בקובץ: d1 ו-d2 בשורה העליונה, d3 ו-d4 בתחתונה.

   כל יחידה נשענת על קו זהב דק, ובקצה הקו שפונה אל המרכז יושבת נקודת
   החיבור. בשורה העליונה הקו מתחת לטקסט ובתחתונה מעליו, כך שארבעת
   הקווים נפגשים סביב ציר אופקי אחד, והמעגל יושב עליו בדיוק באמצע.
   אין כרטיסים, רקעים או צללים — הטופוגרפיה של העמוד נראית דרך המפה.

   המסלולים נמדדים ולא מחושבים מראש (useHubGeometry): הם נמתחים משפת
   המעגל אל נקודת החיבור של כל יחידה, במקום שבו הרשת הניחה אותה בפועל.
   מאותה סיבה גם גובה המעגל נגזר מן המדידה — הוא ממוצע הגבהים של ארבע
   הנקודות, ולכן מרחקו מכולן שווה גם כשיחידה אחת ארוכה מחברתה.

   בפריסה הצרה המעגל עולה לראש המפה ויושב בזרימה הרגילה, ואז מיקומו
   הנמדד הוא הקובע: אותם מסלולים יורדים ממנו כעמוד שדרה ברווח שבין שתי
   העמודות, ומתפצלים אל הקו של כל יחידה. */

const PLACE = { d1: 'tr', d2: 'tl', d3: 'br', d4: 'bl' }

/* מסלול מקווקו מן המעגל אל נקודת חיבור: קשת אחת שנקודת הבקרה שלה
   בגובה הנקודה, ולכן היא יוצאת מן המעגל באלכסון ונכנסת אל קו היחידה
   במאוזן — כמו ציר תנועה על מפת מבצעים. נקודת היציאה היא על שפת
   המעגל, בכיוון נקודת הבקרה, והמסלול נעצר בשפת נקודת החיבור.

   בפריסה הצרה (spine) כל המסלולים יוצאים מאותה נקודה בתחתית המעגל
   ויורדים באותו קו אנכי, ורק בסופו כל אחד פונה בקשת קצרה אל היחידה
   שלו. כך הקטע המשותף הוא קו אחד ולא ארבעה קווים כמעט חופפים. */
function route(cx, cy, r, p, spine) {
  const side = Math.sign(p.x - cx) || 1
  const ex = p.x - side * p.r
  if (spine) {
    const sy = cy + r
    const b = Math.min(12, Math.abs(ex - cx))
    return { d: `M${cx} ${sy} V${p.y - b} Q${cx} ${p.y} ${cx + side * b} ${p.y} H${ex}`, sx: cx, sy }
  }
  const qx = cx + (p.x - cx) * 0.55
  const len = Math.hypot(qx - cx, p.y - cy) || 1
  const sx = cx + ((qx - cx) / len) * r
  const sy = cy + ((p.y - cy) / len) * r
  return { d: `M${sx} ${sy} Q${qx} ${p.y} ${ex} ${p.y}`, sx, sy }
}

export default function CampaignMap({ blocks, core }) {
  const { mapRef, hubRef, pointRefs, geo } = useHubGeometry(blocks)

  const inFlow = Boolean(geo?.hub.inFlow)
  const mean = geo?.points.length ? geo.points.reduce((sum, p) => sum + p.y, 0) / geo.points.length : null
  const cy = inFlow ? geo.hub.y : mean
  const cx = geo?.hub.x
  const r = geo?.hub.r

  return (
    <div className="cmap" ref={mapRef}>
      {/* טבעות המכ"ם, סימוני הכוונת והמסלולים — קישוט בלבד */}
      {geo && cy !== null ? (
        <svg
          className="cmap__wires"
          width={geo.w}
          height={geo.h}
          viewBox={`0 0 ${geo.w} ${geo.h}`}
          aria-hidden="true"
          focusable="false"
        >
          <circle className="cmap__ring" cx={cx} cy={cy} r={r * 1.3} />
          <circle className="cmap__ring cmap__ring--far" cx={cx} cy={cy} r={r * 1.62} />
          {[0, 90, 180, 270].map((deg) => {
            const a = (deg * Math.PI) / 180
            return (
              <line
                className="cmap__tick"
                key={deg}
                x1={cx + Math.cos(a) * (r - 5)}
                y1={cy + Math.sin(a) * (r - 5)}
                x2={cx + Math.cos(a) * (r + 7)}
                y2={cy + Math.sin(a) * (r + 7)}
              />
            )
          })}
          {geo.points.map((p, i) => {
            const { d, sx, sy } = route(cx, cy, r, p, inFlow)
            return (
              <g key={i}>
                <path className="cmap__route" d={d} />
                <circle className="cmap__hubJoint" cx={sx} cy={sy} r="2.6" />
              </g>
            )
          })}
        </svg>
      ) : null}

      <div className="cmap__hub" ref={hubRef} style={cy !== null && !inFlow ? { top: `${cy}px` } : undefined}>
        <p className="cmap__hubText">
          {core.map((line, i) => (
            <span key={line}>
              {line}
              {i < core.length - 1 ? ' ' : null}
            </span>
          ))}
        </p>
      </div>

      <ul className="cmap__items">
        {blocks.map((block, i) => (
          <li className={`cmap__item cmap__item--${PLACE[block.id] || 'tr'}`} key={block.id}>
            <span className="cmap__rule" aria-hidden="true">
              <span
                className="cmap__joint"
                ref={(el) => {
                  pointRefs.current[i] = el
                }}
              />
            </span>
            <div className="cmap__body">
              <h3 className="cmap__title">
                <span className="cmap__icon" aria-hidden="true">
                  <Icon name={block.icon} size={22} />
                </span>
                {block.label}
              </h3>
              {block.paragraphs.map((text) => (
                <p className="cmap__text" key={text}>
                  {text}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
