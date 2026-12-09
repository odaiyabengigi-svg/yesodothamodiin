import * as d from '../data/chapter-1.js'
import { VideoArea, rich } from '../components/parts'
import { ui } from '../data/ui'
import { Paras, Sec, goldQuotes, splitFirstSentence } from './chapter1/base'
import { AffinityMap, CaseTimeline, LanirModel, SurpriseLenses, TypeCards, WarningDialogue } from './chapter1/interactive'
import { Oct7Tasks, StatementStepper } from './chapter1/exercises'
import SecurityCompass from './chapter1/SecurityCompass'
import PrinciplesTable from './chapter1/PrinciplesTable'
import { DutyRadar } from './chapter1/DutyRadar'
/* מפת ישראל הזוהרת — חיתוך מן התמונה שהמשתמש צירף (src/assets/images/
   "מבוא למודיעין_ מפת ישראל זוהרת.png"), 576×790, בלי שינוי בתוכן התמונה */
import introArt from '../assets/intro-israel-map.webp'
/* מפת ההתרעה — הקובץ המקורי (1672×941), כמות שהוא */
import affinitiesArt from '../../../assets/images/שלוש הזיקות להתרעה.png'
/* "ההבדל בין הפתעה בסיסית למצבית" — שתי שכבות מפה על שולחן ניתוח:
   הערכת המודיעין והמציאות בפועל, שני המסלולים והפער ביניהם. חיתוך מן
   האיור שהמשתמש צירף (588×538); התוויות הן חלק מן האיור */
import surpriseGapArt from '../assets/surprise-gap-maps.webp'
import '../styles/chapter-1.css'
import '../styles/c1-surprise-diff.css'
import '../styles/c1-duty-radar.css'
import '../styles/c1-duty-reveal.css'
import '../styles/c1-principles-video.css'
import '../styles/c1-compass.css'

/* פרק 1 — "מבוא להתרעה" (שקפים 1–28). כאן רק ההרכבה: איזה שקף מוצג
   באיזה מקטע ובאיזה רכיב. כל הטקסט בא מ-data/chapter-1.js, מילה במילה;
   הרכיבים והעיצוב של הפרק נמצאים ב-chapters/chapter1 וב-styles/chapter-1.css
   (הפרקים 2 ו-3 אינם משתמשים בהם). */

const [DETERRENCE, , DECISION, DEFENCE] = d.principlesQuiz.options
const WARNING = d.principlesQuiz.options[1]
const TYPE_OPTIONS = [...new Set(d.typesQuiz.rows.map((r) => r.answer))]
/* הפסקאות שמקבלות הדגשה טיפוגרפית — לפי מקומן בשקף, לא לפי נוסחן */
const INTRO_KEY = 1 // "העיסוק בהתרעה נוגע לשירות והצלת חיי אדם." — המשפט הראשון בפסקה
const WARNING_KEY = d.warning.paras.length - 1 // "אין התרעה בחלל ריק…"
const DUTY_KEY = 3 // "זו איננה זכותכם אלא חובתכם האישית."
/* תיאור האיור לקורא מסך — התוויות שבאיור ומה שהוא מראה */
const SURPRISE_GAP_ALT =
  'שתי שכבות מפה על שולחן ניתוח: המפה התחתונה, הכחולה הכהה, היא הערכת המודיעין, והמפה העליונה, הטורקיזית, היא המציאות בפועל. שני מסלולים יוצאים מאותה נקודה ומתרחקים זה מזה בהדרגה. טבעת זהב על המסלול הטורקיזי מסמנת הפתעה מצבית, וסוגר זהב בין נקודות הסיום מסמן פער הולך וגדל — הפתעה בסיסית.'

export const meta = {
  hero: d.hero,
  topics: [
    { id: 'c1-intro', label: d.intro.title },
    { id: 'c1-principles', label: d.principlesVideo.title },
    { id: 'c1-warning', label: d.warning.title },
    { id: 'c1-affinities', label: d.affinities.title },
    { id: 'c1-surprise', label: d.surprise.title },
    { id: 'c1-lanir', label: d.lanir.title },
    { id: 'c1-failures-video', label: d.failuresVideo.title },
    { id: 'c1-oct7', label: d.oct7a.title },
    { id: 'c1-duty', label: d.duty.title },
    { id: 'c1-report', label: d.report.title },
  ],
  exercises: [
    { id: 'c1-principles-quiz', label: d.principlesQuiz.title, to: 'c1-principles-quiz' },
    { id: 'c1-types-quiz', label: d.typesQuiz.title, to: 'c1-types-quiz' },
    { id: 'c1-cases', label: d.failures.title, to: 'c1-failures' },
    { id: 'c1-oct7-a', label: d.oct7a.question, to: 'c1-oct7-a' },
    { id: 'c1-oct7-b', label: d.oct7b.question, to: 'c1-oct7-b' },
    { id: 'c1-oct7-c', label: d.oct7c.question, to: 'c1-oct7-c' },
  ],
}

export default function Chapter1() {
  const [keyLead, keyRest] = splitFirstSentence(d.intro.paras[INTRO_KEY])

  return (
    <>
      {/* שקף 2 — המבוא: הטקסט מימין, ההמחשה משמאל */}
      <Sec id="c1-intro" slides={2} title={d.intro.title} titleInside className="c1-intro">
        <div className="c1-intro__grid">
          <div className="c1-intro__text">
            <h2 className="c1-title" id="c1-intro-title">
              {d.intro.title}
            </h2>
            <div className="c1-prose">
              {d.intro.paras.map((p, i) =>
                i === INTRO_KEY ? (
                  <p key={i} className="c1-keyline">
                    <strong className="c1-keyline__lead">{keyLead}</strong>
                    {keyRest}
                  </p>
                ) : (
                  <p key={i}>{rich(p)}</p>
                ),
              )}
            </div>
          </div>
          <figure className="c1-intro__art">
            <img src={introArt} alt={ui.altIntro} width="576" height="790" loading="lazy" decoding="async" />
          </figure>
        </div>
      </Sec>

      {/* שקפים 4–5: הסרטון, ואחריו ארבעת העקרונות סביב מוקד */}
      {/* שקף 4 — מסך נפרד לסרטון: הכותרת והנגן בלבד. המזהה c1-principles
          נשאר כאן, כי אליו מפנה הנושא בתפריט הצד. */}
      <Sec id="c1-principles" slides={4} titleInside className="c1-vscreen">
        <div className="c1-vscreen__in">
          <h2 className="c1-title" id="c1-principles-title">
            {d.principlesVideo.title}
          </h2>
          <div className="c1-vscreen__player">
            <VideoArea title={d.principlesVideo.title} slide={4} />
          </div>
        </div>
      </Sec>

      {/* שקף 5 — ארבעת העקרונות כ"מצפן ביטחוני", במסך שאחרי הסרטון */}
      <Sec id="c1-principles-content" slides={5} titleInside className="c1-principles-content">
        <SecurityCompass title={d.learn.items[3].text} hint={ui.choosePrinciple} center={d.learn.items[3].text} items={d.principles.items} />
      </Sec>

      {/* שקף 6 — כל שמונת ההיגדים בטבלה אחת, ארבעת העקרונות כעמודות */}
      <Sec id="c1-principles-quiz" slides={6} title={d.principlesQuiz.title} tone="paper" className="c1-quiz">
        <Paras paras={d.principlesQuiz.intro} className="c1-instr" />
        <PrinciplesTable
          id="c1-principles-quiz"
          caption={d.principlesQuiz.title}
          statementLabel={d.principlesQuiz.rowHead}
          principles={d.principlesQuiz.options.map((label, i) => ({ id: ['deterrence', 'warning', 'decision', 'defense'][i], label }))}
          rows={d.principlesQuiz.rows.map((r, i) => ({
            id: `s${i + 1}`,
            statement: r.text,
            correct: r.answers.map((a) => d.principlesQuiz.options.indexOf(a)),
          }))}
        />
      </Sec>

      {/* שקף 7 — ההתרעה, וסוגי ההתרעות */}
      <Sec id="c1-warning" slides={7} title={d.warning.title} className="c1-warning">
        <Paras paras={d.warning.paras.slice(0, WARNING_KEY)} className="c1-prose--wide" />
        <WarningDialogue text={d.warning.paras[WARNING_KEY]} center={ui.warningDialogueCenter} link={ui.warningDialogueLink} />
        <div className="c1-typesBlock">
          <h3 className="c1-typesBlock__title">{d.warning.tableTitle}</h3>
          <TypeCards head={d.warning.head} rows={d.warning.rows} />
        </div>
      </Sec>

      {/* שקף 8: התרעה במרכז, ושלושת העקרונות האחרים סביבה */}
      <Sec id="c1-affinities" slides={8} title={d.affinities.title} tone="navy" className="c1-affinities">
        <Paras paras={d.affinities.intro} className="c1-prose--wide" />
        {/* מפת ההתרעה — דקורטיבית (המלל כולו בתרשים ובהסבר). במסך רחב היא
            העמודה השמאלית של המקטע (50%), ושום רכיב אינו עולה עליה; במסך
            צר — שורה מלאה מתחת לפתיח. בחירת פריט אינה משנה אותה. */}
        <img
          className="c1-aff-visual"
          src={affinitiesArt}
          alt=""
          aria-hidden="true"
          width="1672"
          height="941"
          decoding="async"
        />
        <AffinityMap label={d.affinities.title} center={WARNING} nodeLabels={[DETERRENCE, DECISION, DEFENCE]} items={d.affinities.items} />
      </Sec>

      {/* שקף 9 — נוסח אחד בכל פעם */}
      <Sec id="c1-types-quiz" slides={9} title={d.typesQuiz.title} tone="paper" className="c1-quiz">
        <p className="c1-instr">{d.typesQuiz.intro}</p>
        <StatementStepper
          id="c1-types-quiz"
          persist={false}
          title={d.typesQuiz.title}
          label={d.typesQuiz.head[0]}
          optionsLabel={d.typesQuiz.head[1]}
          rows={d.typesQuiz.rows.map((r) => ({ text: r.text, options: TYPE_OPTIONS, correct: [TYPE_OPTIONS.indexOf(r.answer)] }))}
        />
      </Sec>

      {/* שקפים 10–11: הטקסט, ושתי ההפתעות כשתי עדשות */}
      {/* הכותרת והפסקאות בתוך הרכיב — בעמודת הטקסט שליד המצפן */}
      <Sec id="c1-surprise" slides={[10, 11]} title={d.surprise.title} titleInside className="c1-surprise">
        <SurpriseLenses label={d.surprise.title} items={d.surpriseTypes.items} title={d.surprise.title} titleId="c1-surprise-title" intro={d.surprise.paras} />
      </Sec>

      {/* שקף 12 — הפסקאות, והתרשים עם הכיתובים שבאיור */}
      <Sec id="c1-surprise-diff" slides={12} title={d.surpriseDiff.title} className="c1-diff">
        <div className="c1-split">
          <Paras paras={d.surpriseDiff.paras} />
          <figure className="c1-diffArt" aria-labelledby="c1-diff-figure">
            <figcaption className="c1-diffArt__title" id="c1-diff-figure">
              {d.surpriseDiff.captionsTitle}
            </figcaption>
            <img className="c1-diffArt__img" src={surpriseGapArt} alt={SURPRISE_GAP_ALT} width="588" height="538" loading="lazy" decoding="async" />
          </figure>
        </div>
      </Sec>

      {/* שקפים 13–16: ארבעת השלבים על ציר התפתחות, לפי הסדר שבמצגת */}
      <Sec id="c1-lanir" slides={[13, 14, 15, 16]} title={d.lanir.title} tone="paper" className="c1-lanirSec">
        <LanirModel id="c1-lanir-stage" label={d.lanir.title} stages={d.lanir.stages} />
      </Sec>

      {/* שקף 17 — הסרטון, ישירות על רקע העמוד */}
      <Sec id="c1-failures-video" slides={17} title={d.failuresVideo.title}>
        <VideoArea title={d.failuresVideo.title} slide={17} />
      </Sec>

      {/* שקפים 18–23 — מקרי הבוחן על ציר זמן */}
      <Sec id="c1-failures" slides={[18, 19, 20, 21, 22, 23]} title={d.failures.title} className="c1-failures">
        <Paras paras={d.failures.paras} className="c1-instr" />
        <h3 className="c1-sub">{d.failures.listTitle}</h3>
        <CaseTimeline id="c1-cases" cases={d.failures.cases} />
      </Sec>

      {/* שקפים 24–26 — שלוש המשימות, אחת בכל פעם. לשקפים 24 ו-25 אין במצגת
          מפתח תשובות; המשוב של שקף 26 ("תשובות 1 ו-3 נכונות.") מוצג אחרי הבדיקה */}
      <Sec id="c1-oct7" slides={[24, 25, 26]} title={d.oct7a.title} titleInside tone="paper" className="c1-oct7">
        <Oct7Tasks
          zoneId="c1-oct7"
          headingId="c1-oct7-title"
          tasks={[
            { id: 'c1-oct7-a', slide: d.oct7a.slide, title: d.oct7a.title, question: d.oct7a.question, options: d.oct7a.options },
            { id: 'c1-oct7-b', slide: d.oct7b.slide, title: d.oct7b.title, question: d.oct7b.question, note: d.oct7b.note, head: d.oct7b.head, rows: d.oct7b.rows },
            { id: 'c1-oct7-c', slide: d.oct7c.slide, title: d.oct7c.title, question: d.oct7c.question, options: d.oct7c.options, correct: d.oct7c.correct, feedback: d.oct7c.feedback },
          ]}
        />
      </Sec>

      {/* שקף 27 — רצועת נייבי מלאה */}
      <Sec id="c1-duty" slides={27} title={d.duty.title} tone="navy" className="c1-duty" revealAt={0.18} after={<DutyRadar />}>
        <div className="c1-prose c1-prose--wide">
          {d.duty.paras.map((p, i) =>
            i === DUTY_KEY ? (
              <p key={i} className="c1-pull">
                {p}
              </p>
            ) : (
              <p key={i}>{goldQuotes(p)}</p>
            ),
          )}
        </div>
      </Sec>

      {/* שקף 28 — מקטע הסיום: מסמך אחריות, עם פס זהב בצד */}
      <Sec id="c1-report" slides={28} title={d.report.title} className="c1-report">
        <Paras paras={d.report.paras} className="c1-prose--wide" />
      </Sec>
    </>
  )
}
