import { Link } from 'react-router-dom'
import Icon from '../../../components/Icons/Icons'
import { cycleRoutes } from '../routes'
import { ui } from '../data/ui'
import { COURSE_TITLE } from '../data/course'

/**
 * סוף הפרק — מעבר לפרק הבא, או חזרה למסך הפרקים אחרי הפרק האחרון.
 * locked — הפרק האחרון נפתח רק אחרי שהמשפטים בשקף 86 הושלמו ("תוכלו
 * להמשיך הלאה רק לאחר שתשלימו את כל המשפטים").
 */
export default function ChapterEnd({ next, locked = false }) {
  return (
    <section className="icy-end" aria-labelledby="icy-end-title">
      <div className="icy-end__card">
        <span className="icy-end__icon" aria-hidden="true">
          <Icon name={next ? 'bookOpen' : 'check'} size={24} />
        </span>
        <p className="icy-end__kicker">{next ? ui.nextChapter : ui.courseEnd}</p>
        <h2 className="icy-end__title" id="icy-end-title">
          {next ? next.title : COURSE_TITLE}
        </h2>
        <span className="gold-rule gold-rule--sm gold-rule--center" aria-hidden="true" />
        <div className="icy-end__actions">
          {next ? (
            <Link className="btn" to={cycleRoutes.chapter(next.n)}>
              {ui.toChapter(next.n)}
            </Link>
          ) : locked ? (
            <span className="btn icy-end__locked" aria-disabled="true">
              {ui.toCourse}
            </span>
          ) : (
            <Link className="btn" to={cycleRoutes.home}>
              {ui.toCourse}
            </Link>
          )}
          {next ? (
            <Link className="btn btn--ghost" to={cycleRoutes.home}>
              {ui.toCourse}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}
