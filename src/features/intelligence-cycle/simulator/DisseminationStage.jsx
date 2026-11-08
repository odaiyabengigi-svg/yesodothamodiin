import Icon from '../../../components/Icons/Icons'
import { dissemination } from '../data/simulator'
import { FitTag } from './parts'
import { hypothesisById } from './state'

/* שלב 4 — לכל צרכן תוצר, ברשימה נפתחת אמיתית. התוצר נושא את ההערכה
   שגובשה בשלב 3. אחרי בדיקה: תג והסבר לכל צרכן. */
export default function DisseminationStage({ state, dispatch, readOnly }) {
  const result = state.results.products
  const locked = readOnly || result === 'good' || result === 'weak'
  const assessment = hypothesisById(state.analysis.hypothesis)

  return (
    <>
      {assessment ? (
        <p className="icy-sim-carries">
          <strong>{dissemination.carries}</strong> {assessment.text}
        </p>
      ) : null}
      <ul className="icy-sim-list">
        {dissemination.consumers.map((c) => {
          const id = `icy-sim-prod-${c.id}`
          const chosen = state.selectedProducts[c.id]
          const fit = chosen && result ? c.fit[chosen] ?? 'off' : null
          return (
            <li key={c.id} className={['icy-sim-row', 'icy-sim-matchRow', fit && `is-${fit}`].filter(Boolean).join(' ')}>
              <label className="icy-sim-matchRow__consumer" htmlFor={id}>
                {c.text}
              </label>
              <span className="icy-sim-select">
                <select id={id} className="icy-sim-select__input" value={chosen ?? ''} disabled={locked} onChange={(e) => dispatch({ type: 'pickProduct', consumer: c.id, product: e.target.value || null })}>
                  <option value="">{dissemination.placeholder}</option>
                  {dissemination.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.text}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" size={18} className="icy-sim-select__chevron" />
              </span>
              {fit ? (
                <>
                  <FitTag fit={fit} />
                  <p className={`icy-sim-pair__note is-${fit}`}>{dissemination.perConsumer[fit]}</p>
                </>
              ) : null}
            </li>
          )
        })}
      </ul>
      <p className="icy-sim-products" aria-hidden="true">
        <span>{dissemination.productsLabel}</span>
        {dissemination.products.map((p) => (
          <span key={p.id} className="icy-sim-chip icy-sim-chip--soft">
            {p.text}
          </span>
        ))}
      </p>
    </>
  )
}
