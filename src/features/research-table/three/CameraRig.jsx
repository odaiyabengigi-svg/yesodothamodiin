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
/* מקום לכדור של הגישה המערכתית. לתיבת "מה משתנה?" עמודה קבועה משלה בצד
   שמאל של הסצנה; הכדור — כיפת הזכוכית כולה, עם הרכיבים — מתמרכז באזור
   שנשאר מימין לה ומעל כפתורי הניווט, ומתרחק (dolly) רק אם אינו נכנס בו.

   הכדור מוטל מן המצלמה עצמה (NET.globe), ומן התוצאה מנוכה ההזזה שכבר
   הוחלה — כך החישוב אינו תלוי במה שצויר בפריים הקודם. מחזיר:
   x, y — כמה להזיז את התמונה (בפיקסלים; x ימינה, y מטה); fit — יחס גודל
   הכדור לאזור הפנוי (מעל 1 — המצלמה מתרחקת). בטלפון התיבה אינה בתוך
   הסצנה: x = y = 0, fit = 1. */
const UPV = new Vector3()
const GAP = 24
function roomFor(camera, canvas, size, applied) {
  const box = document.querySelector('.rt-changesbox')
  if (!box || !NET.ready || !NET.globe) return null
  const c = canvas.getBoundingClientRect()
  const bx = box.getBoundingClientRect()
  /* בטלפון התיבה בשורה משלה מעל הסצנה */
  if (bx.bottom <= c.top + 1 || bx.right <= c.left + 1) return { x: 0, y: 0, fit: 1 }
  camera.updateMatrixWorld()
  const { p, r } = NET.globe
  const proj = p.clone().project(camera)
  const cx = ((proj.x + 1) / 2) * size.width - applied.x
  const cy = ((1 - proj.y) / 2) * size.height - applied.y
  UPV.copy(camera.up).multiplyScalar(r).add(p)
  const ry = Math.abs(((1 - UPV.project(camera).y) / 2) * size.height - applied.y - cy)
  const ctl = document.querySelector('.rt-controls')
  const top = 8
  const bottom = (ctl ? ctl.getBoundingClientRect().top : c.bottom) - c.top - 10
  const h = Math.max(1, bottom - top)

  /* הכדור ממורכז בסצנה — אופקית ואנכית. לפני בחירת רכיב הסצנה ממלאת את
     כל אזור האינטראקציה (חלונית התוכן סגורה), ולכן הכדור במרכזו; אחרי
     בחירה הסצנה מצטמצמת והכדור זז שמאלה איתה, אל מרכזה החדש.

     תיבת "מה משתנה?" נשארת בפינה השמאלית העליונה: אם הכדור (כעיגול) היה
     נוגע בה, הוא זז ימינה רק כמה שצריך כדי לפנות אותה; ואם גם אז אינו
     נכנס — המצלמה מתרחקת מעט (fit). */
  const my = (top + bottom) / 2
  const need = ry + GAP
  const bl = bx.left - c.left
  const br = bx.right - c.left
  const bt = bx.top - c.top
  const bb = bx.bottom - c.top
  const dy = Math.max(bt - my, 0, my - bb)
  /* מיקום והתאמת גודל לסצנה ברוחב נתון */
  const place = (width) => {
    const left = 12
    const right = width - 12
    let mx = (left + right) / 2
    if (dy < need) mx = Math.max(mx, br + Math.sqrt(need * need - dy * dy))
    mx = Math.max(Math.min(mx, right - ry), left + ry)
    const dx = Math.max(bl - mx, 0, mx - br)
    const clear = Math.max(1, Math.hypot(dx, dy) - GAP)
    return { mx, fit: Math.max((2 * ry) / Math.max(1, right - left), (2 * ry) / h, ry / clear) }
  }
  const now = place(size.width)
  /* גודל הכדור אחיד בשני המצבים: הוא מחושב גם לסצנה הצרה שתישאר כשחלונית
     התוכן פתוחה (רוחב החדר פחות רוחב החלונית), ולכן פתיחת החלונית
     מזיזה את הכדור אך אינה מקטינה אותו */
  const roomEl = document.querySelector('.rt-room--systemic')
  let fit = now.fit
  if (roomEl) {
    const rw = roomEl.getBoundingClientRect().width
    const openW = rw - Math.max(320, rw * 0.26)
    if (openW > 0 && openW < size.width - 1) fit = Math.max(fit, place(openW).fit)
  }
  return { x: now.mx - cx, y: my - cy, fit }
}

export default function CameraRig({ anchors, blurRef, reduced }) {
  const { state } = useResearch()
  const { camera, size, pointer, gl } = useThree()
  /* הזזת התמונה כלפי מטה (בפיקסלים) כדי שרשת הגישה המערכתית תשב מתחת
     לתיבת "מה משתנה?" — ראו shiftFor */
  const shift = useRef({ x: 0, y: 0 })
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
    const room = state.mode === 'systemic' && t.current >= 1 ? roomFor(camera, gl.domElement, size, shift.current) : { x: 0, y: 0, fit: 1 / dolly.current }
    /* התרחקות: גודל הכדור ביחס הפוך למרחק, ולכן היחס הדרוש הוא dolly * fit.
       הכדור אינו גדל מעבר לתנוחה הרגילה (dolly ≥ 1) */
    const dollyWant = room ? Math.max(1, dolly.current * room.fit) : dolly.current
    dolly.current = reduced || Math.abs(dollyWant - dolly.current) < 0.002 ? dollyWant : dolly.current + (dollyWant - dolly.current) * Math.min(1, dt * 6)
    const want = room ? { x: room.x, y: room.y } : shift.current
    const k = reduced ? 1 : Math.min(1, dt * 8)
    const nx = shift.current.x + (want.x - shift.current.x) * k
    const ny = shift.current.y + (want.y - shift.current.y) * k
    if (Math.abs(nx - shift.current.x) > 0.25 || Math.abs(ny - shift.current.y) > 0.25 || ((want.x === 0 && want.y === 0) && (shift.current.x || shift.current.y))) {
      const settle = want.x === 0 && want.y === 0 && Math.abs(nx) < 0.5 && Math.abs(ny) < 0.5
      shift.current = settle ? { x: 0, y: 0 } : { x: nx, y: ny }
      if (settle) camera.clearViewOffset()
      else camera.setViewOffset(size.width, size.height, -shift.current.x, -shift.current.y, size.width, size.height)
      camera.updateProjectionMatrix()
    }

    /* בפיתוח בלבד: מיקום כיפת הזכוכית במסך, לבדיקות אוטומטיות */
    if (import.meta.env.DEV && NET.globe) {
      window.__globeRect = () => {
        const c = gl.domElement.getBoundingClientRect()
        const q = NET.globe.p.clone().project(camera)
        const e = UPV.copy(camera.up).multiplyScalar(NET.globe.r).add(NET.globe.p).project(camera)
        const x = c.left + ((q.x + 1) / 2) * size.width
        const y = c.top + ((1 - q.y) / 2) * size.height
        const r = Math.abs(((e.y - q.y) / 2) * size.height)
        return { left: Math.round(x - r), right: Math.round(x + r), top: Math.round(y - r), bottom: Math.round(y + r) }
      }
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
