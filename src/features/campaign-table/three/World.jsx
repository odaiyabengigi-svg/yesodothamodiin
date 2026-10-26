import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Object3D,
  RGBADepthPacking,
  SphereGeometry,
  Vector3,
} from 'three'
import layout from '../layout.json'
import { allLayersOn, CORRECT_ROUTE, ROUTES, useCampaign } from '../state'
import { COLORS, createBounds, glowMaterial, glowTexture, overlayMaterial, patchBounds, patchRing, sheetMaterial } from './materials'
import { DRACO_PATH, MODEL_URL, readAnchors, readNodes, RING_BASE } from './scene'
import { Track, VTrack } from './tracks'
import CameraRig from './CameraRig'
import Hitboxes from './Hitboxes'
import SceneLabels from './SceneLabels'

/* משכי ההנפשה (מ"ש) — כולם בטווח 250–500 */
const MS = { move: 480, lens: 500, glow: 250, fade: 320, reveal: 450, pulse: 500 }
const TICKS = 24
const LAYER_SHEETS = { capabilities: 'LayerSheet_Capability', connections: 'LayerSheet_Connection', weaknesses: 'LayerSheet_Weakness' }
const routeNode = (id) => 'ConceptRoute_' + id[0].toUpperCase() + id.slice(1)

/* החומרים, הטקסטורות והמדים שהקוד יוצר — פעם אחת לכל טעינה */
function createKit() {
  const bounds = createBounds()
  const ring = { uRingRadius: { value: layout.ringRest.radius }, uRingBase: { value: RING_BASE } }
  const glowTex = glowTexture(false)
  const ringTex = glowTexture(true)
  const route = () => overlayMaterial('line', COLORS.cream, bounds, { uEdge: { value: 1 }, uGlow: { value: 0.25 }, uCore: { value: 0.2 } })
  const m = {
    cap: overlayMaterial('zone', COLORS.gold, bounds),
    conLines: overlayMaterial('line', COLORS.teal, bounds, { uGlow: { value: 0.7 }, uCore: { value: 0.34 } }),
    conNodes: overlayMaterial('dot', COLORS.teal, bounds),
    weak: overlayMaterial('zone', COLORS.coral, bounds),
    area: overlayMaterial('line', COLORS.goldBright, bounds, { uDash: { value: 140 }, uGlow: { value: 0.35 }, uCore: { value: 0.4 } }),
    routes: Object.fromEntries(ROUTES.map((id) => [id, route()])),
    start: overlayMaterial('dot', COLORS.cream, bounds),
    tool: overlayMaterial('line', COLORS.teal, bounds, { uGlow: { value: 0.75 }, uCore: { value: 0.26 }, uWhite: { value: 0.6 } }),
    toolNodes: overlayMaterial('dot', COLORS.teal, bounds),
    weakPoint: new MeshBasicMaterial({ color: COLORS.coral, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }),
    markerRings: new MeshStandardMaterial({ color: '#b98d3a', metalness: 0.6, roughness: 0.3, emissive: '#ffc25a', emissiveIntensity: 0.5 }),
    markerHalo: glowMaterial(glowTex, COLORS.goldBright),
    weakHalo: glowMaterial(ringTex, COLORS.coral),
    lensGlass: new MeshStandardMaterial({ color: '#e6f5f4', transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0, envMapIntensity: 2.4, depthWrite: false }),
    ticks: new MeshBasicMaterial({ toneMapped: false }),
    sheets: Object.fromEntries(Object.keys(LAYER_SHEETS).map((k) => [k, sheetMaterial(k)])),
  }
  const tickGeo = new SphereGeometry(0.0042, 12, 8)
  const ticks = new InstancedMesh(tickGeo, m.ticks, TICKS)
  ticks.name = 'BoundaryRing_TimeTicks'
  ticks.frustumCulled = false
  return { bounds, ring, m, ticks, tickGeo, textures: [glowTex, ringTex], owned: [] }
}

function disposeKit(kit) {
  const { m } = kit
  const mats = [m.cap, m.conLines, m.conNodes, m.weak, m.area, m.start, m.tool, m.toolNodes, m.weakPoint, m.markerRings,
    m.markerHalo, m.weakHalo, m.lensGlass, m.ticks, ...Object.values(m.routes), ...Object.values(m.sheets), ...kit.owned]
  for (const mat of mats) {
    for (const t of mat.userData?.textures || []) t.dispose()
    mat.dispose()
  }
  kit.textures.forEach((t) => t.dispose())
  kit.tickGeo.dispose()
  kit.ticks.dispose()
}

/** הגאומטריות, החומרים והטקסטורות של המודל עצמו */
function disposeModel(gltf) {
  const seen = new Set()
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return
    o.geometry?.dispose()
    for (const mat of [].concat(o.material || [])) {
      if (seen.has(mat)) continue
      seen.add(mat)
      for (const v of Object.values(mat)) if (v?.isTexture) v.dispose()
      mat.dispose()
    }
  })
}

const NO_SHADOW = /^(AreaOutline|CapabilityLayer|ConnectionLayer|WeaknessLayer|WeakPoint|ConceptRoute|LayerSheet|IntelLens_Glass|ObjectiveMarker_Rings|CampaignTable|MapSheet_)/
const BOUNDED = /^(TerrainMap|CampaignTable|MapSheet_|Prop_Merged|Location_)/
const OVERLAY = /^(AreaOutline|CapabilityLayer|ConnectionLayer|WeaknessLayer|WeakPoint|ConceptRoute)/

/**
 * הסצנה: שולחן המערכה מן המודל, והכלים שזזים ונדלקים לפי המצב.
 * כל ההנפשות רצות כאן, בלולאה אחת, מתוך המצב הנוכחי — כך שחזרה אחורה,
 * פעילות מחדש או רינדור מחדש תמיד מגיעים לאותה תמונה.
 */
export default function World({ reduced, onReady }) {
  const gltf = useGLTF(MODEL_URL, DRACO_PATH)
  /* עותק של הסצנה: המודל שבמטמון נשאר כפי שנטען (החומרים מוחלפים בעותק) */
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene])
  const nodes = useMemo(() => readNodes(scene), [scene])
  const anchors = useMemo(() => readAnchors(scene), [scene])
  const kit = useMemo(() => createKit(), [])
  const { state, hover } = useCampaign()
  const stateRef = useRef(state)
  stateRef.current = state

  /* יציאה מן העמוד: משחררים את מה שהקוד יצר, ואת המודל עצמו (וגם מן
     המטמון — חזרה לעמוד טוענת אותו מחדש). השחרור נדחה בפריים אחד: ב-
     StrictMode האפקט רץ פעמיים ברצף, וההרצה השנייה מבטלת את השחרור */
  const release = useRef(0)
  useEffect(() => {
    clearTimeout(release.current)
    return () => {
      release.current = setTimeout(() => {
        disposeKit(kit)
        disposeModel(gltf)
        useGLTF.clear(MODEL_URL)
      }, 0)
    }
  }, [kit, gltf])

  /* החומרים: הכהיה מחוץ לטבעת למפה, לשולחן ולחפצים; רדיוס הטבעת; שכבות
     האור; הזכוכיות. עותק של כל חומר מן המודל לפני שינוי */
  const posts = useMemo(() => [], [])
  useLayoutEffect(() => {
    const { m } = kit
    const cloned = new Map()
    const own = (mat, patch) => {
      if (!cloned.has(mat)) {
        const c = mat.clone()
        patch(c)
        cloned.set(mat, c)
        kit.owned.push(c)
      }
      return cloned.get(mat)
    }
    posts.length = 0
    scene.traverse((o) => {
      /* עמוד של הטבעת: הצומת עצמו (קבוצה, אם יש בו כמה חומרים) — הוא שזז
         לאורך הרדיוס */
      if (/^BoundaryRing_Post_\d+$/.test(o.name) && !/^BoundaryRing_Post_/.test(o.parent?.name || '')) {
        posts.push({ node: o, angle: Math.atan2(-o.position.z, o.position.x) })
      }
      if (!o.isMesh) return
      const name = o.name
      /* רשת עם כמה חומרים נטענת כקבוצה, וכל חלק בה נקרא "<שם>_<מספר>" */
      const part = /^(.*)_\d+$/.exec(name)
      const top = part && o.parent?.name === part[1] ? part[1] : name
      o.castShadow = !NO_SHADOW.test(top)
      o.receiveShadow = !OVERLAY.test(top) && !/^LayerSheet|IntelLens_Glass/.test(top)
      if (BOUNDED.test(top)) o.material = own(o.material, (c) => patchBounds(c, kit.bounds))
      /* החספוס של המפה בא מן הטקסטורה (מים מבריקים, שטח ונייר מט) */
      if (top === 'TerrainMap') {
        o.material.roughness = 1
        o.material.envMapIntensity = 0.4
      }
      if (top === 'BoundaryRing_Band') {
        o.material = own(o.material, (c) => {
          c.emissive = new Color(COLORS.gold)
          c.emissiveIntensity = 0
          patchRing(c, kit.ring)
        })
        m.band = o.material
        /* גם הצל של הטבעת נוצר באותו רדיוס — אחרת מפת הצללים הייתה רואה את
           רדיוס הבסיס של הגאומטריה */
        if (!o.customDepthMaterial) {
          const depth = patchRing(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), kit.ring)
          o.customDepthMaterial = depth
          kit.owned.push(depth)
        }
      }
      if (top === 'ObjectiveMarker_Rings' || top === 'ObjectiveMarker_Head') o.material = m.markerRings
      if (top === 'IntelLens_Glass') o.material = m.lensGlass
      for (const [k, n] of Object.entries(LAYER_SHEETS)) if (top === n) o.material = m.sheets[k]
      if (top === 'CapabilityLayer') o.material = m.cap
      if (top === 'ConnectionLayer_Lines') o.material = m.conLines
      if (top === 'ConnectionLayer_Nodes') o.material = m.conNodes
      if (top === 'WeaknessLayer') o.material = m.weak
      if (top === 'WeakPoint') o.material = m.weakPoint
      if (top === 'AreaOutline') o.material = m.area
      if (top === 'ConceptRoute_Start') o.material = m.start
      if (top === 'ConceptRoute_Tool') o.material = m.tool
      if (top === 'ConceptRoute_ToolNodes') o.material = m.toolNodes
      for (const id of ROUTES) if (top === routeNode(id)) o.material = m.routes[id]
      if (top.endsWith('_Hit')) o.visible = false
      /* סדר הציור של השכבות השקופות: אזורים, קווים, נקודות, מסלולים */
      if (OVERLAY.test(top)) o.renderOrder = /Route/.test(top) ? 6 : /Nodes|Start|WeakPoint/.test(top) ? 5 : /Lines|Outline|Tool/.test(top) ? 4 : 3
      /* רק אזורי הפגיעה (Hitboxes) נבדקים בקרן העכבר — לא החלקים החזותיים */
      o.raycast = () => null
    })
    onReady?.()
  }, [scene, kit, posts, onReady])

  /* ---------- ההנפשות ---------- */
  const halo = useRef(null)
  const weakHalo = useRef(null)
  const labels = useRef({})
  const tracks = useRef(null)
  const first = useRef(true)
  const prev = useRef({ route: null, connections: false, pulse: 0 })
  const pulseAt = useRef(-1)
  const tmp = useMemo(() => ({ o: new Object3D(), c: new Color(), dim: new Color('#6b5427'), lit: new Color('#ffd98a'), cream: new Color(COLORS.cream), teal: new Color(COLORS.teal), coral: new Color(COLORS.coral), v: new Vector3() }), [])

  if (!tracks.current) {
    tracks.current = {
      markerPos: new VTrack(anchors.ObjectiveRest, 0.06),
      markerGlow: new Track(0.45),
      ringPos: new VTrack(anchors.RingRest, 0.03),
      ringR: new Track(layout.ringRest.radius),
      ringGlow: new Track(0),
      ticks: new Track(0),
      dark: new Track(0),
      area: new Track(0),
      cap: new Track(0),
      con: new Track(0),
      conReveal: new Track(1.05),
      weak: new Track(0),
      weakPoint: new Track(0),
      weakHover: new Track(0),
      lensPos: new VTrack(anchors.LensRest, 0.04),
      sheets: Object.fromEntries(Object.keys(LAYER_SHEETS).map((k) => [k, new Track(1)])),
      sheetGlow: Object.fromEntries(Object.keys(LAYER_SHEETS).map((k) => [k, new Track(0)])),
      routes: Object.fromEntries(ROUTES.map((id) => [id, { op: new Track(0), teal: new Track(0), glow: new Track(0.25), reveal: new Track(1.05) }])),
      start: new Track(0),
      tool: new Track(0.95),
    }
  }

  useFrame(() => {
    const now = performance.now()
    const s = stateRef.current
    const T = tracks.current
    const { m } = kit
    const hov = hover.get()
    /* בפריים הראשון — וכשמשתמשים בתנועה מופחתת — הכול קופץ למקומו */
    const D = first.current || reduced ? 0 : 1
    first.current = false
    const phase = s.phase
    const summary = phase === 'summary'

    /* 1. סמן המטרה */
    const markerActive = phase === 'goal' && !s.goalSet
    T.markerPos.set(s.goalSet ? anchors.ObjectiveTarget : anchors.ObjectiveRest, MS.move * D, now)
    T.markerGlow.set((markerActive ? 1 : s.goalSet ? 0.8 : 0.45) + (markerActive && hov === 'objective' ? 0.35 : 0), MS.glow * D, now)
    const mp = T.markerPos.step(now)
    nodes.ObjectiveMarker.position.copy(mp)
    const mg = T.markerGlow.step(now)
    m.markerRings.emissiveIntensity = 0.2 + mg * 0.95
    m.markerHalo.opacity = mg * 0.5
    halo.current?.position.set(mp.x, mp.y + 0.004, mp.z)
    labels.current.objective?.position.set(mp.x, mp.y + 0.185, mp.z)

    /* 2. טבעת הגבולות, זמן, והכהיה מחוץ לטבעת */
    const ringActive = phase === 'boundaries' && !s.space
    T.ringPos.set(s.space ? anchors.RingArea : anchors.RingRest, MS.move * D, now)
    T.ringR.set(s.space ? layout.area.radius : layout.ringRest.radius, MS.move * D, now)
    T.ringGlow.set((ringActive ? 0.45 : 0) + (ringActive && hov === 'area' ? 0.35 : 0), MS.glow * D, now)
    T.ticks.set(s.time ? 1 : 0, MS.reveal * D, now)
    T.dark.set(s.space ? 0.3 : 0, MS.reveal * D, now)
    T.area.set(ringActive ? (hov === 'area' ? 1 : 0.72) : 0, MS.fade * D, now)
    const rp = T.ringPos.step(now)
    const R = T.ringR.step(now)
    nodes.BoundaryRing.position.copy(rp)
    kit.ring.uRingRadius.value = R
    for (const p of posts) p.node.position.set(Math.cos(p.angle) * R, 0, -Math.sin(p.angle) * R)
    if (m.band) m.band.emissiveIntensity = T.ringGlow.step(now)
    const tk = T.ticks.step(now)
    const timeHover = phase === 'boundaries' && hov === 'time' && !s.time
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2 + Math.PI / 2
      tmp.o.position.set(rp.x + Math.cos(a) * R, rp.y + 0.0068, rp.z - Math.sin(a) * R)
      tmp.o.updateMatrix()
      kit.ticks.setMatrixAt(i, tmp.o.matrix)
      const lit = Math.min(1, Math.max(0, tk * TICKS - i))
      tmp.c.copy(tmp.dim).lerp(tmp.lit, lit)
      if (timeHover) tmp.c.multiplyScalar(1.35)
      kit.ticks.setColorAt(i, tmp.c)
    }
    kit.ticks.instanceMatrix.needsUpdate = true
    if (kit.ticks.instanceColor) kit.ticks.instanceColor.needsUpdate = true
    const ac = anchors.Area
    kit.bounds.uBoundCenter.value.set(ac.x, ac.z)
    kit.bounds.uBoundRadius.value = layout.area.radius
    kit.bounds.uBoundAmount.value = T.dark.step(now)
    m.area.uniforms.uOpacity.value = T.area.step(now)
    m.area.uniforms.uGlow.value = 0.35 + (ringActive && hov === 'area' ? 0.4 : 0)
    labels.current.ring?.position.set(rp.x - R * 0.62, rp.y + 0.07, rp.z - R * 0.84)

    /* 3. שכבות המידע, הזכוכית המגדלת ונקודת התורפה */
    const on = {
      capabilities: s.layers.capabilities || summary,
      connections: s.layers.connections || summary,
      weaknesses: s.layers.weaknesses || summary,
    }
    if (on.connections && !prev.current.connections) {
      T.conReveal.jump(D ? 0 : 1.05)
      T.conReveal.set(1.05, MS.reveal * D, now)
    }
    prev.current.connections = on.connections
    /* בשלב 4 ובסיכום קווי הרשת מתעמעמים מעט, כדי שהמסלול יבלוט מעליהם */
    const quiet = phase === 'concept' || summary
    T.cap.set(on.capabilities ? (quiet ? 0.7 : 1) : 0, MS.fade * D, now)
    T.con.set(on.connections ? (quiet ? 0.5 : 1) : 0, MS.fade * D, now)
    T.weak.set(on.weaknesses ? 1 : 0, MS.fade * D, now)
    const weakClickable = phase === 'weaknesses' && allLayersOn(s) && !s.weakFound
    T.weakPoint.set(on.weaknesses || s.weakFound ? 1 : 0, MS.fade * D, now)
    T.weakHover.set(weakClickable && hov === 'weak' ? 1 : 0, MS.glow * D, now)
    m.cap.uniforms.uOpacity.value = T.cap.step(now) * 0.95
    m.conLines.uniforms.uOpacity.value = T.con.step(now)
    m.conLines.uniforms.uReveal.value = T.conReveal.step(now)
    m.conNodes.uniforms.uOpacity.value = T.con.v * Math.min(1, T.conReveal.v)
    m.weak.uniforms.uOpacity.value = T.weak.step(now)
    const wh = T.weakHover.step(now)
    m.weakPoint.opacity = T.weakPoint.step(now)
    m.weakPoint.color.copy(tmp.coral).multiplyScalar(1 + wh * 0.35)
    /* זכוכית של שכבה פעילה מתעמעמת — השכבה "עברה" אל המפה */
    for (const k of Object.keys(LAYER_SHEETS)) {
      T.sheets[k].set(on[k] ? 0 : 1, MS.fade * D, now)
      T.sheetGlow[k].set(phase === 'weaknesses' && hov === `layer:${k}` ? 1 : 0, MS.glow * D, now)
      const v = T.sheets[k].step(now)
      m.sheets[k].opacity = 0.3 + 0.7 * v
      m.sheets[k].emissiveIntensity = 0.15 + 0.3 * v + 0.6 * T.sheetGlow[k].step(now)
    }
    /* הזכוכית עוברת אל הצומת בשלב 3 בלבד; בשלב 4 ובסיכום היא חוזרת
       למקומה, כדי לא להסתיר את המסלול */
    const lensOut = phase === 'weaknesses' && (allLayersOn(s) || s.weakFound)
    T.lensPos.set(lensOut ? anchors.LensJunction : anchors.LensRest, MS.lens * D, now)
    const lp = T.lensPos.step(now)
    nodes.IntelLens.position.copy(lp)
    labels.current.lens?.position.set(lp.x - 0.035, lp.y + 0.01, lp.z + 0.135)
    /* פעימה אחת של נקודת התורפה — כשהזכוכית מגיעה לצומת, בפעם הראשונה בלבד */
    if (s.weakPulse !== prev.current.pulse) {
      pulseAt.current = s.weakPulse && D ? now + MS.lens - 40 : -1
      prev.current.pulse = s.weakPulse
    }
    const pk = pulseAt.current > 0 ? (now - pulseAt.current) / MS.pulse : -1
    const pulsing = pk >= 0 && pk <= 1
    if (weakHalo.current) {
      weakHalo.current.scale.setScalar(pulsing ? 0.7 + pk * 1.6 : 1)
      m.weakHalo.opacity = pulsing ? Math.sin(Math.PI * pk) * 0.9 : wh * 0.35
    }
    labels.current.weak?.position.set(anchors.Junction.x, anchors.Junction.y + 0.04, anchors.Junction.z)

    /* 4. דרכי הפעולה */
    if (s.route !== prev.current.route) {
      if (s.route) {
        T.routes[s.route].reveal.jump(D ? 0 : 1.05)
        T.routes[s.route].reveal.set(1.05, MS.pulse * D, now)
      }
      prev.current.route = s.route
    }
    const choosing = phase === 'concept' && s.route !== CORRECT_ROUTE
    for (const id of ROUTES) {
      const r = T.routes[id]
      const chosen = s.route === id
      const tried = s.routeTried.includes(id)
      let op = 0
      if (phase === 'concept') op = s.route ? (chosen ? 1 : 0.1) : tried ? 0.3 : 0.92
      else if (chosen) op = 1
      r.op.set(op, MS.fade * D, now)
      r.teal.set(chosen ? 1 : 0, MS.fade * D, now)
      r.glow.set(chosen ? 1 : choosing && hov === `route:${id}` && !tried ? 0.7 : 0.25, MS.glow * D, now)
      const u = m.routes[id].uniforms
      u.uOpacity.value = r.op.step(now)
      const k = r.teal.step(now)
      /* המסלול הנבחר: ליבה כמעט לבנה, הילה טורקיז רחבה — הוא בולט מעל קווי הרשת */
      u.uColor.value.copy(tmp.cream).lerp(tmp.teal, k)
      u.uWhite.value = 0.22 + 0.5 * k
      u.uCore.value = 0.2 + 0.22 * k
      u.uEdge.value = 1 - k
      u.uGlow.value = r.glow.step(now)
      u.uReveal.value = r.reveal.step(now)
    }
    T.start.set(phase === 'concept' || s.route ? 1 : 0, MS.fade * D, now)
    m.start.uniforms.uOpacity.value = T.start.step(now)
    m.start.uniforms.uColor.value.copy(s.route ? tmp.teal : tmp.cream)
    T.tool.set(phase === 'concept' || summary || s.route ? 0 : 0.95, MS.fade * D, now)
    m.tool.uniforms.uOpacity.value = T.tool.step(now)
    m.toolNodes.uniforms.uOpacity.value = T.tool.v
    /* "עיצוב הרעיון": ליד הכלי במנוחה, ובשלב 4 — ליד נקודת המוצא של המסלולים */
    if (phase === 'concept') labels.current.route?.position.set(anchors.Start.x - 0.13, anchors.Start.y + 0.02, anchors.Start.z + 0.05)
    else labels.current.route?.position.set(anchors.RouteToolEnd.x - 0.16, anchors.RouteToolEnd.y + 0.03, anchors.RouteToolEnd.z - 0.035)
  })

  /* בזמן שכלי זז (סמן, טבעת, זכוכית) — לחיצות נוספות על המפה ממתינות */
  const busy = () => {
    const now = performance.now()
    const T = tracks.current
    return T.markerPos.moving(now) || T.ringPos.moving(now) || T.lensPos.moving(now)
  }

  return (
    <>
      <primitive object={scene} />
      <primitive object={kit.ticks} />
      <mesh ref={halo} rotation-x={-Math.PI / 2} material={kit.m.markerHalo} renderOrder={2} raycast={() => null}>
        <planeGeometry args={[0.3, 0.3]} />
      </mesh>
      <mesh
        ref={weakHalo}
        position={[anchors.Junction.x, anchors.Junction.y + 0.006, anchors.Junction.z]}
        rotation-x={-Math.PI / 2}
        material={kit.m.weakHalo}
        renderOrder={2}
        raycast={() => null}
      >
        <planeGeometry args={[0.13, 0.13]} />
      </mesh>
      <CameraRig reduced={reduced} />
      <Hitboxes nodes={nodes} anchors={anchors} busy={busy} />
      <SceneLabels labels={labels} anchors={anchors} />
    </>
  )
}

useGLTF.preload(MODEL_URL, DRACO_PATH)
