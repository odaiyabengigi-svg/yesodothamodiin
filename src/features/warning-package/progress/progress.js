import { useCallback, useEffect, useRef, useState } from 'react'
import { PROGRESS_KEY } from '../data/course'

/* התקדמות בלומדת "מארז התרעה" — מפתח localStorage משלה בלבד
   (warning-package-progress). שתי הלומדות האחרות אינן נקראות ואינן
   נכתבות מכאן. אותו מנגנון של "מעגל המודיעין", בלי שרת ובלי התחברות.

   המבנה: {
     v: 1,
     seen:    { [מספר פרק]: [מזהי מקטעים] }   — כולל 'end' כשמגיעים לסוף הפרק
     done:    { [מזהה תרגול]: true }
     answers: { [מזהה תרגול]: מצב התשובות }    — כדי שתשובות לא יתאפסו
   }

   האחסון עלול להיות חסום (גלישה פרטית) — כל גישה עטופה, והלומדה עובדת
   גם בלעדיו; רק ההתקדמות אינה נשמרת בין ביקורים. */
const EMPTY = { v: 1, seen: {}, done: {}, answers: {} }
const listeners = new Set()
let memory = null // גיבוי בזיכרון כשהאחסון חסום

function read() {
  if (memory) return memory
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY)
    const data = raw ? JSON.parse(raw) : null
    return data && data.v === 1 ? { ...EMPTY, ...data } : { ...EMPTY }
  } catch {
    return { ...EMPTY }
  }
}

function write(data) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(data))
  } catch {
    memory = data
  }
  listeners.forEach((fn) => fn(data))
}

export function markSeen(chapter, sectionId) {
  const data = read()
  const list = data.seen[chapter] ?? []
  if (list.includes(sectionId)) return
  write({ ...data, seen: { ...data.seen, [chapter]: [...list, sectionId] } })
}

export function markDone(id) {
  const data = read()
  if (data.done[id]) return
  write({ ...data, done: { ...data.done, [id]: true } })
}

/** מצב הפרק במסך הפרקים ובתפריט: 'none' | 'progress' | 'done' */
export function chapterStatus(progress, chapter) {
  const seen = progress.seen[chapter.n] ?? []
  const started = seen.length > 0 || chapter.required.some((id) => progress.done[id])
  if (!started) return 'none'
  const complete = seen.includes('end') && chapter.required.every((id) => progress.done[id])
  return complete ? 'done' : 'progress'
}

/* קריאה חיה של ההתקדמות — מתעדכנת כשמקטע נצפה או תרגול הושלם */
export function useProgress() {
  const [data, setData] = useState(EMPTY)

  useEffect(() => {
    setData(read())
    listeners.add(setData)
    return () => listeners.delete(setData)
  }, [])

  return data
}

/* מחיקת התשובות השמורות של תרגול אחד בלבד (שאר ההתקדמות נשארת) */
function forgetAnswers(id) {
  const data = read()
  if (!(id in data.answers)) return
  const { [id]: _dropped, ...answers } = data.answers
  write({ ...data, answers })
}

/* מצב של תרגול שנשמר: כמו useState, אבל הערך נכתב גם לאחסון, כך שתשובות
   שנבחרו אינן מתאפסות במעבר בין פרקים או ברענון.

   persist: false — התרגול מתחיל נקי בכל טעינה: הערך נשמר רק בזיכרון של
   הרכיב (עד רענון או יציאה מהעמוד), לא נכתב לאחסון, ותשובות שנשמרו לו
   בעבר נמחקות ואינן נטענות. */
export function useSaved(id, initial, { persist = true } = {}) {
  const [value, setValue] = useState(() => {
    if (!persist) return initial
    const saved = read().answers[id]
    return saved === undefined ? initial : saved
  })

  useEffect(() => {
    if (!persist) forgetAnswers(id)
  }, [id, persist])

  /* הערך העדכני נשמר גם ב-ref, כדי שהכתיבה לאחסון תיעשה מחוץ לעדכון
     המצב של React (כתיבה מעדכנת מאזינים ברכיבים אחרים) */
  const latest = useRef(value)

  const update = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(latest.current) : next
      latest.current = resolved
      setValue(resolved)
      if (!persist) return
      const data = read()
      write({ ...data, answers: { ...data.answers, [id]: resolved } })
    },
    [id, persist],
  )

  return [value, update]
}
