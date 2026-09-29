import { levels } from '../../data/chapter2'
import './chapter2.css'

/* שקופית 4 — רמות המודיעין.

   ארבע הרמות מלמעלה למטה, כסדר הפירמידה שבשקופית, במסלול השלבים
   שכבר קיים בפרק (‎.fsteps — המסלול של "מודיעין לבניין כוח"): מספר
   בעיגול, שם הרמה, וקו דק אחד שמחבר ביניהן. אין כאן שכבת הסבר: בשקופית
   יש לכל רמה שם בלבד. */
export default function StationLevels() {
  return (
    <section className="section section--white" id={levels.id} aria-labelledby="ch2-levels-title">
      <div className="container">
        <header className="st__head">
          <h2 className="section-title" id="ch2-levels-title">
            {levels.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
        </header>

        <ol className="fsteps">
          {levels.items.map((item, i) => (
            <li className="fstep" key={item.id}>
              <span className="fstep__num ltr-num">{i + 1}</span>
              <div className="fstep__body">
                <h3 className="fstep__head">{item.title}</h3>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
