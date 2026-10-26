import layout from '../layout.json'
import { allLayersOn, CORRECT_ROUTE, ROUTES, useCampaign } from '../state'
import { content } from '../content'

/* מפת המערכה במבט על — לדפדפן בלי WebGL, או אם הסצנה לא נטענה.
   הרקע הוא אותה מפה בדיוק (נוצרת בסקריפט Blender), ומעליה שכבת SVG
   שמציירת את אותו מצב: סמן המטרה, הטבעת, השכבות והמסלולים — מאותו
   layout.json. ‏1 פיקסל = 1 מ"מ על המפה (1440×1000). הפעולות עצמן
   זמינות בכפתורי ה-panel; כאן אפשר גם ללחוץ על המפה, בעכבר או במגע. */

const W = 1440
const H = 1000
const MAP_URL = `${import.meta.env.BASE_URL}models/campaign-planning-map.jpg`
const P = ([u, v]) => [u * W, v * H]
const mm = (m) => m * 1000

/** Catmull-Rom אחיד → עקומות בזייה — אותה נוסחה של סקריפט Blender */
function smoothPath(points) {
  const p = points.map(P)
  const q = [p[0], ...p, p[p.length - 1]]
  let d = `M${q[1][0].toFixed(1)} ${q[1][1].toFixed(1)}`
  for (let i = 1; i < q.length - 2; i++) {
    const [p0, p1, p2, p3] = [q[i - 1], q[i], q[i + 1], q[i + 2]]
    const b1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const b2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${b1[0].toFixed(1)} ${b1[1].toFixed(1)} ${b2[0].toFixed(1)} ${b2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

/** נקודה בשיעור t מאורך הנתיב (לפי דגימה של אותה עקומה) — מקום אות המסלול */
function pointAt(points, t) {
  const p = points.map(P)
  const q = [p[0], ...p, p[p.length - 1]]
  const pts = []
  for (let i = 1; i < q.length - 2; i++) {
    const [p0, p1, p2, p3] = [q[i - 1], q[i], q[i + 1], q[i + 2]]
    for (let k = 0; k < 24; k++) {
      const s = k / 24
      const s2 = s * s
      const s3 = s2 * s
      pts.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * s + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * s2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * s3)))
    }
  }
  pts.push(q[q.length - 2])
  const len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const goal = t * len[len.length - 1]
  const i = Math.max(1, len.findIndex((l) => l >= goal))
  const f = (goal - len[i - 1]) / (len[i] - len[i - 1] || 1)
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]
}

const NET = layout.network.edges.map(([a, b, way = []]) => smoothPath([layout.network.nodes[a], ...way, layout.network.nodes[b]]))
const ROUTE_D = Object.fromEntries(ROUTES.map((id) => [id, smoothPath(layout.routes[id])]))
const LETTER_AT = Object.fromEntries(ROUTES.map((id) => [id, pointAt(layout.routes[id], 0.3)]))

export default function MapFallback() {
  const { state: s, dispatch } = useCampaign()
  const summary = s.phase === 'summary'
  const on = {
    capabilities: s.layers.capabilities || summary,
    connections: s.layers.connections || summary,
    weaknesses: s.layers.weaknesses || summary,
  }
  const [ax, ay] = P(layout.area.center)
  const [rx, ry] = s.space ? [ax, ay] : P(layout.ringRest.center)
  const R = mm(s.space ? layout.area.radius : layout.ringRest.radius)
  const [ox, oy] = P(s.goalSet ? layout.locations[layout.objective] : layout.objectiveRest)
  const [jx, jy] = P(layout.junction)
  /* כמו בסצנה: הזכוכית מעל הצומת בשלב 3 בלבד */
  const lensOut = s.phase === 'weaknesses' && (allLayersOn(s) || s.weakFound)
  const lensAt = lensOut ? [jx, jy - 4] : P([layout.sheets[0] + 0.012, layout.sheets[1] - 0.02])
  const [sx, sy] = P(layout.start)
  const goalClick = s.phase === 'goal' && !s.goalSet
  const areaClick = s.phase === 'boundaries' && !s.space
  const weakClick = s.phase === 'weaknesses' && allLayersOn(s) && !s.weakFound
  const routeClick = s.phase === 'concept' && s.route !== CORRECT_ROUTE

  return (
    <div className="cpt-map2d">
      <img className="cpt-map2d__img" src={MAP_URL} alt="" width={W} height={H} />
      <p className="sr-only">{content.ui.mapLabel}</p>
      <svg className="cpt-map2d__svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <defs>
          <mask id="cpt-bounds-mask">
            <rect width={W} height={H} fill="#fff" />
            <circle cx={ax} cy={ay} r={mm(layout.area.radius)} fill="#000" />
          </mask>
        </defs>

        {/* מחוץ לטבעת — מעט כהה יותר */}
        <rect className={`cpt2-dark${s.space ? ' is-on' : ''}`} width={W} height={H} mask="url(#cpt-bounds-mask)" />

        {/* קו המרחב לבחירה */}
        <g className={`cpt2-area${areaClick ? ' is-on is-click' : ''}`} onClick={areaClick ? () => dispatch({ type: 'space/set' }) : undefined}>
          <circle cx={ax} cy={ay} r={mm(layout.area.radius)} className="cpt2-area__hit" />
          <circle cx={ax} cy={ay} r={mm(layout.area.radius - 0.012)} className="cpt2-area__line" />
        </g>

        {/* שכבות המידע */}
        <g className={`cpt2-layer cpt2-cap${on.capabilities ? ' is-on' : ''}`}>
          {['A', 'B', 'C'].map((k) => {
            const [x, y] = P(layout.locations[k])
            return <circle key={k} cx={x} cy={y} r={mm(layout.zones.radius)} />
          })}
        </g>
        <g className={`cpt2-layer cpt2-con${on.connections ? ' is-on' : ''}`}>
          {NET.map((d, i) => (
            <path key={i} d={d} />
          ))}
          {Object.entries(layout.network.nodes).map(([k, p]) => {
            const [x, y] = P(p)
            return 'ABC'.includes(k) ? <circle key={k} cx={x} cy={y} r={58} className="cpt2-con__ring" /> : <circle key={k} cx={x} cy={y} r={k === 'J' ? 15 : 10} />
          })}
        </g>
        <g className={`cpt2-layer cpt2-weak${on.weaknesses || s.weakFound ? ' is-on' : ''}${weakClick ? ' is-click' : ''}`} onClick={weakClick ? () => dispatch({ type: 'weak/identify' }) : undefined}>
          <circle cx={jx} cy={jy} r={mm(layout.weakZone.radius)} className="cpt2-weak__zone" />
          <circle cx={jx} cy={jy} r={16} className="cpt2-weak__dot" />
          <path d={`M${jx} ${jy - 9} l9 15 h-18 z`} className="cpt2-weak__icon" />
        </g>

        {/* דרכי הפעולה */}
        <g className={`cpt2-routes${s.phase === 'concept' || s.route ? ' is-on' : ''}`}>
          {ROUTES.map((id) => {
            const chosen = s.route === id
            const tried = s.routeTried.includes(id)
            const show = s.phase === 'concept' || chosen
            const cls = `cpt2-route${chosen ? ' is-right' : tried ? ' is-tried' : ''}${s.route && !chosen ? ' is-muted' : ''}${show ? ' is-on' : ''}${routeClick ? ' is-click' : ''}`
            return (
              <g key={id} className={cls} onClick={routeClick ? () => dispatch({ type: 'route/choose', id }) : undefined}>
                <path d={ROUTE_D[id]} className="cpt2-route__hit" />
                <path d={ROUTE_D[id]} className="cpt2-route__edge" />
                <path d={ROUTE_D[id]} className="cpt2-route__line" />
              </g>
            )
          })}
          <circle cx={sx} cy={sy} r={14} className="cpt2-start" />
        </g>
        <path d={smoothPath(layout.routeTool)} className={`cpt2-tool${s.phase === 'concept' || summary || s.route ? '' : ' is-on'}`} />

        {/* טבעת הגבולות, ושנתות הזמן שעליה */}
        <g className={`cpt2-ring${areaClick ? ' is-active' : ''}`}>
          <circle cx={rx} cy={ry} r={R} className="cpt2-ring__band" />
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2 - Math.PI / 2
            return <circle key={i} cx={rx + Math.cos(a) * R} cy={ry + Math.sin(a) * R} r={4} className={`cpt2-ring__tick${s.time ? ' is-on' : ''}`} />
          })}
          {Array.from({ length: 8 }, (_, i) => {
            const a = ((22.5 + 45 * i) * Math.PI) / 180
            return <circle key={`p${i}`} cx={rx + Math.cos(a) * R} cy={ry - Math.sin(a) * R} r={9} className="cpt2-ring__post" />
          })}
        </g>

        {/* זכוכית המגדלת */}
        <g className="cpt2-lens" transform={`translate(${lensAt[0]} ${lensAt[1]})`}>
          <line x1={-50} y1={50} x2={-130} y2={130} className="cpt2-lens__handle" />
          <circle r={70} className="cpt2-lens__glass" />
        </g>

        {/* סמן המטרה */}
        <g className={`cpt2-goal${goalClick ? ' is-active is-click' : ''}`} transform={`translate(${ox} ${oy})`} onClick={goalClick ? () => dispatch({ type: 'goal/set' }) : undefined}>
          <circle r={68} className="cpt2-goal__ring" />
          <circle r={57} className="cpt2-goal__ring cpt2-goal__ring--thin" />
          <circle r={22} className="cpt2-goal__ring" />
          <circle r={8} className="cpt2-goal__dot" />
        </g>

        {/* אותיות המסלולים */}
        {s.phase === 'concept'
          ? ROUTES.map((id) => {
              const [x, y] = LETTER_AT[id]
              return (
                <g key={id} className="cpt2-letter" transform={`translate(${x} ${y})`}>
                  <circle r={20} />
                  <text dy="7" textAnchor="middle">
                    {content.routes[id].letter}
                  </text>
                </g>
              )
            })
          : null}
      </svg>
    </div>
  )
}
