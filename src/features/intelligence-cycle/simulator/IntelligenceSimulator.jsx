import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../../../components/Icons/Icons'
import { markExercise } from '../progress/progress'
import { brief, collection, dissemination, planning, research, simUi, stages, summary } from '../data/simulator'
import AnalysisStage from './AnalysisStage'
import CollectionStage from './CollectionStage'
import DisseminationStage from './DisseminationStage'
import FeedbackPanel from './FeedbackPanel'
import FinalSummary from './FinalSummary'
import SimIcon from './icons'
import MissionBrief from './MissionBrief'
import { StageBrief } from './parts'
import PlanningStage from './PlanningStage'
import ResetDialog from './ResetDialog'
import StageProgress from './StageProgress'
import TerrainScene from './TerrainScene'
import { clearLegacyStorage, collectedEvidence, correctAssessment, initialState, reducer } from './state'
import '../styles/simulator.css'

/* "בונים תמונה מודיעינית" — סימולטור אחד רציף: פתיחה → תכנון → איסוף →
   מחקר → הפצה → סיכום, על אותה זירה. כל החוקים ב-state.js, כל הטקסטים
   ב-data/simulator.js. אין לו data-screen: אינו שקף מן המקור. כל כניסה
   מתחילה ממצב ריק — אין שמירת התקדמות. הכפתור הראשי מושבת עד שהשלב
   מוכן לבדיקה; מה שחסר כתוב לידו.

   בתוך הפרק מוצג רק מסך הכניסה. הסימולטור עצמו נפתח במסך מלא — שכבה
   קבועה מתחת ל-Header (portal ל-body): זירה ~65% ולוח משימה ~35%, בלי
   גלילת עמוד. יציאה (או Escape) שומרת את המצב; "סיום התרגיל" סוגר את
   המסך המלא ומחזיר לתוכן הפרק. */

const VIEWS = { planning: PlanningStage, collection: CollectionStage, research: AnalysisStage, dissemination: DisseminationStage }
const labelOf = (id) => stages.find((s) => s.id === id)?.label

/** המשוב של השלב — נגזר מן המצב, ולכן שורד רענון */
function stageFeedback(state, view) {
  const r = state.results
  const fb = (tone, text) => ({ tone, text })
  switch (view) {
    case 'planning':
      return r.planning ? fb(r.planning, planning.feedback[r.planning]) : null
    case 'collection':
      return r.collection ? fb(r.collection, collection.feedback[r.collection]) : null
    case 'research': {
      const f = research.feedback
      if (r.sort === 'off') return fb('off', f.sortOff)
      if (r.sort !== 'good') return null
      if (r.change === 'off') return fb('off', f.changeOff)
      if (r.change !== 'good') return fb('good', f.sortOk)
      if (r.assess === 'good') return fb('good', correctAssessment(state) === 'more' ? f.assessStrong : f.assessWeak)
      if (r.assess === 'off') {
        const a = state.analysis.assessment
        return fb('off', a === 'single' ? f.assessSingle : a === 'more' ? f.assessOverreach : f.assessUnder)
      }
      return fb('good', f.changeOk)
    }
    case 'dissemination':
      return r.products ? fb(r.products, dissemination.feedback[r.products]) : null
    default:
      return null
  }
}

/** הכפתור הראשי: בדיקה, ואחרי מעבר — המשך. blocked — מה עוד חסר */
function primaryAction(state, view, readOnly) {
  if (readOnly) {
    const target = state.furthestStage
    return { label: target === 'summary' ? simUi.backToSummary : simUi.backTo(labelOf(target)), action: { type: 'view', stage: target } }
  }
  const r = state.results
  const passed = (t) => r[t] === 'good' || r[t] === 'weak'
  const advance = (next) => ({ label: next === 'summary' ? simUi.toSummary : simUi.nextStage(labelOf(next)), action: { type: 'advance' } })
  switch (view) {
    case 'planning': {
      if (passed('planning')) return advance('collection')
      const missing = planning.required - state.selectedQuestions.length
      return { label: planning.confirm, action: { type: 'checkPlanning' }, blocked: missing > 0 ? planning.needMore(missing) : null }
    }
    case 'collection': {
      if (passed('collection')) return advance('research')
      const missing = state.selectedQuestions.filter((q) => !state.selectedSources[q]).length
      return { label: collection.confirm, action: { type: 'checkCollection' }, blocked: missing ? collection.needAll(missing) : null }
    }
    case 'research': {
      if (r.sort !== 'good') {
        const missing = collectedEvidence(state).filter((id) => !state.classified[id]).length
        return { label: research.partA.check, action: { type: 'checkSort' }, blocked: missing ? research.needSort(missing) : null }
      }
      if (r.change !== 'good') return { label: research.partB.confirm, action: { type: 'checkChange' }, blocked: state.analysis.centralChange ? null : research.needChoice }
      if (r.assess !== 'good') return { label: research.partC.confirm, action: { type: 'checkAssessment' }, blocked: state.analysis.assessment ? null : research.needChoice }
      return advance('dissemination')
    }
    case 'dissemination': {
      if (passed('products')) return advance('summary')
      const missing = dissemination.consumers.filter((c) => !state.selectedProducts[c.id]).length
      return { label: dissemination.confirm, action: { type: 'checkProducts' }, blocked: missing ? dissemination.needAll(missing) : null }
    }
    default:
      return null
  }
}

/* מסך מלא: השכבה הקבועה שמתחת ל-Header. הדף מתחתיה נעול לגלילה ו-inert
   (תוכן הפרק, תפריט הצד וה-footer), וה-Header נשאר גלוי ופעיל. onEscape
   נקרא דרך ref — כשהוא null (חלון האיפוס פתוח) Escape שייך לחלון בלבד,
   והנעילה עצמה נשארת */
function useFullScreen(open, onEscape) {
  const [top, setTop] = useState(0)
  const escape = useRef(onEscape)
  escape.current = onEscape
  useEffect(() => {
    if (!open) return undefined
    /* הנעילה על body ולא על html: כך ה-overflow עובר ל-viewport, וה-Header
       (sticky) נשאר במקומו */
    const root = document.body
    const header = document.querySelector('.hdr')
    const hidden = [document.getElementById('main'), document.querySelector('.ftr')].filter(Boolean)
    const measure = () => setTop(header ? header.getBoundingClientRect().height : 0)
    const onKey = (e) => e.key === 'Escape' && escape.current?.()
    const overflow = root.style.overflow
    measure()
    root.style.overflow = 'hidden'
    hidden.forEach((el) => (el.inert = true))
    window.addEventListener('resize', measure)
    window.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = overflow
      hidden.forEach((el) => (el.inert = false))
      window.removeEventListener('resize', measure)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
  return top
}

export default function IntelligenceSimulator({ screen }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [notice, setNotice] = useState(null)
  const [resetOpen, setResetOpen] = useState(false)
  /* full — הסימולטור פתוח במסך מלא. בתוך הפרק נשאר רק מסך הכניסה */
  const [full, setFull] = useState(false)
  /* מעבר הכניסה: זום קטן בזירה ופעימה בסמנים, ~420ms (simulator.css) */
  const [starting, setStarting] = useState(false)
  const startTimer = useRef(0)
  const headingRef = useRef(null)
  const entryRef = useRef(null)
  const wantFocus = useRef(false)
  const titleId = `${screen.id}-title`
  const fullTitleId = `${screen.id}-full-title`

  const exit = useCallback(() => {
    setFull(false)
    requestAnimationFrame(() => entryRef.current?.focus({ preventScroll: true }))
  }, [])
  const top = useFullScreen(full, resetOpen ? null : exit)

  useEffect(clearLegacyStorage, [])
  useEffect(() => () => clearTimeout(startTimer.current), [])
  useEffect(() => {
    if (state.finished) markExercise(screen.id)
  }, [state.finished, screen.id])
  useEffect(() => {
    if (!wantFocus.current) return
    wantFocus.current = false
    headingRef.current?.focus({ preventScroll: true })
  })

  const view = state.currentStage
  const readOnly = view !== state.furthestStage
  const send = (action, focus = false) => {
    setNotice(null)
    if (focus) wantFocus.current = true
    dispatch(action)
  }

  /* כניסה לסימולטור: מסך מלא, והלוח עובר לשלב הפעיל (בפעם הראשונה — לתכנון) */
  const enter = () => {
    clearTimeout(startTimer.current)
    setStarting(true)
    startTimer.current = setTimeout(() => setStarting(false), 420)
    setFull(true)
    send({ type: 'start' }, true)
  }
  /* איפוס בתוך הסימולטור: מתחילים מחדש מן התכנון, בלי לצאת */
  const restart = () => {
    send({ type: 'reset' })
    send({ type: 'start' }, true)
  }
  /* "סיום התרגיל": רק כאן חוזרים לתוכן הפרק */
  const finish = () => {
    send({ type: 'finish' })
    setFull(false)
    requestAnimationFrame(() => {
      document.getElementById(screen.id)?.scrollIntoView({ block: 'start' })
      entryRef.current?.focus({ preventScroll: true })
    })
  }

  const primary = view === 'brief' || view === 'summary' ? null : primaryAction(state, view, readOnly)
  const stage = stages.find((s) => s.id === view)
  const View = VIEWS[view]
  const panelTitle = view === 'summary' ? summary.title : stage?.title

  return (
    <section id={screen.id} className="icy-screen icy-screen--simulator" aria-labelledby={titleId}>
      {/* מסך הכניסה, בתוך הפרק: הזירה, המשימה וכפתור הכניסה לסימולטור */}
      <div className="icy-sim is-brief">
        <header className="icy-sim-head">
          <p className="icy-sim-head__eyebrow">{brief.eyebrow}</p>
          <h2 className="section-title icy-sim-head__title" id={titleId}>
            {brief.title}
          </h2>
          {/* שלב שהושלם — פותח את הסימולטור על השלב הזה */}
          <StageProgress
            state={state}
            onView={(id) => {
              setFull(true)
              send({ type: 'view', stage: id }, true)
            }}
          />
        </header>
        <TerrainScene state={state} view={state.finished ? 'summary' : 'brief'} />
        <div className="icy-sim-panel">
          <h3 className="icy-sim-panel__title">{brief.panelTitle}</h3>
          <MissionBrief
            state={state}
            entryRef={entryRef}
            onEnter={enter}
            onRetry={() => {
              send({ type: 'reset' })
              enter()
            }}
          />
        </div>
      </div>

      {full
        ? createPortal(
            <div className="icy icy-simFull" dir="rtl" style={{ '--sim-top': `${top}px` }} role="dialog" aria-modal="true" aria-labelledby={fullTitleId}>
              <div className={`icy-sim is-full is-${view}${starting ? ' is-starting' : ''}`}>
                <header className="icy-sim-head">
                  <p className="icy-sim-head__eyebrow">{brief.eyebrow}</p>
                  <h2 className="icy-sim-head__title" id={fullTitleId}>
                    {brief.title}
                  </h2>
                  <StageProgress state={state} onView={(id) => id !== view && send({ type: 'view', stage: id }, true)} />
                  <div className="icy-sim-tools">
                    <button type="button" className="icy-sim-tool" onClick={() => setResetOpen(true)}>
                      <Icon name="cycle" size={16} />
                      {simUi.reset}
                    </button>
                    <button type="button" className="icy-sim-tool icy-sim-tool--exit" onClick={exit}>
                      <Icon name="close" size={16} />
                      {simUi.exit}
                    </button>
                  </div>
                </header>

                <TerrainScene state={state} view={view} />

                <div className="icy-sim-panel">
                  {readOnly ? (
                    <p className="icy-sim-review">
                      <SimIcon name="info" size={20} />
                      {simUi.reviewNote}
                    </p>
                  ) : null}
                  <h3 className="icy-sim-panel__title" ref={headingRef} tabIndex={-1}>
                    {panelTitle}
                  </h3>
                  {stage ? <StageBrief stage={stage} /> : null}

                  {View ? <View state={state} dispatch={send} readOnly={readOnly} onNotice={(t) => setNotice({ tone: 'info', text: t })} /> : null}
                  {view === 'summary' ? <FinalSummary state={state} onFinish={finish} /> : null}

                  <FeedbackPanel feedback={notice ?? stageFeedback(state, view)} />

                  {primary ? (
                    <div className="icy-sim-actions">
                      {primary.blocked ? <span className="icy-sim-actions__hint">{primary.blocked}</span> : null}
                      <button type="button" className="btn icy-sim-primary" disabled={!!primary.blocked} onClick={() => send(primary.action, true)}>
                        {primary.label}
                        <Icon name="chevron" size={20} className="icy-sim-forward" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
              <ResetDialog
                open={resetOpen}
                onConfirm={() => {
                  setResetOpen(false)
                  restart()
                }}
                onClose={() => setResetOpen(false)}
              />
            </div>,
            document.body,
          )
        : null}
    </section>
  )
}
