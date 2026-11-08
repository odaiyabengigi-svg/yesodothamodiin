import { useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { research } from '../data/simulator'
import { ChoiceList, FitTag } from './parts'
import { collectedEvidence } from './state'

/* שלב 3 — מחקר והערכה, בשלושה חלקים:
   א. מיון הידיעות לשלוש קטגוריות — גרירה אל העמודות, או בחירת קטגוריה
      בכפתורים שבכרטיס (מקלדת ומגע). מספר הידיעה הוא גם התג שלה על הזירה.
   ב. זיהוי השינוי המרכזי (אחרי מיון נכון).
   ג. בחירת הערכה (אחרי זיהוי נכון) — הנכונה תלויה בחוזק האיסוף. */
export default function AnalysisStage({ state, dispatch, readOnly }) {
  const ids = collectedEvidence(state)
  const sortLocked = readOnly || state.results.sort === 'good'
  const [dragging, setDragging] = useState(null)
  const [over, setOver] = useState(null)

  const card = (id, n) => {
    const e = research.evidence[id]
    const cat = state.classified[id]
    const mark = state.marks[id]
    return (
      <li
        key={id}
        className={['icy-sim-ev', mark === true && 'is-good', mark === false && 'is-off', dragging === id && 'is-dragging'].filter(Boolean).join(' ')}
        draggable={!sortLocked}
        onDragStart={(ev) => {
          ev.dataTransfer.effectAllowed = 'move'
          ev.dataTransfer.setData('text/plain', id)
          setDragging(id)
        }}
        onDragEnd={() => {
          setDragging(null)
          setOver(null)
        }}
      >
        <div className="icy-sim-ev__head">
          <span className="icy-sim-num" aria-hidden="true">
            {n}
          </span>
          <span className="icy-sim-ev__text">
            <span className="sr-only">{research.evidenceLabel(n)}: </span>
            {e.text}
          </span>
          {mark !== undefined ? <FitTag fit={mark ? 'good' : 'off'} /> : null}
        </div>
        <div className="icy-sim-ev__cats" role="group" aria-label={research.categoryFor(e.text)}>
          {research.categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`icy-sim-cat${cat === c.id ? ' is-selected' : ''}`}
              aria-pressed={cat === c.id}
              disabled={sortLocked}
              onClick={() => dispatch({ type: 'classify', id, category: c.id })}
            >
              {cat === c.id ? <Icon name="check" size={14} /> : null}
              {c.label}
            </button>
          ))}
        </div>
      </li>
    )
  }

  const dropProps = (catId) =>
    sortLocked
      ? {}
      : {
          onDragOver: (ev) => {
            if (!dragging) return
            ev.preventDefault()
            ev.dataTransfer.dropEffect = 'move'
            if (over !== catId) setOver(catId)
          },
          onDragLeave: () => over === catId && setOver(null),
          onDrop: (ev) => {
            ev.preventDefault()
            const id = ev.dataTransfer.getData('text/plain') || dragging
            if (id) dispatch({ type: 'classify', id, category: catId })
            setDragging(null)
            setOver(null)
          },
        }

  const unsorted = ids.filter((id) => !state.classified[id])
  const nOf = (id) => ids.indexOf(id) + 1

  return (
    <>
      <h4 className="icy-sim-part">{research.partA.title}</h4>
      <p className="icy-sim-part__todo">{research.partA.todo}</p>
      {unsorted.length ? <ul className="icy-sim-evlist">{unsorted.map((id) => card(id, nOf(id)))}</ul> : null}
      <div className="icy-sim-bins">
        {research.categories.map((c) => {
          const inside = ids.filter((id) => state.classified[id] === c.id)
          return (
            <section key={c.id} className={`icy-sim-bin is-${c.id}${over === c.id ? ' is-over' : ''}`} aria-labelledby={`icy-sim-bin-${c.id}`} {...dropProps(c.id)}>
              <h5 className="icy-sim-bin__title" id={`icy-sim-bin-${c.id}`}>
                {c.label}
                <small>{c.hint}</small>
              </h5>
              {inside.length ? <ul className="icy-sim-evlist">{inside.map((id) => card(id, nOf(id)))}</ul> : <p className="icy-sim-bin__empty">{research.dropHere}</p>}
            </section>
          )
        })}
      </div>

      {state.results.sort === 'good' ? (
        <ChoiceList
          legend={research.partB.title}
          name="icy-sim-change"
          options={research.partB.options}
          value={state.analysis.centralChange}
          result={state.results.change}
          locked={readOnly || state.results.change === 'good'}
          onChange={(id) => dispatch({ type: 'chooseChange', id })}
        />
      ) : null}

      {state.results.change === 'good' ? (
        <ChoiceList
          legend={research.partC.title}
          name="icy-sim-assess"
          options={research.partC.options}
          value={state.analysis.assessment}
          result={state.results.assess}
          locked={readOnly || state.results.assess === 'good'}
          onChange={(id) => dispatch({ type: 'chooseAssessment', id })}
        />
      ) : null}
    </>
  )
}
