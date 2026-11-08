import Icon from '../../../components/Icons/Icons'
import { brief } from '../data/simulator'

/* מסך הפתיחה: המשימה בקצרה ותמונת המצב הראשונית, וכפתור ההתחלה — האלמנט
   המרכזי בלוח. ברקע הזירה במבט כללי, בלי שכבות פעילות */
export default function MissionBrief({ onStart, titleRef }) {
  return (
    <div className="icy-sim-mission">
      <p className="icy-sim-mission__text">
        {brief.text.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
      <div className="icy-sim-mission__scenario">
        <p className="icy-sim-mission__label">{brief.scenarioLabel}</p>
        <p>
          {brief.scenario.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>
      </div>
      <div className="icy-sim-actions icy-sim-mission__actions">
        <button type="button" className="btn icy-sim-primary icy-sim-start" onClick={onStart} ref={titleRef}>
          {brief.start}
          <Icon name="chevron" size={20} className="icy-sim-forward" />
        </button>
      </div>
    </div>
  )
}
