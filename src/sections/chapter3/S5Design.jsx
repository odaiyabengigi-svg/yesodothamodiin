import FillBlanks from '../../components/FillBlanks/FillBlanks'
import CampaignMap from './CampaignMap'
import { design } from '../../data/chapter3'
import './chapter3.css'

/* עמודים 10–11 — תפקיד המודיעין האופרטיבי בעיצוב המערכה.

   שני חלקי התחנה יושבים זה מתחת לזה ונקראים בגלילה אנכית רגילה,
   כמו בשאר האתר: מפת עיצוב המערכה — ארבע יחידות הידע סביב מרכז אחד
   (CampaignMap) — ואחריה התרגול. אין כאן קרוסלה, מסילה, שקופיות,
   נקודות ניווט, מונה שלבים, כפתורי "הקודם" ו"הבא" או החלקה. כל התוכן
   מוצג מיד. */
export default function S5Design() {
  return (
    <section className="section section--white dsgn" id={design.id} aria-labelledby="ch3-design-title">
      <div className="container dsgn__wrap">
        <header className="s3head dsgn__head">
          <h2 className="section-title" id="ch3-design-title">
            {design.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        {/* המפה והתרגול, במרווח אנכי אחד ביניהם */}
        <div className="dsgn__parts">
          <CampaignMap blocks={design.blocks} core={design.mapCore} />

          <div className="s3exercise dsgn__exercise">
            <h3 className="s3sub">{design.exercise.title}</h3>
            <span className="gold-rule gold-rule--sm" aria-hidden="true" />
            <FillBlanks
              bank={design.exercise.bank}
              sentences={design.exercise.sentences}
              hint={design.exercise.hint}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
