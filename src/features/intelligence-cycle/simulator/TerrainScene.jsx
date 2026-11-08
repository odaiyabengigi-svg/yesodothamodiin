import { useId } from 'react'
import Icon from '../../../components/Icons/Icons'
/* לוח המפה על רקע שקוף — מתאים גם לרקע הבהיר שבפרק וגם למסך המלא הכהה */
import terrain from '../assets/terrain-board.webp'
import { arena, pois, research, route, simUi, zones } from '../data/simulator'
import { chosenSources, currentItem, isStageDone, itemById, questionById, sourceById, sourceForItem } from './state'

/* זירת המודיעין: רינדור לוח המפה, ומעליו שכבות שמצייר הקוד —
   אזורי מידע ושכבות מצב ב-SVG (באותה מערכת צירים של התמונה, 2150×1510),
   והסמנים הממוספרים ב-HTML. הזירה חזותית בלבד: כל מה שהיא מראה כתוב גם
   בלוח המשימה.

   שלב המחקר ("בניית תמונת המצב"): המוקד שנבחר לידיעה מקבל מסגרת טורקיז
   עדינה, וכל ידיעה שהושלמה מוסיפה שכבה שנשארת — מוקד שנבדק, אזור שנדלק,
   קשר בין מוקדים או אזור הדורש בירור — עם סמל קטן של מקור המידע. */

const W = 2150
const H = 1510
const px = ([x, y]) => [(x / 100) * W, (y / 100) * H]
const pt = (p) => px(p).map((v) => v.toFixed(0)).join(',')
const POI_IDS = Object.keys(pois).map(Number)
const RESEARCH_VIEWS = ['research', 'dissemination', 'summary']

/** מה הזירה מציגה בכל שלב — נגזר מן המצב */
function picture(state, view) {
  const q = state.selectedQuestions.map(questionById)
  const withSource = (id) => !!state.selectedSources[id]
  const on = new Set()
  const marker = Object.fromEntries(POI_IDS.map((n) => [n, 'normal']))
  let showRoute = false
  let effects = []
  let layers = []
  let frame = null

  if (view === 'planning') {
    for (const x of q) {
      if (x.zone) on.add(x.zone)
      marker[x.poi] = 'selected'
    }
  }
  if (view === 'collection') {
    for (const x of q) {
      if (x.zone) on.add(x.zone)
      marker[x.poi] = withSource(x.id) ? 'done' : 'selected'
    }
    effects = q.filter((x) => withSource(x.id)).map((x) => ({ kind: sourceById(state.selectedSources[x.id]).effect, poi: x.poi, zone: x.zone, key: x.id }))
    showRoute = chosenSources(state).some((s) => ['observation', 'field', 'sensors'].includes(s))
  }
  if (RESEARCH_VIEWS.includes(view)) {
    for (const x of q) if (x.zone) on.add(x.zone)
    /* השכבות שנחשפו — נשארות גם בהפצה ובסיכום */
    layers = state.analysis.completed.map((id) => {
      const item = itemById(id)
      const loc = research.locations[item.location]
      if (loc.poi) marker[loc.poi] = 'done'
      if (item.layer.zone) on.add(item.layer.zone)
      if (item.layer.route) showRoute = true
      return { id, item, loc, source: sourceForItem(state, item) }
    })
    /* המוקד שנבחר לידיעה הנוכחית (בזמן הסבב בלבד) */
    const item = view === 'research' ? currentItem(state) : null
    if (item && state.results.round !== 'good' && state.analysis.location) {
      const loc = research.locations[state.analysis.location]
      frame = loc
      if (loc.zone) on.add(loc.zone)
      if (loc.route) showRoute = true
      if (loc.poi) marker[loc.poi] = 'selected'
    }
    if (view !== 'research' || isStageDone(state, 'research')) marker[2] = 'focus'
  }
  return { on, marker, showRoute, effects, layers, frame, loop: view === 'summary' }
}

const bbox = (points) => {
  const xs = points.map((p) => px(p)[0])
  const ys = points.map((p) => px(p)[1])
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}

/** המלבן שסביב מוקד: האזור שלו, או סביבת הסמן, או ציר התנועה */
function locationBox(loc) {
  if (loc.zone) return bbox(zones[loc.zone].points)
  if (loc.route) {
    const b = bbox(route)
    return { x: b.x - 40, y: b.y - 60, w: b.w + 80, h: b.h + 120 }
  }
  const [x, y] = px(pois[loc.poi].at)
  return { x: x - 150, y: y - 170, w: 300, h: 260 }
}

/** נקודת העיגון של סמל המקור: הסמן של המוקד, או נקודה על הציר */
const anchorOf = (loc) => (loc.poi ? pois[loc.poi].at : loc.at)

export default function TerrainScene({ state, view }) {
  const uid = useId().replace(/:/g, '')
  const pic = picture(state, view)
  const routeD = 'M' + route.map(pt).join(' L')
  const city = px(pois[2].at)
  const researchLegend = view === 'research'

  return (
    <figure className={`icy-sim-arena is-${view}`}>
      <div className="icy-sim-arena__stage">
        <img className="icy-sim-arena__img" src={terrain} alt="" width={W} height={H} decoding="async" />

        <svg className="icy-sim-arena__svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <defs>
            <filter id={`${uid}-glow`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="9" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <pattern id={`${uid}-grid`} width="46" height="46" patternUnits="userSpaceOnUse">
              <path d="M46 0H0V46" fill="none" stroke="rgba(79,192,207,0.75)" strokeWidth="2" />
            </pattern>
          </defs>

          {/* אזורי מידע */}
          {Object.entries(zones).map(([name, z]) => (
            <polygon key={name} className={`icy-sim-zone is-${z.tone}${pic.on.has(name) ? ' is-on' : ''}`} points={z.points.map(pt).join(' ')} filter={`url(#${uid}-glow)`} />
          ))}

          {/* ציר התנועה */}
          <g className={`icy-sim-route${pic.showRoute ? ' is-on' : ''}`} filter={`url(#${uid}-glow)`}>
            <path d={routeD} className="icy-sim-route__halo" />
            <path d={routeD} className="icy-sim-route__line" />
          </g>

          {/* אפקטים של מקורות האיסוף */}
          {pic.effects.map((e) => (
            <Effect key={e.key} effect={e} uid={uid} city={city} />
          ))}

          {/* שכבות תמונת המצב (שלב המחקר ואילך) */}
          {pic.layers.map((l) => (
            <Layer key={l.id} layer={l.item.layer} />
          ))}

          {/* המוקד שנבחר לידיעה הנוכחית: מסגרת טורקיז עדינה */}
          {pic.frame ? <Frame key={pic.frame.name} box={locationBox(pic.frame)} /> : null}

          {/* סגירת המעגל: השינוי המקומי והאזור הרחב */}
          {pic.loop ? (
            <g className="icy-sim-loopRings" filter={`url(#${uid}-glow)`}>
              <ellipse cx={city[0]} cy={city[1] + 60} rx={560} ry={330} className="icy-sim-loopRing is-wide" />
              <ellipse cx={city[0]} cy={city[1] + 40} rx={200} ry={120} className="icy-sim-loopRing is-local" />
            </g>
          ) : null}
        </svg>

        {/* הסמנים */}
        {POI_IDS.map((n) => (
          <Pin key={n} n={n} at={pois[n].at} state={pic.marker[n]} />
        ))}

        {/* סמלי המקורות של הידיעות שהושלמו — ליד המוקד, זה לצד זה */}
        {pic.layers.map((l, i) => {
          const [x, y] = anchorOf(l.loc)
          const same = pic.layers.filter((o) => o.loc === l.loc)
          const k = same.indexOf(l)
          return (
            <span
              key={l.id}
              className={`icy-sim-srcmark${l.item.layer.kind === 'probe' ? ' is-probe' : ''}`}
              style={{ left: `calc(${x}% + ${(k - (same.length - 1) / 2) * 30}px)`, top: `${y}%`, animationDelay: `${i * 40}ms` }}
              aria-hidden="true"
            >
              <Icon name={l.source?.icon ?? 'search'} size={15} />
            </span>
          )
        })}
      </div>

      <figcaption className="icy-sim-arena__caption">
        {researchLegend ? (
          <ul className="icy-sim-legend icy-sim-legend--picture" aria-hidden="true">
            <li>
              <i className="icy-sim-legend__swatch is-focus" /> {research.legend.focus}
            </li>
            <li>
              <i className="icy-sim-legend__swatch is-link" /> {research.legend.link}
            </li>
            <li>
              <i className="icy-sim-legend__swatch is-probe" /> {research.legend.probe}
            </li>
          </ul>
        ) : (
          <ul className="icy-sim-legend" aria-hidden="true">
            <li>
              <i className="icy-sim-legend__swatch is-activity" /> {arena.legend.activity}
            </li>
            <li>
              <i className="icy-sim-legend__swatch is-interest" /> {arena.legend.interest}
            </li>
            <li>
              <i className="icy-sim-legend__swatch is-route" /> {arena.legend.route}
            </li>
          </ul>
        )}
        <span className="sr-only">
          {arena.label}. {simUi.mapCaption[view]}
        </span>
      </figcaption>
    </figure>
  )
}

/* ---------- סמן מוקד: סיכה עם מספר, צל וזוהר; מצבי רגיל / נבחר / הושלם / מוקד ---------- */
function Pin({ n, at, state }) {
  return (
    <span className={`icy-sim-pin is-${state}`} style={{ left: `${at[0]}%`, top: `${at[1]}%` }} aria-hidden="true">
      <span className="icy-sim-pin__halo" />
      <span className="icy-sim-pin__ring" />
      <span className="icy-sim-pin__shadow" />
      <svg className="icy-sim-pin__svg" viewBox="0 0 44 58" focusable="false">
        <path className="icy-sim-pin__body" d="M22 56C22 56 4 32.5 4 20a18 18 0 1 1 36 0c0 12.5-18 36-18 36Z" />
        <circle className="icy-sim-pin__disc" cx="22" cy="20" r="12" />
      </svg>
      <span className="icy-sim-pin__num">{n}</span>
    </span>
  )
}

/* ---------- מסגרת המוקד שנבחר ---------- */
function Frame({ box }) {
  const pad = 26
  return <rect className="icy-sim-frame" x={box.x - pad} y={box.y - pad} width={box.w + pad * 2} height={box.h + pad * 2} rx="28" />
}

/* ---------- שכבת תמונת מצב של ידיעה שהושלמה ---------- */
function Layer({ layer }) {
  switch (layer.kind) {
    case 'focus': {
      const [x, y] = px(pois[layer.poi].at)
      return <ellipse className="icy-sim-layer icy-sim-layer--focus" cx={x} cy={y} rx="74" ry="44" />
    }
    case 'link': {
      const [x1, y1] = px(pois[layer.from].at)
      const [x2, y2] = px(pois[layer.to].at)
      return (
        <g className="icy-sim-layer icy-sim-layer--link">
          <line className="icy-sim-layer__halo" x1={x1} y1={y1} x2={x2} y2={y2} />
          <line className="icy-sim-layer__line" x1={x1} y1={y1} x2={x2} y2={y2} />
        </g>
      )
    }
    case 'probe': {
      const z = zones[layer.zone]
      return <polygon className="icy-sim-layer icy-sim-layer--probe" points={z.points.map(pt).join(' ')} />
    }
    default:
      /* zone — האזור עצמו נדלק דרך pic.on */
      return null
  }
}

/* ---------- אפקט של מקור איסוף ---------- */
function Effect({ effect, uid, city }) {
  const [x, y] = px(pois[effect.poi].at)
  switch (effect.kind) {
    case 'cone': {
      const a = Math.atan2(city[1] - y, city[0] - x)
      const r = 330
      const p1 = [x + Math.cos(a - 0.5) * r, y + Math.sin(a - 0.5) * r * 0.62]
      const p2 = [x + Math.cos(a + 0.5) * r, y + Math.sin(a + 0.5) * r * 0.62]
      return <path className="icy-sim-fx icy-sim-fx--cone" d={`M${x} ${y} L${p1[0]} ${p1[1]} A${r} ${r * 0.62} 0 0 1 ${p2[0]} ${p2[1]}Z`} filter={`url(#${uid}-glow)`} />
    }
    case 'sweep': {
      const b = bbox(zones[effect.zone ?? 'Zone_Activity'].points)
      return (
        <g className="icy-sim-fx icy-sim-fx--sweep">
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="10" />
          <line className="icy-sim-fx__beam" x1={b.x} y1={b.y} x2={b.x} y2={b.y + b.h} style={{ '--travel': `${b.w}px` }} />
        </g>
      )
    }
    case 'rings':
      return (
        <g className="icy-sim-fx icy-sim-fx--rings" style={{ transformOrigin: `${city[0]}px ${city[1]}px` }}>
          {[0, 1, 2].map((i) => (
            <ellipse key={i} cx={city[0]} cy={city[1]} rx="40" ry="24" style={{ animationDelay: `${i * 0.6}s` }} />
          ))}
        </g>
      )
    case 'grid': {
      const b = bbox(zones[effect.zone ?? 'Zone_Interest_South'].points)
      return <rect className="icy-sim-fx icy-sim-fx--grid" x={b.x} y={b.y} width={b.w} height={b.h} rx="10" fill={`url(#${uid}-grid)`} />
    }
    case 'outline': {
      const z = zones[effect.zone ?? 'Zone_Activity']
      return <polygon className="icy-sim-fx icy-sim-fx--outline" points={z.points.map(pt).join(' ')} />
    }
    default:
      return <ellipse className="icy-sim-fx icy-sim-fx--pin" cx={x} cy={y} rx="34" ry="20" filter={`url(#${uid}-glow)`} />
  }
}
