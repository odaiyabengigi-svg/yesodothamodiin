import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import layout from '../layout.json'
import { allLayersOn, CORRECT_ROUTE, ROUTES, useCampaign } from '../state'

const routeHit = (id) => `ConceptRoute_${id[0].toUpperCase()}${id.slice(1)}_Hit`

/* חומר אחד לכל אזורי הפגיעה: אינו מצייר דבר (colorWrite: false) */
const HIT = new MeshBasicMaterial({ colorWrite: false, depthWrite: false })

/**
 * אזורי הפגיעה — שקופים, קבועים במקומם ובגודלם, ונפרדים מן החלקים
 * החזותיים. רק הם נבדקים בקרן העכבר (לכל רשת אחרת raycast ריק), ורק
 * באותו שלב שבו הפעולה שלהם זמינה. ריחוף מעדכן את מאגר הריחוף בלבד —
 * הזוהר נקבע בלולאת ההנפשה, בלי שום שינוי של מיקום, קנה מידה או סיבוב.
 */
export default function Hitboxes({ nodes, anchors, busy }) {
  const { state } = useCampaign()
  const s = state
  const items = []

  if (s.phase === 'goal' && !s.goalSet) {
    const p = anchors.ObjectiveRest
    items.push({ id: 'objective', action: { type: 'goal/set' }, shape: [0.08, 0.17], at: [p.x, p.y + 0.085, p.z] })
  }
  if (s.phase === 'boundaries' && !s.space) {
    const p = anchors.Area
    items.push({ id: 'area', action: { type: 'space/set' }, shape: [layout.area.radius, 0.12], at: [p.x, 0.05, p.z] })
  }
  if (s.phase === 'weaknesses' && allLayersOn(s) && !s.weakFound) {
    const p = anchors.Junction
    items.push({ id: 'weak', action: { type: 'weak/identify' }, shape: [0.05, 0.08], at: [p.x, p.y + 0.03, p.z] })
  }
  if (s.phase === 'concept' && s.route !== CORRECT_ROUTE) {
    for (const id of ROUTES) {
      const node = nodes[routeHit(id)]
      if (node) items.push({ id: `route:${id}`, action: { type: 'route/choose', id }, node })
    }
  }

  return items.map((it) => <Hitbox key={it.id} {...it} busy={busy} />)
}

function Hitbox({ id, action, shape, at, node, busy }) {
  const { dispatch, hover } = useCampaign()
  const { gl } = useThree()

  /* אזור שיורד מן הסצנה (השלב הסתיים, או המצב השתנה מן ה-panel) אינו
     משאיר אחריו ריחוף או סמן יד */
  useEffect(
    () => () => {
      hover.clear('scene', id)
      gl.domElement.style.cursor = ''
    },
    [hover, id, gl],
  )

  const pose = useMemo(() => {
    if (!node) return null
    node.updateWorldMatrix(true, false)
    const position = new Vector3()
    const quaternion = new Quaternion()
    const scale = new Vector3()
    node.matrixWorld.decompose(position, quaternion, scale)
    return { position, quaternion, scale }
  }, [node])

  const handlers = {
    onPointerOver: (e) => {
      e.stopPropagation()
      hover.set('scene', id)
      gl.domElement.style.cursor = 'pointer'
    },
    onPointerOut: (e) => {
      e.stopPropagation()
      hover.clear('scene', id)
      gl.domElement.style.cursor = ''
    },
    onClick: (e) => {
      e.stopPropagation()
      if (busy()) return
      dispatch(action)
    },
  }

  /* רצועת הפגיעה של מסלול היא גאומטריה מן המודל — dispose={null}, כדי
     שהרכיב לא ישחרר אותה כשהוא יורד מן הסצנה */
  if (node) {
    return (
      <mesh
        name={`Hitbox_${id}`}
        geometry={node.geometry}
        material={HIT}
        position={pose.position}
        quaternion={pose.quaternion}
        scale={pose.scale}
        dispose={null}
        {...handlers}
      />
    )
  }
  return (
    <mesh name={`Hitbox_${id}`} position={at} material={HIT} {...handlers}>
      <cylinderGeometry args={[shape[0], shape[0], shape[1], 48]} />
    </mesh>
  )
}
