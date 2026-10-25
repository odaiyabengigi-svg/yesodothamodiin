import { createContext, useContext } from 'react'
import { draft, STATIONS } from './content'

/* מצב אחד לכל החוויה — הסצנה התלת־ממדית והפאנל קוראים מאותו מקום.

   mode: overview | systemic | scientific | humanistic | summary
   ההתקדמות נשמרת בזיכרון בלבד: הפרק אינו שומר דבר באחסון הדפדפן. */

const sci = draft.scientific
const sys = draft.systemic
const hum = draft.humanistic

export const initialState = {
  mode: 'overview',
  hovered: null,
  systemic: { selected: null, visited: [] },
  scientific: { placements: {}, picked: null, last: null },
  humanistic: { layer: null, visited: [] },
  summarySeen: false,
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
    case 'pick':
      return { ...state, scientific: { ...state.scientific, picked: state.scientific.picked === action.id ? null : action.id } }
    case 'place': {
      const placements = { ...state.scientific.placements, [action.report]: action.hyp }
      const last = action.hyp ? { report: action.report, hyp: action.hyp } : null
      return { ...state, scientific: { placements, picked: null, last } }
    }
    case 'layer': {
      const visited = state.humanistic.visited.includes(action.id) ? state.humanistic.visited : [...state.humanistic.visited, action.id]
      return { ...state, humanistic: { layer: action.id, visited } }
    }
    default:
      return state
  }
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
  if (station === 'scientific') return Object.values(hypothesisStates(state.scientific.placements)).includes('standing')
  if (station === 'humanistic') return hum.layers.every((l) => state.humanistic.visited.includes(l.id))
  return false
}

export const ResearchContext = createContext(null)

export function useResearch() {
  return useContext(ResearchContext)
}
