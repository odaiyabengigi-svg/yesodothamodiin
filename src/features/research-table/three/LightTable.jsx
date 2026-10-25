import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, Color, Plane, SRGBColorSpace, Vector3 } from 'three'
import { hypothesisStates, useResearch } from '../state'
import { draft } from '../content'
import { onSurface, YAW } from './scene'
import Icon from '../ui/icons'
import SurfaceLabel from './SurfaceLabel'

const sci = draft.scientific
const yaw = YAW.scientific
const NOTE = { w: 0.15, d: 0.095 }

/* מסגרת זוהרת סביב כרטיס — טקסטורת קנבס אחת לשלושת הכרטיסים */
function useFrameTexture() {
  return useMemo(() => {
    const w = 512
    const h = 400
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.shadowColor = 'rgba(255,255,255,1)'
    g.shadowBlur = 36
    g.strokeStyle = 'rgba(255,255,255,1)'
    g.lineWidth = 10
    g.strokeRect(60, 60, w - 120, h - 120)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
}

/** מקום הפתק כשהוא מונח על כרטיס: שורה לרוחב תחתית הכרטיס */
function slotOn(card, index, count) {
  const dx = (index - (count - 1) / 2) * 0.05
  return onSurface(card, yaw, dx, -0.075, 0.004 + index * 0.0012)
}

/** הנקודה במערכת של המגש → הגבלה לשולי המגש */
function clampToTray(p, center) {
  const x = p.x - center.x
  const z = p.z - center.z
  const lx = x * Math.cos(yaw) - z * Math.sin(yaw)
  const lz = x * Math.sin(yaw) + z * Math.cos(yaw)
  const cx = Math.max(-0.34, Math.min(0.34, lx))
  const cz = Math.max(-0.22, Math.min(0.24, lz))
  return onSurface(center, yaw, cx, -cz, p.y - center.y)
}

export default function LightTable({ gltf, anchors, reduced }) {
  const { state, dispatch } = useResearch()
  const { gl } = useThree()
  const active = state.mode === 'scientific'
  const { placements } = state.scientific
  const hyp = useMemo(() => hypothesisStates(placements), [placements])
  const frameTex = useFrameTexture()

  const center = anchors.Scientific
  const cards = useMemo(() => Object.fromEntries(sci.hypotheses.map((h) => [h.id, anchors[`Hyp_${h.id}`]])), [anchors])
  const surfaceY = anchors.Notes.y
  const plane = useMemo(() => new Plane(new Vector3(0, 1, 0), -(surfaceY + 0.012)), [surfaceY])

  /* מקומות המנוחה של ארבעת הפתקים — שורה בחזית המגש */
  const rest = useMemo(
    () => sci.reports.map((_, i) => onSurface(center, yaw, 0.255 - i * 0.17, -0.165, surfaceY - center.y + 0.001)),
    [center, surfaceY],
  )

  /* כרטיסי ההשערות: עותק חומר לכל כרטיס, כדי שאפשר יהיה לעמעם אותו */
  const cardMats = useMemo(() => {
    const out = {}
    for (const h of sci.hypotheses) {
      const mesh = gltf.nodes[`Hyp_Card_${h.id}`]
      mesh.material = mesh.material.clone()
      out[h.id] = mesh.material
      const tag = gltf.nodes[`Hyp_Tag_${h.id}`]
      if (tag) tag.visible = false // התגית היא HTML — ראו למטה
    }
    return out
  }, [gltf])

  const paper = gltf.materials.paper
  const groups = useRef([])
  const goals = useRef(rest.map((p) => p.clone()))
  const free = useRef({})
  const drag = useRef(null)
  const frames = useRef({})
  const white = useMemo(() => new Color('#ffffff'), [])
  const dim = useMemo(() => new Color('#6d6d6d'), [])

  /* היעד של כל פתק נגזר מן ההנחות: על כרטיס, במקום שבו שוחרר, או במנוחה */
  useEffect(() => {
    const perCard = {}
    sci.reports.forEach((r, i) => {
      const h = placements[r.id]
      if (h) {
        perCard[h] = perCard[h] || []
        perCard[h].push(i)
      }
    })
    sci.reports.forEach((r, i) => {
      const h = placements[r.id]
      if (h) goals.current[i] = slotOn(cards[h], perCard[h].indexOf(i), perCard[h].length)
      else goals.current[i] = free.current[r.id] || rest[i].clone()
    })
  }, [placements, cards, rest])

  useFrame((_, dt) => {
    const k = reduced ? 1 : Math.min(1, dt * 9)
    groups.current.forEach((g, i) => {
      if (!g || drag.current?.index === i) return
      g.position.lerp(goals.current[i], k)
    })
    for (const h of sci.hypotheses) {
      const m = cardMats[h.id]
      m.color.lerp(hyp[h.id] === 'refuted' ? dim : white, 0.1)
      const f = frames.current[h.id]
      if (f) {
        const target = hyp[h.id] === 'standing' ? 1 : hyp[h.id] === 'supported' ? 0.65 : 0
        f.opacity += (target - f.opacity) * 0.12
      }
    }
  })

  const down = (i) => (e) => {
    if (!active) return
    e.stopPropagation()
    e.target.setPointerCapture(e.pointerId)
    drag.current = { index: i }
    gl.domElement.style.cursor = 'grabbing'
  }
  const move = (i) => (e) => {
    if (drag.current?.index !== i) return
    e.stopPropagation()
    const p = e.ray.intersectPlane(plane, new Vector3())
    if (p) groups.current[i].position.copy(clampToTray(p, center))
  }
  const up = (i) => (e) => {
    if (drag.current?.index !== i) return
    e.stopPropagation()
    drag.current = null
    gl.domElement.style.cursor = ''
    const p = groups.current[i].position
    const report = sci.reports[i].id
    let best = null
    let dist = 0.13
    for (const h of sci.hypotheses) {
      const c = cards[h.id]
      const d = Math.hypot(p.x - c.x, p.z - c.z)
      if (d < dist) {
        dist = d
        best = h.id
      }
    }
    if (!best) free.current[report] = new Vector3(p.x, rest[i].y, p.z)
    dispatch({ type: 'place', report, hyp: best })
  }

  return (
    <group>
      {/* תגיות ההשערות ומצבן — HTML חי על פני המגש */}
      {sci.hypotheses.map((h) => {
        const s = hyp[h.id]
        return (
          <group key={h.id}>
            <SurfaceLabel position={anchors[`HypTag_${h.id}`]} rotation-y={yaw} width={190} height={58}>
              <div className={`rt-tag rt-tag--${s}`} dir="rtl">
                <strong>{h.label}</strong>
                <span>{h.text}</span>
              </div>
            </SurfaceLabel>
            <group position={cards[h.id]} rotation-y={yaw}>
              <mesh position-y={0.0035} rotation-x={-Math.PI / 2} renderOrder={5}>
                <planeGeometry args={[0.27, 0.21]} />
                <meshBasicMaterial
                  ref={(m) => (frames.current[h.id] = m)}
                  map={frameTex}
                  color="#45e3df"
                  transparent
                  opacity={0}
                  blending={AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              {s === 'refuted' ? (
                <SurfaceLabel position={[0, 0.006, -0.022]} width={92} height={92}>
                  <div className="rt-stamp" aria-hidden="true">
                    <Icon name="close" size={64} />
                  </div>
                </SurfaceLabel>
              ) : null}
            </group>
          </group>
        )
      })}

      {/* הידיעות — פתקי נייר שאפשר לגרור */}
      {sci.reports.map((r, i) => {
        const h = placements[r.id]
        const rel = h ? r.relation[h] : null
        return (
          <group
            key={r.id}
            /* המיקום נקבע פעם אחת כאן ומשם מנוהל ב-useFrame — prop של position
               היה מחזיר את הפתק למקום המנוחה בכל רינדור */
            ref={(g) => {
              if (g && !groups.current[i]) g.position.copy(rest[i])
              groups.current[i] = g
            }}
          >
            <group rotation-y={yaw + (i - 1.5) * 0.04}>
              <mesh
                castShadow
                receiveShadow
                onPointerDown={down(i)}
                onPointerMove={move(i)}
                onPointerUp={up(i)}
                onPointerOver={() => active && (gl.domElement.style.cursor = 'grab')}
                onPointerOut={() => !drag.current && (gl.domElement.style.cursor = '')}
                material={paper}
              >
                <boxGeometry args={[NOTE.w, 0.0016, NOTE.d]} />
              </mesh>
              <SurfaceLabel position-y={0.0012} width={NOTE.w * 1000} height={NOTE.d * 1000}>
                <div className={`rt-note${state.scientific.picked === r.id ? ' is-picked' : ''}${rel ? ` rt-note--${rel}` : ''}`} dir="rtl">
                  <strong>{r.label}</strong>
                  <span>{r.short}</span>
                  {rel ? (
                    <i className="rt-note__badge" aria-hidden="true">
                      <Icon name={rel === 'refutes' ? 'close' : rel === 'supports' ? 'check' : 'question'} size={16} />
                    </i>
                  ) : null}
                </div>
              </SurfaceLabel>
            </group>
          </group>
        )
      })}
    </group>
  )
}
