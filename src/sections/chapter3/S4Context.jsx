import ScenarioSteps from '../../components/ScenarioSteps/ScenarioSteps'
import VideoPlaceholder from '../../components/VideoPlaceholder/VideoPlaceholder'
import { context as ctx } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 8–9 — המערכה וההקשר הייחודי.

   בקובץ המקור הנושא הזה הוא הסרטון והתרגול בלבד, ולכן זה המסך: כותרת,
   הנגן, ומתחתיו רצועת התרחיש שממנה נפתח התרגול. מפת חמשת הגורמים
   והפסקאות שבראש המסך אינן בקובץ, ולכן ירדו.

   ‏videoWrap ו-VideoPlaceholder הם בדיוק אותו עוטף ואותו רכיב שמשמשים
   את שאר הסרטונים באתר, ולכן הרוחב (--video-max), יחס 16:9, הנעיצה
   לימין והעיצוב זהים להם. */
export default function S4Context() {
  return (
    <section className="section section--cream ctxmap" id={ctx.id} aria-labelledby="ch3-ctx-title">
      <div className="container ctxmap__wrap">
        <header className="ctxmap__head">
          <h2 className="section-title" id="ch3-ctx-title">
            {ctx.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <div className="ctxmap__video videoWrap">
          <VideoPlaceholder video={ctx.video} />
        </div>

        <ScenarioSteps strip={ctx.strip} exercise={ctx.exercise} />
      </div>
    </section>
  )
}
