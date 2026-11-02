import { header } from '../data/simulator'

/* ראש הסימולטור, מיושר לימין: תווית, כותרת, כותרת משנה, הפתיח והתרחיש
   בפסקה קצרה אחת (בלי כרטיס), ושורת המשימה של השלב הפעיל. */
export default function SimulatorHeader({ titleId, lead }) {
  return (
    <header className="icy-sim-head">
      <p className="icy-sim-head__eyebrow">{header.eyebrow}</p>
      <h2 className="section-title icy-sim-head__title" id={titleId}>
        {header.title}
      </h2>
      <p className="icy-sim-head__subtitle">{header.subtitle}</p>
      <p className="icy-sim-head__intro">
        {header.intro} <strong className="icy-sim-head__scenarioLabel">{header.scenarioLabel}</strong>{' '}
        {header.scenario}
      </p>
      {lead ? <p className="icy-sim-head__lead">{lead}</p> : null}
    </header>
  )
}
