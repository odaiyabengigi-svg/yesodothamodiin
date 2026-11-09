import { useId, useState } from 'react'
import Screen, { ScreenHead } from '../components/Screen'
import { splitTerm, Term } from '../components/Text'
import { bidi } from '../components/Bidi'
import { markExercise, markSeen } from '../progress/progress'
import ScreenRenderer from './ScreenRenderer'
import { VideoScreen } from './MediaScreens'
import { Done, useStepFocus } from './QuizScreens'
import { MatchStep } from './FillScreens'
import OptionList from '../interactions/OptionList'
import { Actions, Verdict } from '../interactions/Feedback'
import { ui } from '../data/ui'
import { DIVIDE_TARGETS, LEARN_TARGETS, levelHebrew, REFLECT_CTA, SUMMARY_EMPHASIS } from '../data/research-journey'
import '../styles/research.css'

/* פרק 3 — "מאמצי המחקר ויצירת ידע" כלומדה רציפה אחת. אותם מסכים ואותו
   טקסט (chapter-3.js), בתצוגה אחרת: ארבע הרמות כמדרגות, "שאלה למחשבה"
   שנפתחת בלחיצה, שתי הגישות זו מול זו, השוואה במקום טבלה, שלוש החלוקות
   כאקורדיון / רצף / אריחים, ושני התרגולים באותו מדרג של שאלות כמו בשאר
   האתר. הסרטונים ומסך המעבר — דרך הרכיבים המשותפים. */

const tid = (id) => `${id}-title`
const CH = 3

/** גוף הפרק: מצמיד מסכים שמוצגים יחד, ומפנה כל סוג לרכיב שלו */
export default function ResearchBody({ screens }) {
  const out = []
  for (let i = 0; i < screens.length; i++) {
    const s = screens[i]
    const next = screens[i + 1]
    if (s.kind === 'video') out.push(<VideoScreen key={s.id} screen={s} className="icy-screen--videoPlain" />)
    else if (s.kind === 'learn') out.push(<LearnMilestones key={s.id} screen={s} />)
    else if (s.kind === 'components') out.push(<Components key={s.id} screen={s} />)
    else if (s.kind === 'dikw' && next?.kind === 'reasons') {
      out.push(<Dikw key={s.id} screen={s} reasons={next} />)
      i++
    } else if (s.kind === 'approach') {
      const group = []
      while (i < screens.length && screens[i].kind === 'approach') group.push(screens[i++])
      i--
      out.push(<Approaches key={s.id} screens={group} />)
    } else if (s.kind === 'table') out.push(<Comparison key={s.id} screen={s} />)
    else if (s.kind === 'quizSteps' || s.kind === 'exam') out.push(<StepQuiz key={s.id} screen={s} />)
    else if (s.kind === 'content' && s.body.some((b) => b.layout === 'tiles')) out.push(<Divide key={s.id} screen={s} />)
    else if (s.kind === 'definitions' && s.id === DIVIDE_TARGETS[0]) out.push(<QuestionTypes key={s.id} screen={s} />)
    else if (s.kind === 'definitions' && s.id === DIVIDE_TARGETS[1]) out.push(<Levels key={s.id} screen={s} />)
    else if (s.kind === 'definitions' && s.id === DIVIDE_TARGETS[2]) out.push(<Topics key={s.id} screen={s} />)
    else if (s.kind === 'summary') out.push(<Summary key={s.id} screen={s} />)
    else out.push(<ScreenRenderer key={s.id} screen={s} />)
  }
  return out
}

/* ---------- מה נלמד (שקף 50): ארבע אבני דרך ----------
   תצוגה מקדימה קצרה של הפרק — ארבעת הנושאים כצעדים ממוספרים על קו אחד,
   וכל צעד מוביל אל המקטע שלו */
function LearnMilestones({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-learn3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <ol className="icy-miles">
        {s.items.map((item, i) => (
          <li className="icy-miles__item" key={item}>
            <a className="icy-miles__link" href={`#${LEARN_TARGETS[item]}`}>
              <span className="icy-miles__num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="icy-miles__label">{item}</span>
            </a>
          </li>
        ))}
      </ol>
    </Screen>
  )
}

/* ---------- הפעולה המחקרית (שקף 51): שלושה מרכיבים שמתכנסים ----------
   שלושת המרכיבים בשלושה טורים, קווים שמתכנסים לנקודה אחת מתחתיהם —
   שילוב — ומשפט הסיום כ-callout */
function Components({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-comp3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <p className="lead icy-lead">{s.lead}</p>
      <div className="icy-merge">
        <ol className="icy-merge__parts">
          {s.items.map((item, i) => (
            <li className="icy-merge__part" key={item}>
              <span className="icy-merge__num" aria-hidden="true">
                {i + 1}
              </span>
              <p className="icy-merge__text">{item}</p>
            </li>
          ))}
        </ol>
        <svg className="icy-merge__lines" viewBox="0 0 600 72" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M100 0 C100 40 300 30 300 72" />
          <path d="M300 0 V72" />
          <path d="M500 0 C500 40 300 30 300 72" />
        </svg>
        <span className="icy-merge__node" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="icy-lineIcon" focusable="false">
            <path d="M12 3v18M12 21l-4-4M12 21l4-4" />
          </svg>
        </span>
      </div>
      <p className="icy-callout">{s.closing}</p>
    </Screen>
  )
}

/* ---------- נתונים → מידע → ידע → חוכמה (שקף 52) ו"שאלה למחשבה" (53) ----------
   ארבע רמות כמדרגות: שורה לכל רמה, וכל שורה נכנסת פנימה וכהה מעט יותר
   מקודמתה — מהבסיסית (נתונים) לגבוהה (חוכמה). בכל מדרגה: המספר והקוד
   הלועזי על המדרגה, השם העברי והתוכן לצדה. בין הרמה השלישית לרביעית —
   אותו קו שחוצה את הפירמידה בשקף, ושתי התוויות משני צידיו (Explicit
   מימין, Tacit משמאל). השאלה למחשבה נשארת שאלה: הסיבות (שקף 53)
   נחשפות רק בלחיצה. */
const DIVIDE_AFTER = 2

function Dikw({ screen: s, reasons }) {
  const [open, setOpen] = useState(false)
  const reveal = () => {
    setOpen(true)
    markSeen(CH, reasons.id)
  }
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-dikw3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <p className="lead icy-lead">{s.lead}</p>

      <ol className="icy-stairs">
        {s.levels.flatMap((lvl, i) => {
          const row = (
            <li className="icy-stair" style={{ '--i': i }} key={lvl.name}>
              {/* המדרגה נושאת את המספר ואת כיתוב הפירמידה שבשקף (Data … Wisdom —
                  הפירמידה בשקף מסודרת מלמעלה למטה, ולכן הפוך); השם העברי בכותרת,
                  והשם המלא כפי שהוא בשקף — לקוראי מסך */}
              <span className="icy-stair__riser" aria-hidden="true">
                <span className="icy-stair__num">{i + 1}</span>
                <span className="icy-stair__code">{s.pyramid[s.pyramid.length - 1 - i]}</span>
              </span>
              <div className="icy-stair__body">
                <h3 className="icy-stair__name">
                  <span aria-hidden="true">{levelHebrew(lvl.name)}</span>
                  <span className="sr-only">{bidi(lvl.name)}</span>
                </h3>
                <p className="icy-stair__text">{lvl.text}</p>
              </div>
            </li>
          )
          if (i !== DIVIDE_AFTER) return [row]
          return [
            row,
            <li className="icy-stairs__divide" role="presentation" aria-hidden="true" key="divide">
              <span className="icy-stairs__tag is-explicit">{s.explicit}</span>
              <span className="icy-stairs__line" />
              <span className="icy-stairs__tag is-tacit">{s.tacit}</span>
            </li>,
          ]
        })}
      </ol>

      <div className="icy-reflect">
        <p className="icy-reflect__q">
          <span className="icy-reflect__label">{s.question.label}</span> {s.question.text}
        </p>
        {!open ? (
          <button type="button" className="btn icy-reflect__btn" onClick={reveal}>
            {REFLECT_CTA}
          </button>
        ) : (
          <section
            id={reasons.id}
            className="icy-reflect__answer"
            data-screen={reasons.id}
            data-source-slide={reasons.slide}
            aria-label={reasons.a11yLabel}
          >
            <p className="icy-reflect__lead">{reasons.lead}</p>
            <ol className="icy-reflect__list">
              {reasons.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </Screen>
  )
}

/* ---------- תהליך העבודה המחקרי (שקפים 54–55): שתי הגישות זו מול זו ----------
   כותרת אחת ומשפט הפתיחה (זהה בשני השקפים) פעם אחת; מתחתיהם שני
   פאנלים — תרחיש ומידע — באותו מבנה: שם, הגדרה, דוגמה מהיומיום ודוגמה
   מודיעינית. ברוחב מלא זה לצד זה; במסך צר — לשוניות. לכל פאנל
   data-screen של השקף שלו (במסך צר המעבר ללשונית מסמן את השקף כנצפה). */
function Approaches({ screens }) {
  const [first] = screens
  const [sel, setSel] = useState(0)
  const pick = (i) => {
    setSel(i)
    markSeen(CH, screens[i].id)
  }
  return (
    <section
      id={first.id}
      className="icy-screen icy-screen--approach icy-appr3"
      data-screen={first.id}
      data-source-slide={first.slide}
      aria-labelledby={tid(first.id)}
    >
      <ScreenHead id={tid(first.id)} title={first.title} />
      <p className="lead icy-lead">{first.lead}</p>
      {/* במסך צר שני הפאנלים אינם נכנסים זה לצד זה — לשוניות, ורק הגישה
          שנבחרה מוצגת; ברוחב מלא הלשוניות נעלמות ושני הפאנלים גלויים */}
      <div className="icy-split__tabs" aria-hidden="true">
        {screens.map((s, i) => (
          <button
            type="button"
            key={s.id}
            className={`icy-split__tab is-${i ? 'data' : 'scenario'}${sel === i ? ' is-on' : ''}`}
            aria-pressed={sel === i}
            tabIndex={-1}
            onClick={() => pick(i)}
          >
            {bidi(s.name)}
          </button>
        ))}
      </div>
      <div className="icy-split">
        {screens.map((s, i) => (
          <article
            key={s.id}
            id={i ? s.id : undefined}
            className={`icy-split__side is-${i ? 'data' : 'scenario'}${sel === i ? ' is-sel' : ''}`}
            {...(i ? { 'data-screen': s.id, 'data-source-slide': s.slide } : {})}
            aria-labelledby={`${s.id}-name`}
          >
            <h3 className="icy-split__name" id={`${s.id}-name`}>
              {bidi(s.name)}
            </h3>
            <p className="icy-split__def">{s.definition}</p>
            <div className="icy-split__examples">
              {s.examples.map((ex) => (
                <div className="icy-split__ex" key={ex.label}>
                  <p className="icy-split__exLabel">{ex.label}</p>
                  <p className="icy-split__exText">{bidi(ex.text)}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

/* ---------- ההבדלים בין שתי גישות המחקר (שקף 56) ----------
   השוואה במקום טבלה: שלוש שורות, תווית מודגשת בתחילת כל שורה, קו
   מפריד דק ביניהן. העמודה הימנית — גישה מבוססת מידע, השמאלית — גישה
   מבוססת תרחיש (סדר התצוגה; הטקסט כבמקור). */
function Comparison({ screen: s }) {
  const order = [1, 0]
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-cmp3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <div className="icy-compare" role="table" aria-labelledby={tid(s.id)}>
        <div className="icy-compare__row icy-compare__row--head" role="row">
          <span className="icy-compare__label" role="columnheader" aria-hidden="true" />
          {order.map((k) => (
            <span className="icy-compare__col" role="columnheader" key={s.columns[k]}>
              {s.columns[k]}
            </span>
          ))}
        </div>
        {s.rows.map(([head, ...cells]) => (
          <div className="icy-compare__row" role="row" key={head}>
            <span className="icy-compare__label" role="rowheader">
              {head}
            </span>
            {order.map((k) => (
              <span className="icy-compare__cell" role="cell" key={s.columns[k]}>
                <span className="icy-compare__cellHead" aria-hidden="true">
                  {s.columns[k]}
                </span>
                {cells[k]}
              </span>
            ))}
          </div>
        ))}
      </div>
    </Screen>
  )
}

/* ---------- תרגול מדורג (57–58, 66–75) — אותו מדרג כמו בשאר האתר ----------
   "שאלה X מתוך N" ושורת מספרים 1–N שמאפשרת לקפוץ בין השאלות; כרטיס שאלה
   אחד; "בדיקה" ומשוב רק אחריה; "לשאלה הקודמת" / "לשאלה הבאה". בתרגול
   המסכם הכיתוב שבמקור ("שאלה 1/10") נשאר מעל השאלה. השאלה האחרונה של
   התרגול המסכם היא שיבוץ (MatchStep), עם הכפתורים שלה. */
function StepQuiz({ screen: s }) {
  const total = s.steps.length
  const uid = useId()
  const [index, setIndex] = useState(0)
  const [values, setValues] = useState(() => s.steps.map(() => null))
  const [results, setResults] = useState(() => s.steps.map(() => undefined))
  const [done, setDone] = useState(false)
  const [round, setRound] = useState(0)
  const refs = useStepFocus(done ? -1 : index)

  const st = s.steps[index]
  const checked = results[index] !== undefined
  const last = index === total - 1
  const missing = results.map((r, i) => (r === undefined ? i + 1 : null)).filter(Boolean)

  const setValue = (v) => setValues((prev) => prev.map((x, k) => (k === index ? v : x)))
  const settle = (i, ok) => setResults((prev) => prev.map((x, k) => (k === i ? ok : x)))
  const finish = () => {
    setDone(true)
    markExercise(s.id)
  }
  /* סיום רק כשכל השאלות נבדקו; אחרת — קפיצה לראשונה שטרם נבדקה */
  const finishOrJump = () => {
    const open = missing.filter((n) => n !== index + 1)
    if (open.length) setIndex(open[0] - 1)
    else finish()
  }
  const again = () => {
    setValues(s.steps.map(() => null))
    setResults(s.steps.map(() => undefined))
    setIndex(0)
    setDone(false)
    setRound((r) => r + 1)
  }

  const stateOf = (i) => (results[i] === true ? 'is-ok' : results[i] === false ? 'is-off' : values[i] != null ? 'is-done' : '')
  const stateText = (i) => {
    const x = stateOf(i)
    return x === 'is-ok' ? ui.correct : x === 'is-off' ? ui.incorrect : x === 'is-done' ? ui.answered : ui.unanswered
  }

  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-quiz3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <div className="icy-quiz icy-stepper">
        {done ? (
          <Done onAgain={again} />
        ) : (
          <>
            <div className="icy-stepper__top">
              <p className="icy-stepper__count">{ui.progressOf(index + 1, total)}</p>
              <ol className="icy-stepper__jump" aria-label={ui.questionsNav}>
                {s.steps.map((_, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className={['icy-stepper__num', stateOf(i), i === index && 'is-current'].filter(Boolean).join(' ')}
                      aria-current={i === index ? 'step' : undefined}
                      aria-label={`${ui.progressOf(i + 1, total)} — ${stateText(i)}`}
                      onClick={() => setIndex(i)}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="icy-stepper__card icy-step" key={`${round}-${index}`} data-source-slide={st.slide}>
              {st.label ? <p className="icy-step__label">{st.label}</p> : null}
              <h3
                className="icy-stepper__q"
                id={`${uid}-q`}
                tabIndex={-1}
                ref={(el) => {
                  refs.current[index] = el
                }}
              >
                {bidi(st.question)}
              </h3>
              {st.note ? <p className="icy-quiz__note">{st.note}</p> : null}
              {st.type === 'match' ? (
                <MatchStep step={st} onSettle={(ok) => settle(index, ok)} settled={checked} onNext={finishOrJump} last={last} />
              ) : (
                <>
                  <OptionList
                    options={st.options}
                    value={values[index]}
                    onChange={setValue}
                    checked={checked}
                    correct={st.correct}
                    legend={st.optionsLabel}
                    glyphs
                  />
                  {!checked ? (
                    <Actions>
                      <button type="button" className="btn" disabled={values[index] == null} onClick={() => settle(index, values[index] === st.correct)}>
                        {ui.check}
                      </button>
                    </Actions>
                  ) : null}
                  <div className="icy-quiz__result" aria-live="polite">
                    {checked ? <Verdict ok={results[index]} /> : null}
                  </div>
                </>
              )}
            </div>

            <div className="icy-stepper__nav">
              <button type="button" className="btn btn--ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                {ui.prev}
              </button>
              {st.type === 'match' ? null : !last ? (
                <button type="button" className="btn" onClick={() => setIndex(index + 1)}>
                  {ui.next}
                </button>
              ) : (
                <button type="button" className="btn" disabled={!checked} onClick={finishOrJump}>
                  {ui.finish}
                </button>
              )}
            </div>
            {last && checked && missing.length ? <p className="icy-stepper__hint">{ui.answerAll(missing)}</p> : null}
          </>
        )}
      </div>
    </Screen>
  )
}

/* ---------- כיצד מחלקים את שאלות המחקר? (שקף 62) ----------
   שלוש דרכי החלוקה כשלוש לשוניות־עוגן: לחיצה גוללת אל החלוקה המתאימה */
function Divide({ screen: s }) {
  const list = s.body.find((b) => b.layout === 'tiles')
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-divide3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <div className="icy-prose">
        {s.body.map((b, i) =>
          b.t === 'lead' ? (
            <p className="lead icy-lead" key={i}>
              {bidi(b.text)}
            </p>
          ) : b.t === 'p' ? (
            <p className="icy-p" key={i}>
              {bidi(b.text)}
            </p>
          ) : null,
        )}
      </div>
      <ol className="icy-anchors">
        {list.items.map((item, i) => (
          <li key={item}>
            <a className="icy-anchors__link" href={`#${DIVIDE_TARGETS[i]}`}>
              <span className="icy-anchors__num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="icy-anchors__label">{item}</span>
              <svg viewBox="0 0 24 24" className="icy-lineIcon icy-anchors__arrow" aria-hidden="true" focusable="false">
                <path d="M12 5v14M12 19l-5-5M12 19l5-5" />
              </svg>
            </a>
          </li>
        ))}
      </ol>
    </Screen>
  )
}

/* ---------- חלוקה בהתאם לסוג השאלה (שקף 63): אקורדיון ----------
   שלושה סוגים — ידע, חידה, תעלומה. בכל אחד: המונח כראש, ההגדרה
   והדוגמאות שבאותו משפט כגוף. הראשון פתוח כברירת מחדל. */
function QuestionTypes({ screen: s }) {
  const uid = useId()
  const [open, setOpen] = useState(0)
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-types3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <div className="icy-acc">
        {s.items.map((item, i) => {
          const [term, rest] = splitTerm(item, s.term)
          const on = open === i
          return (
            <section className={`icy-acc__item${on ? ' is-open' : ''}`} key={item}>
              <h3 className="icy-acc__head">
                <button
                  type="button"
                  className="icy-acc__btn"
                  aria-expanded={on}
                  aria-controls={`${uid}-p${i}`}
                  onClick={() => setOpen(on ? -1 : i)}
                >
                  <span className="icy-acc__num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="icy-acc__term">{bidi(term)}</span>
                  <svg className="icy-lineIcon icy-acc__chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </h3>
              <div className="icy-acc__panel" id={`${uid}-p${i}`} hidden={!on}>
                <p className="icy-acc__text">{bidi(rest)}</p>
              </div>
            </section>
          )
        })}
      </div>
    </Screen>
  )
}

/* ---------- חלוקה בהתאם לרמות העשייה (שקף 64): רצף אנכי ----------
   אסטרטגי ← אופרטיבי ← טקטי, זה מתחת לזה, עם חץ ביניהם */
function Levels({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-levels3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <ol className="icy-ladder">
        {s.items.map((item, i) => {
          const [term, rest] = splitTerm(item, s.term)
          return (
            <li className="icy-ladder__step" key={item}>
              <span className="icy-ladder__marker" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="icy-ladder__name">{bidi(term)}</h3>
              <p className="icy-ladder__text">{bidi(rest)}</p>
            </li>
          )
        })}
      </ol>
    </Screen>
  )
}

/* ---------- חלוקה לפי סוג הנושא (שקף 65): חמישה אריחים ----------
   שמות התחומים כאריחים קומפקטיים; התוכן של התחום שנבחר מוצג מתחתיהם */
function Topics({ screen: s }) {
  const uid = useId()
  const [sel, setSel] = useState(0)
  const parts = s.items.map((item) => splitTerm(item, s.term))
  const onKey = (e) => {
    const map = { ArrowLeft: sel + 1, ArrowRight: sel - 1, Home: 0, End: parts.length - 1 }
    if (!(e.key in map)) return
    e.preventDefault()
    const n = (map[e.key] + parts.length) % parts.length
    setSel(n)
    document.getElementById(`${uid}-t${n}`)?.focus()
  }
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-topics3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <div className="icy-tiles" role="tablist" aria-labelledby={tid(s.id)} onKeyDown={onKey}>
        {parts.map(([term], i) => (
          <button
            key={term}
            type="button"
            role="tab"
            id={`${uid}-t${i}`}
            className={`icy-tile${sel === i ? ' is-on' : ''}`}
            aria-selected={sel === i}
            aria-controls={`${uid}-panel`}
            tabIndex={sel === i ? 0 : -1}
            onClick={() => setSel(i)}
          >
            <span className="icy-tile__num" aria-hidden="true">
              {i + 1}
            </span>
            <span className="icy-tile__name">{bidi(term.replace(/:$/, ''))}</span>
          </button>
        ))}
      </div>
      <div className="icy-tilePanel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-t${sel}`} key={sel}>
        <p className="icy-tilePanel__text">
          <Term text={s.items[sel]} sep={s.term} className="icy-tilePanel__term" />
        </p>
      </div>
    </Screen>
  )
}

/* ---------- לסיכום (שקף 76): שלושה בלוקים ----------
   מספר קטן וקו מפריד לכל פסקה; המשפט האחרון מודגש בטיפוגרפיה בלבד */
function Summary({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-sum3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <ol className="icy-wrap">
        {s.paragraphs.map((p, i) => {
          const at = p.indexOf(SUMMARY_EMPHASIS)
          const emphasized = i === s.paragraphs.length - 1 && at >= 0
          return (
            <li className="icy-wrap__block" key={p}>
              <span className="icy-wrap__num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <p className="icy-wrap__p">
                {emphasized ? (
                  <>
                    {p.slice(0, at)}
                    <strong className="icy-wrap__em">{p.slice(at)}</strong>
                  </>
                ) : (
                  p
                )}
              </p>
            </li>
          )
        })}
      </ol>
    </Screen>
  )
}
