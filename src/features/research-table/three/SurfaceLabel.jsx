import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Matrix4, Quaternion, Vector3 } from 'three'

const ORIGIN = () => [0, 0]

/** מיפוי הטלתי (הומוגרפיה) מן המלבן w×h אל ארבע נקודות על המסך —
    שמאל־עליון, ימין־עליון, ימין־תחתון, שמאל־תחתון — כ-matrix3d של CSS */
function quadMatrix(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2
  const dx2 = x3 - x2
  const dx3 = x0 - x1 + x2 - x3
  const dy1 = y1 - y2
  const dy2 = y3 - y2
  const dy3 = y0 - y1 + y2 - y3
  let g = 0
  let k = 0
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const det = dx1 * dy2 - dx2 * dy1
    g = (dx3 * dy2 - dx2 * dy3) / det
    k = (dx1 * dy3 - dx3 * dy1) / det
  }
  const a = (x1 - x0 + g * x1) / w
  const b = (x3 - x0 + k * x3) / h
  const d = (y1 - y0 + g * y1) / w
  const e = (y3 - y0 + k * y3) / h
  const gw = g / w
  const kh = k / h
  return `matrix3d(${a},${d},0,${gw},${b},${e},0,${kh},0,0,1,0,${x0},${y0},0,1)`
}

/**
 * תווית HTML שמונחת על משטח בסצנה — דף בתיק, תגית על שולחן האור, פתק.
 *
 * התווית היא מלבן של width×height פיקסלים, ופיקסל אחד = מילימטר אחד
 * בעולם. היא שוכבת במישור XZ של הקבוצה (פונה כלפי מעלה), והקצה העליון
 * שלה פונה אל ‎-Z. בכל פריים ארבע הפינות מוטלות במצלמה האמיתית (כולל
 * filmOffset), והאלמנט מקבל את ההומוגרפיה שממפה אותו עליהן.
 *
 * follow — אובייקט בסצנה שהתווית צמודה אליו (מיקום וסיבוב, בלי קנה
 * המידה שלו), ו-lift מעליו. כך לשונית שנשלפת מן התיק מושכת איתה את
 * הכפתור שעליה.
 *
 * למה לא <Html transform> של drei: שם מצלמת ה-CSS ממקמת כל אלמנט
 * כפיקסל אחד מ"העין" (יחידות העולם הן מטרים), והמאיץ הגרפי של הדפדפן
 * חותך או הופך אותם. הומוגרפיה דו־ממדית אינה תלויה ב-perspective כלל.
 */
export default function SurfaceLabel({ width, height, interactive = false, follow = null, lift = 0, children, ...group }) {
  const ref = useRef(null)
  const box = useRef(null)
  const { camera, size } = useThree()
  const local = useMemo(() => {
    const w = width / 2000
    const h = height / 2000
    return [new Vector3(-w, 0, -h), new Vector3(w, 0, -h), new Vector3(w, 0, h), new Vector3(-w, 0, h)]
  }, [width, height])
  const tmp = useMemo(() => new Vector3(), [])
  const quad = useMemo(() => [[0, 0], [0, 0], [0, 0], [0, 0]], [])
  const pose = useMemo(() => ({ m: new Matrix4(), p: new Vector3(), q: new Quaternion(), one: new Vector3(1, 1, 1) }), [])

  useFrame(() => {
    const g = ref.current
    const el = box.current
    if (!g || !el) return
    let world = g.matrixWorld
    if (follow) {
      follow.updateWorldMatrix(true, false)
      follow.getWorldPosition(pose.p)
      follow.getWorldQuaternion(pose.q)
      pose.p.y += lift
      world = pose.m.compose(pose.p, pose.q, pose.one)
    } else g.updateWorldMatrix(true, false)
    for (let i = 0; i < 4; i++) {
      tmp.copy(local[i]).applyMatrix4(world).project(camera)
      if (tmp.z > 1 || tmp.z < -1) {
        el.style.visibility = 'hidden'
        return
      }
      quad[i][0] = ((tmp.x + 1) / 2) * size.width
      quad[i][1] = ((1 - tmp.y) / 2) * size.height
    }
    el.style.visibility = ''
    el.style.transform = quadMatrix(width, height, quad)
  })

  return (
    <group ref={ref} {...group}>
      <Html calculatePosition={ORIGIN}>
        <div
          ref={box}
          className="rt-surface"
          style={{ width, height, pointerEvents: interactive ? 'auto' : 'none', visibility: 'hidden' }}
        >
          {children}
        </div>
      </Html>
    </group>
  )
}
