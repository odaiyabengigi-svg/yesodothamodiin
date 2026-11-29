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
/* מקום לכדור של הגישה המערכתית — כיפת הזכוכית כולה, עם הרכיבים. הכדור
   מתמרכז בסצנה, אופקית ואנכית, בין ראש הסצנה לבין כפתורי הניווט:

   - שלב הקריאה (systemIntro): הסצנה היא הצד השמאלי, והכדור — תצוגה מקדימה
     בגודל התנוחה של התחנה (קטן ממנה רק אם אינו נכנס).
   - הפעילות (systemActivity): אזור התוכן יצא מן הפריסה והסצנה ממלאת את
     הרוחב. הכדור מתקרב (dolly עד ACTIVE_DOLLY) וגדל עד הגודל הגדול ביותר
     שנכנס בגובה הפנוי ולצד כרטיס "מה משתנה?" שבפינה השמאלית העליונה. אם
     הכדור (כעיגול) היה נוגע בכרטיס, הוא זז ימינה רק כמה שצריך כדי לפנות
     אותו. בטלפון הכרטיס בשורה משלו מעל הסצנה.

   הכדור מוטל מן המצלמה עצמה (NET.globe), ומן התוצאה מנוכה ההזזה שכבר
   הוחלה — כך החישוב אינו תלוי במה שצויר בפריים הקודם. מחזיר:
   x, y — כמה להזיז את התמונה (בפיקסלים; x ימינה, y מטה); fit — יחס גודל
   הכדור לאזור הפנוי (מעל 1 — המצלמה מתרחקת). */
const UPV = new Vector3()
/* בין הכדור לכרטיס, ובין הכדור לשולי הסצנה ולכפתורי הניווט */
const GAP = 24
const EDGE = 14
/* כמה קרוב המצלמה מתקרבת בפעילות (1 = תנוחת התחנה, שבה הכדור בגודל
   התצוגה המקדימה). 0.8 — הכדור גדל עד פי 1.25 */
const ACTIVE_DOLLY = 0.8
function roomFor(camera, canvas, size, applied) {
  if (!NET.ready || !NET.globe) return null
  const c = canvas.getBoundingClientRect()
  camera.updateMatrixWorld()
  const { p, r } = NET.globe
  const proj = p.clone().project(camera)
  const cx = ((proj.x + 1) / 2) * size.width - applied.x
  const cy = ((1 - proj.y) / 2) * size.height - applied.y
  UPV.copy(camera.up).multiplyScalar(r).add(p)
  const ry = Math.abs(((1 - UPV.project(camera).y) / 2) * size.height - applied.y - cy)
  const ctl = document.querySelector('.rt-controls')
  const top = EDGE
  const bottom = (ctl ? ctl.getBoundingClientRect().top : c.bottom) - c.top - EDGE
  const left = EDGE
  const right = size.width - EDGE
  const my = (top + bottom) / 2
  let mx = (left + right) / 2
  /* הכרטיס — רק כשהוא בתוך הסצנה (בטלפון הוא בשורה משלו, מעליה) */
  const el = document.querySelector('.rt-changesbox')?.getBoundingClientRect()
  const box = el && el.bottom > c.top + 1 && el.right > c.left + 1 ? { l: el.left - c.left, r: el.right - c.left, t: el.top - c.top, b: el.bottom - c.top } : null
  /* המרחק האנכי בין מרכז הכדור לכרטיס (0 — באותו גובה) */
  const dy = box ? Math.max(box.t - my, 0, my - box.b) : 0
  const clearOf = (x) => Math.hypot(Math.max(box.l - x, 0, x - box.r), dy)

  /* הרדיוס הגדול ביותר שנכנס: בגובה וברוחב הפנויים, ובמרחק GAP מן הכרטיס
     כשהכדור צמוד לשוליים הרחוקים ממנו (חיפוש בינארי) */
  const fits = (R) => 2 * R <= right - left && 2 * R <= bottom - top && (!box || clearOf(right - R) >= R + GAP)
  let lo = 1
  let hi = Math.max(1, Math.min(right - left, bottom - top) / 2)
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) lo = mid
    else hi = mid
  }
  const fit = ry / lo

  /* מיקום לגודל הנוכחי: במרכז, ואם הכרטיס בדרך — ימינה רק כמה שצריך */
  if (box && dy < ry + GAP) mx = Math.max(mx, box.r + Math.sqrt((ry + GAP) ** 2 - dy * dy))
  mx = Math.max(Math.min(mx, right - ry), left + ry)
  return { x: mx - cx, y: my - cy, fit }
}

export default function CameraRig({ anchors, blurRef, reduced }) {
  const { state, screen } = useResearch()
  const { camera, size, pointer, gl } = useThree()
  /* הזזת התמונה (בפיקסלים) כדי שהכדור של הגישה המערכתית יתמרכז באזור
     הפנוי — ראו roomFor */
  const shift = useRef({ x: 0, y: 0 })
  /* גודל הקנבס שלפיו הוחלה ההזזה — כשהוא משתנה, ההזזה מוחלת מחדש */
  const shiftSize = useRef({ w: 0, h: 0 })
  /* מרחק המצלמה בגישה המערכתית ביחס לתנוחה (1 = התנוחה; פחות — קרוב יותר) */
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
    /* רק רוחב הסצנה השתנה (למשל אזור התוכן נסגר) והתנוחה זהה — בלי מעבר
       מצלמה חדש; המרכוז וההתקרבות (roomFor) ממשיכים בלי המתנה */
    const g = to.current
    if (!first.current && g && g.mode === state.mode && g.position.distanceToSquared(pose.position) < 1e-8 && g.target.distanceToSquared(pose.target) < 1e-8) return
    to.current = { ...pose, focus, mode: state.mode }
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

    /* בגישה המערכתית: הכדור מתמרכז באזור הפנוי (roomFor). setViewOffset
       מזיז את ההטלה בלבד, וכפתורי הרכיבים (Html) זזים איתה; ההתקרבות
       וההתרחקות (dolly) משנות את גודל הכדור. */
    /* קודם המרחק הנוכחי, ורק אחריו המדידה — כך המדידה רואה את המצלמה
       כפי שתצויר */
    if (Math.abs(dolly.current - 1) > 0.0005) {
      camera.position.sub(cur.current.tgt).multiplyScalar(dolly.current).add(cur.current.tgt)
    }
    const systemic = state.mode === 'systemic'
    const room = systemic && t.current >= 1 ? roomFor(camera, gl.domElement, size, shift.current) : { x: 0, y: 0, fit: 1 / dolly.current }
    /* גודל הכדור ביחס הפוך למרחק, ולכן המרחק הדרוש הוא dolly * fit. בשלב
       הקריאה הכדור אינו גדל מעבר לתנוחה (תצוגה מקדימה, dolly ≥ 1); בפעילות
       הוא גדל עד ACTIVE_DOLLY — ובתנועה מופחתת, בלי מעבר */
    const floor = systemic && screen.view === 'systemActivity' ? ACTIVE_DOLLY : 1
    const dollyWant = room ? Math.max(floor, dolly.current * room.fit) : dolly.current
    dolly.current = reduced || Math.abs(dollyWant - dolly.current) < 0.002 ? dollyWant : dolly.current + (dollyWant - dolly.current) * Math.min(1, dt * 7)
    const want = room ? { x: room.x, y: room.y } : shift.current
    const k = reduced ? 1 : Math.min(1, dt * 8)
    const nx = shift.current.x + (want.x - shift.current.x) * k
    const ny = shift.current.y + (want.y - shift.current.y) * k
    const resized = shiftSize.current.w !== size.width || shiftSize.current.h !== size.height
    if (resized || Math.abs(nx - shift.current.x) > 0.25 || Math.abs(ny - shift.current.y) > 0.25 || ((want.x === 0 && want.y === 0) && (shift.current.x || shift.current.y))) {
      const settle = want.x === 0 && want.y === 0 && Math.abs(nx) < 0.5 && Math.abs(ny) < 0.5
      shift.current = settle ? { x: 0, y: 0 } : { x: nx, y: ny }
      shiftSize.current = { w: size.width, h: size.height }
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
