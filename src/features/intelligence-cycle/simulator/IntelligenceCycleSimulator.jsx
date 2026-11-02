import { useEffect, useReducer, useRef, useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { markExercise } from '../progress/progress'
import { collection, dissemination, loop, planning, research, simUi, stages, summary } from '../data/simulator'
import CollectionStage from './CollectionStage'
import CycleProgress from './CycleProgress'
import DisseminationStage from './DisseminationStage'
import SimIcon from './icons'
import PlanningStage from './PlanningStage'
import ResearchStage from './ResearchStage'
import ResetDialog from './ResetDialog'
import SimulatorHeader from './SimulatorHeader'
import SimulatorSummary from './SimulatorSummary'
import StageFeedback from './StageFeedback'
import TerrainTable from './TerrainTable'
import { loadState, reducer, revealedItems, saveState } from './state'
import '../styles/simulator.css'

/* "בונים תמונה מודיעינית" — סימולטור מעגל המודיעין, בפרק 1 אחרי ארבעת
   השלבים ולפני התרגול המסכם. תוספת לעמוד: אינו מחליף דבר.

   המבנה: ראש (SimulatorHeader), חיווי שלבים (CycleProgress), שולחן הזירה
   (TerrainTable) ולוח המשימה — כותרת השלב, רכיב השלב, משוב (aria-live)
   וכפתור ראשי אחד. כל החוקים ב-state.js, כל הטקסטים ב-data/simulator.js.

   אין לו data-screen: הוא אינו שקף מן המקור, ולכן אינו נספר בהתקדמות
   של הפרק (מסך הפרקים סופר את מסכי chapter-1.js). בסיום הוא נרשם
   כתרגול שהושלם, כמו שאר התרגולים. */

const STAGE_VIEW = {
  planning: PlanningStage,
  collection: CollectionStage,
  research: ResearchStage,
  dissemination: DisseminationStage,
}

const labelOf = (id) => stages.find((s) => s.id === id)?.label

/** כותרת השלב המוצג והוראתו */
function stageText(state, view) {
  switch (view) {
    case 'planning':
      return { title: planning.title, instruction: planning.instruction }
    case 'collection':
      return { title: collection.title, instruction: collection.instruction }
    case 'research':
      return { title: research.title, instruction: research.instruction }
    case 'dissemination':
      return { title: dissemination.title, instruction: dissemination.instruction }
    default:
      return { title: state.loopDone ? summary.title : loop.delivered }
  }
}

/** המשוב של השלב — נגזר מן המצב, ולכן נשאר גם אחרי רענון */
function stageFeedback(state, view) {
  const ok = (text) => ({ tone: 'ok', text })
  const off = (text) => ({ tone: 'off', text })
  switch (view) {
    case 'planning':
      if (state.planningResult === 'ok') return ok(planning.ok)
      return state.planningResult === 'off' ? off(planning.irrelevant) : null
    case 'collection':
      if (state.collectionResult === 'ok') return ok(collection.ok)
      return state.collectionResult === 'off' ? off(collection.partial) : null
    case 'research': {
      if (state.classificationResult === 'off') return off(research.sortedOff)
      if (state.classificationResult !== 'ok') return null
      if (state.conclusionResult === 'ok') return ok(research.ok)
      if (state.conclusionResult === 'off')
        return off(research.conclusions.find((c) => c.id === state.selectedConclusion).feedback)
      return ok(research.sortedOk)
    }
    case 'dissemination': {
      const { omission } = dissemination
      if (state.matchResult === 'off') return off(dissemination.matchOff)
      if (state.matchResult !== 'ok') return null
      if (state.omissionResult === 'ok') return ok(omission.ok)
      if (state.omissionResult === 'off') return off(omission.options.find((o) => o.id === state.omission).feedback)
      return ok(dissemination.matchOk)
    }
    default:
      return null
  }
}

/** הכפתור הראשי של השלב: בדיקה, ואחרי הצלחה — מעבר לשלב הבא.
    blocked — מה עוד חסר; הכפתור אז aria-disabled, ולחיצה מציגה את ההנחיה */
function primaryAction(state, view, readOnly) {
  if (readOnly) {
    const target = state.furthestStage
    return {
      label: target === 'summary' ? simUi.backToSummary : simUi.backTo(labelOf(target)),
      action: { type: 'view', stage: target },
      focus: true,
    }
  }
  const advance = (next) => ({ label: simUi.nextStage(labelOf(next)), action: { type: 'advance' }, focus: true })

  switch (view) {
    case 'planning': {
      if (state.planningResult === 'ok') return advance('collection')
      const missing = planning.required - state.selectedQuestions.length
      return {
        label: planning.confirm,
        action: { type: 'checkPlanning' },
        blocked: missing > 0 ? planning.needMore(missing) : null,
      }
    }
    case 'collection':
      if (state.collectionResult === 'ok') return advance('research')
      return {
        label: collection.confirm,
        action: { type: 'checkCollection' },
        blocked: state.selectedSources.length ? null : collection.needSource,
      }
    case 'research': {
      if (state.classificationResult !== 'ok') {
        const missing = revealedItems(state.selectedSources).filter((it) => !state.classifiedItems[it.id]).length
        return {
          label: research.check,
          action: { type: 'checkClassification' },
          blocked: missing ? research.needSort(missing) : null,
        }
      }
      if (state.conclusionResult !== 'ok')
        return {
          label: research.confirmConclusion,
          action: { type: 'checkConclusion' },
          blocked: state.selectedConclusion ? null : research.needConclusion,
        }
      return advance('dissemination')
    }
    case 'dissemination': {
      const { omission } = dissemination
      if (state.matchResult !== 'ok') {
        const missing = dissemination.consumers.filter((c) => !state.disseminationMatches[c.id]).length
        return {
          label: dissemination.check,
          action: { type: 'checkMatches' },
          blocked: missing ? dissemination.needMatch(missing) : null,
        }
      }
      if (state.omissionResult !== 'ok')
        return {
          label: omission.confirm,
          action: { type: 'checkOmission' },
          blocked: state.omission ? null : omission.needChoice,
        }
      return { label: dissemination.send, action: { type: 'advance' }, focus: true }
    }
    case 'summary':
      return state.loopDone ? null : { label: loop.next, action: { type: 'finishLoop' }, focus: true }
    default:
      return null
  }
}

export default function IntelligenceCycleSimulator({ screen }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [notice, setNotice] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const headingRef = useRef(null)
  const focusHeading = useRef(false)
  const titleId = `${screen.id}-title`

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (state.loopDone) markExercise(screen.id)
  }, [state.loopDone, screen.id])

  /* מעבר שלב ביוזמת הלומד: הפוקוס עובר לכותרת השלב החדש. רץ אחרי כל
     רינדור, ולכן גם אחרי שחלון האיפוס נסגר */
  useEffect(() => {
    if (!focusHeading.current) return
    focusHeading.current = false
    headingRef.current?.focus()
  })

  const view = state.currentStage
  const readOnly = view !== state.furthestStage

  /** כל פעולה מנקה הנחיה קודמת; focus — להעביר את הפוקוס לכותרת השלב */
  const send = (action, { focus = false } = {}) => {
    setNotice(null)
    if (focus) focusHeading.current = true
    dispatch(action)
  }

  const primary = primaryAction(state, view, readOnly)
  const onPrimary = () => {
    if (primary.blocked) {
      setNotice({ tone: 'info', text: primary.blocked })
      return
    }
    send(primary.action, { focus: primary.focus })
  }

  const reset = () => {
    setResetOpen(false)
    setAnnouncement(simUi.resetDone)
    send({ type: 'reset' }, { focus: true })
  }

  const stage = stages.find((s) => s.id === view)
  const text = stageText(state, view)
  const StageView = STAGE_VIEW[view]

  return (
    <section id={screen.id} className="icy-screen icy-screen--simulator" aria-labelledby={titleId}>
      <div className={`icy-sim is-${view}`}>
        <SimulatorHeader titleId={titleId} lead={stage?.lead ?? loop.lead} />

        <CycleProgress
          state={state}
          onView={(id) => {
            if (id !== view) send({ type: 'view', stage: id }, { focus: true })
          }}
        />

        <TerrainTable state={state} view={view} />

        <div className="icy-sim-panel">
          {readOnly ? (
            <p className="icy-sim-review">
              <SimIcon name="info" size={20} />
              {simUi.reviewNote}
            </p>
          ) : null}

          <h3 className="icy-sim-panel__title" ref={headingRef} tabIndex={-1}>
            {text.title}
          </h3>
          {text.instruction ? <p className="icy-sim-panel__instruction">{text.instruction}</p> : null}

          {StageView ? (
            <StageView
              state={state}
              dispatch={send}
              readOnly={readOnly}
              onNotice={(t) => setNotice({ tone: 'info', text: t })}
              onAnnounce={setAnnouncement}
            />
          ) : (
            <SimulatorSummary state={state} onRetry={() => send({ type: 'reset' }, { focus: true })} />
          )}

          <StageFeedback feedback={notice ?? stageFeedback(state, view)} />

          {primary ? (
            <div className="icy-sim-actions">
              <button
                type="button"
                className="btn icy-sim-primary"
                aria-disabled={primary.blocked ? 'true' : undefined}
                onClick={onPrimary}
              >
                {primary.label}
                <Icon name="chevron" size={20} className="icy-sim-forward" />
              </button>
            </div>
          ) : null}
        </div>

        <div className="icy-sim-foot">
          <p className="icy-sim-foot__note">
            <SimIcon name="info" size={22} className="icy-sim-foot__icon" />
            {stage?.note ?? loop.note}
          </p>
          <button type="button" className="icy-sim-reset" onClick={() => setResetOpen(true)}>
            <Icon name="cycle" size={18} />
            {simUi.reset}
          </button>
        </div>

        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>

      <ResetDialog open={resetOpen} onConfirm={reset} onClose={() => setResetOpen(false)} />
    </section>
  )
}
