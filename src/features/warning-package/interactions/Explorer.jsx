import { useId, useState } from 'react'
import Icon from '../../../components/Icons/Icons'
import { ui } from '../data/ui'

/**
 * רכיב חשיפה אחד לכל המבנים שבהם בוחרים פריט וקוראים את מלוא התוכן שלו:
 * עקרונות סביב מוקד, זיקות, שלבי מודל, מדרג, מאפיינים ותהליך מחזורי.
 * הפריטים הם כפתורים אמיתיים (aria-expanded + aria-controls), והתוכן
 * מוצג בלוח קריאה אחד קבוע — בלי תנועה שמזיזה את הטקסט בזמן הקריאה.
 *
 * variant — המבנה החזותי של קבוצת הכפתורים:
 *   'radial' סביב מוקד מרכזי (center) · 'path' רצף שלבים · 'chain' שרשרת
 *   'ladder' מדרג אנכי (הנמוך למטה) · 'cycle' טבעת מחזורית
 * groups — [{ title?, lead?, kind?, items: [{ label, badge?, body }] }]
 *   (קבוצה שנייה משמשת ל"לצד המדרגים": פריטים שמחוץ למדרג, באותו לוח)
 * steps — כפתורי "הקודם / הבא"; loop — אחרי האחרון חוזרים לראשון.
 */
export default function Explorer({ groups, variant = 'chain', label, center, initial = null, steps = false, loop = false, placeholder = ui.chooseItem, footer }) {
  const panelId = useId()
  const [active, setActive] = useState(initial)
  const flat = groups.flatMap((g) => g.items)
  const current = active == null ? null : flat[active]
  const count = flat.length

  const go = (delta) => {
    if (active == null) return setActive(0)
    const next = active + delta
    if (loop) setActive((next + count) % count)
    else if (next >= 0 && next < count) setActive(next)
  }

  let offset = 0
  return (
    <div className={`wrn-ex wrn-ex--${variant}`} data-count={count}>
      <div className="wrn-ex__side">
        {groups.map((group, gi) => {
          const start = offset
          offset += group.items.length
          return (
            <div key={gi} className={`wrn-ex__group${group.kind ? ` wrn-ex__group--${group.kind}` : ''}`}>
              {group.title ? <h3 className="wrn-sub wrn-ex__groupTitle">{group.title}</h3> : null}
              {group.lead ? <p className="wrn-ex__lead">{group.lead}</p> : null}
              <div className="wrn-ex__stage" data-count={group.items.length}>
                {variant === 'cycle' && gi === 0 ? <CycleRing /> : null}
                {center && gi === 0 ? (
                  <span className="wrn-ex__hub">
                    <span>{center}</span>
                  </span>
                ) : null}
                <ul className="wrn-ex__list" aria-label={group.title ?? label}>
                  {group.items.map((item, i) => {
                    const index = start + i
                    const on = index === active
                    return (
                      <li key={index} className="wrn-ex__item" style={{ '--i': i }}>
                        <button
                          type="button"
                          className={`wrn-ex__btn${on ? ' is-on' : ''}`}
                          aria-expanded={on}
                          aria-controls={panelId}
                          onClick={() => setActive(index)}
                        >
                          {item.badge != null ? (
                            <span className="wrn-ex__badge" aria-hidden="true">
                              {item.badge}
                            </span>
                          ) : null}
                          <span className="wrn-ex__label">{item.label}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          )
        })}
      </div>

      <div className="wrn-ex__main">
        <div className={`wrn-ex__panel${current ? '' : ' is-empty'}`} id={panelId} role="region" aria-label={label} aria-live="polite">
          {current ? (
            <div key={active}>{current.body}</div>
          ) : (
            <p className="wrn-ex__placeholder">{placeholder}</p>
          )}
        </div>
        {steps ? (
          <div className="wrn-ex__steps">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => go(-1)} disabled={!loop && (active == null || active === 0)}>
              <Icon name="chevron" size={16} className="wrn-ico--prev" />
              {ui.prev}
            </button>
            <button type="button" className="btn btn--sm" onClick={() => go(1)} disabled={!loop && active === count - 1}>
              {ui.next}
              <Icon name="chevron" size={16} className="wrn-ico--next" />
            </button>
          </div>
        ) : null}
        {footer}
      </div>
    </div>
  )
}

/* הטבעת של התהליך המחזורי: ארבע קשתות עם ראשי חץ, כולל הקשת שחוזרת מן
   השלב האחרון אל הראשון — קישוט בלבד, השלבים עצמם הם הכפתורים */
function CycleRing() {
  const arcs = [0, 90, 180, 270]
  const pt = (deg, r = 40) => {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`
  }
  return (
    <svg className="wrn-ex__ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <marker id="wrn-ring-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M1 1.5 8 5 1 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>
      {/* נגד כיוון השעון במסך: בעמוד RTL הרצף מתקדם מימין לשמאל */}
      {arcs.map((start) => (
        <path key={start} d={`M${pt(-start - 24)} A40 40 0 0 0 ${pt(-start - 66)}`} markerEnd="url(#wrn-ring-arrow)" />
      ))}
    </svg>
  )
}
