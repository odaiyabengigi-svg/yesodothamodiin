import { useEffect, useRef, useState } from 'react'
import Screen, { ScreenHead } from '../components/Screen'
import OptionList from '../interactions/OptionList'
import { Actions, StepDots, Verdict } from '../interactions/Feedback'
import { Done } from './QuizScreens'
import { markExercise } from '../progress/progress'
import { media } from '../data/media'
import { ui } from '../data/ui'

/* סדר החשיפה של 16 חלקי התמונה — קבוע, ומפוזר כך שכל תשובה נכונה חושפת
   חלק אחר של התמונה ולא שורה אחרי שורה */
const ORDER = [5, 10, 0, 15, 3, 12, 6, 9, 1, 14, 7, 8, 2, 13, 4, 11]
const GRID = 4

/**
 * תרגול מסכם שלבי מעגל המודיעין (שקפים 25–27) — שש-עשרה שאלות, ארבע
 * לכל שלב. כל תשובה נכונה חושפת חלק מן התמונה; תשובה שגויה משאירה אותו
 * מכוסה. אחרי בדיקה: בתשובה נכונה — המשוב שבמקור ("נכון! ..."); בשגויה —
 * שורת התשובה הנכונה שבמקור ("תשובה נכונה: ב"). התוויות "משוב:" שלפני
 * המשוב הן כותרת עריכה ואינן מוצגות.
 */
export default function RevealScreen({ screen: s }) {
  const questions = s.groups.flatMap((g) => g.questions.map((q) => ({ ...q, stage: g.stage, slide: g.slide })))
  const total = questions.length
  const [index, setIndex] = useState(-1) // ‎-1 = ההנחיות
  const [values, setValues] = useState(() => questions.map(() => null))
  const [results, setResults] = useState(() => questions.map(() => undefined))
  const [done, setDone] = useState(false)
  const panel = useRef(null)
  const moved = useRef(false)
  const img = media[s.image.key]

  const revealed = new Set(results.map((r, i) => (r ? ORDER[i] : null)).filter((x) => x != null))
  const complete = revealed.size === GRID * GRID

  useEffect(() => {
    if (!moved.current) return
    const el = panel.current
    if (!el) return
    el.focus({ preventScroll: true })
    const top = el.getBoundingClientRect().top
    const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    if (top < line) el.scrollIntoView({ block: 'start' })
  }, [index, done])

  const go = (i) => {
    moved.current = true
    setIndex(i)
  }
  const settle = (i) =>
    setResults((prev) => prev.map((x, k) => (k === i ? values[i] === questions[i].correct : x)))
  const finish = () => {
    moved.current = true
    setDone(true)
    markExercise(s.id)
  }
  const again = () => {
    setValues(questions.map(() => null))
    setResults(questions.map(() => undefined))
    setDone(false)
    go(-1)
  }

  return (
    <Screen screen={s} titleId={`${s.id}-title`}>
      <ScreenHead id={`${s.id}-title`} title={s.title} />
      <div className="icy-reveal">
        <div className="icy-reveal__panel icy-quiz" tabIndex={-1} ref={panel}>
          {index >= 0 && !done ? <StepDots index={index} total={total} results={results} /> : null}

          {/* שקף 25 — ההנחיות */}
          <div className="icy-step" data-source-slide={25} hidden={index !== -1 || done}>
            {s.intro.map((p, i) => (
              <p className={i === s.intro.length - 1 ? 'icy-line' : 'icy-p'} key={p}>
                {p}
              </p>
            ))}
            <Actions>
              <button type="button" className="btn" onClick={() => go(0)}>
                {s.start}
              </button>
            </Actions>
          </div>

          {/* שקפים 26–27 */}
          {questions.map((q, i) => {
            const checked = results[i] !== undefined
            return (
              <div className="icy-step" data-source-slide={q.slide} hidden={index !== i || done} key={i}>
                <p className="icy-step__label">{q.stage}</p>
                <h3 className="icy-quiz__q icy-quiz__q--head">{q.question}</h3>
                <OptionList
                  options={q.options}
                  value={values[i]}
                  onChange={(v) => setValues((prev) => prev.map((x, k) => (k === i ? v : x)))}
                  checked={checked}
                  correct={q.correct}
                />
                <Actions>
                  {!checked ? (
                    <button type="button" className="btn" disabled={values[i] == null} onClick={() => settle(i)}>
                      {ui.check}
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={() => (i < total - 1 ? go(i + 1) : finish())}>
                      {i < total - 1 ? ui.next : ui.finish}
                    </button>
                  )}
                </Actions>
                <div className="icy-quiz__result" aria-live="polite">
                  {checked ? (
                    <>
                      <Verdict ok={results[i]} />
                      <p className="icy-feedback">{results[i] ? q.feedback.replace(/^משוב:\s*/, '') : q.answer}</p>
                    </>
                  ) : null}
                </div>
              </div>
            )
          })}

          {done ? <Done onAgain={again} /> : null}
        </div>

        {/* התמונה הנחשפת. עד שהיא נחשפת כולה אין לה תיאור — היא התשובה */}
        <figure className={`icy-puzzle${complete ? ' is-complete' : ''}`} aria-label={ui.imageHidden} role="img">
          <img className="icy-puzzle__img" src={img.src} width={img.width} height={img.height} alt="" />
          <span className="icy-puzzle__grid" aria-hidden="true">
            {Array.from({ length: GRID * GRID }, (_, k) => (
              <span key={k} className={`icy-puzzle__tile${revealed.has(k) ? ' is-open' : ''}`} />
            ))}
          </span>
        </figure>
      </div>
    </Screen>
  )
}
