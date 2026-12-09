import { useId, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { ui } from '../../data/ui'

/* ---------- "תהליך מחקר ההתרעה" (שקפים 69–70) ----------
   ארבעת השלבים על טבעת מחזורית (מימין), ולצדה לוח הקריאה של השלב
   ומעבר "הקודם / הבא" עם ארבע נקודות מיקום. אחרי שלב ד׳ חוזרים לשלב א׳.

   - בכניסה שום שלב אינו פתוח: הלוח מציג הנחיה, ו"הבא" פותח את שלב א׳.
   - מן הפתיחה הראשונה הלוח בגובה קבוע — כל השלבים מוצבים בו בלתי נראים
     (ghost) באותו תא, ולכן הכפתורים שמתחתיו אינם קופצים בין שלב לשלב. */

/* בלוקי שלב: פסקה, או רשימה (עם רשימת משנה, כמו בשלב ד׳) */
function Blocks({ blocks }) {
  return (
    <div className="wrn-prose c3-stage__blocks">
      {blocks.map((b, i) =>
        b.p ? (
          <p key={i}>{b.p}</p>
        ) : (
          <ul key={i} className="bullets c3-stage__list">
            {b.ul.map((item) => (
              <li key={item.text}>
                {item.text}
                {item.sub ? (
                  <ul className="bullets bullets--teal c3-stage__sub">
                    {item.sub.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  )
}

/* הטבעת: ארבע קשתות עם ראשי חץ, כולל הקשת שחוזרת מן השלב האחרון אל
   הראשון — קישוט בלבד; השלבים עצמם הם הכפתורים. נגד כיוון השעון במסך:
   בעמוד RTL הרצף מתקדם מימין לשמאל (למעלה ← שמאל ← למטה ← ימין). */
function Ring({ active }) {
  const pt = (deg, r = 40) => {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`
  }
  return (
    <svg className="c3-cycle__ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {/* הקשת שיוצאת מן השלב הפעיל — אל השלב הבא — מודגשת, עם ראש חץ משלה */}
      <defs>
        {['', '-on'].map((suffix) => (
          <marker key={suffix} id={`c3-ring-arrow${suffix}`} className={`c3-cycle__head${suffix ? ' is-on' : ''}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M1 1.5 8 5 1 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        ))}
      </defs>
      <circle className="c3-cycle__track" cx="50" cy="50" r="40" />
      {[0, 90, 180, 270].map((start, i) => (
        <path
          key={start}
          className={`c3-cycle__arc${active === i ? ' is-on' : ''}`}
          d={`M${pt(-start - 24)} A40 40 0 0 0 ${pt(-start - 66)}`}
          markerEnd={`url(#c3-ring-arrow${active === i ? '-on' : ''})`}
        />
      ))}
    </svg>
  )
}

export default function ResearchCycle({ stages, label }) {
  const panelId = useId()
  const [active, setActive] = useState(null)
  const count = stages.length
  const current = active == null ? null : stages[active]

  const go = (delta) => setActive((a) => (a == null ? 0 : (a + delta + count) % count))

  const stage = (s) => (
    <>
      <h3 className="c3-stage__title">{s.title}</h3>
      <Blocks blocks={s.blocks} />
    </>
  )

  return (
    <div className="c3-cycle">
      <div className="c3-cycle__stage">
        <Ring active={active} />
        <ul className="c3-cycle__list" aria-label={label}>
          {stages.map((s, i) => {
            const on = i === active
            return (
              <li key={s.title} className="c3-cycle__item">
                <button type="button" className={`c3-cycle__btn${on ? ' is-on' : ''}`} aria-expanded={on} aria-controls={panelId} onClick={() => setActive(i)}>
                  {s.title}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="c3-cycle__main">
        <div className={`c3-cycle__panel${current ? '' : ' is-empty'}`} id={panelId} role="region" aria-label={label}>
          {current ? (
            <div className="c3-cycle__ghosts" aria-hidden="true">
              {stages.map((s) => (
                <div key={s.title} className="c3-stage">
                  {stage(s)}
                </div>
              ))}
            </div>
          ) : null}
          <div className="c3-cycle__live" aria-live="polite">
            {current ? (
              <div key={active} className="c3-stage c3-stage--on">
                {stage(current)}
              </div>
            ) : (
              <p className="c3-cycle__placeholder">{ui.chooseItem}</p>
            )}
          </div>
        </div>

        <div className="c3-cycle__nav">
          <button type="button" className="btn btn--ghost btn--sm c3-cycle__step" onClick={() => go(-1)} disabled={active == null}>
            <Icon name="chevron" size={16} className="c3-ico--prev" />
            {ui.prev}
          </button>
          <span className="c3-cycle__dots" aria-hidden="true">
            {stages.map((s, i) => (
              <span key={s.title} className={`c3-cycle__dot${i === active ? ' is-on' : ''}`} />
            ))}
          </span>
          <button type="button" className="btn btn--sm c3-cycle__step" onClick={() => go(1)}>
            {ui.next}
            <Icon name="chevron" size={16} className="c3-ico--next" />
          </button>
        </div>
      </div>
    </div>
  )
}
