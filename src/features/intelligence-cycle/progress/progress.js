import { useEffect, useState } from 'react'
import { PROGRESS_KEY } from '../data/course'

/* התקדמות בלומדת "מעגל המודיעין" — מפתח localStorage משלה בלבד
   (intelligence-cycle-progress). "יסודות המודיעין" אינו נקרא ואינו נכתב
   מכאן.

   המבנה: { v: 1, seen: { [פרק]: [מזהי מסכים] }, exercises: { [מזהה]: { done, at } } }

   האחסון עלול להיות חסום (גלישה פרטית, הגדרות דפדפן) — כל גישה עטופה,
   והלומדה עובדת גם בלעדיו; רק ההתקדמות אינה נשמרת. */
const EMPTY = { v: 1, seen: {}, exercises: {} }
const listeners = new Set()

function read() {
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
    /* אחסון חסום — ההתקדמות פשוט אינה נשמרת */
  }
  listeners.forEach((fn) => fn(data))
}

export function markSeen(chapter, screenId) {
  const data = read()
  const list = data.seen[chapter] ?? []
  if (list.includes(screenId)) return
  data.seen = { ...data.seen, [chapter]: [...list, screenId] }
  write(data)
}

export function markExercise(id) {
  const data = read()
  if (data.exercises[id]?.done) return
  data.exercises = { ...data.exercises, [id]: { done: true, at: Date.now() } }
  write(data)
}

export function isExerciseDone(id) {
  return !!read().exercises[id]?.done
}

/* קריאה חיה של ההתקדמות — מתעדכנת כשמסך נצפה או תרגול הושלם */
export function useProgress() {
  const [data, setData] = useState(EMPTY)

  useEffect(() => {
    setData(read())
    listeners.add(setData)
    return () => listeners.delete(setData)
  }, [])

  return data
}
