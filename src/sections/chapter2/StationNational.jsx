import IdentityCard from '../../components/IdentityCard/IdentityCard'
import { national } from '../../data/chapter2'
import nationalImage from '../../assets/images/national-intelligence-map.webp'
import './chapter2.css'

/* הכותרת מעל שני טורים: מימין חמשת הסעיפים של כרטיס הזהות, ומשמאל
   התצלום — מפת ישראל והאזור ממבט אווירי, קווי הקישור שנמתחים בין מוקדי
   האור, ועיר בתחתיתה. התצלום בגובה הסעיפים בדיוק, מ"מה מטרתו?" ועד סוף
   "בעימות צבאי"; השאלות מתחת לשניהם. הפריסה כולה ב-chapter2.css
   (‎.natl), ו-IdentityCard המשותף אינו משתנה. ב-RTL הטור הראשון בגריד
   הוא הימני, ולכן סדר המקור בלבד קובע ואין צורך בכלל היפוך.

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

          <IdentityCard data={national} tone="navy" layout="open" padNumbers />
        </div>

        <div className="natl__art" aria-hidden="true">
          <img className="natl__img" src={nationalImage} alt="" width="1122" height="1402" decoding="async" />
        </div>
      </div>
    </section>
  )
}
