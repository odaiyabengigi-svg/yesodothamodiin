import ChangeMap from '../../components/ChangeMap/ChangeMap'
import ScenarioSteps from '../../components/ScenarioSteps/ScenarioSteps'
import VideoPlaceholder from '../../components/VideoPlaceholder/VideoPlaceholder'
import { context as ctx } from '../../data/chapter3'
import './chapter3.css'

/* המסך נקרא כמפת שינוי אחת ולא כרצף כרטיסים: כותרת ופתיח, אחריהם
   הנגן, אחריו האינפוגרפיקה המעגלית עם אזור ההסבר שמתחלף לצדה,
   ומתחתיהם רצועת התרחיש שממנה נפתח התרגול.

   כל הידע שהיה כאן קודם נשאר: חמשת הגורמים הם צמתי המפה, העיקרון
   נקרא כשורה שקטה מתחת לפתיח, והסרטון יושב בעמוד עצמו — נגן מובנה
   ולא קישור שפותח חלון — וחמש שאלות התרגול נקראות אחת בכל פעם. */
export default function S4Context() {
  return (
    <section className="section section--cream ctxmap" id={ctx.id} aria-labelledby="ch3-ctx-title">
      <div className="container ctxmap__wrap">
        <header className="ctxmap__head">
          <p className="kicker">{ctx.eyebrow}</p>
          <h2 className="section-title" id="ch3-ctx-title">
            {ctx.mapTitle}
          </h2>
          <span className="gold-rule" aria-hidden="true" />

          <p className="ctxmap__intro">{ctx.intro}</p>
          <p className="ctxmap__principle">{ctx.principle}</p>
        </header>

        {/* הנגן יצא מתוך ה-header: הוא תוכן המסך ולא הכותרת שלו.
            ‏videoWrap ו-VideoPlaceholder הם בדיוק אותו עוטף ואותו רכיב
            שמשמשים את שאר הסרטונים באתר, ולכן הרוחב (--video-max),
            יחס 16:9, הנעיצה לימין והעיצוב זהים להם. */}
        <div className="ctxmap__video videoWrap">
          <VideoPlaceholder video={ctx.video} />
        </div>

        <ChangeMap factors={ctx.factors} hub={ctx.hub} />

        <ScenarioSteps strip={ctx.strip} exercise={ctx.exercise} />
      </div>
    </section>
  )
}
