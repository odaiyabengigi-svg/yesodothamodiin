import { useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { collection } from '../data/simulator'
import { FitTag } from './parts'
import { questionById, sourceFit } from './state'

/* שלב 2 — לכל שאלה שנבחרה, מקור אחד. לחיצה על שאלה פותחת את לוח המקורות
   (שמונה אריחים); בחירה סוגרת אותו ומציירת את האפקט של המקור על הזירה.
   אחרי בדיקה: תג לכל זוג שאלה-מקור. */
export default function CollectionStage({ state, dispatch, readOnly }) {
  const result = state.results.collection
  const locked = readOnly || result === 'good' || result === 'weak'
  const [open, setOpen] = useState(() => state.selectedQuestions.find((q) => !state.selectedSources[q]) ?? null)

  const pick = (q, s) => {
    dispatch({ type: 'pickSource', question: q, source: s })
    setOpen(state.selectedQuestions.find((x) => x !== q && !state.selectedSources[x]) ?? null)
  }

  return (
    <ol className="icy-sim-list icy-sim-pairs">
      {state.selectedQuestions.map((qid, i) => {
        const q = questionById(qid)
        const sid = state.selectedSources[qid]
        const src = sid ? collection.sources.find((s) => s.id === sid) : null
        const fit = sid && result ? sourceFit(sid, qid) : null
        const isOpen = open === qid && !locked
        return (
          <li key={qid} className={['icy-sim-pair', fit && `is-${fit}`, isOpen && 'is-open'].filter(Boolean).join(' ')}>
            <div className="icy-sim-pair__head">
              <span className="icy-sim-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="icy-sim-pair__q">{q.text}</span>
            </div>
            <div className="icy-sim-pair__src">
              {src ? (
                <span className="icy-sim-chip">
                  <Icon name={src.icon} size={18} />
                  {src.title}
                </span>
              ) : null}
              {!locked ? (
                <button type="button" className="icy-sim-link" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : qid)}>
                  {src ? collection.change : collection.pick}
                </button>
              ) : null}
              {fit ? <FitTag fit={fit} /> : null}
            </div>
            {fit ? <p className={`icy-sim-pair__note is-${fit}`}>{collection.perQuestion[fit]}</p> : null}
            {isOpen ? (
              <div className="icy-sim-sources" role="group" aria-label={collection.sourcesFor(q.text)}>
                {collection.sources.map((s) => (
                  <button key={s.id} type="button" className={`icy-sim-source${sid === s.id ? ' is-selected' : ''}`} aria-pressed={sid === s.id} onClick={() => pick(qid, s.id)}>
                    <span className="icy-sim-source__icon" aria-hidden="true">
                      <Icon name={s.icon} size={24} />
                    </span>
                    {s.title}
                  </button>
                ))}
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
