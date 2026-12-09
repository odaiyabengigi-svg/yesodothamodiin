import { useId, useState } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { Prose } from '../../components/parts'
import { ui } from '../../data/ui'

/* ---------- "מאפייני הסימנים המעידים" (שקף 62) ----------
   חמשת המאפיינים שלפיהם נבחן כל סימן: שורה אחת של כפתורים (המאפיינים
   אינם רצף, ולכן אינם ממוספרים), ומתחתיה אזור קריאה אחד.

   - בכניסה שום מאפיין אינו פתוח; לחיצה פותחת, ולחיצה חוזרת על הפעיל סוגרת.
   - האזור בגובה קבוע: כל ההגדרות מוצבות בו בלתי נראות (ghost) באותו תא,
     ולכן הגובה נקבע לפי הארוכה שבהן — המסך אינו קופץ במעבר בין מאפיינים.
   - הפריט שנבחר מודגש בעצמו (מילוי נייבי ופס זהב), ובמסך רחב חץ קטן
     מקשר אותו אל אזור הקריאה (‎--c3-at = מיקום העמודה הפעילה). */
export default function SignsCriteria({ items, label }) {
  const panelId = useId()
  const [active, setActive] = useState(null)
  const current = active == null ? null : items[active]

  const body = (item) => (
    <>
      <h3 className="c3-crit__title">{item.title}</h3>
      <Prose paras={item.paras} className="c3-crit__text" />
    </>
  )

  return (
    <div className="c3-crit" style={active == null ? undefined : { '--c3-at': active }} data-count={items.length}>
      <ul className="c3-crit__list" aria-label={label}>
        {items.map((item, i) => {
          const on = i === active
          return (
            <li key={item.title} className="c3-crit__item">
              <button
                type="button"
                className={`c3-crit__btn${on ? ' is-on' : ''}`}
                aria-expanded={on}
                aria-controls={panelId}
                onClick={() => setActive(on ? null : i)}
              >
                <span className="c3-crit__name">{item.title}</span>
                <Icon name="chevron" size={18} className="c3-crit__chev" />
              </button>
            </li>
          )
        })}
      </ul>

      <div className={`c3-crit__panel${current ? '' : ' is-empty'}`} id={panelId} role="region" aria-label={label}>
        <div className="c3-crit__ghosts" aria-hidden="true">
          {items.map((item) => (
            <div key={item.title} className="c3-crit__body">
              {body(item)}
            </div>
          ))}
        </div>
        <div className="c3-crit__live" aria-live="polite">
          {current ? (
            <div key={active} className="c3-crit__body c3-crit__body--on">
              {body(current)}
            </div>
          ) : (
            <p className="c3-crit__placeholder">{ui.chooseItem}</p>
          )}
        </div>
      </div>
    </div>
  )
}
