import { createContext, useContext } from 'react'
import { draft, STATIONS } from './content'

/* מצב אחד לכל החוויה — הסצנה התלת־ממדית ואזור התוכן קוראים מאותו מקום.

   mode: overview | systemic | scientific | humanistic | summary
   ההתקדמות נשמרת בזיכרון בלבד: הפרק אינו שומר דבר באחסון הדפדפן. */

const sci = draft.scientific
const sys = draft.systemic
const hum = draft.humanistic

/* "אינה מפריכה אף אפשרות" — התשובה הרביעית בסבבי ההפרכה */
export const NONE = 'none'

/* סבבי ההפרכה: ידיעה אחת בכל סבב.
   currentEvidenceIndex — הידיעה הנוכחית; selectedHypothesis — הבחירה
   האחרונה (A/B/C/none); eliminatedHypotheses — מה שכבר הופרך;
   feedback — correct | wrong | neutral; isAnswered — נענתה נכון ואפשר
   להמשיך; isCompleted — כל הידיעות נבחנו; hovered — אפשרות שהעכבר
   מעליה (באזור התוכן או בסצנה), כדי להאיר את מקבילתה. */
export const initialRounds = {
  currentEvidenceIndex: 0,
  selectedHypothesis: null,
  eliminatedHypotheses: [],
  feedback: null,
  isAnswered: false,
  isCompleted: false,
  hovered: null,
}

export const initialState = {
  mode: 'overview',
  hovered: null,
  systemic: { selected: null, visited: [] },
  scientific: initialRounds,
  humanistic: { layer: null, visited: [] },
  summarySeen: false,
}

/** האפשרות שהידיעה מפריכה, לפי relation שבקובץ התוכן — או NONE */
export function refutedBy(report) {
  return sci.hypotheses.find((h) => report.relation[h.id] === 'refutes')?.id || NONE
}

/** האם אפשר לבחור באפשרות עכשיו (גם מן הסצנה וגם מאזור התוכן) */
export function canChoose(rounds, choice) {
  if (rounds.isAnswered || rounds.isCompleted) return false
  return choice === NONE || !rounds.eliminatedHypotheses.includes(choice)
}

/* תשובה בסבב — הפונקציה היחידה שמעדכנת את הבחירה, לחיצה בסצנה ולחיצה
   באזור התוכן קוראות לה באותו אופן. תשובה שגויה אינה פוסלת דבר. */
function answer(rounds, choice) {
  if (!canChoose(rounds, choice)) return rounds
  const report = sci.reports[rounds.currentEvidenceIndex]
  const right = refutedBy(report)
  if (choice !== right) return { ...rounds, selectedHypothesis: choice, feedback: 'wrong', isAnswered: false }
  return {
    ...rounds,
    selectedHypothesis: choice,
    feedback: right === NONE ? 'neutral' : 'correct',
    isAnswered: true,
    eliminatedHypotheses: right === NONE ? rounds.eliminatedHypotheses : [...rounds.eliminatedHypotheses, right],
  }
}

function next(rounds) {
  if (!rounds.isAnswered) return rounds
  const i = rounds.currentEvidenceIndex + 1
  if (i >= sci.reports.length) return { ...rounds, selectedHypothesis: null, feedback: null, isAnswered: false, isCompleted: true }
  return { ...rounds, currentEvidenceIndex: i, selectedHypothesis: null, feedback: null, isAnswered: false }
}

export function reducer(state, action) {
  switch (action.type) {
    case 'hover':
      return state.hovered === action.station ? state : { ...state, hovered: action.station }
    case 'open':
      return { ...state, mode: action.station, hovered: null }
    case 'back': {
      /* חזרה לשולחן אחרי שכל שלוש התחנות הושלמו — מעבר לתמונה המודיעינית */
      const all = STATIONS.every((s) => isComplete(state, s))
      if (all && !state.summarySeen) return { ...state, mode: 'summary', summarySeen: true }
      return { ...state, mode: 'overview' }
    }
    case 'summary':
      return { ...state, mode: 'summary', summarySeen: true }
    case 'node': {
      const visited = state.systemic.visited.includes(action.id) ? state.systemic.visited : [...state.systemic.visited, action.id]
      return { ...state, systemic: { selected: action.id, visited } }
    }
    /* ---- סבבי ההפרכה ---- */
    case 'rounds/answer': {
      const scientific = answer(state.scientific, action.choice)
      return scientific === state.scientific ? state : { ...state, scientific }
    }
    case 'rounds/next':
      return { ...state, scientific: next(state.scientific) }
    case 'rounds/reset':
      return { ...state, scientific: initialRounds }
    case 'rounds/hover':
      return state.scientific.hovered === action.id ? state : { ...state, scientific: { ...state.scientific, hovered: action.id } }
    case 'layer': {
      const visited = state.humanistic.visited.includes(action.id) ? state.humanistic.visited : [...state.humanistic.visited, action.id]
      return { ...state, humanistic: { layer: action.id, visited } }
    }
    default:
      return state
  }
}

/* מצב כל אפשרות בשולחן האור ובאזור התוכן:
   refuted — הופרכה; standing — היחידה שנותרה בסוף; open — עדיין פעילה */
export function hypothesisStates(rounds) {
  const out = {}
  for (const h of sci.hypotheses) {
    if (rounds.eliminatedHypotheses.includes(h.id)) out[h.id] = 'refuted'
    else out[h.id] = rounds.isCompleted ? 'standing' : 'open'
  }
  return out
}

export function isComplete(state, station) {
  if (station === 'systemic') return sys.nodes.filter((n) => n.id !== sys.center).every((n) => state.systemic.visited.includes(n.id))
  if (station === 'scientific') return state.scientific.isCompleted
  if (station === 'humanistic') return hum.layers.every((l) => state.humanistic.visited.includes(l.id))
  return false
}

export const ResearchContext = createContext(null)

export function useResearch() {
  return useContext(ResearchContext)
}
