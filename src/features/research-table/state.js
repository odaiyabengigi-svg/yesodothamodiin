import { createContext, useContext } from 'react'
import { draft, STATIONS } from './content'

/* מצב אחד לכל החוויה — הסצנה התלת־ממדית ואזור התוכן קוראים מאותו מקום.

   mode: overview | systemic | scientific | humanistic | summary
   ההתקדמות נשמרת בזיכרון בלבד: הפרק אינו שומר דבר באחסון הדפדפן. */

const sci = draft.scientific
const sys = draft.systemic
const hum = draft.humanistic

/* "בדיקת השערה": שלב אחד לכל השערה (draft.scientific.checks).
   step — השלב הנוכחי; answer — הבחירה האחרונה (true = "הופרכה");
   feedback — right | wrong; isAnswered — נענה נכון ואפשר להמשיך;
   results — לכל השערה שנבדקה: refuted | open; isCompleted — כל השלבים נבדקו. */
export const initialCheck = {
  step: 0,
  answer: null,
  feedback: null,
  isAnswered: false,
  results: {},
  isCompleted: false,
}

/* המסך נפתח ישר בגישה המערכתית: הכדור, חמשת הרכיבים, הקשרים, תיבת "מה
   משתנה?" עם ההנחיה והמונה, וכפתורי הניווט — בלי לחיצה מקדימה. אף רכיב
   אינו נבחר, וחלונית התוכן נפתחת רק בלחיצה על רכיב */
export const initialState = {
  mode: 'systemic',
  hovered: null,
  /* מקורות הריחוף על תחנה במבט על השולחן: scene — אזור הפגיעה התלת־ממדי;
     dom — כפתור התחנה (HTML) או הכפתור באזור התוכן. התחנה "מרחפת" כל עוד
     אחד מהם פעיל: מעבר מאזור הפגיעה אל הכפתור שמעליו אינו מאפס את הריחוף */
  hoverSrc: { scene: null, dom: null },
  /* ריחוף על התחנה המדעית במבט על השולחן — מצב יחיד ונפרד. משנה רק את
     טבעת האור שמתחת לתחנה ואת צבע הכפתור שלה; התחנה עצמה אינה זזה */
  isScientificHovered: false,
  systemic: { selected: null, visited: [] },
  scientific: initialCheck,
  /* הגישה המדעית בשני שלבים: learn — ההסבר; practice — בדיקת ההשערה.
     בכל כניסה לתחנה מתחילים בהסבר; ההתקדמות במשחק נשמרת בנפרד */
  scientificPhase: 'learn',
  humanistic: { layer: null, visited: [] },
  summarySeen: false,
}

/* תשובה בשלב הנוכחי — לחיצה, מקלדת ומגע קוראים לה באותו אופן. תשובה
   שגויה אינה משנה תוצאה; אפשר לנסות שוב. */
function answer(check, refutes) {
  if (check.isAnswered || check.isCompleted) return check
  const item = sci.checks[check.step]
  if (refutes !== item.refutes) return { ...check, answer: refutes, feedback: 'wrong' }
  return { ...check, answer: refutes, feedback: 'right', isAnswered: true, results: { ...check.results, [item.id]: item.refutes ? 'refuted' : 'open' } }
}

function next(check) {
  if (!check.isAnswered) return check
  const step = check.step + 1
  const base = { ...check, answer: null, feedback: null, isAnswered: false }
  return step >= sci.checks.length ? { ...base, isCompleted: true } : { ...base, step }
}

export function reducer(state, action) {
  switch (action.type) {
    case 'hover': {
      const src = action.src || 'dom'
      if (state.hoverSrc[src] === action.station) return state
      const hoverSrc = { ...state.hoverSrc, [src]: action.station }
      const hovered = hoverSrc.dom || hoverSrc.scene
      return { ...state, hoverSrc, hovered }
    }
    case 'scientific-hover':
      return state.isScientificHovered === action.on ? state : { ...state, isScientificHovered: action.on }
    /* כניסה לתחנה. בגישה המערכתית אף רכיב אינו נבחר בכניסה: הכדור
       ממורכז, וחלונית התוכן נפתחת רק בלחיצה על רכיב (הרכיבים שכבר נבדקו
       נשמרים במונה) */
    case 'open':
      return {
        ...state,
        mode: action.station,
        hovered: null,
        hoverSrc: { scene: null, dom: null },
        isScientificHovered: false,
        scientificPhase: action.station === 'scientific' ? 'learn' : state.scientificPhase,
        systemic: action.station === 'systemic' ? { ...state.systemic, selected: null } : state.systemic,
      }
    case 'back': {
      /* חזרה לשולחן אחרי שכל שלוש התחנות הושלמו — מעבר לתמונה המודיעינית */
      const all = STATIONS.every((s) => isComplete(state, s))
      if (all && !state.summarySeen) return { ...state, mode: 'summary', summarySeen: true }
      return { ...state, mode: 'overview' }
    }
    case 'phase':
      return state.scientificPhase === action.phase ? state : { ...state, scientificPhase: action.phase }
    case 'summary':
      return { ...state, mode: 'summary', summarySeen: true }
    case 'node': {
      const visited = state.systemic.visited.includes(action.id) ? state.systemic.visited : [...state.systemic.visited, action.id]
      return { ...state, systemic: { selected: action.id, visited } }
    }
    /* סגירת חלונית התוכן: אין רכיב נבחר, והכדור חוזר למרכז */
    case 'node/clear':
      return state.systemic.selected === null ? state : { ...state, systemic: { ...state.systemic, selected: null } }
    /* ---- בדיקת השערה ---- */
    case 'check/answer': {
      const scientific = answer(state.scientific, action.refutes)
      return scientific === state.scientific ? state : { ...state, scientific }
    }
    case 'check/next':
      return { ...state, scientific: next(state.scientific) }
    case 'check/reset':
      return { ...state, scientific: initialCheck }
    case 'layer': {
      const visited = state.humanistic.visited.includes(action.id) ? state.humanistic.visited : [...state.humanistic.visited, action.id]
      return { ...state, humanistic: { layer: action.id, visited } }
    }
    default:
      return state
  }
}

/* מצב כל השערה בשולחן האור ובאזור התוכן:
   refuted — הופרכה; open — נבדקה וטרם הופרכה; active — נבדקת עכשיו;
   waiting — טרם נבדקה; standing — בסוף, ההשערה שלא הופרכה */
export function hypothesisStates(check) {
  const current = sci.checks[check.step]?.id
  const out = {}
  for (const hyp of sci.hypotheses) {
    const r = check.results[hyp.id]
    if (r === 'refuted') out[hyp.id] = 'refuted'
    else if (check.isCompleted) out[hyp.id] = 'standing'
    else if (hyp.id === current) out[hyp.id] = 'active'
    else out[hyp.id] = r === 'open' ? 'open' : 'waiting'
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
