import Icon from '../components/Icons/Icons'
import { knowingUnderstanding, infoVsKnowledge } from '../data/chapter1'
/* שלושת חלקי התהליך: הנתונים הגולמיים, מוקד הניתוח והמפה המאורגנת. שלושתם
   SVG בגובה זהה, והמסלול הזהוב יוצא ונכנס בכל אחד באותו גובה — כך שכשהם
   עומדים זה לצד זה הוא רציף */
import knowingArt from '../assets/images/knowing-understanding/knowledge-data.svg'
import lensArt from '../assets/images/knowing-understanding/analysis-lens.svg'
import understandingArt from '../assets/images/knowing-understanding/understanding-map.svg'
import iknImage from '../assets/images/between-information-and-knowledge.png'
import './sections.css'

/* אייקון נורה קווי (24×24) — לשורת "עלינו לזכור" */
function BulbIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
      <path d="M3.6 4.4l1.1 1M20.4 4.4l-1.1 1M1.4 9h1.6M21 9h1.6" />
    </svg>
  )
}

/* שקופיות 6 ו-7 — "בין ידיעה לבין הבנה" ו"בין מידע לידע".

   "בין ידיעה לבין הבנה": תהליך אופקי אחד, הנקרא מימין לשמאל —
   ידיעה ← עיבוד וניתוח ← הבנה. שלושה טורים על אותה רשת: מימין "ידיעה"
   והנתונים הגולמיים, במרכז מוקד הניתוח, ומשמאל "הבנה" והמפה המאורגנת.
   שתי הכותרות וההסברים יושבים באותה שורה של הרשת — ולכן מתחילים בדיוק
   באותו גובה — ורצועת האיורים שמתחתם משותפת לשלושת הטורים, כך שהמסלול
   הזהוב עובר ברצף מן הנתונים, דרך המוקד, אל היעד שבמפה.

   סטטי לחלוטין: בלי כרטיס, קו הפרדה, לחיצה, hover או אנימציה. */
export default function KnowledgeLayers() {
  const [knowing, understanding] = knowingUnderstanding.layers

  const step = (layer) => (
    <div className={`kl__step kl__step--${layer.id}`} key={layer.id}>
      <h3 className="kl__term">
        {/* האייקון ראשון בסדר המקור, ולכן ב-RTL הוא מימין לכותרת */}
        <span className="kl__icon" aria-hidden="true">
          <Icon name={layer.icon} size={34} />
        </span>
        {layer.term}
      </h3>
      <p className="kl__text">{layer.text}</p>
    </div>
  )

  return (
    <>
      <section
        className="section section--white"
        id="knowing-understanding"
        aria-labelledby="knowing-understanding-title"
      >
        <div className="container kl">
          <header className="kl__head">
            <h2 className="section-title" id="knowing-understanding-title">
              {knowingUnderstanding.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            <p className="kl__lead">{knowingUnderstanding.lead}</p>
          </header>

          <div className="kl__flow">
            {step(knowing)}
            {step(understanding)}
            {/* רצועת האיורים: קישוטית, עם תיאור אחד לקורא המסך */}
            <div className="kl__band" role="img" aria-label={knowingUnderstanding.art.alt}>
              <img className="kl__art kl__art--knowing" src={knowingArt} alt="" width="460" height="300" />
              <img className="kl__art kl__art--lens" src={lensArt} alt="" width="330" height="300" />
              <img className="kl__art kl__art--understanding" src={understandingArt} alt="" width="460" height="300" />
            </div>
          </div>

          <div className="kl__note">
            <span className="kl__noteIcon">
              <BulbIcon />
            </span>
            <p className="kl__noteBody">
              <strong className="kl__noteLabel">{knowingUnderstanding.callout.label}</strong>
              <span className="kl__noteText">{knowingUnderstanding.callout.text}</span>
            </p>
          </div>
        </div>
      </section>

      <section
        className="section section--paper"
        id="info-knowledge"
        aria-labelledby="info-knowledge-title"
      >
        <div className="container ikn">
          <div className="ikn__text">
            <h2 className="section-title" id="info-knowledge-title">
              {infoVsKnowledge.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {infoVsKnowledge.paragraphs.map((text, i) => (
              <p className="lead" key={i}>
                {text}
              </p>
            ))}
          </div>

          {/* האיור מלווה את הטקסט ואינו חוזר עליו, ולכן הוא נמסר עם
              תיאור נגיש ולא כ-aria-hidden */}
          <div className="ikn__art">
            <img
              className="ikn__img"
              src={iknImage}
              alt="המחשה של מעבר מנתונים מפוזרים לידע ברור ומגובש"
            />
          </div>
        </div>
      </section>
    </>
  )
}
