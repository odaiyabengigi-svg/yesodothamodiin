import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useResearch } from '../state'
import { ease, poseFor } from './scene'
import { NET } from './Globe'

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
 * בנוסף: תנועת ריחוף עדינה בעקבות העכבר במצב הסקירה. בתוך תחנה המצלמה
 * אינה מגיבה לסמן, ובחירת תשובה אינה מזיזה אותה.
 */
/* מקום לרשת של הגישה המערכתית ליד תיבת "מה משתנה?".
   התיבה צפה בפינה השמאלית העליונה, ולכן רק רכיב שנמצא אופקית בתחומה
   צריך לרדת מתחתיה; רכיבים שמימינה אינם מזיזים דבר. הרכיבים מוטלים מן
   המצלמה עצמה (NET), ומן התוצאה מנוכה ההזזה שכבר הוחלה — כך החישוב אינו
   תלוי במה שצויר בפריים הקודם. מחזיר:
   shift — כמה להזיז את התמונה מטה (בפיקסלים), כך שכל רכיב שמתחת לתיבה
   יושב 14px מתחתיה; fit — מעל 1 כשאין מקום להזזה הזו עד כפתורי הניווט,
   ואז המצלמה מתרחקת. בטלפון התיבה אינה מעל הסצנה: shift 0, fit 1. */
const UPV = new Vector3()
function roomFor(camera, canvas, height, applied) {
  const box = document.querySelector('.rt-changesbox')
  if (!box || !NET.ready || !NET.points.length) return null
  const c = canvas.getBoundingClientRect()
  const bx = box.getBoundingClientRect()
  if (bx.bottom <= c.top + 1) return { shift: 0, fit: 1 }
  camera.updateMatrixWorld()
  const width = c.width
  const toPx = (v) => ((1 - v.y) / 2) * height
  const toX = (v) => ((v.x + 1) / 2) * width
  const ceil = bx.bottom - c.top + 14
  const left = bx.left - c.left - 14
  const right = bx.right - c.left + 14
  let top = Infinity
  let bottom = -Infinity
  let need = 0
  for (const { p, r } of NET.points) {
    const proj = p.clone().project(camera)
    const y = toPx(proj) - applied
    const x = toX(proj)
    UPV.copy(camera.up).multiplyScalar(r).add(p)
    const ry = Math.abs(toPx(UPV.project(camera)) - applied - y)
    top = Math.min(top, y - ry)
    bottom = Math.max(bottom, y + ry)
    /* רק רכיב שחופף את התיבה אופקית צריך לרדת מתחתיה */
    if (x + ry > left && x - ry < right) need = Math.max(need, ceil - (y - ry))
  }
  const ctl = document.querySelector('.rt-controls')
  const floor = (ctl ? ctl.getBoundingClientRect().top : c.bottom) - c.top - 10
  const below = Math.max(0, floor - bottom)
  return { shift: Math.min(need, below), fit: 1 + Math.max(0, need - below) / Math.max(1, bottom - top) }
}

export default function CameraRig({ anchors, blurRef, reduced }) {
  const { state } = useResearch()
  const { camera, size, pointer, gl } = useThree()
  /* הזזת התמונה כלפי מטה (בפיקסלים) כדי שרשת הגישה המערכתית תשב מתחת
     לתיבת "מה משתנה?" — ראו shiftFor */
  const shift = useRef(0)
  /* התרחקות המצלמה בגישה המערכתית (1 = התנוחה הרגילה) */
  const dolly = useRef(1)
  const from = useRef({ pos: new Vector3(), tgt: new Vector3(), r: 1.7, fp: new Vector3() })
  const to = useRef(null)
  const cur = useRef({ tgt: new Vector3(0, 0.82, -0.02), r: 1.7, fp: new Vector3(0, 0.78, -0.12), blur: 4 })
  const t = useRef(1)
  const first = useRef(true)
  const tmp = useRef(new Vector3())

  const aspect = size.width / Math.max(size.height, 1)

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

    /* בגישה המערכתית: התמונה זזה מטה עד שהרכיב העליון ברשת נמצא מתחת
       לתיבת "מה משתנה?". setViewOffset מזיז את ההטלה בלבד — המצלמה,
       המרחק וגודל הכדור אינם משתנים, וכפתורי הרכיבים (Html) זזים איתה. */
    /* קודם ההתרחקות הנוכחית, ורק אחריה המדידה — כך המדידה רואה את המצלמה
       כפי שתצויר */
    if (dolly.current > 1.0005) {
      camera.position.sub(cur.current.tgt).multiplyScalar(dolly.current).add(cur.current.tgt)
    }
    const room = state.mode === 'systemic' && t.current >= 1 ? roomFor(camera, gl.domElement, size.height, shift.current) : { shift: 0, fit: 1 / dolly.current }
    /* התרחקות: גודל הרשת ביחס הפוך למרחק, ולכן היחס הדרוש הוא dolly * fit */
    const dollyWant = room ? Math.max(1, dolly.current * room.fit) : dolly.current
    dolly.current = reduced || Math.abs(dollyWant - dolly.current) < 0.002 ? dollyWant : dolly.current + (dollyWant - dolly.current) * Math.min(1, dt * 6)
    const want = room ? room.shift : shift.current
    const next = reduced ? want : shift.current + (want - shift.current) * Math.min(1, dt * 8)
    if (Math.abs(next - shift.current) > 0.25 || (want === 0 && shift.current !== 0)) {
      shift.current = Math.abs(next) < 0.5 && want === 0 ? 0 : next
      if (shift.current === 0) camera.clearViewOffset()
      else camera.setViewOffset(size.width, size.height, 0, -shift.current, size.width, size.height)
      camera.updateProjectionMatrix()
    }

    /* מרכז הטשטוש ורדיוסו בפיקסלים — על המעטפת, כדי ששכבת הטשטוש
       ושכבת ההצללה (שתיהן יורשות את המשתנים) ישתמשו באותו מוקד */
    const el = blurRef.current?.parentElement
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
