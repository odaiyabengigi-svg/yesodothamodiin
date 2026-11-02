import Icon from '../../../components/Icons/Icons'
import arenaImage from '../assets/simulator-arena.webp'
import { dissemination, loop, research, simUi } from '../data/simulator'
import { covered, questionById, revealedItems, sourceById } from './state'

/* שולחן הזירה: תמונת הזירה בתוך שולחן עגול, ומעליה הסימונים של השלב
   המוצג — בלי טקסט בתוך התמונה עצמה.

   שתי שכבות מעל התמונה, באותה מערכת קואורדינטות (אחוזים מן השולחן):
   SVG לצורות (מסגרות, אזורים, מסלולים, גלים), בתוך השולחן ונחתך בו;
   ו-HTML לנקודות, למספרים ולכיתובים, מחוץ לחיתוך — כדי שכיתוב ליד השפה
   לא ייחתך. שתי השכבות כפולות לטקסט שבלוח המשימה, ולכן aria-hidden;
   קורא מסך מקבל תיאור קצר של הזירה ב-figcaption. */

/* ה-viewBox ביחס השולחן (1.45:1): x באחוזים × 1.45, y באחוזים */
const X = (x) => +(x * 1.45).toFixed(2)
const at = ({ x, y }) => ({ left: `${x}%`, top: `${y}%` })

/** פינות מסגרת של פענוח תצלום */
function brackets({ x, y, w, h }) {
  const x0 = X(x - w / 2)
  const x1 = X(x + w / 2)
  const y0 = y - h / 2
  const y1 = y + h / 2
  const c = +(Math.min(x1 - x0, y1 - y0) * 0.3).toFixed(2)
  return `M${x0} ${y0 + c}V${y0}H${x0 + c}M${x1 - c} ${y0}H${x1}V${y0 + c}M${x1} ${y1 - c}V${y1}H${x1 - c}M${x0 + c} ${y1}H${x0}V${y1 - c}`
}

/** שכבת המידע של מקור אחד — הצורה לפי layer.kind */
function SourceShape({ layer }) {
  switch (layer.kind) {
    case 'frames':
      return (
        <g className="icy-sim-shape icy-sim-shape--frames">
          {layer.frames.map((f) => (
            <g key={`${f.x}-${f.y}`}>
              <rect className="icy-sim-shape__fill" x={X(f.x - f.w / 2)} y={f.y - f.h / 2} width={X(f.w)} height={f.h} />
              <path d={brackets(f)} />
            </g>
          ))}
        </g>
      )
    case 'area':
      return (
        <g className="icy-sim-shape icy-sim-shape--area">
          <ellipse className="icy-sim-shape__fill" cx={X(layer.at.x)} cy={layer.at.y} rx={X(layer.r)} ry={layer.r} />
          <ellipse className="icy-sim-shape__dash" cx={X(layer.at.x)} cy={layer.at.y} rx={X(layer.r)} ry={layer.r} />
        </g>
      )
    case 'route':
      return (
        <g className="icy-sim-shape icy-sim-shape--route">
          <polyline points={layer.points.map(([x, y]) => `${X(x)},${y}`).join(' ')} />
        </g>
      )
    case 'waves':
      return (
        <g className="icy-sim-shape icy-sim-shape--waves">
          {[3, 6, 9].map((r) => (
            <circle key={r} cx={X(layer.at.x)} cy={layer.at.y} r={r} />
          ))}
          <circle className="icy-sim-shape__core" cx={X(layer.at.x)} cy={layer.at.y} r="1" />
        </g>
      )
    case 'zone':
      return (
        <g className="icy-sim-shape icy-sim-shape--zone">
          <polygon className="icy-sim-shape__fill" points={layer.points.map(([x, y]) => `${X(x)},${y}`).join(' ')} />
          <polygon className="icy-sim-shape__dash" points={layer.points.map(([x, y]) => `${X(x)},${y}`).join(' ')} />
        </g>
      )
    default:
      return null
  }
}

/** נקודת עניין של שאלה מן הצי"ח: טבעת, מספר העדיפות וכיתוב. בשלב האיסוף —
    בלי כיתוב, ועם ✓ כשאחד המקורות שנבחרו עונה על השאלה */
function Pin({ question, rank, callout, isCovered }) {
  return (
    <span className={`icy-sim-pin${isCovered ? ' is-covered' : ''}`} style={at(question.poi)}>
      <span className="icy-sim-pin__ring" />
      <span className="icy-sim-pin__num">{rank}</span>
      {isCovered ? (
        <span className="icy-sim-pin__check">
          <Icon name="check" size={12} />
        </span>
      ) : null}
      {callout ? <span className="icy-sim-pin__callout">{question.text}</span> : null}
    </span>
  )
}

/** סמן ידיעה — הצורה לפי הסיווג: עובדה מלאה, הערכה מקווקוות, תחזית עם חץ */
function ItemMarker({ item, n, type }) {
  return (
    <span className={`icy-sim-marker is-${type ?? 'none'}`} style={at(item.at)}>
      {n}
    </span>
  )
}

/** מקרא הסמנים — לפי צורה, לא רק לפי צבע */
function MarkerLegend() {
  return (
    <ul className="icy-sim-legend" aria-hidden="true">
      {research.types.map((t) => (
        <li key={t.id}>
          <span className={`icy-sim-marker icy-sim-marker--key is-${t.id}`} />
          {t.label}
        </li>
      ))}
    </ul>
  )
}

export default function TerrainTable({ state, view }) {
  const sources = state.selectedSources.map(sourceById)
  const items = revealedItems(state.selectedSources)
  const cover = covered(state.selectedSources)
  const conclusion = research.conclusions.find((c) => c.id === state.selectedConclusion)
  const showSources = view === 'collection' || view === 'research'
  const showItems = view === 'research' || view === 'dissemination' || view === 'summary'
  const showProduct = (view === 'dissemination' || view === 'summary') && conclusion

  return (
    <figure className={`icy-sim-arena is-${view}`}>
      <div className="icy-sim-arena__stage">
        <div className="icy-sim-table">
          <img
            className="icy-sim-table__img"
            src={arenaImage}
            alt={simUi.arenaAlt}
            width="1672"
            height="941"
            loading="lazy"
            decoding="async"
          />
          <svg className="icy-sim-table__shapes" viewBox="0 0 145 100" aria-hidden="true" focusable="false">
            {showSources
              ? sources.map((s) => (
                  <g key={s.id} className={view === 'research' ? 'is-faded' : undefined}>
                    <SourceShape layer={s.layer} />
                  </g>
                ))
              : null}
            {view === 'summary' ? (
              <g className="icy-sim-shape icy-sim-shape--loop">
                <ellipse
                  className="icy-sim-loopRing icy-sim-loopRing--wide"
                  cx={X(loop.wide.x)}
                  cy={loop.wide.y}
                  rx={X(loop.wide.rx)}
                  ry={loop.wide.ry}
                />
                <ellipse
                  className="icy-sim-loopRing icy-sim-loopRing--local"
                  cx={X(loop.local.x)}
                  cy={loop.local.y}
                  rx={X(loop.local.rx)}
                  ry={loop.local.ry}
                />
              </g>
            ) : null}
          </svg>
        </div>

        <div className="icy-sim-marks" aria-hidden="true">
          {view === 'planning'
            ? state.questionPriority.map((id, i) => (
                <Pin key={id} question={questionById(id)} rank={i + 1} callout />
              ))
            : null}

          {view === 'collection'
            ? state.questionPriority.map((id, i) => (
                <Pin key={id} question={questionById(id)} rank={i + 1} isCovered={cover.has(id)} />
              ))
            : null}

          {view === 'collection'
            ? sources.map((s) => (
                <span key={s.id} className="icy-sim-label" style={at(s.layer.label)}>
                  <Icon name={s.icon} size={16} />
                  {s.title}
                </span>
              ))
            : null}

          {showItems
            ? items.map((it, i) => (
                <ItemMarker
                  key={it.id}
                  item={it}
                  n={i + 1}
                  type={view === 'research' ? state.classifiedItems[it.id] : it.correctType}
                />
              ))
            : null}

          {view === 'summary'
            ? [loop.wide, loop.local].map((ring) => (
                <span
                  key={ring.label}
                  className="icy-sim-label icy-sim-label--loop"
                  style={at({ x: ring.x, y: ring.y - ring.ry })}
                >
                  {ring.label}
                </span>
              ))
            : null}
        </div>
      </div>

      <figcaption className="icy-sim-arena__caption">
        {showItems ? <MarkerLegend /> : null}
        {showProduct ? (
          <p className="icy-sim-product">
            <strong>{dissemination.productCaption}</strong> {conclusion.text}
          </p>
        ) : null}
        <span className="sr-only">{simUi.arenaCaption[view]}</span>
      </figcaption>
    </figure>
  )
}
