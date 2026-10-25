import { createContext, useContext } from 'react'
import { draft, STATIONS } from './content'

/* מצב אחד לכל החוויה — הסצנה התלת־ממדית ואזור התוכן קוראים מאותו מקום.

   mode: overview | systemic | scientific | humanistic | summary
   ההתקדמות נשמרת בזיכרון בלבד: הפרק אינו שומר דבר באחסון הדפדפן. */

const sci = draft.scientific
const sys = draft.systemic
const hum = draft.humanistic

/* שלושת היעדים בפעילות של הגישה המדעית */
export const ANSWERS = ['supports', 'refutes', 'neutral']

export const initialState = {
  mode: 'overview',
  hovered: null,
  /* גרירה של ידיעה בעיצומה — המצלמה אינה מגיבה לעכבר בזמן הזה */
  dragging: false,
  systemic: { selected: null, visited: [] },
  /* answers — לאיזה יעד שויכה כל ידיעה; picked — הידיעה שנבחרה בלחיצה;
     checked — האם נלחץ "בדיקה" מאז השינוי האחרון; last — השיוך האחרון */
  scientific: { answers: {}, picked: null, checked: false, last: null },
  humanistic: { layer: null, visited: [] },
  summarySeen: false,
}

export function reducer(state, action) {
  switch (action.type) {
    case 'hover':
      return state.hovered === action.station ? state : { ...state, hovered: action.station }
    case 'open':
      return { ...state, mode: action.station, hovered: null, scientific: { ...state.scientific, picked: null } }
    case 'back': {
      /* חזרה לשולחן אחרי שכל שלוש התחנות הושלמו — מעבר לתמונה המודיעינית */
      const all = STATIONS.every((s) => isComplete(state, s))
      const next = { ...state, scientific: { ...state.scientific, picked: null } }
      if (all && !state.summarySeen) return { ...next, mode: 'summary', summarySeen: true }
      return { ...next, mode: 'overview' }
    }
    case 'summary':
      return { ...state, mode: 'summary', summarySeen: true }
    case 'node': {
      const visited = state.systemic.visited.includes(action.id) ? state.systemic.visited : [...state.systemic.visited, action.id]
      return { ...state, systemic: { selected: action.id, visited } }
    }
    /* בחירת ידיעה (לחיצה שנייה על אותה ידיעה, או id ריק — ביטול הבחירה) */
    case 'pick': {
      const picked = action.id && state.scientific.picked !== action.id ? action.id : null
      return picked === state.scientific.picked ? state : { ...state, scientific: { ...state.scientific, picked } }
    }
    /* שיוך ידיעה ליעד — הפונקציה היחידה שמשנה תשובה, גם בגרירה וגם בלחיצה.
       answer ריק מחזיר את הידיעה לרשימה. כל שינוי מבטל את הבדיקה הקודמת. */
    case 'assign': {
      const answers = { ...state.scientific.answers }
      if (action.answer) answers[action.report] = action.answer
      else delete answers[action.report]
      return { ...state, scientific: { answers, picked: null, checked: false, last: { report: action.report, answer: action.answer || null } } }
    }
    case 'check':
      return { ...state, scientific: { ...state.scientific, picked: null, checked: true, last: null } }
    /* ניסיון נוסף: הידיעות ששויכו נכון נשארות, השאר חוזרות לרשימה */
    case 'retry': {
      const answers = {}
      for (const r of sci.reports) if (state.scientific.answers[r.id] === correctAnswer(r)) answers[r.id] = state.scientific.answers[r.id]
      return { ...state, scientific: { answers, picked: null, checked: false, last: null } }
    }
    case 'drag':
      return state.dragging === action.on ? state : { ...state, dragging: action.on }
    case 'layer': {
      const visited = state.humanistic.visited.includes(action.id) ? state.humanistic.visited : [...state.humanistic.visited, action.id]
      return { ...state, humanistic: { layer: action.id, visited } }
    }
    default:
      return state
  }
}

/** התשובה הנכונה לידיעה: "סותרת" אם היא סותרת אחת האפשרויות, "תומכת" אם
    היא מתיישבת עם אחת מהן, ואחרת — "אינה מספיקה להכרעה" */
export function correctAnswer(report) {
  const rel = Object.values(report.relation)
  return rel.includes('refutes') ? 'refutes' : rel.includes('supports') ? 'supports' : 'neutral'
}

/** האפשרות שהידיעה מכריעה לגביה, אם יש כזו */
export function reportTarget(report) {
  return sci.hypotheses.find((h) => report.relation[h.id] !== 'neutral') || null
}

/** מה שהסצנה מציגה על שולחן האור: אחרי הבדיקה, כל ידיעה שסווגה נכון
    מונחת על האפשרות שהיא מכריעה לגביה */
export function scenePlacements(s) {
  const out = {}
  if (!s.checked) return out
  for (const r of sci.reports) {
    const h = reportTarget(r)
    if (h && s.answers[r.id] === correctAnswer(r)) out[r.id] = h.id
  }
  return out
}

/* מצב כל השערה, נגזר מן הידיעות שהונחו עליה: refuted גובר על הכול */
export function hypothesisStates(placements) {
  const out = {}
  for (const h of sci.hypotheses) {
    const rel = sci.reports.filter((r) => placements[r.id] === h.id).map((r) => r.relation[h.id])
    out[h.id] = rel.includes('refutes') ? 'refuted' : rel.includes('supports') ? 'supported' : 'open'
  }
  const refuted = Object.values(out).filter((s) => s === 'refuted').length
  if (refuted === sci.hypotheses.length - 1) {
    for (const h of sci.hypotheses) if (out[h.id] !== 'refuted') out[h.id] = 'standing'
  }
  return out
}

export function isComplete(state, station) {
  if (station === 'systemic') return sys.nodes.filter((n) => n.id !== sys.center).every((n) => state.systemic.visited.includes(n.id))
  if (station === 'scientific') {
    const s = state.scientific
    return s.checked && sci.reports.every((r) => s.answers[r.id] === correctAnswer(r))
  }
  if (station === 'humanistic') return hum.layers.every((l) => state.humanistic.visited.includes(l.id))
  return false
}

export const ResearchContext = createContext(null)

export function useResearch() {
  return useContext(ResearchContext)
}
