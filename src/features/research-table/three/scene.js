import { Vector3 } from 'three'

/* חוזה עם המודל (tools/research-table/build_scene.py): שמות האובייקטים
   ונקודות העיגון, וזוויות הסיבוב של שולחן האור ושל התיק על השולחן. */
export const MODEL_URL = `${import.meta.env.BASE_URL}models/research-table.glb`
export const DRACO_PATH = `${import.meta.env.BASE_URL}draco/`

export const TABLE_TOP = 0.76
const DEG = Math.PI / 180
const UP = new Vector3(0, 1, 0)
/* סיבוב סביב הציר האנכי. ‏Z של Blender הופך ל-Y, באותו כיוון סיבוב */
export const YAW = { scientific: -16 * DEG, humanistic: 14 * DEG }

/** מיקומי נקודות העיגון (Anchor_*) בעולם, לפי שם בלי הקידומת */
export function readAnchors(scene) {
  scene.updateMatrixWorld(true)
  const a = {}
  scene.traverse((o) => {
    if (o.name.startsWith('Anchor_')) a[o.name.slice(7)] = o.getWorldPosition(new Vector3())
  })
  return a
}

/** נקודה במערכת הצירים של משטח מסובב (שולחן האור, התיק):
    dx ימינה, dy אל הצד הרחוק של השולחן — כמו ב-Blender */
export function onSurface(center, yaw, dx, dy, lift = 0) {
  const x = dx
  const z = -dy
  return new Vector3(
    center.x + x * Math.cos(yaw) + z * Math.sin(yaw),
    center.y + lift,
    center.z - x * Math.sin(yaw) + z * Math.cos(yaw),
  )
}

/* ---------- תנוחות המצלמה ----------
   offset — מן המטרה אל המצלמה. במסך צר (או כשהפאנל גוזל חלק גדול מן
   הרוחב) המצלמה מתרחקת באותו כיוון, כדי שהמוקד ייכנס כולו. */
const POSE = {
  overview: { target: () => new Vector3(0, 0.8, 0.02), offset: new Vector3(0, 1.36, 2.42), fit: 2.05 },
  summary: { target: () => new Vector3(0, 0.8, -0.04), offset: new Vector3(0, 1.62, 2.14), fit: 2.05 },
  /* הגישה המערכתית: התנוחה היא התצוגה המקדימה של שלב הקריאה (הכדור קטן
     מעט). בפעילות המצלמה מתקרבת ממנה עד פי 0.8 — ראו ACTIVE_DOLLY ב-CameraRig */
  systemic: { target: (a) => a.Systemic.clone().add(new Vector3(0, -0.02, 0)), offset: new Vector3(0, 0.175, 1.625), fit: 0.95 },
  /* yaw — המצלמה עומדת מול החזית של המגש או של התיק, כך שהם נראים ישרים */
  scientific: { target: (a) => a.Scientific.clone().add(new Vector3(0, 0, 0.03)), offset: new Vector3(0, 0.84, 0.74), fit: 1.3, yaw: YAW.scientific },
  humanistic: { target: (a) => a.Humanistic.clone().add(new Vector3(0.03, 0, 0.03)), offset: new Vector3(0, 0.84, 0.74), fit: 1.3, yaw: YAW.humanistic },
}

/** aspect — יחס הרוחב-גובה של השטח הפנוי לסצנה (בלי הפאנל) */
export function poseFor(mode, anchors, aspect) {
  const p = POSE[mode] || POSE.overview
  const target = p.target(anchors)
  const k = Math.min(2.4, Math.max(1, Math.pow(p.fit / Math.max(aspect, 0.3), 0.85)))
  const offset = p.offset.clone().applyAxisAngle(UP, p.yaw || 0)
  const position = target.clone().add(offset.multiplyScalar(k))
  return { position, target }
}

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
