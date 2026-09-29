import MiniCheck from '../../components/MiniCheck/MiniCheck'
import { forceBuilding as fb } from '../../data/chapter2'
import forceImage from '../../assets/images/modiin_force_building_visual.png'
import './chapter2.css'

/* שקופית 10 — "מודיעין לבניין כוח- תרגול".

   אותה קומפוזיציה: התוכן בימין ותצלום דקורטיבי בשמאל, שנמסך אל רקע
   העמוד כך שהשניים נקראים כיחידה אחת. בקובץ המקור הנושא הזה הוא
   התרגול בלבד — התרחיש ושאלת הקלסרים — ולכן במקום מסלול חמשת השלבים
   יושב כאן התרגול, ברכיב התרגול הקיים של הפרק (MiniCheck). */
export default function StationForce() {
  return (
    <section className="section section--paper" id={fb.id} aria-labelledby="ch2-force-title">
      <div className="container fbuild">
        <div className="fbuild__main">
          <header className="st__head">
            <h2 className="section-title" id="ch2-force-title">
              {fb.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {fb.paragraphs.map((text) => (
              <p className="lead st__intro" key={text}>
                {text}
              </p>
            ))}
          </header>

          <MiniCheck data={fb.check} />
        </div>

        <div className="fbuild__art" aria-hidden="true">
          <img className="fbuild__img" src={forceImage} alt="" loading="lazy" />
        </div>
      </div>
    </section>
  )
}
