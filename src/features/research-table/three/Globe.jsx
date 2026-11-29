import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { AdditiveBlending, Color, MeshBasicMaterial, QuadraticBezierCurve3, Quaternion, ShaderMaterial, TubeGeometry, Vector3 } from 'three'
import { useResearch } from '../state'
import { draft } from '../content'
import Icon from '../ui/icons'

const sys = draft.systemic
const GOLD = new Color('#d9b65c')
const TEAL = new Color('#45e3df')
/* צבע הבסיס של קשר שאינו פעיל — עדין ולא זהוב, כדי שהרשת במנוחה לא
   תיקרא כ"הכול מחובר להכול" */
const BASE = new Color('#7d97a3')
const SELECTED = new Color('#ffd979')

/* מיקומי רכיבי הרשת בעולם ורדיוסיהם — מתעדכנים בכל פריים כשהרשת פתוחה.
   המצלמה (CameraRig) מטילה אותם כדי לחשב כמה להזיז את התמונה מטה,
   אל מתחת לתיבת "מה משתנה?". ready — הרשת נפתחה במלואה. */
export const NET = { ready: false, points: [], globe: null }
const UP_Y = new Vector3(0, 1, 0)

/* פריסת רשת הקשרים בתוך הכדור, במישור שפונה אל המצלמה של התחנה:
   הרכיב המרכזי מעט קרוב יותר, וחמשת הרכיבים סביבו — כמו בתמונת התחנה.
   כשהרשת נפתחת כדור הארץ מתכווץ (EARTH_OPEN), והרשת יושבת בחלל שבינו
   לבין הזכוכית: הטבעת מחוץ לכדור המכווץ, וכל הרכיבים בתוך הכיפה. */
const ANGLE = { sanctions: 152, economy: 90, proxies: 28, leadership: -34, russiaChina: -146 }
const RING = 0.205
const EARTH_OPEN = 0.72
function layout() {
  const pos = {}
  for (const n of sys.nodes) {
    if (n.id === sys.center) pos[n.id] = new Vector3(0, 0, 0.235)
    else {
      const a = (ANGLE[n.id] * Math.PI) / 180
      pos[n.id] = new Vector3(Math.cos(a) * RING, Math.sin(a) * RING, 0.12)
    }
  }
  return pos
}

/* קשת אחת לכל זוג רכיבים שמוגדרת ביניהם השפעה במפת הקשרים (effects) —
   ורק להם: אין קשר שאינו במפה. הקשת משותפת לשני הכיוונים; הכיוון
   הפעיל מסומן בחץ (ראו למטה).

   קשת בין שני רכיבים חיצוניים שעוברת קרוב למרכז מוסטת החוצה, כך שאינה
   נראית כאילו היא נכנסת אל "תוכנית הגרעין". */
const CLEAR = 0.13
function edges(pos) {
  const seen = new Map()
  for (const n of sys.nodes) {
    for (const e of n.effects) {
      const key = [n.id, e.to].sort().join('|')
      if (seen.has(key)) continue
      const a = pos[n.id]
      const b = pos[e.to]
      const mid = a.clone().add(b).multiplyScalar(0.5)
      let ctrl
      const outer = n.id !== sys.center && e.to !== sys.center
      const flat = mid.clone().setZ(0)
      if (outer && flat.length() < CLEAR) {
        /* נקודת האמצע של העקומה במרחק CLEAR מן המרכז, לכיוון אמצע המיתר */
        const dir = flat.length() > 1e-4 ? flat.normalize() : new Vector3(-(b.y - a.y), b.x - a.x, 0).normalize()
        const peak = dir.multiplyScalar(CLEAR).setZ(mid.z + 0.035)
        ctrl = peak.multiplyScalar(2).sub(mid)
      } else {
        const bend = flat.multiplyScalar(0.18)
        ctrl = mid.add(bend).add(new Vector3(0, 0, 0.035))
      }
      seen.set(key, { key, from: n.id, to: e.to, curve: new QuadraticBezierCurve3(a.clone(), ctrl, b.clone()) })
    }
  }
  return [...seen.values()]
}

/* נקודת החץ על הקשת: ליד הרכיב שמושפע, ממש מחוץ לכדור שלו */
function arrowAt(curve, towardEnd, target, radius) {
  let best = towardEnd ? 0.8 : 0.2
  for (let k = 0; k <= 40; k++) {
    const u = towardEnd ? 1 - k / 40 : k / 40
    if (curve.getPoint(u).distanceTo(target) >= radius + 0.016) {
      best = u
      break
    }
  }
  const p = curve.getPoint(best)
  const t = curve.getTangent(best)
  if (!towardEnd) t.negate()
  return { p, q: new Quaternion().setFromUnitVectors(UP_Y, t.normalize()) }
}

/* קצה כיפת הזכוכית: זוהר שמתחזק ככל שפני הכדור נוטים מן המצלמה
   (פרנל). הזכוכית עצמה שקופה כמעט לגמרי, ובלי הקצה הזה הכיפה נעלמת. */
const rimMaterial = new ShaderMaterial({
  uniforms: { uColor: { value: new Color('#f4fbff') }, uPower: { value: 2.6 }, uAlpha: { value: 0.55 } },
  vertexShader: /* glsl */ `
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vN = normalize(mat3(modelMatrix) * normal);
      vV = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uPower;
    uniform float uAlpha;
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
      gl_FragColor = vec4(uColor * f * uAlpha, 1.0);
    }`,
  transparent: true,
  blending: AdditiveBlending,
  depthWrite: false,
})

/* רשת דקורטיבית על פני כדור הארץ — נקודות וקשתות, כמו במסך הכניסה */
function decorative() {
  const pts = []
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 22; i++) {
    const lat = (rnd() - 0.45) * 2.2
    const lon = rnd() * Math.PI * 2
    pts.push(new Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).multiplyScalar(0.24))
  }
  const arcs = []
  for (let i = 0; i < pts.length; i++) {
    const j = (i * 5 + 3) % pts.length
    if (i === j) continue
    const mid = pts[i].clone().add(pts[j]).normalize().multiplyScalar(0.3)
    arcs.push(new QuadraticBezierCurve3(pts[i], mid, pts[j]))
  }
  return { pts, arcs }
}

export default function Globe({ gltf, anchors, reduced }) {
  const { state, dispatch, screen } = useResearch()
  const { size } = useThree()
  const open = state.mode === 'systemic'
  /* preview — שלב הקריאה (ובזמן המעבר): הרכיבים מוצגים במצב ניטרלי ואחיד,
     בלי ריחוף ובלי לחיצה. active — הפעילות: הרכיבים לחיצים */
  const live = screen.nodes === 'active'
  const selected = live ? state.systemic.selected : null
  const visited = live ? state.systemic.visited : []
  const pos = useMemo(layout, [])
  const links = useMemo(() => edges(pos), [pos])
  const deco = useMemo(decorative, [])
  const tubes = useMemo(() => links.map((l) => new TubeGeometry(l.curve, 40, 0.0024, 6, false)), [links])
  const decoTubes = useMemo(() => deco.arcs.map((c) => new TubeGeometry(c, 24, 0.0017, 5, false)), [deco])

  const net = useRef()
  const root = useRef()
  const spin = useRef()
  const amount = useRef(0)
  const edgeMats = useRef([])
  const arrows = useRef([])
  const nodeMats = useRef({})
  const sparks = useRef([])
  const decoMat = useMemo(
    () => new MeshBasicMaterial({ color: "#7fe7e3", transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  )

  /* הרכיבים שהרכיב הנבחר משפיע עליהם — רק הם "משתנים" */
  const targets = useMemo(() => new Set((sys.nodes.find((n) => n.id === selected)?.effects || []).map((e) => e.to)), [selected])
  /* קשר פעיל: מן הרכיב הנבחר אל רכיב שהוא משפיע עליו — ורק בכיוון הזה */
  const isHot = (l) => Boolean(selected) && ((l.from === selected && targets.has(l.to)) || (l.to === selected && targets.has(l.from)))
  /* לכל קשת שני חיצים אפשריים: אל קצה to ואל קצה from */
  const heads = useMemo(
    () =>
      links.map((l) => ({
        to: arrowAt(l.curve, true, pos[l.to], l.to === sys.center ? 0.056 : 0.043),
        from: arrowAt(l.curve, false, pos[l.from], l.from === sys.center ? 0.056 : 0.043),
      })),
    [links, pos],
  )

  useFrame(({ clock }, dt) => {
    amount.current += ((open ? 1 : 0) - amount.current) * Math.min(1, dt * 4)
    const k = amount.current
    if (net.current) {
      net.current.visible = k > 0.01
      net.current.scale.setScalar(0.6 + 0.4 * k)
      NET.ready = open && k > 0.985
      if (NET.ready) {
        net.current.updateWorldMatrix(true, false)
        const s = net.current.getWorldScale(new Vector3()).x
        /* כיפת הזכוכית — הכדור כולו, ולא רק הרכיבים, צריך להתרחק מן התיבה */
        if (root.current) NET.globe = { p: root.current.getWorldPosition(new Vector3()), r: 0.333 }
        NET.points = sys.nodes.map((n) => ({
          p: net.current.localToWorld(pos[n.id].clone()),
          r: (n.id === sys.center ? 0.056 : 0.043) * s,
        }))
      }
    }
    const earth = gltf.nodes.Globe_Earth
    earth.scale.setScalar(1 - (1 - EARTH_OPEN) * k)
    if (spin.current) spin.current.scale.copy(earth.scale)
    if (!reduced && !open) {
      earth.rotation.y += dt * 0.06
      if (spin.current) spin.current.rotation.y = earth.rotation.y
    }
    decoMat.opacity = 0.75 * (1 - k * 0.7)

    /* קשר פעיל — טורקיז מלא; כל השאר בצבע הבסיס העדין */
    links.forEach((l, i) => {
      const m = edgeMats.current[i]
      if (!m) return
      const hot = isHot(l)
      m.color.lerp(hot ? TEAL : BASE, 0.15)
      m.opacity = k * (hot ? 1 : selected ? 0.14 : 0.3)
      const a = arrows.current[i]
      if (a) a.visible = hot && k > 0.5
    })
    /* הרכיב הנבחר — זהב בהיר (המקור); הרכיבים שהוא משנה — טורקיז; השאר זהב עמום */
    for (const n of sys.nodes) {
      const m = nodeMats.current[n.id]
      if (!m) continue
      m.color.lerp(n.id === selected ? SELECTED : targets.has(n.id) ? TEAL : GOLD, 0.15)
    }
    /* זרימה לאורך הקשרים מן הרכיב הנבחר אל הרכיבים שהוא משפיע עליהם */
    sparks.current.forEach((s, i) => {
      if (!s) return
      const l = links[Math.floor(i / 3)]
      const hot = isHot(l)
      s.visible = hot && k > 0.5
      if (!s.visible) return
      let u = reduced ? 0.5 + (i % 3) * 0.15 : (clock.elapsedTime * 0.45 + (i % 3) / 3) % 1
      if (l.to === selected) u = 1 - u
      s.position.copy(l.curve.getPoint(u))
    })
  })

  const center = anchors.Systemic

  return (
    <group position={center} ref={root}>
      <mesh material={rimMaterial} renderOrder={8}>
        <sphereGeometry args={[0.333, 64, 48]} />
      </mesh>

      {/* הרשת הדקורטיבית מסתובבת יחד עם כדור הארץ */}
      <group ref={spin}>
        {decoTubes.map((g, i) => (
          <mesh key={i} geometry={g} material={decoMat} renderOrder={3} />
        ))}
        {deco.pts.map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.0085, 10, 8]} />
            <meshBasicMaterial color="#9ff3ef" toneMapped={false} transparent />
          </mesh>
        ))}
      </group>

      {/* רשת הקשרים — נפתחת כשהתחנה בפוקוס. כל החומרים כאן שקופים (transparent):
          כך הם מצוירים אחרי הזכוכית ולא דרכה, בלי עיוות השבירה של הכיפה */}
      <group ref={net} rotation-x={-0.126} visible={false}>
        {links.map((l, i) => (
          <mesh key={l.key} geometry={tubes[i]} renderOrder={4}>
            <meshBasicMaterial ref={(m) => (edgeMats.current[i] = m)} color={GOLD} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
        {/* חץ הכיוון: אל הרכיב שמושפע. גלוי רק על קשר פעיל */}
        {links.map((l, i) => {
          const h = selected && l.to === selected ? heads[i].from : heads[i].to
          return (
            <mesh key={`${l.key}-arrow`} ref={(a) => (arrows.current[i] = a)} position={h.p} quaternion={h.q} visible={false} renderOrder={5}>
              <coneGeometry args={[0.011, 0.026, 14]} />
              <meshBasicMaterial color={TEAL} toneMapped={false} transparent />
            </mesh>
          )
        })}
        {links.flatMap((l, i) =>
          [0, 1, 2].map((k) => (
            <mesh key={`${l.key}-${k}`} ref={(s) => (sparks.current[i * 3 + k] = s)} visible={false}>
              <sphereGeometry args={[0.0065, 10, 8]} />
              <meshBasicMaterial color="#b9fffc" toneMapped={false} transparent />
            </mesh>
          )),
        )}
        {sys.nodes.map((n) => {
          const r = n.id === sys.center ? 0.056 : 0.043
          return (
            <group key={n.id} position={pos[n.id]}>
              <mesh>
                <sphereGeometry args={[r, 32, 24]} />
                <meshStandardMaterial color="#0e2a3b" roughness={0.22} metalness={0.25} emissive="#0d3943" emissiveIntensity={0.6} transparent />
              </mesh>
              <mesh>
                <torusGeometry args={[r * 1.06, 0.0034, 8, 48]} />
                <meshBasicMaterial ref={(m) => (nodeMats.current[n.id] = m)} color={GOLD} toneMapped={false} transparent />
              </mesh>
              {/* הכפתור בגודל הכדור עצמו: ‏1 פיקסל = 1 מ"מ, ו-distanceFactor
                  מקטין אותו עם המרחק בדיוק כמו את הכדור (גובה החלון / 1000).
                  בשלב הקריאה הכפתור מושבת (is-preview): אינו לחיץ, אינו
                  במעבר ה-Tab ואינו מגיב לריחוף — ההסבר נמצא באזור התוכן */}
              {open ? (
                <Html center distanceFactor={size.height / 1000} zIndexRange={[40, 0]}>
                  <button
                    type="button"
                    className={`rt-node${n.id === sys.center ? ' rt-node--center' : ''}${live ? '' : ' is-preview'}${selected === n.id ? ' is-on' : ''}${targets.has(n.id) ? ' is-linked' : ''}${visited.includes(n.id) && selected !== n.id ? ' is-visited' : ''}`}
                    style={{ '--d': `${Math.round(r * 2000)}px` }}
                    aria-pressed={live ? selected === n.id : undefined}
                    aria-hidden={live ? undefined : true}
                    disabled={!live}
                    tabIndex={live ? undefined : -1}
                    data-node={n.id}
                    onClick={live ? () => dispatch({ type: 'node', id: n.id }) : undefined}
                  >
                    <Icon name={n.icon} size={n.id === sys.center ? 26 : 20} />
                    <span>{n.label}</span>
                    {/* רכיב שכבר נבדק (ואינו הפעיל) — סימון עדין של "הושלם" */}
                    {live && visited.includes(n.id) && selected !== n.id ? (
                      <span className="rt-node__check">
                        <Icon name="check" size={11} />
                        <span className="sr-only">{draft.ui.done}</span>
                      </span>
                    ) : null}
                  </button>
                </Html>
              ) : null}
            </group>
          )
        })}
      </group>
    </group>
  )
}
