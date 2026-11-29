import { draft } from '../content'
import { allNodesVisited, OUTER_NODES, useResearch } from '../state'
import Icon from './icons'

const sys = draft.systemic
const nodeOf = (id) => sys.nodes.find((n) => n.id === id)

/**
 * "מה משתנה?" — כרטיס ההנחיה של הפעילות בגישה המערכתית (systemActivity).
 *
 * מוצג רק אחרי "התחל פעילות" — לא במסך השולחן ולא בשלב הקריאה. בדסקטופ
 * כרטיס צף וקומפקטי בפינה השמאלית העליונה של אזור הפעילות (המצלמה מזיזה
 * את הכדור כך שהכרטיס אינו מכסה אותו — ראו CameraRig), ובשורה משלו מעל
 * הסצנה בטלפון. לפני בחירה — ההנחיה; אחרי בחירה — הרכיב, ההסבר שלו וכל
 * ההשפעות שלו כרשימה אנכית. בשורת הכותרת — כמה רכיבים נבדקו.
 *
 * reserved — בזמן המעבר אל הפעילות: הכרטיס תופס את מקומו (כדי שהמצלמה
 * תמקם את הכדור לפיו) אך אינו מוצג, וקוראי מסך אינם רואים אותו.
 */
export default function ChangesBox({ reserved = false }) {
  const { state } = useResearch()
  const { selected, visited } = state.systemic
  const seen = OUTER_NODES.filter((n) => visited.includes(n.id)).length

  return (
    <section className={`rt-changesbox${reserved ? ' is-reserved' : ' is-shown'}`} dir="rtl" aria-labelledby="rt-changesbox-title" aria-hidden={reserved || undefined}>
      <header className="rt-changesbox__head">
        <h4 className="rt-changesbox__title" id="rt-changesbox-title" tabIndex={-1}>
          {sys.changesTitle}
        </h4>
        <p className="rt-changesbox__progress">{sys.progress(seen, OUTER_NODES.length)}</p>
      </header>

      <div className="rt-changesbox__stack" aria-live="polite">
        <p className={`rt-changesbox__state rt-changesbox__hint${selected ? '' : ' is-on'}`} aria-hidden={Boolean(selected)}>
          {sys.instruction}
        </p>
        {sys.nodes.map((n) => {
          const on = n.id === selected
          return (
            <div key={n.id} className={`rt-changesbox__state rt-changesbox__body${on ? ' is-on' : ''}`} aria-hidden={!on}>
              <div className="rt-changesbox__about">
                <p className="rt-changesbox__node">
                  <Icon name={n.icon} size={18} />
                  <span>{n.label}</span>
                </p>
                <p className="rt-changesbox__text">{n.text}</p>
              </div>
              <ul className="rt-changesbox__list">
                {n.effects.map((e) => (
                  <li key={e.to}>
                    <span className="rt-changesbox__to">
                      <Icon name="arrow" size={14} />
                      {nodeOf(e.to).label}
                    </span>
                    <span>{e.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
        {/* אחרי שכל חמשת הרכיבים נבדקו — משפט הסיכום של הגישה */}
        {allNodesVisited(visited) ? <p className="rt-changesbox__done">{sys.done}</p> : null}
      </div>
    </section>
  )
}
