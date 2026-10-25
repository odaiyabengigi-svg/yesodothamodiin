import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useResearch } from '../state'
import { ease, poseFor } from './scene'

const DURATION = 1.25

/* מוקד הטשטוש לכל מצב: נקודה ורדיוס בעולם. מחוץ לעיגול הזה שכבת
   הטשטוש (backdrop-filter) מרככת את החדר — חזק יותר כשתחנה בפוקוס. */
function focusFor(mode, a) {
  if (mode === 'systemic') return { p: a.Systemic, r: 0.42, blur: 7 }
  if (mode === 'scientific') return { p: a.Scientific, r: 0.64, blur: 7 }
  if (mode === 'humanistic') return { p: a.Humanistic, r: 0.64, blur: 7 }
  return { p: new Vector3(0, 0.78, -0.12), r: 1.7, blur: 4 }
}

/**
 * מעבר מצלמה רציף בין השולחן לתחנות: מסלול קשתי קל בין התנוחה
 * הנוכחית לתנוחת היעד, עם האטה בשני הקצוות. בתנועה מופחתת — קפיצה.
 * בנוסף: הסטת התמונה (filmOffset) כך שהמוקד יושב באמצע השטח שמשמאל
 * לפאנל, ותנועת ריחוף עדינה בעקבות העכבר במצב הסקירה.
 */
export default function CameraRig({ anchors, inset, blurRef, reduced }) {
  const { state } = useResearch()
  const { camera, size, pointer } = useThree()
  const from = useRef({ pos: new Vector3(), tgt: new Vector3(), r: 1.7, fp: new Vector3() })
  const to = useRef(null)
  const cur = useRef({ tgt: new Vector3(0, 0.82, -0.02), r: 1.7, fp: new Vector3(0, 0.78, -0.12), blur: 4 })
  const t = useRef(1)
  const first = useRef(true)
  const tmp = useRef(new Vector3())

  const free = Math.max(size.width - inset, size.width * 0.4)
  const aspect = free / Math.max(size.height, 1)

  useEffect(() => {
    const pose = poseFor(state.mode, anchors, aspect)
    const focus = focusFor(state.mode, anchors)
    to.current = { ...pose, focus }
    from.current.pos.copy(camera.position)
    from.current.tgt.copy(cur.current.tgt)
    from.current.r = cur.current.r
    from.current.fp.copy(cur.current.fp)
    from.current.blur = cur.current.blur
    t.current = first.current || reduced ? 1 : 0
    first.current = false
  }, [state.mode, anchors, aspect, camera, reduced])

  useFrame((_, dt) => {
    const goal = to.current
    if (!goal) return
    t.current = Math.min(1, t.current + dt / DURATION)
    const e = ease(t.current)
    camera.position.lerpVectors(from.current.pos, goal.position, e)
    /* קשת קלה כלפי מעלה באמצע המעבר — המצלמה אינה חותכת דרך החפצים */
    camera.position.y += Math.sin(Math.PI * e) * 0.12 * (t.current < 1 ? 1 : 0)
    cur.current.tgt.lerpVectors(from.current.tgt, goal.target, e)
    cur.current.fp.lerpVectors(from.current.fp, goal.focus.p, e)
    cur.current.r = from.current.r + (goal.focus.r - from.current.r) * e
    cur.current.blur = from.current.blur + (goal.focus.blur - from.current.blur) * e

    /* ריחוף עדין במצב הסקירה, בעקבות העכבר */
    if (!reduced && (state.mode === 'overview' || state.mode === 'summary') && t.current >= 1) {
      tmp.current.set(pointer.x * 0.08, pointer.y * 0.04, 0)
      camera.position.add(tmp.current)
    }
    camera.lookAt(cur.current.tgt)

    /* הסטת התמונה שמאלה בחצי רוחב הפאנל */
    const f = inset / (2 * size.width)
    const skew = f * camera.aspect * 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.getFilmWidth()
    if (Math.abs(camera.filmOffset - skew) > 1e-4) {
      camera.filmOffset = skew
      camera.updateProjectionMatrix()
    }

    /* מרכז הטשטוש ורדיוסו בפיקסלים */
    const el = blurRef.current
    if (el) {
      const p = tmp.current.copy(cur.current.fp).project(camera)
      const edge = cur.current.fp.clone().add(new Vector3(cur.current.r, 0, 0)).project(camera)
      const x = ((p.x + 1) / 2) * size.width
      const y = ((1 - p.y) / 2) * size.height
      const r = Math.abs(((edge.x - p.x) / 2) * size.width)
      el.style.setProperty('--fx', `${x.toFixed(1)}px`)
      el.style.setProperty('--fy', `${y.toFixed(1)}px`)
      el.style.setProperty('--fr', `${Math.max(80, r).toFixed(1)}px`)
      el.style.setProperty('--fb', `${cur.current.blur.toFixed(2)}px`)
    }
  })

  return null
}
