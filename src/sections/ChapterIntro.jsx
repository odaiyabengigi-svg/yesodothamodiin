import Icon from '../components/Icons/Icons'
import { chapterOpening, lessonMap } from '../data/chapter1'
import './sections.css'

/* איור הרקע של המסלול — דקורטיבי בלבד.
   קווי טופוגרפיה, רכס בגוון כחול-אפור בהיר, מגדל תצפית קטן, משקפת,
   סימוני מפה וקואורדינטות ונקודות ניווט דקות. הכול בקווים בלבד,
   בשקיפות נמוכה ובצבעי האתר, כדי שישתלב ברקע השמנת ולא ייקרא
   כתמונה נפרדת שמתחרה בטקסט.

   ‏aria-hidden ו-pointer-events: none — אין בו מידע ואין בו פעולה. */
function PathBackdrop() {
  return (
    <svg
      className="lpath__art"
      viewBox="0 0 520 660"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {/* קווי טופוגרפיה */}
      <g className="lpath__contour">
        <path d="M-20 108C70 76 156 128 238 104s154-72 246-44" />
        <path d="M-20 140C74 106 160 160 242 136s150-70 250-40" />
        <path d="M-20 172C78 136 164 192 246 168s146-68 254-36" />
        <path d="M-20 384c96-40 178 18 266-10s158-74 246-40" />
        <path d="M-20 416c100-42 182 20 270-8s154-72 242-38" />
        <path d="M-20 448c104-44 186 22 274-6s150-70 238-36" />
      </g>

      {/* רכס השטח בתחתית */}
      <g className="lpath__ridge">
        <path d="M-20 592l104-86 62 50 86-96 74 66 58-44 156 96v122H-20z" />
        <path d="M-20 626l120-72 74 46 78-70 96 60 172-38v110H-20z" />
      </g>

      {/* מגדל תצפית */}
      <g className="lpath__ink">
        <path d="M372 236v-58M404 236v-58M374 178h28M370 196h36M378 156h16l-3 22h-10z" />
        <path d="M382 150h8v-10h-8z" />
      </g>

      {/* משקפת */}
      <g className="lpath__ink">
        <circle cx="104" cy="300" r="15" />
        <circle cx="140" cy="300" r="15" />
        <path d="M119 294h6M108 285h8M136 285h8" />
      </g>

      {/* סימוני מפה וקואורדינטות */}
      <g className="lpath__mark">
        <path d="M60 60v20M50 70h20" />
        <path d="M440 520v18M431 529h18" />
        <path d="M296 344v16M288 352h16" />
        <path d="M188 496v14M181 503h14" />
        <path d="M24 214h26M24 222h14" />
        <path d="M462 296h30M462 304h16" />
      </g>

      {/* נקודות ניווט */}
      <g className="lpath__dot">
        <circle cx="86" cy="150" r="2.5" />
        <circle cx="226" cy="222" r="2" />
        <circle cx="330" cy="120" r="2.5" />
        <circle cx="150" cy="404" r="2" />
        <circle cx="398" cy="424" r="2.5" />
        <circle cx="262" cy="560" r="2" />
        <circle cx="70" cy="548" r="2.5" />
        <circle cx="452" cy="176" r="2" />
      </g>
    </svg>
  )
}

/* שקופיות 2 ו-3 — "הקדמה" ושלושת נושאי הלמידה — במסך אחד.
   שני חלקים מאוזנים: מימין הכותרת והטקסט, ומשמאל מסלול למידה אנכי
   המשולב באיור. ב-RTL הטור הראשון בגריד הוא הימני, ולכן סדר המקור
   בלבד קובע ואין צורך בכלל היפוך.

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
          <PathBackdrop />

          <ol className="lpath__list">
            {lessonMap.doors.map((door) => (
              <li className="lpath__item" key={door.id}>
                <span className="lpath__node" aria-hidden="true">
                  <Icon name={door.icon} size={22} />
                </span>
                <div className="lpath__body">
                  <h3 className="lpath__title">{door.title}</h3>
                  <p className="lpath__note">{door.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
