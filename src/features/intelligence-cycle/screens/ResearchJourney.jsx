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
import { DIVIDE_TARGETS, REFLECT_CTA, SUMMARY_EMPHASIS } from '../data/research-journey'
import DikwStage from './DikwStage'
import questionLayers from '../assets/research-question-layers.webp'
import topicPolitical from '../assets/topic-political.webp'
import topicMilitary from '../assets/topic-military.webp'
import topicTech from '../assets/topic-tech.webp'
import topicWarning from '../assets/topic-warning.webp'
import topicTargets from '../assets/topic-targets.webp'
import '../styles/research.css'

/* פרק 3 — "מאמצי המחקר ויצירת ידע" כלומדה רציפה אחת. אותם מסכים ואותו
   טקסט (chapter-3.js), בתצוגה אחרת: ארבע הרמות כזירה תלת־ממדית, "שאלה למחשבה"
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
    else if (s.kind === 'content' && s.body.some((b) => b.layout === 'chips')) out.push(<WhatResearch key={s.id} screen={s} />)
    else if (s.kind === 'definitions' && s.id === DIVIDE_TARGETS[0]) out.push(<QuestionTypes key={s.id} screen={s} />)
    else if (s.kind === 'definitions' && s.id === DIVIDE_TARGETS[1]) out.push(<Levels key={s.id} screen={s} />)
    else if (s.kind === 'definitions' && s.id === DIVIDE_TARGETS[2]) out.push(<Topics key={s.id} screen={s} />)
    else if (s.kind === 'summary') out.push(<Summary key={s.id} screen={s} />)
    else out.push(<ScreenRenderer key={s.id} screen={s} />)
  }
  return out
}

/* ---------- הפעולה המחקרית (שקף 51): שלושה מרכיבים מחוברים ----------
   שלושה כרטיסים בהירים בשורה, מימין לשמאל, וחיבור זהוב דק ביניהם. בלי
   מספור: כל מרכיב מזוהה בסמל שלו (מסמך — מידע, ספר — ניסיון וידע, ראש
   חושב — שיקול דעת), במיקום ובטקסט. משפט הסיום — פס רוחבי מתחתיהם */
const TRIO_ICONS = [
  /* מידע — מסמך ושכבה מאחוריו */
  <>
    <path d="M8.5 6V4.5A1.5 1.5 0 0 1 10 3h6l4 4v10.5a1.5 1.5 0 0 1-1.5 1.5h-2" />
    <path d="M16 3v4h4" />
    <path d="M4.5 7.5A1.5 1.5 0 0 1 6 6h6.5l4 4v10.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5z" />
    <path d="M12.5 6v4h4M7.5 13.5h6M7.5 16.5h6M7.5 19.5h4" />
  </>,
  /* ניסיון וידע — ספר פתוח */
  <>
    <path d="M2.5 5.5h6a3.5 3.5 0 0 1 3.5 3.5v11a2.6 2.6 0 0 0-2.6-2.6H2.5z" />
    <path d="M21.5 5.5h-6A3.5 3.5 0 0 0 12 9v11a2.6 2.6 0 0 1 2.6-2.6h6.9z" />
    <path d="M5 9h4M5 12h4M15 9h4M15 12h4" />
  </>,
  /* שיקול דעת — ראש וגלגל שיניים */
  <>
    <path d="M15.5 21.5v-3.2a7 7 0 0 0 3.6-6.2A7.6 7.6 0 0 0 11.4 4.5a7.4 7.4 0 0 0-7.3 6.6l-1.6 3a.6.6 0 0 0 .5.9h1.4v2.6a1.8 1.8 0 0 0 1.8 1.8h2.3v2.1" />
    <circle cx="12" cy="11" r="1.7" />
    <path d="M12 7.6v1.2M12 13.2v1.2M8.6 11h1.2M14.2 11h1.2M9.6 8.6l.85.85M13.55 12.55l.85.85M9.6 13.4l.85-.85M13.55 9.45l.85-.85" />
  </>,
]

function Components({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-comp3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <p className="lead icy-lead">{s.lead}</p>
      <ul className="icy-trio">
        {s.items.map((item, i) => (
          <li className="icy-trio__item" key={item}>
            <span className="icy-trio__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="icy-trio__glyph" focusable="false">
                {TRIO_ICONS[i]}
              </svg>
            </span>
            <p className="icy-trio__text">{item}</p>
            {i < s.items.length - 1 ? (
              <span className="icy-trio__link" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M11 6 5 12l6 6M18 6l-6 6 6 6" />
                </svg>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="icy-trio__sum">
        <span className="icy-trio__sumIcon" aria-hidden="true">
          <svg viewBox="0 0 24 24" focusable="false">
            <path d="M3 6.5h11M18 6.5h3M3 12h4M11 12h10M3 17.5h9M16 17.5h5" />
            <circle cx="16" cy="6.5" r="2" />
            <circle cx="9" cy="12" r="2" />
            <circle cx="14" cy="17.5" r="2" />
          </svg>
        </span>
        <span className="icy-trio__sumText">{s.closing}</span>
      </p>
    </Screen>
  )
}

/* ---------- נתונים → מידע → ידע → חוכמה (שקף 52) ו"שאלה למחשבה" (53) ----------
   ארבע הרמות כזירה אחת (DikwStage): ארבע במות מנתונים מפוזרים ועד תבונה,
   הרמה הפעילה מוארת והטקסט שלה — כפי שהוא בשקף — לצדה. כיתובי הפירמידה
   (Data … Wisdom) על הבמות, ו-Explicit / Tacit Knowledge מתחתיהן. השאלה
   למחשבה נשארת שאלה: הסיבות (שקף 53) נחשפות רק בלחיצה. */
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

      <DikwStage screen={s} labelledBy={tid(s.id)} />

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

/* ---------- תהליך העבודה המחקרי (שקפים 54–55): שתי גישות, אחת בכל רגע ----------
   שתי לשוניות גדולות זו לצד זו (תרחיש, מידע) ומתחתן כרטיס אחד רחב של
   הגישה שנבחרה: מימין שם הגישה, קו זהב וההגדרה; משמאל ויזואל קווי של
   הגישה; מתחת — שתי הדוגמאות זו לצד זו. הטקסט כבמקור. בחירת גישה מסמנת
   גם את השקף שלה כנצפה (שקף 55 נושא data-screen משלו). */
const APPROACH_ICONS = [
  /* תרחיש — מסלול שמסתעף לשני ענפים */
  <>
    <circle cx="5" cy="12" r="2.2" />
    <circle cx="19" cy="6.5" r="2.2" />
    <circle cx="19" cy="17.5" r="2.2" />
    <path d="M7.2 12h3.3c1.6 0 2.4-.6 3.2-1.8l1.4-2.1c.6-.9 1.2-1.3 2.3-1.3" />
    <path d="M7.2 12h3.3c1.6 0 2.4.6 3.2 1.8l1.4 2.1c.6.9 1.2 1.3 2.3 1.3" />
  </>,
  /* מידע — מאגר נתונים ושכבות */
  <>
    <ellipse cx="12" cy="6" rx="7" ry="2.6" />
    <path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" />
    <path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" />
  </>,
]

/* ויזואל הכרטיס — קווים בלבד, נייבי/טורקיז/זהב על רקע בהיר */
function ApproachVisual({ kind }) {
  return (
    <svg className="icy-appr__visual" viewBox="0 0 320 260" aria-hidden="true" focusable="false">
      <g className="icy-appr__grid">
        {[52, 104, 156, 208].map((v) => (
          <path key={'h' + v} d={`M0 ${v}H320`} />
        ))}
        {[64, 128, 192, 256].map((v) => (
          <path key={'v' + v} d={`M${v} 0V260`} />
        ))}
      </g>
      {kind === 'scenario' ? (
        <>
          <g className="icy-appr__contours">
            <path d="M0 200c50-50 100-60 150-30s100 10 170-40" />
            <path d="M0 160c60-40 110-40 160-10s90 0 160-40" />
            <path d="M40 260c50-40 100-40 150-20s80 0 130-30" />
          </g>
          <g className="icy-appr__route">
            <path d="M48 196c30-40 64-44 96-20s62 14 96-30c16-20 30-26 48-30" />
          </g>
          <g className="icy-appr__nodes">
            <circle cx="48" cy="196" r="4" />
            <circle cx="144" cy="176" r="4" />
            <circle cx="240" cy="146" r="4" />
          </g>
          <g className="icy-appr__pins">
            <path d="M104 118c0-8 6-14 14-14s14 6 14 14c0 10-14 24-14 24s-14-14-14-24Z" />
            <circle cx="118" cy="118" r="4" />
            <path d="M210 74c0-8 6-14 14-14s14 6 14 14c0 10-14 24-14 24s-14-14-14-24Z" />
            <circle cx="224" cy="74" r="4" />
          </g>
          <g className="icy-appr__cross">
            <circle cx="288" cy="116" r="16" />
            <circle cx="288" cy="116" r="5" />
            <path d="M288 92v8M288 132v8M264 116h8M304 116h8" />
          </g>
        </>
      ) : (
        <>
          <g className="icy-appr__layers">
            <path d="M60 150 160 100l100 50-100 50Z" />
            <path d="M60 180 160 130l100 50-100 50Z" />
            <path d="M60 120 160 70l100 50-100 50Z" />
          </g>
          <g className="icy-appr__bars">
            <path d="M236 232v-40M254 232v-62M272 232v-28M290 232v-52" />
            <path d="M226 232h74" />
          </g>
          <g className="icy-appr__route">
            <path d="M40 92c20-20 36-28 56-22s30 20 50 8 28-30 50-34" />
          </g>
          <g className="icy-appr__nodes">
            <circle cx="40" cy="92" r="4" />
            <circle cx="96" cy="70" r="4" />
            <circle cx="146" cy="78" r="4" />
            <circle cx="196" cy="44" r="4" />
          </g>
          <g className="icy-appr__db">
            <ellipse cx="78" cy="208" rx="26" ry="9" />
            <path d="M52 208v26c0 5 11.6 9 26 9s26-4 26-9v-26" />
            <path d="M52 221c0 5 11.6 9 26 9s26-4 26-9" />
          </g>
        </>
      )}
    </svg>
  )
}

const EX_ICONS = [
  /* מהיומיום — עלה/נבט */
  <path d="M6 18c0-6 4-10 12-10 0 8-4 12-12 10ZM6 18c2-3 5-5 8-6" />,
  /* מודיעינית — עין */
  <>
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
    <circle cx="12" cy="12" r="2.6" />
  </>,
]

function Approaches({ screens }) {
  const [first] = screens
  const uid = useId()
  const [sel, setSel] = useState(0)
  const pick = (i) => {
    setSel(i)
    markSeen(CH, screens[i].id)
  }
  const onKey = (e) => {
    const map = { ArrowLeft: sel + 1, ArrowRight: sel - 1, Home: 0, End: screens.length - 1 }
    if (!(e.key in map)) return
    e.preventDefault()
    const n = (map[e.key] + screens.length) % screens.length
    pick(n)
    document.getElementById(`${uid}-tab${n}`)?.focus()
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
      <div className="icy-appr__tabs" role="tablist" aria-labelledby={tid(first.id)} onKeyDown={onKey}>
        {screens.map((s, i) => (
          <button
            type="button"
            key={s.id}
            role="tab"
            id={`${uid}-tab${i}`}
            className={`icy-appr__tab is-${i ? 'data' : 'scenario'}${sel === i ? ' is-on' : ''}`}
            aria-selected={sel === i}
            aria-controls={`${uid}-panel${i}`}
            tabIndex={sel === i ? 0 : -1}
            onClick={() => pick(i)}
          >
            <span className="icy-appr__tabIcon" aria-hidden="true">
              <svg className="icy-lineIcon" viewBox="0 0 24 24" focusable="false">
                {APPROACH_ICONS[i]}
              </svg>
            </span>
            <span className="icy-appr__tabName">{bidi(s.name)}</span>
          </button>
        ))}
      </div>
      {screens.map((s, i) => (
        <article
          key={s.id}
          id={i ? s.id : undefined}
          role="tabpanel"
          className={`icy-appr__card is-${i ? 'data' : 'scenario'}`}
          {...(i ? { 'data-screen': s.id, 'data-source-slide': s.slide } : {})}
          aria-labelledby={`${uid}-tab${i}`}
          hidden={sel !== i}
        >
          <div className="icy-appr__main">
            <h3 className="icy-appr__name" id={`${s.id}-name`}>
              {bidi(s.name)}
            </h3>
            <span className="icy-appr__rule" aria-hidden="true" />
            <p className="icy-appr__def">{s.definition}</p>
          </div>
          <ApproachVisual kind={i ? 'data' : 'scenario'} />
          <div className="icy-appr__examples">
            {s.examples.map((ex, k) => (
              <div className="icy-appr__ex" key={ex.label}>
                <p className="icy-appr__exLabel">
                  <span className="icy-appr__exIcon" aria-hidden="true">
                    <svg className="icy-lineIcon" viewBox="0 0 24 24" focusable="false">
                      {EX_ICONS[k] ?? EX_ICONS[0]}
                    </svg>
                  </span>
                  {ex.label}
                </p>
                <p className="icy-appr__exText">{bidi(ex.text)}</p>
              </div>
            ))}
          </div>
        </article>
      ))}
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

/* ---------- מה בעצם חוקרים? (שקף 60) ----------
   התוכן מימין, בסדר השקף: כותרת, פתיח, "ניתן לסווג…", שלושת הסיווגים
   כשלושה פקדים עדינים (מסגרת זהב, סמל קו), ומשפט המעבר כ-callout מינימלי.
   משמאל ויזואל אחד: שכבות זכוכית — סימן שאלה, מסמכים ונתונים, מפת קשרים,
   ותמונת מצב מאוחדת על הבמה (מתוך המוקאפ, בלי טקסט). במסך צר הוויזואל
   נכנס בין הטקסט לפקדים. אותו טקסט, אותו סדר. */
const WHAT_ICONS = {
  0: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-2.3 6.6a2.4 2.4 0 0 1 4.7.6c0 1.6-2.4 2-2.4 3.6M12 17h.01',
  1: 'm12 4 8 4.5-8 4.5-8-4.5L12 4Zm-8 8.5 8 4.5 8-4.5M4 16.5 12 21l8-4.5',
  2: 'M12 3v3m0 12v3M3 12h3m12 0h3M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
}

function WhatResearch({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-what3">
      <div className="icy-what">
        <div className="icy-what__head">
          <ScreenHead id={tid(s.id)} title={s.title} />
        </div>
        {s.body.map((b, i) =>
          b.t === 'lead' ? (
            <p className="lead icy-lead icy-what__lead" key={i}>
              {bidi(b.text)}
            </p>
          ) : b.t === 'p' ? (
            <p className="icy-p icy-what__p" key={i}>
              {bidi(b.text)}
            </p>
          ) : b.t === 'line' ? (
            <p className="icy-line icy-what__line" key={i}>
              {bidi(b.text)}
            </p>
          ) : b.layout === 'chips' ? (
            <ul className="icy-what__list" key={i}>
              {b.items.map((item, k) => (
                <li className="icy-what__item" key={item}>
                  <svg className="icy-what__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d={WHAT_ICONS[k]} />
                  </svg>
                  <span>{bidi(item)}</span>
                </li>
              ))}
            </ul>
          ) : null,
        )}
        <figure className="icy-what__visual" aria-hidden="true">
          <img src={questionLayers} alt="" width="640" height="640" loading="lazy" decoding="async" />
        </figure>
      </div>
    </Screen>
  )
}

/* ---------- כיצד מחלקים את שאלות המחקר? (שקף 62) ----------
   הפתיח והמשפט "שלוש דרכים לחלוקת שאלות המחקר:" בלבד; שלוש הדרכים הן
   שלושת המסכים שבאים מיד אחריו (63–65), ולכן אין כאן רשימה או קיצורים */
function Divide({ screen: s }) {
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
    </Screen>
  )
}

/* ---------- חלוקה בהתאם לסוג השאלה (שקף 63): אקורדיון ----------
   שלושה סוגים — ידע, חידה, תעלומה. בכל אחד: המונח כראש, ההגדרה
   והדוגמאות שבאותו משפט כגוף. הראשון פתוח כברירת מחדל.
   תצוגה: הכותרת בפס נייבי רוחבי (פינות חתוכות, אייקון שכבות, נגיעת זהב
   בקצה), ומתחתיו שלוש שורות בהירות ומעוגלות — אייקון קווי בריבוע רך,
   שם הסוג, ושברון. השורה הפתוחה נפרשת לכרטיס: ראש בטורקיז חיוור והטקסט
   לצד פס אנכי טורקיז–זהב. משמאל — ויזואל עדין של זכוכית מגדלת על רשת
   שטח, ברקע בלבד. */
const TYPE_ICONS = [
  /* ידע — ספר פתוח וזכוכית מגדלת */
  <>
    <path d="M3 5.5h5.5A3 3 0 0 1 11.5 8.5v10a2.3 2.3 0 0 0-2.3-2.3H3z" />
    <path d="M11.5 8.5a3 3 0 0 1 3-3H20v5" />
    <circle className="is-accent" cx="17.2" cy="15.2" r="3.1" />
    <path className="is-accent" d="m19.5 17.5 2 2" />
    <circle className="is-gold" cx="5.8" cy="9" r="0.9" />
  </>,
  /* חידה — מטרה ורשת צמתים */
  <>
    <circle cx="12" cy="12" r="8.2" />
    <circle className="is-accent" cx="12" cy="12" r="4.2" />
    <path className="is-accent" d="M12 3.8v2.4M12 17.8v2.4M3.8 12h2.4M17.8 12h2.4" />
    <path d="m6.3 6.3 2.7 2.7M15 15l2.7 2.7" />
    <circle className="is-gold" cx="12" cy="12" r="1.2" />
  </>,
  /* תעלומה — סימן שאלה בתוך עדשה */
  <>
    <circle cx="10.5" cy="10.5" r="6.8" />
    <path className="is-accent" d="m15.4 15.4 4.8 4.8" />
    <path d="M8.3 8.6a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .8-1 1.5v.4" />
    <circle className="is-gold" cx="10.5" cy="14.6" r="0.9" />
  </>,
]

/* ויזואל רקע: זכוכית מגדלת מעל רשת שטח וקווי גובה — קווים בלבד, שקוף */
function TypesVisual() {
  return (
    <svg className="icy-types3__visual" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
      <g className="icy-types3__grid">
        {[40, 80, 120, 160, 200, 240, 280].map((v) => (
          <path key={'h' + v} d={`M0 ${v}H320`} />
        ))}
        {[40, 80, 120, 160, 200, 240, 280].map((v) => (
          <path key={'v' + v} d={`M${v} 0V320`} />
        ))}
      </g>
      <g className="icy-types3__contours">
        <path d="M20 250c40-60 90-70 130-40s70 20 120-30" />
        <path d="M0 210c50-40 100-50 150-20s90 10 170-40" />
        <path d="M40 300c40-30 80-40 130-20s90 0 150-40" />
        <path d="M90 110c30-30 70-30 100-5s60 10 100-30" />
      </g>
      <g className="icy-types3__lens">
        <circle cx="150" cy="140" r="62" />
        <circle cx="150" cy="140" r="52" />
        <path d="m194 184 52 52" />
        <path d="M150 92v-10M150 198v-10M102 140h-10M208 140h-10" />
      </g>
      <g className="icy-types3__marks">
        <circle cx="150" cy="140" r="4" />
        <circle cx="236" cy="60" r="3" />
        <circle cx="70" cy="246" r="3" />
      </g>
    </svg>
  )
}

function QuestionTypes({ screen: s }) {
  const uid = useId()
  const [open, setOpen] = useState(0)
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-types3">
      <TypesVisual />
      <header className="icy-typesBand">
        <span className="icy-typesBand__icon" aria-hidden="true">
          <svg className="icy-lineIcon" viewBox="0 0 24 24" focusable="false">
            <path d="M12 4 4 8l8 4 8-4-8-4Z" />
            <path d="m4 12 8 4 8-4" />
            <path d="m4 16 8 4 8-4" />
          </svg>
        </span>
        <h2 className="icy-typesBand__title" id={tid(s.id)}>
          {bidi(s.title)}
        </h2>
      </header>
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
                  <span className="icy-acc__icon" aria-hidden="true">
                    <svg className="icy-lineIcon" viewBox="0 0 24 24" focusable="false">
                      {TYPE_ICONS[i] ?? TYPE_ICONS[0]}
                    </svg>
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

/* ---------- חלוקה לפי סוג הנושא (שקף 65): ניווט אנכי ולוח תוכן ----------
   חמשת התחומים כרשימת ניווט אנכית מימין (אייקון, שם, מספר קטן); משמאל
   לוח תוכן אחד שמתחלף: שם התחום, קו זהב, הטקסט כבמקור, ותמונת התחום
   בצדו השמאלי. בעמודה
   צרה הרשימה הופכת ללשוניות אופקיות מעל הלוח. אותה לוגיקה: tablist,
   בחירה בלחיצה ובחיצים (ימין/שמאל, וגם מעלה/מטה ברשימה האנכית). */
const TOPIC_ICONS = [
  /* מדיני — בניין מוסד עם עמודים */
  <>
    <path d="M3.5 20.5h17M5 20.5V10M9.5 20.5V10M14.5 20.5V10M19 20.5V10" />
    <path d="M3.5 10 12 4l8.5 6z" />
    <path d="M4.5 7.8h15" />
  </>,
  /* צבאי טהור — טנק */
  <>
    <path d="M4.5 15.5h15a2.5 2.5 0 0 1 0 5h-15a2.5 2.5 0 0 1 0-5Z" />
    <path d="M7 15.5v-2.2a2 2 0 0 1 2-2h5.5a2 2 0 0 1 2 2v2.2" />
    <path d="M14.5 12.3 20 9" />
    <path d="M6.5 18h.01M9.5 18h.01M12.5 18h.01M15.5 18h.01M18.5 18h.01" />
  </>,
  /* טכנולוגי — שבב */
  <>
    <rect x="7" y="7" width="10" height="10" rx="1.5" />
    <rect x="10" y="10" width="4" height="4" rx="0.6" />
    <path d="M9.5 7V4M12 7V4M14.5 7V4M9.5 20v-3M12 20v-3M14.5 20v-3M7 9.5H4M7 12H4M7 14.5H4M20 9.5h-3M20 12h-3M20 14.5h-3" />
  </>,
  /* התרעה — מכ"ם */
  <>
    <path d="M4.2 12a7.8 7.8 0 1 0 2.3-5.5" />
    <path d="M7.8 12a4.2 4.2 0 1 0 1.2-3" />
    <path d="M12 12 18.5 5.5" />
    <path d="M12 12h.01" />
  </>,
  /* יעדים/מטרות — כוונת */
  <>
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="2.8" />
    <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
  </>,
]

/* תמונת הלוח לכל תחום — באותו סדר של הפריטים; מוצגת בצדו השמאלי של
   הלוח, נחתכת אחיד (cover) ונמהלת אל אזור הטקסט במעבר רך */
const TOPIC_IMAGES = [topicPolitical, topicMilitary, topicTech, topicWarning, topicTargets]

function Topics({ screen: s }) {
  const uid = useId()
  const [sel, setSel] = useState(0)
  const parts = s.items.map((item) => splitTerm(item, s.term))
  const onKey = (e) => {
    const map = { ArrowLeft: sel + 1, ArrowRight: sel - 1, ArrowDown: sel + 1, ArrowUp: sel - 1, Home: 0, End: parts.length - 1 }
    if (!(e.key in map)) return
    e.preventDefault()
    const n = (map[e.key] + parts.length) % parts.length
    setSel(n)
    document.getElementById(`${uid}-t${n}`)?.focus()
  }
  return (
    <Screen screen={s} titleId={tid(s.id)} className="icy-topics3">
      <ScreenHead id={tid(s.id)} title={s.title} />
      <div className="icy-topics">
        <div className="icy-topicNav" role="tablist" aria-labelledby={tid(s.id)} onKeyDown={onKey}>
          {parts.map(([t], i) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`${uid}-t${i}`}
              className={`icy-topicTab${sel === i ? ' is-on' : ''}`}
              aria-selected={sel === i}
              aria-controls={`${uid}-panel`}
              tabIndex={sel === i ? 0 : -1}
              onClick={() => setSel(i)}
            >
              <span className="icy-topicTab__icon" aria-hidden="true">
                <svg className="icy-lineIcon" viewBox="0 0 24 24" focusable="false">
                  {TOPIC_ICONS[i] ?? TOPIC_ICONS[0]}
                </svg>
              </span>
              <span className="icy-topicTab__name">{bidi(t.replace(/:$/, ''))}</span>
              <span className="icy-topicTab__num" aria-hidden="true">
                {i + 1}
              </span>
            </button>
          ))}
        </div>
        <div className="icy-topicPanel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-t${sel}`} key={sel}>
          <div className="icy-topicPanel__body">
            <p className="icy-tilePanel__text">
              <Term text={s.items[sel]} sep={s.term} className="icy-tilePanel__term" />
            </p>
          </div>
          <figure className="icy-topicPanel__media" aria-hidden="true">
            <img src={TOPIC_IMAGES[sel] ?? TOPIC_IMAGES[0]} alt="" width="960" height="720" loading="lazy" decoding="async" />
          </figure>
        </div>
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
