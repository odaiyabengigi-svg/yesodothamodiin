import { draft } from '../content'
import { useResearch } from '../state'
import Icon from './icons'

const sys = draft.systemic
const nodeOf = (id) => sys.nodes.find((n) => n.id === id)

/**
 * "מה משתנה?" — התיבה שבאזור ההמחשה של הגישה המערכתית.
 *
 * מעל הכדור בדסקטופ (שכבה בראש הסצנה; המצלמה מזיזה את הרשת אל מתחתיה —
 * ראו CameraRig), ובשורה משלה מעל הסצנה בטלפון. מציגה את הרכיב הנבחר,
 * את ההסבר שלו ואת כל ההשפעות שלו במלואן; לפני בחירה — ההנחיה. בשורת
 * הכותרת — כמה רכיבים נבדקו.
 *
 * כל המצבים (בלי בחירה, וכל אחד מן הרכיבים) יושבים באותו תא, ורק הנוכחי
 * גלוי: גובה התיבה הוא גובה המצב הארוך ביותר, ולכן בחירת רכיב אינה משנה
 * את גובהה ואינה מזיזה את הכדור.
 */
export default function ChangesBox() {
  const { state } = useResearch()
  const { selected, visited } = state.systemic
  const outer = sys.nodes.filter((n) => n.id !== sys.center)
  const seen = outer.filter((n) => visited.includes(n.id)).length

  return (
    <section className="rt-changesbox" dir="rtl" aria-labelledby="rt-changesbox-title">
      <header className="rt-changesbox__head">
        <h4 className="rt-changesbox__title" id="rt-changesbox-title">
          {sys.changesTitle}
        </h4>
        <p className="rt-changesbox__progress">{sys.progress(seen, outer.length)}</p>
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
      </div>
    </section>
  )
}
