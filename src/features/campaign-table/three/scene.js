import { Vector3 } from 'three'
import layout from '../layout.json'

/* חוזה עם המודל (scripts/campaign-table/build_campaign_table.py): שמות
   האובייקטים ונקודות העיגון. ‏Z של Blender הופך ל-Y, והצד הרחוק של המפה
   (+Y ב-Blender) הוא ‎-Z כאן. */
export const MODEL_URL = `${import.meta.env.BASE_URL}models/campaign-planning-table.glb`
export const DRACO_PATH = `${import.meta.env.BASE_URL}draco/`

export const MAP_W = layout.map.width
export const MAP_D = layout.map.depth
export const RING_BASE = layout.ringBaseRadius

/** נקודה במפה (u, v) → x, z בעולם */
export const uvToWorld = (u, v) => [(u - 0.5) * MAP_W, (v - 0.5) * MAP_D]

/** מיקומי נקודות העיגון (Anchor_*) בעולם, לפי שם בלי הקידומת */
export function readAnchors(scene) {
  scene.updateMatrixWorld(true)
  const a = {}
  scene.traverse((o) => {
    if (o.name.startsWith('Anchor_')) a[o.name.slice(7)] = o.getWorldPosition(new Vector3())
  })
  return a
}

/** כל האובייקטים בעלי שם, לפי שם */
export function readNodes(scene) {
  const n = {}
  scene.traverse((o) => {
    if (o.name && !n[o.name]) n[o.name] = o
  })
  return n
}

/* ---------- המצלמה ----------
   זווית עליונה קלה, כמו מבט של מתכנן שעומד ליד השולחן. המרחק נקבע כך
   שכל המפה — וסמן המטרה שבפינתה — נכנסים לשטח הסצנה בכל יחס רוחב-גובה. */
export const CAMERA = {
  fov: 30,
  target: new Vector3(0, 0, 0.03),
  elevation: (61 * Math.PI) / 180,
}

const FIT = [
  new Vector3(-MAP_W / 2 - 0.01, 0, -MAP_D / 2 - 0.01),
  new Vector3(MAP_W / 2 + 0.01, 0, -MAP_D / 2 - 0.01),
  new Vector3(-MAP_W / 2 - 0.01, 0, MAP_D / 2 + 0.02),
  new Vector3(MAP_W / 2 + 0.01, 0, MAP_D / 2 + 0.02),
  new Vector3(uvToWorld(...layout.objectiveRest)[0], 0.15, uvToWorld(...layout.objectiveRest)[1]),
]

/** המרחק מן המטרה שבו כל נקודות FIT בתוך המסגרת (חיפוש בינארי) */
export function fitDistance(camera, aspect) {
  const dir = new Vector3(0, Math.sin(CAMERA.elevation), Math.cos(CAMERA.elevation))
  const mx = 0.94
  const my = 0.9
  const p = new Vector3()
  let lo = 0.6
  let hi = 9
  camera.aspect = aspect
  camera.fov = CAMERA.fov
  camera.updateProjectionMatrix()
  for (let i = 0; i < 26; i++) {
    const d = (lo + hi) / 2
    camera.position.copy(CAMERA.target).addScaledVector(dir, d)
    camera.lookAt(CAMERA.target)
    camera.updateMatrixWorld()
    const ok = FIT.every((q) => {
      p.copy(q).project(camera)
      return Math.abs(p.x) <= mx && p.y <= my && p.y >= -my
    })
    if (ok) hi = d
    else lo = d
  }
  return hi
}

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
