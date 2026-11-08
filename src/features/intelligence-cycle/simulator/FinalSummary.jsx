import Icon from '../../../components/Icons/Icons'
import { collection, dissemination, PRACTICE_TARGET, research, summary } from '../data/simulator'
import { questionById, TASKS } from './state'

/* הסיכום: מה נבחר בכל שלב, המסקנה, התוצרים — וסגירת המעגל */
export default function FinalSummary({ state, onFinish, onRetry }) {
  const src = (id) => collection.sources.find((s) => s.id === id)?.title
  const change = research.partB.options.find((o) => o.id === state.analysis.centralChange)?.text
  const assess = research.partC.options.find((o) => o.id === state.analysis.assessment)?.text
  const prod = (id) => dissemination.products.find((p) => p.id === id)?.text

  return (
    <div className="icy-sim-summary">
      <dl className="icy-sim-summary__grid">
        <div>
          <dt>{summary.sections.questions}</dt>
          <dd>
            <ul>
              {state.selectedQuestions.map((q) => (
                <li key={q}>{questionById(q).text}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>{summary.sections.sources}</dt>
          <dd>
            <ul>
              {state.selectedQuestions.map((q) => (
                <li key={q}>
                  {src(state.selectedSources[q])} <span className="icy-sim-summary__for">← {questionById(q).text}</span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>{summary.sections.conclusion}</dt>
          <dd>
            <p>{change}</p>
            <p>
              <strong>{assess}</strong>
            </p>
          </dd>
        </div>
        <div>
          <dt>{summary.sections.products}</dt>
          <dd>
            <ul>
              {dissemination.consumers.map((c) => (
                <li key={c.id}>
                  {prod(state.selectedProducts[c.id])} <span className="icy-sim-summary__for">← {c.text}</span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      <p className="icy-sim-summary__loop">
        <Icon name="cycle" size={20} />
        {summary.loop}
      </p>
      <p className="icy-sim-summary__score">{summary.score(state.score, TASKS.length)}</p>
      <div className="icy-sim-actions">
        {state.finished ? (
          <>
            <a className="btn" href={`#${PRACTICE_TARGET}`}>
              {summary.toPractice}
              <Icon name="chevron" size={20} className="icy-sim-forward" />
            </a>
            <button type="button" className="btn btn--ghost" onClick={onRetry}>
              <Icon name="cycle" size={20} />
              {summary.again}
            </button>
          </>
        ) : (
          <button type="button" className="btn icy-sim-primary" onClick={onFinish}>
            {summary.finish}
            <Icon name="chevron" size={20} className="icy-sim-forward" />
          </button>
        )}
      </div>
      {state.finished ? (
        <p className="icy-sim-summary__done" role="status">
          {summary.finished}
        </p>
      ) : null}
    </div>
  )
}
