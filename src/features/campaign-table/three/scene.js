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
   מבט קולנועי של מי שעומד ליד השולחן: כ-40 מעלות מעל המפה, מעט מימין
   לחזית — המפה מונחת באלכסון, וקצותיה הרחוקים נחתכים במסגרת כמו בצילום.
   המרחק והמרכז נקבעים כך שכל הכלים ותוויותיהם — וגם הטבעת הגדולה של
   הסיכום — נכנסים לשטח הסצנה בכל יחס רוחב-גובה. */
export const CAMERA = {
  fov: 30,
  elevation: (43 * Math.PI) / 180,
  azimuth: (12 * Math.PI) / 180,
}

/* השוליים במסגרת (NDC): מלמעלה נשאר מקום לקצה השולחן ולחלון שמאחוריו,
   כמו בתמונות הייחוס */
const SAFE = { left: -0.93, right: 0.93, bottom: -0.92, top: 0.71 }

const at = (u, v, y = 0) => {
  const [x, z] = uvToWorld(u, v)
  return new Vector3(x, y, z)
}
const circle = ([u, v], r, y, n = 16) => {
  const [cx, cz] = uvToWorld(u, v)
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return new Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)
  })
}

/* הנקודות שחייבות להיראות: שני מקומות הטבעת (עם ראשי העמודים), סמן
   המטרה בשני מקומותיו (עם הסיכה והתווית שמעליה), הזכוכית והשכבות, הכלי
   של המסלול, והמקומות של שאר התוויות */
const [orU, orV] = layout.objectiveRest
const [rrU, rrV] = layout.ringRest.center
const FIT = [
  ...circle(layout.ringRest.center, layout.ringRest.radius + 0.012, 0.085),
  ...circle(layout.area.center, layout.area.radius + 0.012, 0.075, 24),
  // התווית "גבולות המערכה" — מעל הטבעת, משמאל
  at(rrU - 0.16, rrV - 0.1, 0.12),
  // סמן המטרה, הסיכה, והתווית שמעליה (ברוחבה)
  at(orU - 0.075, orV, 0.21),
  at(orU + 0.075, orV, 0.21),
  at(orU, orV, 0),
  at(...layout.locations[layout.objective], 0.18),
  at(layout.sheets[0] - 0.06, layout.sheets[1] - 0.1, 0),
  at(layout.sheets[0] + 0.1, layout.sheets[1] + 0.11, 0),
  at(layout.sheets[0] - 0.13, layout.sheets[1] + 0.12, 0.02),
  ...layout.routeTool.map((p) => at(...p, 0.01)),
  at(layout.routeTool[0][0], layout.routeTool[0][1] + 0.04, 0),
]

const dirOf = () =>
  new Vector3(
    Math.sin(CAMERA.azimuth) * Math.cos(CAMERA.elevation),
    Math.sin(CAMERA.elevation),
    Math.cos(CAMERA.azimuth) * Math.cos(CAMERA.elevation),
  )

/**
 * מיקום המצלמה ונקודת המבט לשטח סצנה ביחס נתון: מרכז נקודות FIT במסגרת,
 * ומרחק מזערי שבו כולן בתוכה (חיפוש בינארי). כמה סבבים, כי המרחק משנה
 * את מיקום המרכז על המסך ולהפך.
 */
export function frameCamera(camera, aspect) {
  camera.aspect = aspect
  camera.fov = CAMERA.fov
  camera.updateProjectionMatrix()
  const dir = dirOf()
  const target = new Vector3()
  for (const q of FIT) target.add(q)
  target.divideScalar(FIT.length).setY(0)
  const p = new Vector3()
  const right = new Vector3()
  const up = new Vector3()
  const cx = (SAFE.left + SAFE.right) / 2
  const cy = (SAFE.bottom + SAFE.top) / 2
  let d = 2.5
  const place = (dist) => {
    camera.position.copy(target).addScaledVector(dir, dist)
    camera.lookAt(target)
    camera.updateMatrixWorld()
  }
  const bounds = () => {
    let x0 = Infinity
    let x1 = -Infinity
    let y0 = Infinity
    let y1 = -Infinity
    for (const q of FIT) {
      p.copy(q).project(camera)
      x0 = Math.min(x0, p.x)
      x1 = Math.max(x1, p.x)
      y0 = Math.min(y0, p.y)
      y1 = Math.max(y1, p.y)
    }
    return { x0, x1, y0, y1 }
  }
  for (let round = 0; round < 4; round++) {
    let lo = 0.6
    let hi = 9
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2
      place(m)
      const b = bounds()
      if (b.x0 >= SAFE.left && b.x1 <= SAFE.right && b.y0 >= SAFE.bottom && b.y1 <= SAFE.top) hi = m
      else lo = m
    }
    d = hi
    place(d)
    const b = bounds()
    const tan = Math.tan((CAMERA.fov * Math.PI) / 360)
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    target.addScaledVector(right, ((b.x0 + b.x1) / 2 - cx) * d * tan * aspect)
    target.addScaledVector(up, ((b.y0 + b.y1) / 2 - cy) * d * tan)
  }
  place(d)
  return { position: camera.position.clone(), target: target.clone(), distance: d }
}

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
