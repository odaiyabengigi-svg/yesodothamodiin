import { Fragment } from 'react'
import Screen, { ScreenHead } from '../components/Screen'
import { BankItem, Slot, useFill } from '../interactions/fill'
import { Actions, Verdict } from '../interactions/Feedback'
import { markExercise } from '../progress/progress'
import { ui } from '../data/ui'

const tid = (s) => `${s.id}-title`
const BLANK = '______'

/* מאגר המילים: מוצגות רק המילים שעדיין לא שובצו, בסדר המקור. keep — מילה
   ששובצה משאירה את מקומה (מתאר ריק, לא לחיץ), כדי שהמאגר לא ישנה את
   צורתו ולא יקפיץ את הפריסה בזמן השיבוץ */
function Bank({ title, items, fill, slide, className = '', keep = false }) {
  const all = items.map((label, id) => ({ id, label, used: fill.placed.includes(id) }))
  const shown = keep ? all : all.filter((x) => !x.used)
  return (
    <aside className={`icy-bank${className ? ` ${className}` : ''}`} {...(slide ? { 'data-source-slide': slide } : {})}>
      <h3 className="icy-bank__title">{title}</h3>
      <ul className="icy-bank__list">
        {shown.map((x) => (
          <li key={x.id}>
            {x.used ? (
              <span className="icy-chip is-used" aria-hidden="true">
                {x.label}
              </span>
            ) : (
              <BankItem id={x.id} label={x.label} fill={fill} />
            )}
          </li>
        ))}
      </ul>
    </aside>
  )
}

function FillActions({ fill, ok, onCheck }) {
  return (
    <>
      <Actions>
        {!fill.checked ? (
          <button
            type="button"
            className="btn"
            disabled={!fill.full}
            onClick={() => {
              fill.setChecked(true)
              onCheck?.()
            }}
          >
            {ui.check}
          </button>
        ) : (
          <button type="button" className="btn btn--ghost" onClick={fill.reset}>
            {ui.again}
          </button>
        )}
      </Actions>
      <div className="icy-quiz__result" aria-live="polite">
        {fill.checked ? <Verdict ok={ok} /> : null}
      </div>
    </>
  )
}

/* ---------- השלמת הטקסט (שקפים 46–47) ---------- */
export function WordFillScreen({ screen: s }) {
  const lines = s.lines.map((line) => line.split(BLANK))
  const blanks = lines.reduce((n, parts) => n + parts.length - 1, 0)
  const fill = useFill(blanks)
  const words = s.bank.map((b) => b.word)
  const answerIds = s.answers.map((w) => words.indexOf(w))
  const states = fill.checked ? fill.placed.map((id, i) => (id === answerIds[i] ? 'ok' : 'off')) : []
  const ok = fill.checked && states.every((x) => x === 'ok')

  let slot = 0
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="lead icy-lead">{s.instructions}</p>
      {/* כמה מקומות מולאו — מתעדכן עם כל שיבוץ */}
      <div className="icy-fill__meter">
        <span className="icy-fill__meterText" aria-live="polite">
          {ui.filledOf(fill.placed.filter((x) => x != null).length, blanks)}
        </span>
        <span className="icy-fill__meterBar" aria-hidden="true">
          <span style={{ width: `${(fill.placed.filter((x) => x != null).length / blanks) * 100}%` }} />
        </span>
      </div>
      <div className="icy-quiz icy-fill">
        {/* הטקסט והמאגר באותו הורה, שמסתיים יחד עם הטקסט: כך ה-sticky של
            המאגר נעצר בתחתית הטקסט ואינו יורד אל הכפתורים שמתחת */}
        <div className="icy-fill__layout">
        {/* הטקסט כ"תיק משימה": כל מקום חסר הוא אזור שחרור ברור */}
        <div className="icy-fill__text icy-dossier" data-source-slide={s.slides[0]}>
          <h3 className="icy-fill__title">{s.textTitle}</h3>
          {lines.map((parts, li) => (
            <p className="icy-fill__line" key={li}>
              {parts.map((part, pi) => {
                const index = pi < parts.length - 1 ? slot++ : null
                return (
                  <Fragment key={pi}>
                    {part}
                    {index != null ? (
                      <Slot index={index} fill={fill} labelOf={(id) => words[id]} label={ui.slotLabel(index + 1)} state={states[index]} />
                    ) : null}
                  </Fragment>
                )
              })}
            </p>
          ))}
        </div>
        <Bank title={s.bankTitle} items={words} fill={fill} slide={s.bankSlide} keep />
        </div>
        <div className="icy-fill__actions">
          <FillActions fill={fill} ok={ok} onCheck={() => markExercise(s.id)} />
        </div>
      </div>
    </Screen>
  )
}

/* ---------- השלמת משפטים (שקף 86) ---------- */
export function SentenceFillScreen({ screen: s }) {
  const fill = useFill(s.sentences.length)
  const answerIds = s.sentences.map((st) => s.bank.indexOf(st.answer))
  const states = fill.checked ? fill.placed.map((id, i) => (id === answerIds[i] ? 'ok' : 'off')) : []
  const ok = fill.checked && states.every((x) => x === 'ok')

  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="lead icy-lead">{s.instructions}</p>
      <div className="icy-quiz icy-fill icy-fill--sentences">
        {/* כמו בהשלמת הטקסט: הטקסט והמאגר באותו הורה, הכפתורים מחוצה לו */}
        <div className="icy-fill__layout">
        <ol className="icy-fill__text icy-sentences">
          {s.sentences.map((st, i) => (
            <li className="icy-fill__line" key={st.number}>
              <span className="icy-sentences__num">{st.number}</span> {st.before ? `${st.before} ` : null}
              <Slot index={i} fill={fill} labelOf={(id) => s.bank[id]} label={ui.slotLabel(i + 1)} state={states[i]} />
              {st.after.startsWith('.') ? st.after : ` ${st.after}`}
            </li>
          ))}
        </ol>
        <Bank title={s.bankTitle} items={s.bank} fill={fill} />
        </div>
        <div className="icy-fill__actions">
          <FillActions fill={fill} ok={ok} onCheck={() => markExercise(s.id)} />
        </div>
      </div>
    </Screen>
  )
}

/* ---------- התאמת תיאור לתחום מחקר (שקף 75) ----------
   שלב בתוך תרגול הסיכום של פרק 3: גוררים את מספר התיאור אל התחום. */
export function MatchStep({ step, onSettle, settled, onNext, last }) {
  const fill = useFill(step.fields.length)
  const numbers = step.descriptions.map((_, i) => String(i + 1))
  const states = fill.checked ? fill.placed.map((id, i) => (id + 1 === step.fields[i].answer ? 'ok' : 'off')) : []
  const ok = fill.checked && states.every((x) => x === 'ok')

  return (
    <div className="icy-match">
      <div className="icy-match__descs">
        <p className="icy-match__label">{step.descriptionsLabel}</p>
        <ul className="icy-match__list">
          {step.descriptions.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
      <div className="icy-match__board">
        <ul className="icy-match__fields">
          {step.fields.map((f, i) => (
            <li className="icy-match__field" key={f.name}>
              <span className="icy-match__name">
                {f.name}
              </span>
              <Slot index={i} fill={fill} labelOf={(id) => numbers[id]} label={f.name} state={states[i]} className="icy-slot--num" />
            </li>
          ))}
        </ul>
        <Bank title={step.descriptionsLabel} items={numbers} fill={fill} className="icy-bank--nums" />
      </div>
      <Actions>
        {!settled ? (
          <button
            type="button"
            className="btn"
            disabled={!fill.full}
            onClick={() => {
              fill.setChecked(true)
              onSettle(fill.placed.every((id, i) => id + 1 === step.fields[i].answer))
            }}
          >
            {ui.check}
          </button>
        ) : (
          <button type="button" className="btn" onClick={onNext}>
            {last ? ui.finish : ui.next}
          </button>
        )}
      </Actions>
      <div className="icy-quiz__result" aria-live="polite">
        {fill.checked ? <Verdict ok={ok} /> : null}
      </div>
    </div>
  )
}
