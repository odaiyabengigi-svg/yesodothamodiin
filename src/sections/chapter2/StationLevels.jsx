import { levels } from '../../data/chapter2'
import levelsImage from '../../assets/images/ch2-levels.webp'
import './chapter2.css'

/* שקופית 4 — רמות המודיעין.

   כותרת, קו זהב ומשפט משנה מימין, ומתחתם איור אחד שלם של ארבע
   הרמות — מהגלובוס של המודיעין הלאומי ועד סמן המיקום של המודיעין
   המבצעי. האיור הוא הקובץ "רמות המודיעין_ מהתמונה לזירה" כשהכותרת
   שהייתה צרובה בראשו נחתכה ממנו (היא מוצגת כאן כטקסט), ולכן אין
   לשחזר את הרמות ב-HTML ואין לעטוף אותן בכרטיסים. */
const alt = `ארבע רמות המודיעין, מהרחבה אל הממוקדת: ${levels.items
  .map((item, i) => `${i + 1}. ${item.title}`)
  .join(', ')}`

/* בטלפון האיור השלם קטן מכדי שהכיתוב שבו ייקרא, ולכן הוא מוצג שם
   כרצועה נגללת של ארבעה חלונות — רמה אחת בכל חלון, מאותו קובץ עצמו.
   המספרים הם הקצה השמאלי של כל רמה בקובץ (רוחבו 1672), לפי סדר
   הרמות: הלאומי בימין הקובץ והמבצעי בשמאלו. כל חלון ברוחב 410. */
const TILE_W = 410
const TILE_X = [1210, 815, 445, 30]
const tileStyle = (x) => ({
  backgroundImage: `url(${levelsImage})`,
  backgroundSize: `${(1672 / TILE_W) * 100}% auto`,
  backgroundPosition: `${(x / (1672 - TILE_W)) * 100}% 50%`,
})

export default function StationLevels() {
  return (
    <section className="section section--white" id={levels.id} aria-labelledby="ch2-levels-title">
      <div className="container">
        <header className="st__head lvls__head">
          <h2 className="section-title" id="ch2-levels-title">
            {levels.title}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          <p className="lead st__intro">{levels.subtitle}</p>
        </header>

        <figure className="lvls__figure">
          <img className="lvls__img" src={levelsImage} alt={alt} width="1672" height="564" decoding="async" />
        </figure>

        {/* טלפון בלבד (ראו chapter2.css) — במסך רחב הרצועה מוסתרת */}
        <ul className="lvls__strip" aria-label={levels.title}>
          {levels.items.map((item, i) => (
            <li
              className="lvls__tile"
              key={item.id}
              role="img"
              aria-label={`${i + 1}. ${item.title}`}
              style={tileStyle(TILE_X[i])}
            />
          ))}
        </ul>
      </div>
    </section>
  )
}
