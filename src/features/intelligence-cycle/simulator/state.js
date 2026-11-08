import { collection, dissemination, planning, research } from '../data/simulator'

/* מצב הסימולטור "בונים תמונה מודיעינית" — reducer אחד.

   החוקים של כל שלב כתובים כאן פעם אחת; הרכיבים מציגים ושולחים פעולות.
   המשוב בשלוש דרגות ('good' | 'weak' | 'off'); 'off' חוסם מעבר.

   @typedef {'brief'|'planning'|'collection'|'research'|'dissemination'|'summary'} Stage
   @typedef {'good'|'weak'|'off'} Fit
   @typedef {Object} SimulatorState
   @property {Stage} currentStage — השלב המוצג
   @property {Stage} furthestStage — השלב הפעיל (הרחוק ביותר שנפתח)
   @property {string[]} selectedQuestions
   @property {Record<string,string>} selectedSources — שאלה → מקור
   @property {Record<string,string>} classified — ידיעה → קטגוריה
   @property {{centralChange: string|null, assessment: string|null}} analysis
   @property {Record<string,string>} selectedProducts — צרכן → תוצר
   @property {Stage[]} completedStages
   @property {Record<string, Fit|null>} results — תוצאת הבדיקה האחרונה לכל משימה
   @property {Record<string, boolean>} marks — סימוני נכון/לא נכון לפריטים (מיון)
   @property {boolean} finished
   @property {string[]} tried — משימות שנבדקו; good בניסיון הראשון נספר ב-score */

export const STAGE_ORDER = ['brief', 'planning', 'collection', 'research', 'dissemination', 'summary']
export const TASKS = ['planning', 'collection', 'sort', 'change', 'assess', 'products']

export const initialState = {
  v: 2,
  currentStage: 'brief',
  furthestStage: 'brief',
  selectedQuestions: [],
  selectedSources: {},
  classified: {},
  analysis: { centralChange: null, assessment: null },
  selectedProducts: {},
  completedStages: [],
  results: {},
  marks: {},
  finished: false,
  score: 0,
  tried: [],
}

/* ---------- נגזרות ---------- */
const byId = (list, id) => list.find((x) => x.id === id)
export const questionById = (id) => byId(planning.questions, id)
export const sourceById = (id) => byId(collection.sources, id)

const RANK = { good: 0, weak: 1, off: 2 }
/** הדרגה הגרועה ביותר ברשימה */
export const worst = (fits) => fits.reduce((w, f) => (RANK[f] > RANK[w] ? f : w), 'good')

/** התאמת מקור לשאלה */
export const sourceFit = (sourceId, questionId) => sourceById(sourceId)?.fit[questionId] ?? 'off'

/** המקורות שנבחרו (מזהים ייחודיים) */
export const chosenSources = (state) => [...new Set(Object.values(state.selectedSources))]

/** הידיעות שנאספו, לפי סדר קבוע: מה שהמקורות מוסיפים + הפערים */
export function collectedEvidence(state) {
  const src = chosenSources(state)
  const ids = new Set(research.alwaysShown)
  for (const s of src) for (const e of sourceById(s).evidence) ids.add(e)
  for (const [gap, closers] of Object.entries(research.gapUnless)) if (!closers.some((c) => src.includes(c))) ids.add(gap)
  return Object.keys(research.evidence).filter((id) => ids.has(id))
}

/** כמה מן ההתאמות שאלה←מקור הן 'good' — חוזק האיסוף */
export const collectionStrength = (state) => state.selectedQuestions.filter((q) => sourceFit(state.selectedSources[q], q) === 'good').length

/** ההערכה הנכונה לפי חוזק האיסוף */
export const correctAssessment = (state) => (collectionStrength(state) >= research.partC.strongMin ? 'more' : 'insufficient')

export function isStageDone(state, stage) {
  switch (stage) {
    case 'brief':
      return STAGE_ORDER.indexOf(state.furthestStage) > 0
    case 'planning':
      return ['good', 'weak'].includes(state.results.planning)
    case 'collection':
      return ['good', 'weak'].includes(state.results.collection)
    case 'research':
      return state.results.sort === 'good' && state.results.change === 'good' && state.results.assess === 'good'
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
    results: { ...state.results, [task]: fit },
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

    /* ---- מחקר ---- */
    case 'classify': {
      if (state.results.sort === 'good') return state
      return { ...state, classified: { ...state.classified, [action.id]: action.category }, marks: without(state.marks, action.id), results: { ...state.results, sort: null } }
    }
    case 'checkSort': {
      const ids = collectedEvidence(state)
      if (!ids.every((id) => state.classified[id])) return state
      const marks = Object.fromEntries(ids.map((id) => [id, state.classified[id] === research.evidence[id].type]))
      return checked(state, 'sort', Object.values(marks).every(Boolean) ? 'good' : 'off', { marks })
    }
    case 'chooseChange': {
      if (state.results.change === 'good') return state
      return { ...state, analysis: { ...state.analysis, centralChange: action.id }, results: { ...state.results, change: null } }
    }
    case 'checkChange': {
      if (!state.analysis.centralChange) return state
      return checked(state, 'change', byId(research.partB.options, state.analysis.centralChange).fit)
    }
    case 'chooseAssessment': {
      if (state.results.assess === 'good') return state
      return { ...state, analysis: { ...state.analysis, assessment: action.id }, results: { ...state.results, assess: null } }
    }
    case 'checkAssessment': {
      if (!state.analysis.assessment) return state
      return checked(state, 'assess', state.analysis.assessment === correctAssessment(state) ? 'good' : 'off')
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

/* ---------- שמירה למשך השהייה בלשונית ---------- */
const KEY = 'intelligence-cycle-simulator'

export function loadState() {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data && data.v === initialState.v && STAGE_ORDER.includes(data.currentStage) && STAGE_ORDER.includes(data.furthestStage)) {
      return { ...initialState, ...data }
    }
  } catch {
    /* אחסון חסום או נתונים ישנים — מתחילים מההתחלה */
  }
  return initialState
}

export function saveState(state) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* אחסון חסום */
  }
}
