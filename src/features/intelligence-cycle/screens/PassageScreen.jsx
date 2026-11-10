import { useEffect, useRef, useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import Screen, { ScreenHead } from '../components/Screen'
import OptionList from '../interactions/OptionList'
import { Actions, StepDots, Verdict } from '../interactions/Feedback'
import { Done } from './QuizScreens'
import { markExercise } from '../progress/progress'
import { ui } from '../data/ui'
import { PASSAGE_AUDIO } from '../data/passage-audio'
import AudioPlayer from '../components/AudioPlayer'

/* קטע קולי לשאלה שעדיין אין לה קובץ — placeholder ברור בלבד */
function AudioClip() {
  return (
    <div className="icy-audio" role="img" aria-label={`${ui.audioName} — ${ui.audioPending}`} data-missing-media="audio">
      <span className="icy-audio__play" aria-hidden="true">
        <Icon name="play" size={14} />
      </span>
      <span className="icy-audio__name">{ui.audioName}</span>
      <span className="icy-audio__bar" aria-hidden="true" />
      <span className="icy-audio__pending">{ui.audioPending}</span>
    </div>
  )
}

/**
 * תרגול מעגל המודיעין עם פרק במדבר (שקפים 18–24).
 *
 * בצד אחד הקטע המלא מספר במדבר, ובצד השני התרגול: ההנחיות (שקף 18), ואז
 * שש שאלות (שקפים 19–24). בכל שאלה הפסוקים שהיא עוסקת בהם מודגשים בקטע,
 * ומעליה הקטע הקולי (data/passage-audio.js — נגן אחד, רק בשאלה הפעילה). אחרי הבדיקה מוצג המשוב שבמקור. בסוף התרגול נחשף
 * "תשובה:" — מפתח התשובות שבשקף 18.
 */
export default function PassageScreen({ screen: s }) {
  const total = s.steps.length
  const [index, setIndex] = useState(-1) // ‎-1 = ההנחיות
  const [values, setValues] = useState(() => s.steps.map(() => null))
  const [results, setResults] = useState(() => s.steps.map(() => undefined))
  const [done, setDone] = useState(false)
  const panel = useRef(null)
  const passage = useRef(null)
  const moved = useRef(false)

  const current = index >= 0 && !done ? s.steps[index] : null
  const lit = new Set(current ? current.verses : [])

  /* הפסוק המודגש הראשון נגלל אל תוך תיבת הקטע — בתוכה בלבד, בלי להזיז
     את העמוד */
  useEffect(() => {
    const box = passage.current
    if (!box || !current) return
    const first = box.querySelector('.icy-verse.is-on')
    if (first && box.scrollHeight > box.clientHeight) {
      box.scrollTo({ top: first.offsetTop - box.offsetTop - 12, behavior: 'smooth' })
    }
  }, [index, current])

  /* במעבר שלב המיקוד עובר לראש הפאנל */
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
  const settle = (i) => setResults((prev) => prev.map((x, k) => (k === i ? values[i] === s.steps[i].correct : x)))
  const finish = () => {
    moved.current = true
    setDone(true)
    markExercise(s.id)
  }
  const again = () => {
    setValues(s.steps.map(() => null))
    setResults(s.steps.map(() => undefined))
    setDone(false)
    go(-1)
  }

  return (
    <Screen screen={s} titleId={`${s.id}-title`}>
      <ScreenHead id={`${s.id}-title`} title={s.title} />
      <div className="icy-passage">
        <div className="icy-passage__panel icy-quiz" tabIndex={-1} ref={panel}>
          {index >= 0 && !done ? <StepDots index={index} total={total} results={results} /> : null}

          {/* שקף 18 — ההנחיות */}
          <div className="icy-step" data-source-slide={18} hidden={index !== -1 || done}>
            {s.intro.map((p) => (
              <p className="icy-p" key={p}>
                {p}
              </p>
            ))}
            <Actions>
              <button type="button" className="btn" onClick={() => go(0)}>
                {ui.continue}
              </button>
            </Actions>
          </div>

          {/* שקפים 19–24 */}
          {s.steps.map((st, i) => {
            const checked = results[i] !== undefined
            return (
              <div className="icy-step" data-source-slide={st.slide} hidden={index !== i || done} key={st.slide}>
                <h3 className="icy-step__title">{st.title}</h3>
                {!PASSAGE_AUDIO[st.slide] ? <AudioClip /> : index === i ? <AudioPlayer src={PASSAGE_AUDIO[st.slide]} key={st.slide} /> : null}
                {st.summary.map((p) => (
                  <p className="icy-p icy-passage__summary" key={p}>
                    {p}
                  </p>
                ))}
                <p className="icy-quiz__q">{st.question}</p>
                <OptionList
                  options={st.options}
                  value={values[i]}
                  onChange={(v) => setValues((prev) => prev.map((x, k) => (k === i ? v : x)))}
                  checked={checked}
                  correct={st.correct}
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
                      {st.feedback.map((p) => (
                        <p className="icy-feedback" key={p}>
                          {p}
                        </p>
                      ))}
                    </>
                  ) : null}
                </div>
              </div>
            )
          })}

          {done ? (
            <Done onAgain={again}>
              <div className="icy-key">
                <p className="icy-key__title">{s.answerKey.label}</p>
                <ul className="icy-key__lines">
                  {s.answerKey.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
            </Done>
          ) : null}
        </div>

        {/* הקטע המלא — שקף 18 */}
        <figure className="icy-passage__text" data-source-slide={18}>
          <div className="icy-passage__scroll" ref={passage} tabIndex={0} aria-label={s.intro[0]}>
            <p className="icy-verses" lang="he">
              {s.verses.map((v) => (
                <span className={`icy-verse${lit.has(v.n) ? ' is-on' : ''}`} key={v.n}>
                  <span className="icy-verse__n">{v.n}</span> {v.text}{' '}
                </span>
              ))}
            </p>
          </div>
        </figure>
      </div>
    </Screen>
  )
}
