import { useEffect, useRef } from 'react'
import { draft } from '../content'
import { hypothesisStates, useResearch } from '../state'
import Icon from './icons'

const sci = draft.scientific
const g = sci.game
const FEEDBACK_ID = 'rt-check-feedback'

/**
 * "בדיקת השערה" — הפעילות של הגישה המדעית.
 *
 * בכל שלב השערה אחת וידיעה אחת, ושאלה אחת: האם הידיעה מפריכה את
 * ההשערה? שתי תשובות. בסצנה רק התיק של ההשערה הנבדקת מואר; אחרי תשובה
 * נכונה הוא מקבל חותמת — "הופרכה" או "טרם הופרכה". תשובה שגויה מוסברת
 * במשפט אחד ואפשר לנסות שוב. בסוף — מה הופרך, ומה פשוט לא הופרך.
 */
export default function HypothesisCheck() {
  const { state, dispatch } = useResearch()
  const c = state.scientific
  const nextRef = useRef(null)
  const topRef = useRef(null)
  const first = useRef(true)

  /* השאלה ושתי התשובות תמיד גלויות: אם בגובה הנוכחי הן נחתכות בתחתית
     ה-panel, ה-panel נגלל כך שהפעילות מתחילה בראשו — בכניסה לתחנה ובכל
     שלב חדש. (בטלפון ה-panel אינו גולל, והעמוד נגלל כרגיל.) */
  const rootRef = useRef(null)
  useEffect(() => {
    /* פריים אחד אחרי — אחרי שהמקטע איפס את גלילת ה-panel במעבר לתחנה */
    const id = requestAnimationFrame(() => {
      const root = rootRef.current
      const panel = root?.closest('.rt-panel')
      if (!panel || getComputedStyle(panel).overflowY === 'visible') return
      const answers = root.querySelector('.rt-check__answers, .rt-check__actions')
      const pb = panel.getBoundingClientRect()
      const cut = answers && answers.getBoundingClientRect().bottom > Math.min(pb.bottom, innerHeight) - 8
      /* או שראש הפעילות נשאר מעל התחום הנראה (אחרי גלילה אל המשוב בשלב הקודם) */
      const above = root.getBoundingClientRect().top < pb.top
      if (cut || above) {
        panel.scrollTop += root.getBoundingClientRect().top - pb.top - 8
      }
    })
    return () => cancelAnimationFrame(id)
  }, [c.step, c.isCompleted])

  /* אחרי כל תשובה המשוב (ו"להשערה הבאה") נכנסים לתחום הנראה של ה-panel —
     רק כמה שצריך, ובלי לגלול את העמוד */
  useEffect(() => {
    if (!c.feedback) return undefined
    const id = requestAnimationFrame(() => {
      const root = rootRef.current
      const panel = root?.closest('.rt-panel')
      if (!panel || getComputedStyle(panel).overflowY === 'visible') return
      const target = (c.isAnswered && nextRef.current) || root.querySelector('.rt-check__feedback')
      /* התחתית הנראית: ה-panel עשוי לגלוש מעט מתחת לחלון */
      const over = target.getBoundingClientRect().bottom - Math.min(panel.getBoundingClientRect().bottom, innerHeight) + 16
      if (over > 0) panel.scrollTo({ top: panel.scrollTop + over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
    return () => cancelAnimationFrame(id)
  }, [c.feedback, c.answer, c.isAnswered])

  useEffect(() => {
    if (c.isAnswered) nextRef.current?.focus({ preventScroll: true })
  }, [c.isAnswered])
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    topRef.current?.focus({ preventScroll: true })
  }, [c.step, c.isCompleted])

  if (c.isCompleted) {
    const hyp = hypothesisStates(c)
    return (
      <div className="rt-check" ref={rootRef}>
        <h4 className="rt-check__progress" tabIndex={-1} ref={topRef}>
          {g.title} · {g.endTitle}
        </h4>
        <ul className="rt-check__final">
          {sci.hypotheses.map((h) => (
            <li key={h.id} className={`rt-final rt-final--${hyp[h.id]}`}>
              <span className="rt-final__name">
                <strong>{h.label}</strong> {h.text}
              </span>
              <span className={`rt-stamp-text${hyp[h.id] === 'refuted' ? '' : ' rt-stamp-text--open'}`}>
                {hyp[h.id] === 'refuted' ? g.refuted : g.open}
              </span>
            </li>
          ))}
        </ul>
        <p className="rt-check__remains">{g.remains}</p>
        <p className="rt-check__new">{g.newInfo}</p>
        <div className="rt-check__actions">
          <button type="button" className="btn rt-check__btn" onClick={() => dispatch({ type: 'check/reset' })}>
            {g.retry}
          </button>
          <button type="button" className="btn btn--ghost rt-check__btn" onClick={() => dispatch({ type: 'back' })}>
            {draft.ui.back}
          </button>
        </div>
      </div>
    )
  }

  const item = sci.checks[c.step]
  const result = c.results[item.id]
  const last = c.step + 1 >= sci.checks.length
  let feedback = null
  if (c.feedback === 'right') feedback = `${item.refutes ? g.rightRefuted : g.rightOpen} ${item.contradiction}`
  else if (c.feedback === 'wrong') feedback = `${item.hint} ${g.wrong}`

  const choice = (refutes, text) => (
    <button
      type="button"
      className={`rt-answer${c.answer === refutes ? ' is-pressed' : ''}${c.answer === refutes && c.feedback === 'wrong' ? ' is-wrong' : ''}`}
      aria-pressed={c.answer === refutes}
      aria-describedby={FEEDBACK_ID}
      disabled={c.isAnswered}
      onClick={() => dispatch({ type: 'check/answer', refutes })}
    >
      <Icon name={refutes ? 'close' : 'check'} size={18} />
      {text}
    </button>
  )

  return (
    <div className="rt-check" ref={rootRef}>
      <h4 className="rt-check__progress" tabIndex={-1} ref={topRef}>
        {g.progress(c.step + 1, sci.checks.length)}
      </h4>

      <div className="rt-check__block" key={item.id}>
        <h5 className="rt-check__label">{g.claimTitle}</h5>
        <p className="rt-check__claim">
          {item.claim}
          {result ? <span className={`rt-stamp-text${result === 'open' ? ' rt-stamp-text--open' : ''}`}>{result === 'refuted' ? g.refuted : g.open}</span> : null}
        </p>

        <h5 className="rt-check__label">{g.evidenceTitle}</h5>
        <p className="rt-check__evidence">{item.evidence.text}</p>
      </div>

      <fieldset className="rt-check__ask">
        <legend>{g.ask}</legend>
        <div className="rt-check__answers">
          {choice(true, g.yes)}
          {choice(false, g.no)}
        </div>
      </fieldset>

      <p className={`rt-check__feedback${c.feedback ? ` is-${c.feedback}` : ''}`} id={FEEDBACK_ID} aria-live="polite">
        {feedback}
      </p>

      {c.isAnswered ? (
        <button type="button" className="btn rt-check__btn" ref={nextRef} onClick={() => dispatch({ type: 'check/next' })}>
          {last ? g.finish : g.next}
          <Icon name="arrow" size={18} />
        </button>
      ) : null}
    </div>
  )
}
