import { createContext, useContext } from 'react'
import { PHASES } from './content'
import layout from './layout.json'

/* מכונת המצבים של "בנו את המערכה".

   phase: intro → goal → boundaries → weaknesses → concept → summary

   הבחירות נשמרות בנפרד מן השלב, ולכן חזרה אחורה אינה מוחקת דבר: המטרה,
   הגבולות, השכבות והמסלול נשארים כפי שנבחרו, והמפה ממשיכה להציג אותם.
   רק "פעילות מחדש" (restart) מחזירה את הכול למצב הפתיחה — ורק של
   הפעילות הזאת. */

export const LAYERS = ['capabilities', 'connections', 'weaknesses']
export const CORRECT_ROUTE = layout.correctRoute
export const ROUTES = layout.routeOrder

export const initialState = {
  phase: 'intro',
  goalSet: false,
  space: false,
  time: false,
  layers: { capabilities: false, connections: false, weaknesses: false },
  /* הפעימה של נקודת התורפה — פעם אחת בלבד, בפעם הראשונה שכל השכבות פעילות */
  weakPulse: 0,
  weakFound: false,
  routeTried: [],
  route: null,
  /* הבחירה האחרונה ומונה הניסיונות — כדי שגם ניסיון חוזר באותו מסלול
     ייקרא שוב בקול (המשוב מתחלף ב-DOM) */
  lastRoute: null,
  attempts: 0,
}

export const allLayersOn = (s) => LAYERS.every((k) => s.layers[k])

/** האם השלב הושלם — התנאי למעבר הלאה */
export function isDone(s, phase) {
  if (phase === 'intro') return true
  if (phase === 'goal') return s.goalSet
  if (phase === 'boundaries') return s.space && s.time
  if (phase === 'weaknesses') return s.weakFound
  if (phase === 'concept') return s.route === CORRECT_ROUTE
  return true
}

export function reducer(s, a) {
  const i = PHASES.indexOf(s.phase)
  switch (a.type) {
    case 'start':
      return s.phase === 'intro' ? { ...s, phase: 'goal' } : s
    case 'next':
      return isDone(s, s.phase) && i < PHASES.length - 1 ? { ...s, phase: PHASES[i + 1] } : s
    case 'back':
      return i > 0 ? { ...s, phase: PHASES[i - 1] } : s
    case 'goal/set':
      return s.phase === 'goal' && !s.goalSet ? { ...s, goalSet: true } : s
    case 'space/set':
      return s.phase === 'boundaries' && !s.space ? { ...s, space: true } : s
    case 'time/set':
      return s.phase === 'boundaries' && !s.time ? { ...s, time: true } : s
    case 'layer/toggle': {
      if (s.phase !== 'weaknesses' || !LAYERS.includes(a.id)) return s
      const layers = { ...s.layers, [a.id]: !s.layers[a.id] }
      const next = { ...s, layers }
      /* כל השכבות פעילות בפעם הראשונה: הזכוכית עוברת לצומת והנקודה פועמת */
      if (allLayersOn(next) && s.weakPulse === 0) next.weakPulse = 1
      return next
    }
    case 'weak/identify':
      return s.phase === 'weaknesses' && allLayersOn(s) && !s.weakFound ? { ...s, weakFound: true } : s
    case 'route/choose': {
      if (s.phase !== 'concept' || !ROUTES.includes(a.id) || s.route === CORRECT_ROUTE) return s
      const base = { ...s, lastRoute: a.id, attempts: s.attempts + 1 }
      if (a.id === CORRECT_ROUTE) return { ...base, route: a.id }
      return s.routeTried.includes(a.id) ? base : { ...base, routeTried: [...s.routeTried, a.id] }
    }
    case 'restart':
      return initialState
    default:
      return s
  }
}

/* state, dispatch, ומאגר הריחוף (hover). הריחוף אינו חלק מ-state: הוא
   מתעדכן בכל תנועת עכבר, והסצנה קוראת אותו בכל פריים בלי רינדור מחדש. */
export const CampaignContext = createContext(null)
export const useCampaign = () => useContext(CampaignContext)

/** מאגר ריחוף אחד לשני מקורות: הסצנה (אזורי הפגיעה) ו-DOM (כפתורי ה-panel).
    עדכון רק כשהערך משתנה בפועל; המטרה המודגשת היא DOM ואם אין — הסצנה. */
export function createHoverStore() {
  const v = { scene: null, dom: null }
  return {
    set(src, id) {
      if (v[src] !== id) v[src] = id
    },
    clear(src, id) {
      if (v[src] === id) v[src] = null
    },
    get: () => v.dom || v.scene,
    reset() {
      v.scene = null
      v.dom = null
    },
  }
}
