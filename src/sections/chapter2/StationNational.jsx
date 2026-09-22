import IdentityCard from '../../components/IdentityCard/IdentityCard'
import { national } from '../../data/chapter2'
import globeImage from '../../assets/images/ch2-national-globe.webp'
import './chapter2.css'

/* שני טורים: מימין כל תוכן המסך — הכותרת וכרטיס הזהות — ומשמאל איור
   הגלובוס. ב-RTL הטור הראשון בגריד הוא הימני, ולכן סדר המקור בלבד
   קובע ואין צורך בכלל היפוך.

   האיור דקורטיבי: כל מה שהוא מראה כתוב ממילא בטקסט שלצידו, ולכן הוא
   נמסר כ-aria-hidden ובלי alt במקום לקבל תיאור שאינו מן הפרק. */
export default function StationNational() {
  return (
    <section
      className="section section--white st--open"
      id={national.id}
      aria-labelledby="ch2-national-title"
    >
      <div className="container natl">
        <div className="natl__main">
          <header className="st__head">
            <h2 className="section-title" id="ch2-national-title">
              {national.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
          </header>

          <IdentityCard data={national} tone="navy" layout="open" />
        </div>

        <div className="natl__art" aria-hidden="true">
          <img className="natl__img" src={globeImage} alt="" />
        </div>
      </div>
    </section>
  )
}
