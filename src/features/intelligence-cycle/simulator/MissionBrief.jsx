import Icon from '../../../components/Icons/Icons'
import { brief } from '../data/simulator'

/* מסך הפתיחה: המשימה בקצרה ותמונת המצב הראשונית; ברקע הזירה במבט כללי */
export default function MissionBrief({ onStart, titleRef }) {
  return (
    <div className="icy-sim-mission">
      <p className="icy-sim-mission__text">{brief.text}</p>
      <div className="icy-sim-mission__scenario">
        <p className="icy-sim-mission__label">{brief.scenarioLabel}</p>
        <p>{brief.scenario}</p>
      </div>
      <div className="icy-sim-actions">
        <button type="button" className="btn icy-sim-primary" onClick={onStart} ref={titleRef}>
          {brief.start}
          <Icon name="chevron" size={20} className="icy-sim-forward" />
        </button>
      </div>
    </div>
  )
}
