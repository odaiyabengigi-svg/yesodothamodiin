import { Vector3 } from 'three'
import { pois } from '../../data/simulator'

/* חוזה עם המודל (scripts/cycle-simulator/build_terrain.py): שמות האובייקטים
   ונקודות העיגון. ‏Z של Blender הופך ל-Y, והצד הרחוק של המפה (+Y ב-Blender)
   הוא ‎-Z כאן. */
export const MODEL_URL = `${import.meta.env.BASE_URL}models/intelligence-terrain.glb`
export const MAP_URL = `${import.meta.env.BASE_URL}models/intelligence-terrain-map.webp`
export const DRACO_PATH = `${import.meta.env.BASE_URL}draco/`

export const MAP_W = 2.0
export const MAP_D = 1.4
export const SEA = 0.028

/** נקודה במפה (u, v) → x, z בעולם */
export const uvToWorld = (u, v) => [(u - 0.5) * MAP_W, -(v - 0.5) * MAP_D]

export const ZONES = ['Zone_Activity', 'Zone_Interest_North', 'Zone_Interest_South', 'Zone_Collection_Coast', 'Zone_Change_Harbor']
export const POI_IDS = Object.keys(pois).map(Number)

/** נקודות העיגון (Anchor_POI_n) בעולם, לפי מספר המוקד */
export function readAnchors(scene) {
  scene.updateMatrixWorld(true)
  const a = {}
  scene.traverse((o) => {
    if (o.name.startsWith('Anchor_POI_')) a[Number(o.name.slice(11))] = o.getWorldPosition(new Vector3())
  })
  return a
}

export function readNodes(scene) {
  const n = {}
  scene.traverse((o) => {
    if (o.name && !n[o.name]) n[o.name] = o
  })
  return n
}

/* ---------- המצלמה ----------
   מבט מבוקר מעל הלוח: כ-40° מעל האופק, מן הצד הקרוב, עם סיבוב קטן בלבד
   וזום מוגבל — המפה לעולם אינה "הולכת לאיבוד". */
export const CAMERA = {
  fov: 34,
  polar: { min: (46 * Math.PI) / 180, max: (58 * Math.PI) / 180, start: (51 * Math.PI) / 180 },
  azimuth: { min: -(18 * Math.PI) / 180, max: (18 * Math.PI) / 180 },
  target: new Vector3(0, 0.03, 0.04),
}

/** מרחק המצלמה שמכניס את הלוח כולו למסגרת, לפי יחס הרוחב-גובה */
export function fitDistance(aspect) {
  const fovY = (CAMERA.fov * Math.PI) / 180
  const halfW = MAP_W / 2 + 0.06
  const halfD = MAP_D / 2 + 0.06
  const byWidth = halfW / Math.tan(fovY / 2) / Math.max(aspect, 0.6)
  const byDepth = (halfD * 1.1) / Math.tan(fovY / 2)
  return Math.max(byWidth, byDepth) * 0.9
}
