import Icon from '../components/Icons/Icons'
import { chapterOpening, lessonMap } from '../data/chapter1'
import './sections.css'

/* שקופיות 2 ו-3 — "הקדמה" ושלושת נושאי הלמידה — במסך אחד.
   שני חלקים מאוזנים, וקו זהב אנכי דק ביניהם: מימין הכותרת והטקסט,
   ומשמאל ציר אנכי של שלושת הנושאים. בכל נושא, מימין לשמאל: הכותרת
   ושורת ההסבר, עיגול האייקון שיושב על הציר, והתמונה העגולה. ב-RTL
   הטור הראשון בגריד הוא הימני, ולכן סדר המקור בלבד קובע ואין צורך
   בכלל היפוך.

   איור הרקע שהיה כאן ירד: הוא נפרש על אותו שטח שבו יושבים שלושת
   הנושאים, ולכן קווי הטופוגרפיה, סימוני המפה והנקודות שלו עברו
   מאחורי הכותרות, ורכס השטח שבתחתיתו נקרא כמלבן ירקרק ריק מתחת
   לפריט האחרון. גיליון הרקע של העמוד נשאר כשהוא.

   הכותרת "מה נלמד?" והקו שלצדה ירדו לפי הנחיה מפורשת, ושלושת
   הנושאים נקראים ישירות מן המסלול. אין כאן כרטיסייה, מסגרת, רקע
   נפרד, כפתור או נקודת לחיצה. */
export default function ChapterIntro() {
  return (
    <section
      className="section section--white"
      id="chapter-intro"
      aria-labelledby="chapter-intro-title"
    >
      <div className="container ch1intro">
        <div className="ch1intro__text">
          <h2 className="section-title" id="chapter-intro-title">
            {chapterOpening.introTitle}
          </h2>
          <span className="gold-rule" aria-hidden="true" />
          {chapterOpening.paragraphs.map((text, i) => (
            <p className="ch1intro__p" key={i}>
              {text}
            </p>
          ))}
        </div>

        <div className="lpath">
          <ol className="lpath__list">
            {lessonMap.doors.map((door) => (
              <li className="lpath__item" key={door.id}>
                <div className="lpath__body">
                  <h3 className="lpath__title">{door.title}</h3>
                  <p className="lpath__note">{door.note}</p>
                </div>
                <span className="lpath__node" aria-hidden="true">
                  <Icon name={door.icon} size={22} />
                </span>
                {/* התמונה דקורטיבית: הכותרת שלצדה אומרת את מה שהיא מראה */}
                <img className="lpath__img" src={door.image} alt="" aria-hidden="true" />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
