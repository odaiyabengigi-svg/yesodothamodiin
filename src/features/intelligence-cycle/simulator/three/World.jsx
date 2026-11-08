import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import { CircleGeometry, Color, DoubleSide, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, Vector3 } from 'three'
import { research } from '../../data/simulator'
import { chosenSources, collectedEvidence, questionById, sourceById } from '../state'
import CameraRig from './CameraRig'
import { DRACO_PATH, MODEL_URL, POI_IDS, readAnchors, readNodes, ZONES } from './scene'

const GOLD = new Color('#d9b45a')
const TEAL = new Color('#3fb7c9')
const NAVY = new Color('#0f2a40')

/** מה הזירה מציגה בכל שלב — מחושב מן המצב, לא נשמר */
function picture(state, view) {
  const q = state.selectedQuestions.map(questionById)
  const withSource = (id) => !!state.selectedSources[id]
  const zones = new Set()
  const marker = Object.fromEntries(POI_IDS.map((n) => [n, 'normal']))
  let route = false
  let effects = []
  let evidence = []

  if (view === 'planning') {
    for (const x of q) {
      if (x.zone) zones.add(x.zone)
      marker[x.poi] = 'selected'
    }
  }
  if (view === 'collection') {
    for (const x of q) {
      if (x.zone) zones.add(x.zone)
      marker[x.poi] = withSource(x.id) ? 'done' : 'selected'
    }
    effects = q.filter((x) => withSource(x.id)).map((x) => ({ kind: sourceById(state.selectedSources[x.id]).effect, poi: x.poi, zone: x.zone, key: x.id }))
    route = chosenSources(state).some((s) => ['observation', 'field', 'sensors'].includes(s))
  }
  if (view === 'research' || view === 'dissemination' || view === 'summary') {
    evidence = collectedEvidence(state)
    const sorted = state.results.sort === 'good' || view !== 'research'
    const changed = state.results.change === 'good' || view !== 'research'
    for (const x of q) if (x.zone) zones.add(x.zone)
    if (sorted) zones.add('Zone_Activity')
    if (changed) {
      zones.add('Zone_Change_Harbor')
      route = true
    }
    for (const n of POI_IDS) marker[n] = 'done'
    marker[2] = sorted ? 'focus' : 'selected'
  }
  return { zones, marker, route, effects, evidence }
}

export default function World({ reduced, view, state, onReady }) {
  const gltf = useGLTF(MODEL_URL, DRACO_PATH)
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene])
  const nodes = useMemo(() => readNodes(scene), [scene])
  const anchors = useMemo(() => readAnchors(scene), [scene])
  const pic = useMemo(() => picture(state, view), [state, view])
  const picRef = useRef(pic)
  picRef.current = pic
  const t = useRef(0)

  /* חומרים: צללים, שקיפות לאזורים, ותבניות מוסתרות */
  useLayoutEffect(() => {
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.castShadow = ['Terrain', 'Board', 'Buildings', 'Piers'].includes(o.name)
      o.receiveShadow = ['Terrain', 'Water', 'Board', 'Buildings'].includes(o.name)
      if (ZONES.includes(o.name) || o.name === 'Route_Main') {
        o.material = o.material.clone()
        o.material.transparent = true
        o.material.depthWrite = false
        o.material.userData.base = o.material.opacity
        o.material.opacity = 0
        o.visible = false
        o.renderOrder = 2
      }
      if (o.name === 'BoardEdge') {
        o.material = o.material.clone()
        o.material.emissiveIntensity = 0.35
      }
      if (o.name === 'MarkerTemplate' || o.name === 'RingTemplate') o.visible = false
    })
    onReady?.()
  }, [scene, onReady])

  /* שחרור בעזיבה */
  useEffect(
    () => () => {
      scene.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry?.dispose?.()
          if (o.material?.map) o.material.map.dispose?.()
          o.material?.dispose?.()
        }
      })
      useGLTF.clear(MODEL_URL)
    },
    [scene],
  )

  /* הנפשת האזורים: דהייה פנימה/החוצה לפי התמונה הנוכחית */
  useFrame((_, dt) => {
    t.current += dt
    const p = picRef.current
    const k = reduced ? 1000 : 6
    for (const name of [...ZONES, 'Route_Main']) {
      const o = nodes[name]
      if (!o) continue
      const on = name === 'Route_Main' ? p.route : p.zones.has(name)
      const goal = on ? o.material.userData.base : 0
      o.material.opacity = MathUtils.damp(o.material.opacity, goal, k, dt)
      o.visible = o.material.opacity > 0.01
    }
  })

  const focusPoint = useMemo(() => {
    if (view === 'research' || view === 'dissemination' || view === 'summary') {
      const a = anchors[2]
      return a ? { x: a.x * 0.55, y: 0.03, z: a.z * 0.55 } : null
    }
    return null
  }, [view, anchors])

  return (
    <>
      <CameraRig focus={focusPoint} reduced={reduced} />
      <primitive object={scene} />
      {POI_IDS.map((n) => (
        <Marker key={n} n={n} at={anchors[n]} state={pic.marker[n]} template={nodes.MarkerTemplate} ring={nodes.RingTemplate} reduced={reduced} t={t} />
      ))}
      {pic.effects.map((e) => (
        <Effect key={e.key} effect={e} anchors={anchors} nodes={nodes} reduced={reduced} t={t} />
      ))}
      {view === 'research'
        ? pic.evidence.map((id, i) => <EvidenceBadge key={id} n={i + 1} at={anchors[research.evidence[id].poi]} offset={i} marked={state.marks[id]} />)
        : null}
    </>
  )
}

/* ---------- סמן מוקד ----------
   גוף הסמן הוא תבנית מן המודל; הצבע לפי המצב: רגיל (כחול כהה), נבחר (זהב,
   עם טבעת פועמת), הושלם (טורקיז), מוקד התמונה (זהב, טבעת קבועה). */
function Marker({ n, at, state, template, ring, reduced, t }) {
  const mat = useMemo(() => new MeshStandardMaterial({ color: NAVY, roughness: 0.35, metalness: 0.2 }), [])
  const ringMat = useMemo(() => new MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }), [])
  const ringRef = useRef(null)
  const goalColor = state === 'selected' || state === 'focus' ? GOLD : state === 'done' ? TEAL : NAVY

  useEffect(() => () => {
    mat.dispose()
    ringMat.dispose()
  }, [mat, ringMat])

  useFrame((_, dt) => {
    const k = reduced ? 1000 : 8
    mat.color.lerp(goalColor, Math.min(1, k * dt))
    mat.emissive.copy(mat.color).multiplyScalar(state === 'normal' ? 0.05 : 0.35)
    const r = ringRef.current
    if (!r) return
    if (state === 'selected' && !reduced) {
      const ph = (t.current * 0.9) % 1
      r.scale.setScalar(1 + ph * 0.6)
      ringMat.opacity = (1 - ph) * 0.85
    } else if (state === 'selected' || state === 'focus') {
      r.scale.setScalar(1.15)
      ringMat.opacity = 0.8
    } else {
      ringMat.opacity = MathUtils.damp(ringMat.opacity, 0, 8, dt)
    }
  })

  if (!at || !template) return null
  return (
    <group position={[at.x, at.y, at.z]}>
      <mesh geometry={template.geometry} material={mat} castShadow />
      <mesh ref={ringRef} geometry={ring.geometry} material={ringMat} position={[0, 0.004, 0]} rotation={[0, 0, 0]} />
      <Html position={[0, 0.17, 0]} center zIndexRange={[30, 10]} wrapperClass="icy-sim3d-html" className="icy-sim3d-html">
        <span className={`icy-sim3d-num is-${state}`} aria-hidden="true">
          {n}
        </span>
      </Html>
    </group>
  )
}

/* ---------- אפקט של מקור איסוף על הזירה ---------- */
function Effect({ effect, anchors, nodes, reduced, t }) {
  const at = anchors[effect.poi]
  const target = anchors[2]
  const ref = useRef(null)
  const mat = useMemo(() => new MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }), [])
  useEffect(() => () => mat.dispose(), [mat])

  const geom = useMemo(() => {
    switch (effect.kind) {
      case 'cone':
        return new CircleGeometry(0.34, 32, 0, Math.PI / 3)
      case 'sweep':
        return new PlaneGeometry(0.46, 0.34)
      case 'rings':
        return new RingGeometry(0.05, 0.062, 48)
      case 'grid':
        return new PlaneGeometry(0.4, 0.3, 8, 6)
      default:
        return null
    }
  }, [effect.kind])
  useEffect(() => () => geom?.dispose(), [geom])

  useFrame(() => {
    const m = ref.current
    if (!m || reduced) return
    const ph = (t.current * 0.6) % 1
    if (effect.kind === 'rings') {
      m.scale.setScalar(1 + ph * 5)
      mat.opacity = (1 - ph) * 0.7
    }
    if (effect.kind === 'sweep') {
      mat.opacity = 0.22 + 0.16 * Math.sin(t.current * 2.2)
    }
  })

  if (!at) return null
  const y = at.y + 0.012
  if (effect.kind === 'cone' && target) {
    const ang = Math.atan2(-(target.z - at.z), target.x - at.x) - Math.PI / 6
    return <mesh ref={ref} geometry={geom} material={mat} position={[at.x, y, at.z]} rotation={[-Math.PI / 2, 0, ang]} />
  }
  if (effect.kind === 'sweep' || effect.kind === 'grid') {
    if (effect.kind === 'grid') mat.wireframe = true
    return <mesh ref={ref} geometry={geom} material={mat} position={[at.x, y + 0.03, at.z]} rotation={[-Math.PI / 2, 0, 0]} />
  }
  if (effect.kind === 'rings') {
    const p = target ?? at
    return <mesh ref={ref} geometry={geom} material={mat} position={[p.x, p.y + 0.012, p.z]} rotation={[-Math.PI / 2, 0, 0]} />
  }
  if (effect.kind === 'outline') {
    const zone = effect.zone ? nodes[effect.zone] : null
    if (zone) zone.material.opacity = Math.max(zone.material.opacity, 0.5)
    return null
  }
  /* pin: נקודת אור קטנה מעל הסמן */
  return (
    <mesh position={[at.x, at.y + 0.13, at.z]}>
      <sphereGeometry args={[0.012, 16, 12]} />
      <meshBasicMaterial color="#5fd0df" />
    </mesh>
  )
}

/* ---------- תג מספר של ידיעה (שלב המחקר) ---------- */
function EvidenceBadge({ n, at, offset, marked }) {
  if (!at) return null
  const dx = ((offset % 3) - 1) * 0.07
  return (
    <Html position={[at.x + dx, at.y + 0.22 + Math.floor(offset / 3) * 0.05, at.z]} center zIndexRange={[30, 10]} wrapperClass="icy-sim3d-html" className="icy-sim3d-html">
      <span className={`icy-sim3d-ev${marked === true ? ' is-ok' : marked === false ? ' is-off' : ''}`} aria-hidden="true">
        {n}
      </span>
    </Html>
  )
}

useGLTF.preload(MODEL_URL, DRACO_PATH)

