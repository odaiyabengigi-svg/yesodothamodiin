import FillBlanks from '../../components/FillBlanks/FillBlanks'
import CampaignBuilder from '../../features/campaign-table/CampaignBuilder'
import { design } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 10–11 — תפקיד המודיעין האופרטיבי בעיצוב המערכה.

   שני חלקי התחנה יושבים זה מתחת לזה ונקראים בגלילה אנכית רגילה,
   כמו בשאר האתר: "בנו את המערכה" — פעילות מונחית על שולחן תכנון
   מערכה תלת־ממדי (CampaignBuilder), שמחליפה את מפת היחידות הסטטית —
   ואחריה התרגול, כפי שהיה. כותרת המקטע היא הכותרת הראשית של הפעילות.

   "המשך בפרק" בסוף הפעילות מוביל אל התרגול שמתחתיה. */
export default function S5Design() {
  const continueToExercise = () => {
    const h = document.getElementById('ch3-design-exercise-title')
    if (!h) return
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    h.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })
    h.focus({ preventScroll: true })
  }

  return (
    <section className="section section--white dsgn dsgn--builder" id={design.id} aria-labelledby="ch3-design-title">
      <CampaignBuilder titleId="ch3-design-title" onContinue={continueToExercise} />

      <div className="container dsgn__wrap">
        <div className="s3exercise dsgn__exercise">
          <h3 className="s3sub" id="ch3-design-exercise-title" tabIndex={-1}>
            {design.exercise.title}
          </h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />
          <FillBlanks bank={design.exercise.bank} sentences={design.exercise.sentences} hint={design.exercise.hint} />
        </div>
      </div>
    </section>
  )
}
