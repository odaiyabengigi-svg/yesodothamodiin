import { useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { planning, simUi } from '../data/simulator'
import { ResultTag } from './parts'
import SimIcon from './icons'
import { questionById } from './state'

/* שלב 1 — תכנון והכוונה: בחירת שלוש שאלות וסידורן לפי עדיפות.

   השאלות שנבחרו עולות לראש הרשימה לפי סדר העדיפות, עם מספר העדיפות,
   כפתורי "למעלה" / "למטה" וידית גרירה. הכפתורים הם הדרך הראשית (מקלדת,
   מגע, קורא מסך); הגרירה בעכבר היא תוספת בלבד. בקצה הרשימה הכפתור אינו
   מושבת אלא aria-disabled — כך הפוקוס לא הולך לאיבוד כשהשאלה מגיעה לקצה. */
export default function PlanningStage({ state, dispatch, readOnly, onNotice, onAnnounce }) {
  const { selectedQuestions, questionPriority, planningResult } = state
  const locked = readOnly || planningResult === 'ok'
  const full = selectedQuestions.length >= planning.required
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)

  /* הנבחרות לפי העדיפות, ואחריהן השאר לפי הסדר המקורי */
  const rows = [
    ...questionPriority.map(questionById),
    ...planning.questions.filter((q) => !selectedQuestions.includes(q.id)),
  ]

  const toggle = (q) => {
    if (locked) return
    if (!selectedQuestions.includes(q.id) && full) {
      onNotice(planning.limit)
      return
    }
    dispatch({ type: 'toggleQuestion', id: q.id })
  }

  const move = (q, to) => {
    if (locked || to < 0 || to >= questionPriority.length || to === questionPriority.indexOf(q.id)) return
    dispatch({ type: 'moveQuestion', id: q.id, to })
    onAnnounce(simUi.moved(q.text, to + 1))
  }

  /* ---- גרירה בעכבר (HTML5) — רק בין השאלות שנבחרו ---- */
  const endDrag = () => {
    setDragId(null)
    setOverId(null)
  }
  const dragProps = (q) => ({
    onDragOver: (e) => {
      if (!dragId || !questionPriority.includes(q.id)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (overId !== q.id) setOverId(q.id)
    },
    onDragLeave: () => {
      if (overId === q.id) setOverId(null)
    },
    onDrop: (e) => {
      if (!dragId) return
      e.preventDefault()
      if (dragId !== q.id) move(questionById(dragId), questionPriority.indexOf(q.id))
      endDrag()
    },
  })
  const gripProps = (q) => ({
    draggable: true,
    onDragStart: (e) => {
      const row = e.currentTarget.closest('li')
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', q.id)
      if (row) e.dataTransfer.setDragImage(row, 24, row.offsetHeight / 2)
      setDragId(q.id)
    },
    onDragEnd: endDrag,
  })

  return (
    <>
      <fieldset className="icy-sim-fieldset">
        <legend className="sr-only">{planning.instruction}</legend>
        <ul className="icy-sim-list">
          {rows.map((q) => {
            const rank = questionPriority.indexOf(q.id) + 1
            const selected = rank > 0
            const blocked = !selected && full && !locked
            /* אחרי בדיקה: שאלה לא רלוונטית שנבחרה — ✗; אחרי הצלחה — ✓ לכל הנבחרות */
            const verdict =
              selected && planningResult === 'ok' ? 'ok' : selected && planningResult === 'off' && !q.relevant ? 'off' : null
            return (
              <li
                key={q.id}
                className={[
                  'icy-sim-row',
                  'icy-sim-q',
                  selected && 'is-selected',
                  blocked && 'is-blocked',
                  verdict === 'ok' && 'is-correct',
                  verdict === 'off' && 'is-wrong',
                  dragId === q.id && 'is-dragging',
                  overId === q.id && dragId !== q.id && 'is-over',
                ]
                  .filter(Boolean)
                  .join(' ')}
                {...(selected && !locked ? dragProps(q) : {})}
              >
                <label className="icy-sim-q__label">
                  <input
                    className="icy-sim-row__input"
                    type="checkbox"
                    checked={selected}
                    disabled={locked}
                    aria-disabled={blocked || undefined}
                    onChange={() => toggle(q)}
                  />
                  <span className="icy-sim-row__box" aria-hidden="true">
                    {selected ? <Icon name="check" size={16} /> : null}
                  </span>
                  <span className="icy-sim-row__text">
                    {q.text}
                    {selected ? <span className="sr-only">, {simUi.priority(rank)}</span> : null}
                  </span>
                </label>

                {verdict ? <ResultTag ok={verdict === 'ok'} /> : null}

                {selected ? (
                  <span className="icy-sim-q__rank" aria-hidden="true">
                    {rank}
                  </span>
                ) : null}

                {selected && !locked ? (
                  <span className="icy-sim-q__order">
                    <button
                      type="button"
                      className="icy-sim-iconBtn"
                      aria-label={simUi.moveUp(q.text)}
                      aria-disabled={rank === 1 || undefined}
                      onClick={() => move(q, rank - 2)}
                    >
                      <Icon name="chevron" size={18} className="icy-sim-up" />
                    </button>
                    <button
                      type="button"
                      className="icy-sim-iconBtn"
                      aria-label={simUi.moveDown(q.text)}
                      aria-disabled={rank === questionPriority.length || undefined}
                      onClick={() => move(q, rank)}
                    >
                      <Icon name="chevron" size={18} />
                    </button>
                  </span>
                ) : null}

                {selected && !locked ? (
                  <span className="icy-sim-q__grip" aria-hidden="true" {...gripProps(q)}>
                    <SimIcon name="grip" size={20} />
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
      </fieldset>
      <p className="icy-sim-count">{planning.counter(selectedQuestions.length, planning.required)}</p>
    </>
  )
}
