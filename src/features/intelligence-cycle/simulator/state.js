import { collection, dissemination, planning, research } from '../data/simulator'

/* מצב הסימולטור "בונים תמונה מודיעינית" — reducer אחד לכל הסימולטור.

   החוקים של כל שלב (מתי עוברים, מה נחשף) כתובים כאן פעם אחת; הרכיבים
   רק מציגים את המצב ושולחים פעולות.

   @typedef {'planning' | 'collection' | 'research' | 'dissemination' | 'summary'} CycleStage
   @typedef {'fact' | 'assessment' | 'forecast'} ItemType
   @typedef {null | 'ok' | 'off'} Result — תוצאת הבדיקה האחרונה; null = טרם נבדק,
     או שהבחירה השתנתה מאז

   @typedef {Object} SimulatorState
   @property {1} v
   @property {CycleStage} currentStage — השלב שמוצג עכשיו
   @property {CycleStage} furthestStage — השלב הרחוק ביותר שנפתח (השלב הפעיל)
   @property {string[]} selectedQuestions
   @property {string[]} questionPriority — השאלות שנבחרו, לפי סדר העדיפות
   @property {Result} planningResult
   @property {string[]} selectedSources
   @property {Result} collectionResult
   @property {Record<string, ItemType>} classifiedItems
   @property {Record<string, boolean>} classificationMarks — הבדיקה האחרונה, לכל ידיעה
   @property {Result} classificationResult
   @property {string | null} selectedConclusion
   @property {Result} conclusionResult
   @property {Record<string, string>} disseminationMatches — צרכן ← תוצר
   @property {Record<string, boolean>} matchMarks
   @property {Result} matchResult
   @property {string | null} omission
   @property {Result} omissionResult
   @property {boolean} loopDone — סגירת המעגל נצפתה, ומוצג הסיכום
   @property {number} score — משימות שהושלמו בניסיון הראשון
   @property {number} attempts — כל הבדיקות שבוצעו
   @property {string[]} tried — משימות שנבדקו לפחות פעם אחת */

/** סדר השלבים; summary — סגירת המעגל והסיכום, אחרי ארבעת השלבים */
export const STAGE_ORDER = ['planning', 'collection', 'research', 'dissemination', 'summary']

/** שש הבדיקות של הסימולטור — בסיס הניקוד */
export const TASKS = ['planning', 'collection', 'classification', 'conclusion', 'match', 'omission']

/** הצי"ח המלא: שלוש השאלות הרלוונטיות — שינוי, יכולת וכוונה */
const NEEDS = planning.questions.filter((q) => q.relevant).map((q) => q.id)

/** @type {SimulatorState} */
export const initialState = {
  v: 1,
  currentStage: 'planning',
  furthestStage: 'planning',
  selectedQuestions: [],
  questionPriority: [],
  planningResult: null,
  selectedSources: [],
  collectionResult: null,
  classifiedItems: {},
  classificationMarks: {},
  classificationResult: null,
  selectedConclusion: null,
  conclusionResult: null,
  disseminationMatches: {},
  matchMarks: {},
  matchResult: null,
  omission: null,
  omissionResult: null,
  loopDone: false,
  score: 0,
  attempts: 0,
  tried: [],
}

/* ---------- נגזרות ---------- */

const byId = (list, id) => list.find((x) => x.id === id)

export const questionById = (id) => byId(planning.questions, id)
export const sourceById = (id) => byId(collection.sources, id)

/** הנקודות שכבר הוקצו למקורות */
export const spent = (selected) => selected.reduce((sum, id) => sum + sourceById(id).cost, 0)

/** השאלות מן הצי"ח שהמקורות שנבחרו עונים עליהן */
export function covered(selected) {
  return new Set(selected.flatMap((id) => sourceById(id).answers))
}

/** האם בחירת המקורות עוברת: שלושה מקורות משלימים לפחות, או כיסוי של
    כוונה, יכולת ושינוי בפעילות */
export function sourcesPass(selected) {
  const cover = covered(selected)
  return selected.length >= collection.minSources || NEEDS.every((id) => cover.has(id))
}

/** הידיעות שהמקורות שהופעלו חושפים, לפי סדר הרשימה */
export const revealedItems = (selected) => research.items.filter((it) => it.sources.some((id) => selected.includes(id)))

/** הידיעות שלא נחשפו, והמקורות שיכלו לחשוף אותן */
export function hiddenItems(selected) {
  const hidden = research.items.filter((it) => !it.sources.some((id) => selected.includes(id)))
  const sources = [...new Set(hidden.flatMap((it) => it.sources))]
  return { count: hidden.length, sources: collection.sources.filter((s) => sources.includes(s.id)) }
}

export function isStageDone(state, stage) {
  switch (stage) {
    case 'planning':
      return state.planningResult === 'ok'
    case 'collection':
      return state.collectionResult === 'ok'
    case 'research':
      return state.classificationResult === 'ok' && state.conclusionResult === 'ok'
    case 'dissemination':
      return state.matchResult === 'ok' && state.omissionResult === 'ok'
    case 'summary':
      return state.loopDone
    default:
      return false
  }
}

/** אפשר להציג שלב שהושלם, או את השלב הפעיל — לא שלב שטרם נפתח */
export const canView = (state, stage) =>
  STAGE_ORDER.indexOf(stage) <= STAGE_ORDER.indexOf(state.furthestStage)

/* ---------- reducer ---------- */

/** בדיקה אחת: נספרת בניסיונות, ומזכה בנקודה אם עברה בניסיון הראשון */
function checked(state, task, ok, patch) {
  const first = !state.tried.includes(task)
  return {
    ...state,
    ...patch,
    attempts: state.attempts + 1,
    score: state.score + (first && ok ? 1 : 0),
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
    /* ---- תכנון והכוונה ---- */
    case 'toggleQuestion': {
      if (state.planningResult === 'ok') return state
      const has = state.selectedQuestions.includes(action.id)
      if (!has && state.selectedQuestions.length >= planning.required) return state
      return {
        ...state,
        selectedQuestions: has
          ? state.selectedQuestions.filter((id) => id !== action.id)
          : [...state.selectedQuestions, action.id],
        questionPriority: has
          ? state.questionPriority.filter((id) => id !== action.id)
          : [...state.questionPriority, action.id],
        planningResult: null,
      }
    }
    case 'moveQuestion': {
      if (state.planningResult === 'ok') return state
      const list = state.questionPriority.filter((id) => id !== action.id)
      const to = Math.max(0, Math.min(list.length, action.to))
      if (state.questionPriority.indexOf(action.id) === to) return state
      list.splice(to, 0, action.id)
      return { ...state, questionPriority: list }
    }
    case 'checkPlanning': {
      if (state.selectedQuestions.length !== planning.required) return state
      const ok = state.selectedQuestions.every((id) => questionById(id).relevant)
      return checked(state, 'planning', ok, { planningResult: ok ? 'ok' : 'off' })
    }

    /* ---- איסוף ---- */
    case 'toggleSource': {
      if (state.collectionResult === 'ok') return state
      const has = state.selectedSources.includes(action.id)
      if (!has && spent(state.selectedSources) + sourceById(action.id).cost > collection.budget) return state
      return {
        ...state,
        selectedSources: has
          ? state.selectedSources.filter((id) => id !== action.id)
          : [...state.selectedSources, action.id],
        collectionResult: null,
      }
    }
    case 'checkCollection': {
      if (!state.selectedSources.length) return state
      const ok = sourcesPass(state.selectedSources)
      return checked(state, 'collection', ok, { collectionResult: ok ? 'ok' : 'off' })
    }

    /* ---- מחקר והערכה ---- */
    case 'classify': {
      if (state.classificationResult === 'ok') return state
      return {
        ...state,
        classifiedItems: { ...state.classifiedItems, [action.id]: action.value },
        classificationMarks: without(state.classificationMarks, action.id),
        classificationResult: null,
      }
    }
    case 'checkClassification': {
      const items = revealedItems(state.selectedSources)
      if (!items.every((it) => state.classifiedItems[it.id])) return state
      const marks = Object.fromEntries(items.map((it) => [it.id, state.classifiedItems[it.id] === it.correctType]))
      const ok = Object.values(marks).every(Boolean)
      return checked(state, 'classification', ok, {
        classificationMarks: marks,
        classificationResult: ok ? 'ok' : 'off',
      })
    }
    case 'chooseConclusion': {
      if (state.conclusionResult === 'ok') return state
      return { ...state, selectedConclusion: action.id, conclusionResult: null }
    }
    case 'checkConclusion': {
      if (!state.selectedConclusion) return state
      const ok = !!byId(research.conclusions, state.selectedConclusion).correct
      return checked(state, 'conclusion', ok, { conclusionResult: ok ? 'ok' : 'off' })
    }

    /* ---- הפצה והנגשה ---- */
    case 'match': {
      if (state.matchResult === 'ok') return state
      const matches = action.product
        ? { ...state.disseminationMatches, [action.consumer]: action.product }
        : without(state.disseminationMatches, action.consumer)
      return {
        ...state,
        disseminationMatches: matches,
        matchMarks: without(state.matchMarks, action.consumer),
        matchResult: null,
      }
    }
    case 'checkMatches': {
      const { consumers } = dissemination
      if (!consumers.every((c) => state.disseminationMatches[c.id])) return state
      const marks = Object.fromEntries(consumers.map((c) => [c.id, state.disseminationMatches[c.id] === c.product]))
      const ok = Object.values(marks).every(Boolean)
      return checked(state, 'match', ok, { matchMarks: marks, matchResult: ok ? 'ok' : 'off' })
    }
    case 'chooseOmission': {
      if (state.omissionResult === 'ok') return state
      return { ...state, omission: action.id, omissionResult: null }
    }
    case 'checkOmission': {
      if (!state.omission) return state
      const ok = !!byId(dissemination.omission.options, state.omission).correct
      return checked(state, 'omission', ok, { omissionResult: ok ? 'ok' : 'off' })
    }

    /* ---- מעבר בין שלבים ---- */
    case 'advance': {
      const i = STAGE_ORDER.indexOf(state.furthestStage)
      if (state.currentStage !== state.furthestStage) return state
      if (!isStageDone(state, state.furthestStage) || i >= STAGE_ORDER.length - 1) return state
      const next = STAGE_ORDER[i + 1]
      return { ...state, furthestStage: next, currentStage: next }
    }
    case 'view': {
      if (!canView(state, action.stage)) return state
      return { ...state, currentStage: action.stage }
    }
    case 'finishLoop':
      return state.furthestStage === 'summary' ? { ...state, loopDone: true } : state
    case 'reset':
      return initialState
    default:
      return state
  }
}

/* ---------- שמירה בזמן השהייה בעמוד ----------
   sessionStorage: רענון או מעבר לפרק אחר וחזרה אינם מאפסים את התרגול,
   וסגירת הלשונית מנקה אותו. האחסון עלול להיות חסום — הסימולטור עובד גם
   בלעדיו, רק בלי שמירה. */
const KEY = 'intelligence-cycle-simulator'

export function loadState() {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    const data = raw ? JSON.parse(raw) : null
    if (
      data &&
      data.v === initialState.v &&
      STAGE_ORDER.includes(data.currentStage) &&
      STAGE_ORDER.includes(data.furthestStage)
    ) {
      return { ...initialState, ...data }
    }
  } catch {
    /* אחסון חסום או נתונים פגומים — מתחילים מההתחלה */
  }
  return initialState
}

export function saveState(state) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* אחסון חסום — המצב פשוט אינו נשמר */
  }
}
