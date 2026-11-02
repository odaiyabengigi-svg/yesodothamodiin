import Icon from '../../../components/Icons/Icons'
import { collection } from '../data/simulator'
import { questionById, spent } from './state'

/* שלב 2 — איסוף: בחירת מקורות בתקציב של 6 נקודות.

   הצי"ח שנקבע בשלב 1 מוצג בראש השלב, לפי סדר העדיפות, וליד כל מקור —
   על אילו משאלותיו הוא עונה (לפי אותם מספרים). מקור שאין לו מספיק
   נקודות מסומן aria-disabled ובטקסט, ונשאר בסדר המקלדת — כך אפשר
   להבין למה אי אפשר לבחור בו. */
export default function CollectionStage({ state, dispatch, readOnly, onNotice }) {
  const { selectedSources, collectionResult, questionPriority } = state
  const locked = readOnly || collectionResult === 'ok'
  const used = spent(selectedSources)
  const left = collection.budget - used
  const rankOf = (id) => questionPriority.indexOf(id) + 1

  const toggle = (source, blocked) => {
    if (locked) return
    if (blocked) {
      onNotice(collection.overBudget)
      return
    }
    dispatch({ type: 'toggleSource', id: source.id })
  }

  return (
    <>
      <div className="icy-sim-pir">
        <p className="icy-sim-pir__title" id="icy-sim-pir-title">
          {collection.pirTitle}
        </p>
        <ol className="icy-sim-pir__list" aria-labelledby="icy-sim-pir-title">
          {questionPriority.map((id, i) => (
            <li key={id}>
              <span className="icy-sim-num" aria-hidden="true">
                {i + 1}
              </span>
              {questionById(id).text}
            </li>
          ))}
        </ol>
      </div>

      <div className="icy-sim-budget">
        <p className="icy-sim-budget__text" aria-live="polite">
          {collection.remaining(left, collection.budget)}
        </p>
        <span className="icy-sim-budget__pips" aria-hidden="true">
          {Array.from({ length: collection.budget }, (_, i) => (
            <span key={i} className={i < used ? 'is-used' : undefined} />
          ))}
        </span>
      </div>

      <fieldset className="icy-sim-fieldset">
        <legend className="sr-only">{collection.instruction}</legend>
        <ul className="icy-sim-list">
          {collection.sources.map((s) => {
            const selected = selectedSources.includes(s.id)
            const blocked = !selected && s.cost > left && !locked
            const answers = s.answers.map(rankOf).filter(Boolean).sort((a, b) => a - b)
            return (
              <li
                key={s.id}
                className={['icy-sim-row', 'icy-sim-source', selected && 'is-selected', blocked && 'is-blocked']
                  .filter(Boolean)
                  .join(' ')}
              >
                <label className="icy-sim-source__label">
                  <input
                    className="icy-sim-row__input"
                    type="checkbox"
                    checked={selected}
                    disabled={locked}
                    aria-disabled={blocked || undefined}
                    onChange={() => toggle(s, blocked)}
                  />
                  <span className="icy-sim-row__box" aria-hidden="true">
                    {selected ? <Icon name="check" size={16} /> : null}
                  </span>
                  <span className="icy-sim-source__icon" aria-hidden="true">
                    <Icon name={s.icon} size={24} />
                  </span>
                  <span className="icy-sim-source__body">
                    <span className="icy-sim-source__title">{s.title}</span>
                    <span className="icy-sim-source__reveals">{s.reveals}</span>
                    {answers.length ? (
                      <span className="icy-sim-source__answers">
                        {collection.answersLabel}{' '}
                        {answers.map((n) => (
                          <span key={n} className="icy-sim-num icy-sim-num--sm">
                            {n}
                          </span>
                        ))}
                      </span>
                    ) : null}
                    {blocked ? <span className="icy-sim-source__note">{collection.noBudget}</span> : null}
                  </span>
                  <span className="icy-sim-source__cost">{collection.cost(s.cost)}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </fieldset>
    </>
  )
}
