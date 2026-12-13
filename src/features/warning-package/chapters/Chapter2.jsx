import * as d from '../data/chapter-2.js'
import { Prose, Section, SubHead, VideoArea } from '../components/parts'
import { PagedChoice, QuizStepper } from '../interactions/exercises'
import WarningSpace from './chapter2/WarningSpace'
import WarningLadder from './chapter2/WarningLadder'
import VideoRow from './chapter2/VideoRow'
import FourMGrid from './chapter2/FourMGrid'
import ReadinessGauge from './chapter2/ReadinessGauge'
import { CompassArt } from './chapter2/art'
import { ui } from '../data/ui'
import authorityPhoto from '../assets/authority-levels.webp'
import '../styles/chapter-2.css'
import '../styles/c2-four-m.css'
import '../styles/c2-basics.css'
import '../styles/c2-responsibility.css'
import '../styles/c2-authority.css'

/* פרק 2 — "יסודות ההתרעה" (שקפים 29–56). כאן רק ההרכבה; כל הטקסט בא
   מ-data/chapter-2.js. העיצוב — styles/chapter-2.css (כולו תחת ‎.wrn-c2),
   ו-c2-space.css / c2-ladder.css לשני המקטעים שיש להם קובץ משלהם.

   קונספט: "בניית תמונת התרעה" — לאורך הפרק אותה מערכת: שורת סרטון עם
   עמודה משלימה, תרגולים בכרטיס משימה אחד, ואיורי קו באותה שפה. */

/* שם המד השני במאזני המוכנות — צירוף מתוך שקף 35, כפי שהוא כתוב שם */
const COLLECTION = d.space1.paras[0].match(/יכולות האיסוף והמחקר/)[0]

export const meta = {
  hero: d.hero,
  topics: [
    { id: 'c2-basics', label: d.basicsVideo.title },
    { id: 'c2-concepts', label: d.concepts.title },
    { id: 'c2-space', label: d.space1.title },
    { id: 'c2-four-m', label: d.fourM2.title },
    { id: 'c2-ladder', label: d.ladderIntro.title },
    { id: 'c2-quiz', label: d.quiz.title },
    { id: 'c2-responsibility', label: d.responsibility.title },
    { id: 'c2-authority', label: d.authority.title },
  ],
  exercises: [
    { id: 'c2-concepts', label: d.concepts.title, to: 'c2-concepts' },
    { id: 'c2-quiz', label: d.quiz.title, to: 'c2-quiz' },
  ],
}

/* פסקאות כפי שהן, בסדרן; פסקה אחת או שתיים מקבלות הדגשה טיפוגרפית בלבד:
   lead — פסקת פתיחה בולטת, key — משפט מפתח עם פס זהב */
function Paras({ paras, lead = -1, keyAt = -1 }) {
  return (
    <div className="wrn-prose c2-paras">
      {paras.map((p, i) => (
        <p key={p} className={i === lead ? 'c2-lead' : i === keyAt ? 'c2-key' : undefined}>
          {p}
        </p>
      ))}
    </div>
  )
}

export default function Chapter2() {
  return (
    <>
      {/* שקף 29 ("נושאי הלמידה") הוסר בכוונה — הפרק נפתח ישר בסרטון, כמו
          פרקי "מעגל המודיעין". ראו REMOVED ב-qa/check-content.mjs. */}

      {/* שקפים 30–31: הסרטון לבדו, רחב וממורכז, ומתחתיו עמודת קריאה ממורכזת
          שהטקסט בה מיושר לימין (styles/c2-basics.css) */}
      <Section id="c2-basics" slides={[30, 31]} title={d.basicsVideo.title} className="c2-basics">
        <VideoRow title={d.basicsVideo.title} slide={30} />
        <div className="c2-read">
          <SubHead>{d.language.title}</SubHead>
          <Paras paras={d.language.paras} keyAt={1} />
        </div>
      </Section>

      {/* שקפים 32–33 — בדיקה ומשוב לכל אירוע; מפתח התשובות ב-data/chapter-2.js */}
      <Section id="c2-concepts" slides={[32, 33]} title={d.concepts.title}>
        <PagedChoice id="c2-concepts" pages={d.concepts.pages} terms={d.concepts.terms} />
      </Section>

      {/* שקף 34 — זהה לשקף 38, ולכן מוצג פעם אחת בלבד, במקטע שאחרי הסרטון (למטה) */}

      {/* שקף 35 — שלושה מעגלים באלכסון ומסלול נקודות ביניהם, והטקסט של כל
          מצב ליד המעגל שלו (chapter2/WarningSpace) */}
      <Section id="c2-space" slides={35} title={d.space1.title}>
        <WarningSpace lanes={d.space1.paras} titles={ui.spaceKinds} />
      </Section>

      {/* שקף 36 — המשך "מרחב ההתרעה" באותו נושא (בלי קו מפריד ובלי כותרת חוזרת) */}
      <Section id="c2-space-readiness" slides={36} label={d.space2.title} className="c2-cont">
        <p className="wrn-lead">{d.space2.lead}</p>
        <ReadinessGauge title={d.space2.readinessTitle} levels={d.space2.levels} meters={[d.space2.readinessTitle, COLLECTION]} />
        <Prose paras={d.space2.paras} className="c2-paras" />
      </Section>

      {/* שקף 37: מסך סרטון נפרד — רק הכותרת, קו הזהב והנגן, ממורכזים בגובה
          החלון, וחץ עדין שמסמן שיש המשך (c2-four-m.css) */}
      <Section id="c2-four-m" slides={37} title={d.fourMVideo.title} className="c2-vscreen">
        <VideoArea title={d.fourMVideo.title} slide={37} />
        <svg className="c2-vscreen__more" viewBox="0 0 24 14" aria-hidden="true" focusable="false">
          <path d="M3 3.5l9 7.5 9-7.5" />
        </svg>
      </Section>

      {/* שקף 38 (ושקף 34, שזהה לו) — המשך הנושא, מתחת למסך הסרטון: משפט
          הפתיחה והמצפן, מטריצת ארבעת המ״מים והפסקאות שאחריה */}
      <Section id="c2-four-m-content" slides={[34, 38]} label={d.fourM2.title} className="c2-4m-next">
        <div className="c2-4m-intro">
          <p className="c2-vrow__lead">{d.fourM2.intro}</p>
          <figure className="c2-art-panel">
            <CompassArt label={ui.artCompass} />
          </figure>
        </div>
        <FourMGrid items={d.fourM2.items} label={d.fourM2.title} />
        <Paras paras={d.fourM2.paras} keyAt={1} />
      </Section>

      {/* שקפים 39–43: הטקסט מימין, ומשמאל מסלול אלכסוני עם שלוש תחנות ומתחתיו —
          מחוץ למדרג — "צפי" ו"דג״ש קמ״ן" (chapter2/WarningLadder) */}
      <Section id="c2-ladder" slides={[39, 40, 41, 42, 43]} label={d.ladderIntro.title}>
        <WarningLadder rungs={d.ladder} beside={d.beside} label={d.ladderIntro.title}>
          {/* הכותרת והפסקאות בעמודה הימנית, באותה שורה עם התרשים */}
          <header className="wrn-head">
            <h2 className="section-title wrn-title" id="c2-ladder-title">
              {d.ladderIntro.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
          </header>
          <Prose paras={d.ladderIntro.paras} />
        </WarningLadder>
      </Section>

      {/* שקפים 44–53 */}
      <Section id="c2-quiz" slides={[44, 45, 46, 47, 48, 49, 50, 51, 52, 53]} title={d.quiz.title}>
        <QuizStepper id="c2-quiz" questions={d.quiz.questions} />
      </Section>

      {/* שקפים 54–55: הסרטון של שקף 54 (בלי כותרת במצגת) פותח את הנושא שאחריו —
          כמו שאר הסרטונים בפרק — ולכן הוא מוצג מתחת לכותרת הנושא, לפני
          הפסקאות של שקף 55. סדר התוכן עצמו לא השתנה. הסרטון לבדו בשורה,
          ממורכז, ומתחתיו עמודת קריאה ממורכזת שהטקסט בה מיושר לימין
          (styles/c2-responsibility.css) */}
      <Section id="c2-responsibility" slides={[54, 55]} title={d.responsibility.title} className="c2-resp">
        <VideoArea slide={54} />
        <div className="c2-read">
          <Paras paras={d.responsibility.paras} lead={0} keyAt={2} />
        </div>
      </Section>

      {/* שקף 56: הטקסט בעמודת קריאה, ולצדו צילום הרמות (styles/c2-authority.css) */}
      <Section id="c2-authority" slides={56} title={d.authority.title} className="c2-last">
        <div className="c2-split">
          <Paras paras={d.authority.paras} lead={0} keyAt={3} />
          <figure className="c2-photo c2-split__art">
            <img src={authorityPhoto} alt={ui.altAuthority} width="1448" height="1086" loading="lazy" decoding="async" />
          </figure>
        </div>
      </Section>
    </>
  )
}
