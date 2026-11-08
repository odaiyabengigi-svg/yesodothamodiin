import { collection, dissemination, planning, research } from '../data/simulator'

/* מצב הסימולטור "בונים תמונה מודיעינית" — reducer אחד.

   החוקים של כל שלב כתובים כאן פעם אחת; הרכיבים מציגים ושולחים פעולות.
   המשוב בשלוש דרגות ('good' | 'weak' | 'off'); 'off' חוסם מעבר.

   @typedef {'brief'|'planning'|'collection'|'research'|'dissemination'|'summary'} Stage
   @typedef {'good'|'weak'|'off'} Fit
   @typedef {'locate'|'infer'|'feedback'|'finalHypothesis'|'complete'} ResearchPhase
   @typedef {Object} SimulatorState
   @property {Stage} currentStage — השלב המוצג
   @property {Stage} furthestStage — השלב הפעיל (הרחוק ביותר שנפתח)
   @property {string[]} selectedQuestions
   @property {Record<string,string>} selectedSources — שאלה → מקור
   @property {Object} analysis — שלב המחקר, "בניית תמונת המצב":
   @property {number} analysis.index — הידיעה הנוכחית (research.items)
   @property {string|null} analysis.location — המוקד שנבחר לידיעה הנוכחית
   @property {string|null} analysis.conclusion — המסקנה שנבחרה לידיעה הנוכחית
   @property {number} analysis.attempts — ניסיונות שגויים בידיעה הנוכחית
   @property {string[]} analysis.completed — ידיעות שהושלמו (השכבות שנחשפו בזירה)
   @property {string|null} analysis.hypothesis — ההשערה המסכמת
   @property {string[]} analysis.supporting — הידיעות שסומנו כתומכות בה
   @property {Record<string,string>} selectedProducts — צרכן → תוצר
   @property {Stage[]} completedStages
   @property {Record<string, Fit|null>} results — תוצאת הבדיקה האחרונה לכל משימה
   @property {boolean} finished
   @property {string[]} tried — משימות שנבדקו; good בניסיון הראשון נספר ב-score */

export const STAGE_ORDER = ['brief', 'planning', 'collection', 'research', 'dissemination', 'summary']
/* ההחלטות שנספרות ב-score: תכנון, איסוף, כל ידיעה בשלב המחקר, תמונת המצב, הפצה */
export const TASKS = ['planning', 'collection', ...research.items.map((i) => `round:${i.id}`), 'picture', 'products']

export const initialState = {
  v: 3,
  currentStage: 'brief',
  furthestStage: 'brief',
  selectedQuestions: [],
  selectedSources: {},
  analysis: { index: 0, location: null, conclusion: null, attempts: 0, completed: [], hypothesis: null, supporting: [] },
  selectedProducts: {},
  completedStages: [],
  results: {},
  finished: false,
  score: 0,
  tried: [],
}

/* ---------- נגזרות ---------- */
const byId = (list, id) => list.find((x) => x.id === id)
export const questionById = (id) => byId(planning.questions, id)
export const sourceById = (id) => byId(collection.sources, id)
export const itemById = (id) => byId(research.items, id)
export const hypothesisById = (id) => byId(research.final.hypotheses, id)

const RANK = { good: 0, weak: 1, off: 2 }
/** הדרגה הגרועה ביותר ברשימה */
export const worst = (fits) => fits.reduce((w, f) => (RANK[f] > RANK[w] ? f : w), 'good')

/** התאמת מקור לשאלה */
export const sourceFit = (sourceId, questionId) => sourceById(sourceId)?.fit[questionId] ?? 'off'

/** המקורות שנבחרו (מזהים ייחודיים) */
export const chosenSources = (state) => [...new Set(Object.values(state.selectedSources))]

/** כמה מן ההתאמות שאלה←מקור הן 'good' — חוזק האיסוף */
export const collectionStrength = (state) => state.selectedQuestions.filter((q) => sourceFit(state.selectedSources[q], q) === 'good').length

/* ---- שלב המחקר ---- */
/** הידיעה הנוכחית; undefined אחרי האחרונה */
export const currentItem = (state) => research.items[state.analysis.index]

/** המקור שמוצג ליד ידיעה: מקור שנבחר בשלב 2 ומספק אותה, ואם אין — ברירת המחדל שלה */
export function sourceForItem(state, item) {
  const chosen = chosenSources(state).find((s) => sourceById(s).evidence.includes(item.id))
  return sourceById(chosen ?? item.source) ?? null
}

/** @returns {ResearchPhase} */
export function researchPhase(state) {
  if (state.results.picture === 'good') return 'complete'
  if (!currentItem(state)) return 'finalHypothesis'
  if (state.results.round) return 'feedback'
  return state.analysis.location ? 'infer' : 'locate'
}

/** בדיקת הסבב הנוכחי: המוקד והמסקנה שניהם נכונים */
export function roundCheck(state) {
  const item = currentItem(state)
  const { location, conclusion } = state.analysis
  const locationOk = !!item && location === item.location
  const conclusionOk = !!item && !!item.conclusions.find((c) => c.id === conclusion)?.correct
  return { locationOk, conclusionOk, ok: locationOk && conclusionOk }
}

/** המשוב של הסבב — מן המצב, ולכן שורד רינדור מחדש */
export function roundFeedback(state) {
  const item = currentItem(state)
  const r = state.results.round
  if (!item || !r) return null
  if (r === 'good') return { tone: 'good', text: item.conclusions.find((c) => c.id === state.analysis.conclusion)?.feedback }
  return { tone: 'warm', text: roundCheck(state).locationOk ? item.off : research.locationOff }
}

/** תמונת המצב: ההשערה הנתמכת, רק ידיעות תומכות, ולפחות minSupport מהן */
export function pictureCheck(state) {
  const { hypothesis, supporting } = state.analysis
  const { supported, minSupport, feedback } = research.final
  if (hypothesis !== supported) return { fit: 'off', text: feedback[hypothesis] ?? feedback.mixed }
  if (!supporting.every((id) => itemById(id)?.supports)) return { fit: 'off', text: feedback.mixed }
  if (supporting.length < minSupport) return { fit: 'off', text: feedback.few }
  return { fit: 'good', text: null }
}

export function isStageDone(state, stage) {
  switch (stage) {
    case 'brief':
      return STAGE_ORDER.indexOf(state.furthestStage) > 0
    case 'planning':
      return ['good', 'weak'].includes(state.results.planning)
    case 'collection':
      return ['good', 'weak'].includes(state.results.collection)
    case 'research':
      return state.results.picture === 'good'
    case 'dissemination':
      return ['good', 'weak'].includes(state.results.products)
    case 'summary':
      return state.finished
    default:
      return false
  }
}

export const canView = (state, stage) => STAGE_ORDER.indexOf(stage) <= STAGE_ORDER.indexOf(state.furthestStage)

/* ---------- reducer ---------- */
function checked(state, task, fit, patch = {}) {
  const first = !state.tried.includes(task)
  return {
    ...state,
    ...patch,
    results: { ...state.results, ...patch.results, [task]: fit },
    score: state.score + (first && fit === 'good' ? 1 : 0),
    tried: first ? [...state.tried, task] : state.tried,
  }
}

const without = (obj, key) => {
  const next = { ...obj }
  delete next[key]
  return next
}

export function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return state.furthestStage === 'brief' ? { ...state, furthestStage: 'planning', currentStage: 'planning' } : { ...state, currentStage: state.furthestStage }

    /* ---- תכנון ---- */
    case 'toggleQuestion': {
      if (isStageDone(state, 'planning')) return state
      const has = state.selectedQuestions.includes(action.id)
      if (!has && state.selectedQuestions.length >= planning.required) return state
      return {
        ...state,
        selectedQuestions: has ? state.selectedQuestions.filter((q) => q !== action.id) : [...state.selectedQuestions, action.id],
        results: { ...state.results, planning: null },
      }
    }
    case 'checkPlanning': {
      if (state.selectedQuestions.length !== planning.required) return state
      return checked(state, 'planning', worst(state.selectedQuestions.map((q) => questionById(q).fit)))
    }

    /* ---- איסוף ---- */
    case 'pickSource': {
      if (isStageDone(state, 'collection')) return state
      const next = action.source ? { ...state.selectedSources, [action.question]: action.source } : without(state.selectedSources, action.question)
      return { ...state, selectedSources: next, results: { ...state.results, collection: null } }
    }
    case 'checkCollection': {
      if (!state.selectedQuestions.every((q) => state.selectedSources[q])) return state
      return checked(state, 'collection', worst(state.selectedQuestions.map((q) => sourceFit(state.selectedSources[q], q))))
    }

    /* ---- מחקר: "בניית תמונת המצב" ----
       בחירה אחרי ניסיון שגוי פותחת ניסיון נוסף (התוצאה נמחקת); אחרי הצלחה
       הסבב נעול עד "לידיעה הבאה". בחירות אינן מתאפסות אלא במעבר לידיעה הבאה */
    case 'locate': {
      if (!currentItem(state) || state.results.round === 'good') return state
      return { ...state, analysis: { ...state.analysis, location: action.id }, results: { ...state.results, round: null } }
    }
    case 'conclude': {
      if (!currentItem(state) || state.results.round === 'good') return state
      return { ...state, analysis: { ...state.analysis, conclusion: action.id }, results: { ...state.results, round: null } }
    }
    case 'checkRound': {
      const item = currentItem(state)
      const a = state.analysis
      if (!item || !a.location || !a.conclusion || state.results.round === 'good') return state
      const { ok } = roundCheck(state)
      return checked(state, `round:${item.id}`, ok ? 'good' : 'off', {
        results: { ...state.results, round: ok ? 'good' : 'off' },
        analysis: { ...a, attempts: ok ? a.attempts : a.attempts + 1, completed: ok ? [...a.completed, item.id] : a.completed },
      })
    }
    case 'nextItem': {
      if (!currentItem(state) || state.results.round !== 'good') return state
      return { ...state, analysis: { ...state.analysis, index: state.analysis.index + 1, location: null, conclusion: null, attempts: 0 }, results: { ...state.results, round: null } }
    }
    case 'chooseHypothesis': {
      if (currentItem(state) || state.results.picture === 'good') return state
      return { ...state, analysis: { ...state.analysis, hypothesis: action.id }, results: { ...state.results, picture: null } }
    }
    case 'toggleSupport': {
      if (currentItem(state) || state.results.picture === 'good') return state
      const has = state.analysis.supporting.includes(action.id)
      const supporting = has ? state.analysis.supporting.filter((x) => x !== action.id) : [...state.analysis.supporting, action.id]
      return { ...state, analysis: { ...state.analysis, supporting }, results: { ...state.results, picture: null } }
    }
    case 'checkPicture': {
      if (currentItem(state) || !state.analysis.hypothesis || !state.analysis.supporting.length || state.results.picture === 'good') return state
      return checked(state, 'picture', pictureCheck(state).fit)
    }

    /* ---- הפצה ---- */
    case 'pickProduct': {
      if (isStageDone(state, 'dissemination')) return state
      const next = action.product ? { ...state.selectedProducts, [action.consumer]: action.product } : without(state.selectedProducts, action.consumer)
      return { ...state, selectedProducts: next, results: { ...state.results, products: null } }
    }
    case 'checkProducts': {
      const { consumers } = dissemination
      if (!consumers.every((c) => state.selectedProducts[c.id])) return state
      return checked(state, 'products', worst(consumers.map((c) => c.fit[state.selectedProducts[c.id]] ?? 'off')))
    }

    /* ---- ניווט ---- */
    case 'advance': {
      const i = STAGE_ORDER.indexOf(state.furthestStage)
      if (state.currentStage !== state.furthestStage) return state
      if (!isStageDone(state, state.furthestStage) || i >= STAGE_ORDER.length - 1) return state
      const next = STAGE_ORDER[i + 1]
      return { ...state, furthestStage: next, currentStage: next, completedStages: [...new Set([...state.completedStages, state.furthestStage])] }
    }
    case 'view':
      return canView(state, action.stage) ? { ...state, currentStage: action.stage } : state
    case 'finish':
      return state.furthestStage === 'summary' ? { ...state, finished: true } : state
    case 'reset':
      return initialState
    default:
      return state
  }
}

/* אין שמירת התקדמות: כל כניסה לסימולטור מתחילה ממצב ריק (initialState).
   מפתח האחסון של גרסה קודמת מנוקה כדי שלא יישאר מידע ישן בדפדפן. */
export function clearLegacyStorage() {
  try {
    window.sessionStorage.removeItem('intelligence-cycle-simulator')
  } catch {
    /* אחסון חסום */
  }
}
