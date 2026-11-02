import Icon from '../../../components/Icons/Icons'
import { research } from '../data/simulator'
import { ChoiceList, ResultTag } from './parts'
import SimIcon from './icons'
import { hiddenItems, revealedItems } from './state'

/* שלב 3 — מחקר והערכה: מיון הידיעות שנחשפו (עובדה / הערכה / תחזית),
   ואחרי מיון נכון — בחירת המסקנה.

   כל ידיעה היא קבוצת רדיו משלה: שלושה כפתורים, בלי גרירה. המספר ליד
   הידיעה הוא גם המספר של הסמן שלה על הזירה. */
export default function ResearchStage({ state, dispatch, readOnly }) {
  const items = revealedItems(state.selectedSources)
  const hidden = hiddenItems(state.selectedSources)
  const sortLocked = readOnly || state.classificationResult === 'ok'
  const sorted = state.classificationResult === 'ok'

  return (
    <>
      <ol className="icy-sim-list icy-sim-items">
        {items.map((it, i) => {
          const value = state.classifiedItems[it.id]
          const mark = state.classificationMarks[it.id]
          return (
            <li
              key={it.id}
              className={['icy-sim-item', mark === true && 'is-correct', mark === false && 'is-wrong']
                .filter(Boolean)
                .join(' ')}
            >
              <fieldset className="icy-sim-item__set">
                <legend className="icy-sim-item__legend">
                  <span className="icy-sim-item__text">
                    <span className="icy-sim-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span>
                      <span className="sr-only">{research.itemLabel(i + 1)}: </span>
                      {it.text}
                    </span>
                  </span>
                </legend>
                <div className="icy-sim-types">
                  {research.types.map((t) => (
                    <label key={t.id} className={`icy-sim-type${value === t.id ? ' is-selected' : ''}`}>
                      <input
                        className="icy-sim-type__input"
                        type="radio"
                        name={`icy-sim-item-${it.id}`}
                        value={t.id}
                        checked={value === t.id}
                        disabled={sortLocked}
                        onChange={() => dispatch({ type: 'classify', id: it.id, value: t.id })}
                      />
                      <span className="icy-sim-type__mark" aria-hidden="true">
                        {value === t.id ? <Icon name="check" size={14} /> : null}
                      </span>
                      {t.label}
                    </label>
                  ))}
                  {mark !== undefined ? <ResultTag ok={mark} /> : null}
                </div>
              </fieldset>
            </li>
          )
        })}
      </ol>

      {hidden.count ? (
        <p className="icy-sim-hidden">
          <SimIcon name="info" size={20} className="icy-sim-hidden__icon" />
          {research.hidden(
            hidden.count,
            hidden.sources.map((s) => s.title),
          )}
        </p>
      ) : null}

      {sorted ? (
        <ChoiceList
          legend={research.conclusionLegend}
          name="icy-sim-conclusion"
          options={research.conclusions}
          value={state.selectedConclusion}
          result={state.conclusionResult}
          locked={readOnly || state.conclusionResult === 'ok'}
          onChange={(id) => dispatch({ type: 'chooseConclusion', id })}
        />
      ) : null}
    </>
  )
}
