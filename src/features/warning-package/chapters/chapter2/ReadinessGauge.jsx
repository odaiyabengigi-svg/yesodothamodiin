import { useId, useState } from 'react'
import { OptionGroup } from '../../components/parts'

/* ---------- "מוכנות הכוחות" (שקף 36) — מדד השוואתי ----------
   מימין שני המצבים שבשקף (גבוהה / נמוכה) כבחירה אמיתית (radio), ומשמאל
   שני מדים אנכיים עם סולם: מוכנות הכוחות מול יכולות האיסוף והמחקר.
   בחירת מצב מעדכנת את שני המדים יחד, ביחס ההפוך שהשקף מתאר: מוכנות גבוהה
   — נדרש פחות מגע איסופי; מוכנות נמוכה — המודיעין נדרש לספק יותר.

   בכניסה אין מצב בחור: שני המדים באמצע, מקווקווים, עד שבוחרים.
   המדים קישוט (aria-hidden): המשמעות כולה בטקסט של שתי האפשרויות. */
const TICKS = [0, 25, 50, 75, 100]

export default function ReadinessGauge({ title, levels, meters }) {
  const name = useId()
  const [level, setLevel] = useState(null)
  const state = level == null ? 'idle' : level === 0 ? 'high' : 'low'

  return (
    <div className={`c2-ready c2-ready--${state}`}>
      <div className="c2-ready__pick">
        <OptionGroup
          name={name}
          legend={title}
          legendClass="c2-ready__title"
          layout="stack"
          options={levels.map((l) => (
            <span key={l.label} className="c2-ready__opt">
              <strong>{l.label}</strong> <span>{l.text}</span>
            </span>
          ))}
          value={level}
          onChange={setLevel}
        />
      </div>

      <div className="c2-ready__gauge" aria-hidden="true">
        <div className="c2-ready__meters">
          {meters.map((m, i) => (
            <div key={m} className={`c2-ready__meter c2-ready__meter--${i === 0 ? 'force' : 'intel'}`}>
              <div className="c2-ready__track">
                {TICKS.map((t) => (
                  <span key={t} className="c2-ready__tick" style={{ bottom: `${t}%` }} />
                ))}
                <span className="c2-ready__fill" />
                <span className="c2-ready__level" />
              </div>
              <span className="c2-ready__name">{m}</span>
            </div>
          ))}
          {/* היחס ההפוך: חץ עולה ליד מד אחד וחץ יורד ליד השני */}
          <svg className="c2-ready__swap" viewBox="0 0 40 120" focusable="false">
            <path d="M14 96V24M7 32l7-9 7 9" />
            <path d="M26 24v72M19 88l7 9 7-9" />
          </svg>
        </div>
      </div>
    </div>
  )
}
