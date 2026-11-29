import { createContext, useContext } from 'react'
import { draft, STATIONS } from './content'

/* מצב אחד לכל החוויה — הסצנה התלת־ממדית ואזור התוכן קוראים מאותו מקום.

   mode: overview | systemic | scientific | humanistic | summary
   ההתקדמות נשמרת בזיכרון בלבד: הפרק אינו שומר דבר באחסון הדפדפן. */

/* ---------------- מצבי התצוגה ----------------
   הגישה המערכתית עוברת שלושה מצבי ממשק נפרדים, וכל אחד מהם קובע במפורש
   מה מוצג, מה מוסתר, מה פעיל ללחיצה ומהו מבנה הפריסה:

   overview       — השולחן משמאל, התוכן הכללי מימין (גלילה עצמאית).
   systemIntro    — הכדור משמאל כתצוגה מקדימה (הרכיבים אינם לחיצים), תוכן
                    הגישה המערכתית מימין, ובסופו "התחל פעילות".
   systemActivity — אזור התוכן יוצא מן הפריסה; הכדור במרכז אזור הפעילות
                    המלא, כרטיס "מה משתנה?" בפינה השמאלית העליונה, הרכיבים
                    פעילים והמונה פועל.

   layout     — split: סצנה + אזור תוכן; full: הסצנה לבדה ברוחב המלא
   panel      — מה מוצג באזור התוכן; null — אין אזור תוכן בפריסה
   changesBox — האם כרטיס "מה משתנה?" מוצג
   nodes      — רכיבי הכדור: hidden — אינם מוצגים; preview — מוצגים
                במצב ניטרלי ואינם לחיצים; active — לחיצים
   counter    — האם מונה הרכיבים שנבדקו פעיל */
export const VIEWS = {
  overview: { layout: 'split', panel: 'overview', changesBox: false, nodes: 'hidden', counter: false },
  systemIntro: { layout: 'split', panel: 'systemic', changesBox: false, nodes: 'preview', counter: false },
  systemActivity: { layout: 'full', panel: null, changesBox: true, nodes: 'active', counter: true },
  scientific: { layout: 'split', panel: 'scientific', changesBox: false, nodes: 'hidden', counter: false },
  humanistic: { layout: 'split', panel: 'humanistic', changesBox: false, nodes: 'hidden', counter: false },
  summary: { layout: 'split', panel: 'summary', changesBox: false, nodes: 'hidden', counter: false },
}

/** מצב התצוגה הנוכחי. בגישה המערכתית — לפי השלב (systemicPhase) */
export function viewOf(state) {
  if (state.mode === 'systemic') return state.systemicPhase === 'intro' ? 'systemIntro' : 'systemActivity'
  return state.mode
}

/* משך המעבר מן הקריאה אל הפעילות (systemicPhase: opening). בזמן הזה אזור
   התוכן נסגר והכדור מתרחב אל מרכז האזור; רק בסופו מופיע הכרטיס והרכיבים
   נעשים לחיצים */
export const OPENING_MS = 440

/** מה בדיוק מוצג עכשיו: VIEWS של המצב, ובזמן המעבר אל הפעילות — אזור
    התוכן עדיין בפריסה (נסגר), הכרטיס שמור במקומו אך אינו מוצג, והרכיבים
    עדיין אינם לחיצים. כך השניים לעולם אינם מוצגים יחד. */
export function screenOf(state) {
  const view = viewOf(state)
  const base = { view, ...VIEWS[view], panelClosing: false, changesBoxReserved: false }
  if (view === 'systemActivity' && state.systemicPhase === 'opening') {
    return { ...base, panel: 'systemic', panelClosing: true, changesBox: false, changesBoxReserved: true, nodes: 'preview', counter: false }
  }
  return base
}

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

/* המסך נפתח בשולחן ובתוכן הכללי (overview). כל תחנה נפתחת בלחיצה */
export const initialState = {
  mode: 'overview',
  hovered: null,
  /* מקורות הריחוף על תחנה במבט על השולחן: scene — אזור הפגיעה התלת־ממדי;
     dom — כפתור התחנה (HTML) או הכפתור באזור התוכן. התחנה "מרחפת" כל עוד
     אחד מהם פעיל: מעבר מאזור הפגיעה אל הכפתור שמעליו אינו מאפס את הריחוף */
  hoverSrc: { scene: null, dom: null },
  /* ריחוף על התחנה המדעית במבט על השולחן — מצב יחיד ונפרד. משנה רק את
     טבעת האור שמתחת לתחנה ואת צבע הכפתור שלה; התחנה עצמה אינה זזה */
  isScientificHovered: false,
  /* selected — הרכיב הפעיל; visited — הרכיבים שנבדקו בכניסה הנוכחית (מתאפס
     בכל כניסה מן השולחן); done — כל הרכיבים נבדקו פעם אחת לפחות. done נשמר:
     הוא מסמן את התחנה כהושלמה בשולחן ופותח את התמונה המודיעינית */
  systemic: { selected: null, visited: [], done: false },
  /* הגישה המערכתית בשלבים: intro — קריאת ההסבר; opening — המעבר (אזור
     התוכן נסגר); activity — הפעילות. כל כניסה לתחנה מתחילה ב-intro */
  systemicPhase: 'intro',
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
    /* כניסה לתחנה. הגישה המערכתית נפתחת תמיד בשלב הקריאה (systemIntro):
       אין רכיב נבחר, והבחירה והמונה מתאפסים */
    case 'open': {
      const toSystemic = action.station === 'systemic'
      return {
        ...state,
        mode: action.station,
        hovered: null,
        hoverSrc: { scene: null, dom: null },
        isScientificHovered: false,
        scientificPhase: action.station === 'scientific' ? 'learn' : state.scientificPhase,
        systemicPhase: 'intro',
        systemic: toSystemic ? { ...state.systemic, selected: null, visited: [] } : state.systemic,
      }
    }
    case 'back': {
      /* חזרה לשולחן אחרי שכל שלוש התחנות הושלמו — מעבר לתמונה המודיעינית */
      const all = STATIONS.every((s) => isComplete(state, s))
      if (all && !state.summarySeen) return { ...state, mode: 'summary', summarySeen: true, systemicPhase: 'intro' }
      return { ...state, mode: 'overview', systemicPhase: 'intro' }
    }
    /* "התחל פעילות": מן הקריאה אל הפעילות, במצב 0 מתוך 5 ובלי רכיב נבחר.
       instant — תנועה מופחתת: בלי שלב המעבר */
    case 'systemic/start':
      if (state.mode !== 'systemic' || state.systemicPhase !== 'intro') return state
      return {
        ...state,
        systemicPhase: action.instant ? 'activity' : 'opening',
        systemic: { ...state.systemic, selected: null, visited: [] },
      }
    /* סוף המעבר: הכרטיס מופיע והרכיבים נעשים לחיצים */
    case 'systemic/ready':
      return state.systemicPhase === 'opening' ? { ...state, systemicPhase: 'activity' } : state
    case 'phase':
      return state.scientificPhase === action.phase ? state : { ...state, scientificPhase: action.phase }
    case 'summary':
      return { ...state, mode: 'summary', summarySeen: true }
    /* לחיצה על רכיב — רק בשלב הפעילות. רכיב נספר במונה פעם אחת בלבד */
    case 'node': {
      if (state.mode !== 'systemic' || state.systemicPhase !== 'activity') return state
      if (state.systemic.selected === action.id) return state
      const visited = state.systemic.visited.includes(action.id) ? state.systemic.visited : [...state.systemic.visited, action.id]
      const done = state.systemic.done || allNodesVisited(visited)
      return { ...state, systemic: { selected: action.id, visited, done } }
    }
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

/* חמשת הרכיבים שסביב המרכז — הם שנספרים במונה */
export const OUTER_NODES = sys.nodes.filter((n) => n.id !== sys.center)

export function allNodesVisited(visited) {
  return OUTER_NODES.every((n) => visited.includes(n.id))
}

export function isComplete(state, station) {
  if (station === 'systemic') return state.systemic.done
  if (station === 'scientific') return state.scientific.isCompleted
  if (station === 'humanistic') return hum.layers.every((l) => state.humanistic.visited.includes(l.id))
  return false
}

export const ResearchContext = createContext(null)

export function useResearch() {
  return useContext(ResearchContext)
}
