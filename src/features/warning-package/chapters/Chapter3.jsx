import * as d from '../data/chapter-3.js'
import { DataTable, Prose, Section, SubHead, VideoArea, rich } from '../components/parts'
import Explorer from '../interactions/Explorer'
import { FlightExercise, ShoppingExercise } from '../interactions/exercises'
import orgChart from '../assets/slide-71-org-chart.png'
import timeline from '../assets/slide-72-timeline.png'
import SignsModel from './chapter3/SignsModel'
import LearnOverview from './chapter3/LearnOverview'

/* פרק 3 — "איך חוקרים התרעה" (שקפים 57–78). כאן רק ההרכבה; כל הטקסט בא
   מ-data/chapter-3.js. */

/* שתי התמונות המקוריות מן המצגת (ppt/media/image1–2), כפי שהן. הטקסט
   שבתוכן הוא חלק מן התמונה המקורית; ה-alt מתאר את מה שרואים בה. */
const TOOL_IMAGES = {
  org: {
    src: orgChart,
    width: 527,
    height: 542,
    alt: 'דוגמה לתרשים ארגוני: תיבת "קבלת החלטות" למעלה, ומתחתיה שתי קבוצות — "מפקדים גזרתיים" ו"מפקדים מקצועיים" — ובסוף "פעילי חוליות מחץ". חיצים שחורים מסמנים קשר היררכי, וחיצים אדומים דו-כיווניים מסמנים ממשקים.',
  },
  timeline: {
    src: timeline,
    width: 559,
    height: 402,
    alt: 'דוגמה לתרשים זמנים: ציר זמנים מ-10 בדצמבר עד 31 בדצמבר, עם סימון "היום" ב-24 בדצמבר ו"ביצוע" ב-31 בדצמבר. מעל הציר אירועים בצבעים לפי מקרא: אירוע מרכזי, מידע קיים במסגרת הפרשייה, מידע שייתכן וקשור לפרשייה, פעילות כוחותינו, פעילות גורמים אחרים וצפי מודיעיני.',
  },
}

export const meta = {
  hero: d.hero,
  /* המקטע הראשון (סרטון הפתיחה) אינו נושא בתפריט — אליו מוביל חץ הגלילה */
  first: 'c3-open',
  topics: [
    { id: 'c3-how', label: d.how.title },
    { id: 'c3-signs', label: d.signsVideo.title },
    { id: 'c3-traits', label: d.traits.title },
    { id: 'c3-usage', label: d.usage.title },
    { id: 'c3-exercise', label: d.exerciseTitle.title },
    { id: 'c3-process', label: d.process.title },
    { id: 'c3-tools', label: d.tools[0].title },
    { id: 'c3-wording', label: d.wording.title },
    { id: 'c3-dissemination', label: d.dissemination.title },
    { id: 'c3-validation', label: d.validation.title },
    { id: 'c3-summary', label: d.summary.title },
  ],
  exercises: [
    { id: 'c3-shopping', label: d.shopping.scenario, to: 'c3-exercise' },
    { id: 'c3-flight', label: d.flight.intro, to: 'c3-flight' },
  ],
}

const titled = (item) => (
  <>
    <h3 className="wrn-panelTitle">{item.title}</h3>
    <Prose paras={item.paras} />
  </>
)

/* בלוקי שלב בתהליך: פסקה, או רשימה (עם רשימת משנה, כמו בשלב ד׳) */
function Blocks({ blocks }) {
  return (
    <div className="wrn-prose">
      {blocks.map((b, i) =>
        b.p ? (
          <p key={i}>{b.p}</p>
        ) : (
          <ul key={i} className="bullets wrn-bullets">
            {b.ul.map((item) => (
              <li key={item.text}>
                {item.text}
                {item.sub ? (
                  <ul className="bullets bullets--teal wrn-bullets wrn-bullets--sub">
                    {item.sub.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  )
}

export default function Chapter3() {
  return (
    <>
      {/* שקף 57: סרטון הפתיחה (הכותרת שלו היא כותרת השקף) */}
      <Section id="c3-open" slides={57} label={d.heroVideo.title}>
        <VideoArea title={d.heroVideo.title} slide={57} />
      </Section>

      {/* שקף 58 */}
      <Section id="c3-how" slides={58} title={d.how.title}>
        <Prose paras={d.how.paras} />
      </Section>

      {/* שקף 59 — טקסט מימין, המחשה משמאל; הנושאים רשימה סטטית (chapter3/LearnOverview) */}
      <Section id="c3-learn" slides={59} title={d.learn.title} className="c3-lo">
        <Prose paras={d.learn.paras} />
        <LearnOverview items={d.learn.topics} />
      </Section>

      {/* שקפים 60–61 */}
      <Section id="c3-signs" slides={[60, 61]} title={d.signsVideo.title}>
        <VideoArea title={d.signsVideo.title} slide={60} />
        <SignsModel title={d.signsModel.title} paras={d.signsModel.paras} />
      </Section>

      {/* שקף 62: סימנים שמובילים לזיהוי פעולה עתידית; כל מאפיין נפתח */}
      <Section id="c3-traits" slides={62} title={d.traits.title}>
        <Prose paras={d.traits.paras} />
        <Explorer
          variant="chain"
          label={d.traits.title}
          initial={0}
          groups={[{ items: d.traits.items.map((t, i) => ({ label: t.title, badge: i + 1, body: titled(t) })) }]}
        />
      </Section>

      {/* שקף 63 — הטבלה ריקה במצגת, והיא נשארת ריקה */}
      <Section id="c3-usage" slides={63} title={d.usage.title}>
        <Prose paras={d.usage.before} />
        <DataTable caption={d.usage.title} head={d.usage.head} rows={d.usage.rows} className="wrn-tableWrap--blank" />
        <Prose paras={d.usage.after} />
      </Section>

      {/* שקף 64 — דוגמת שוד הבנק; תאים ריקים נשארים ריקים */}
      <Section id="c3-bank" slides={64} title={d.bank.title}>
        <Prose paras={d.bank.paras} />
        <DataTable caption={d.bank.paras[1]} head={d.bank.head} rows={d.bank.rows} />
      </Section>

      {/* שקפים 65–67: היציאה לקניות. המשוב (שקף 67) מוצג רק אחרי טעות */}
      <Section id="c3-exercise" slides={[65, 66, 67]} title={d.exerciseTitle.title}>
        <div className="wrn-prose wrn-instrBlock">
          {d.shopping.intro.map((p) => (
            <p key={p}>{rich(p)}</p>
          ))}
        </div>
        <SubHead>{d.shopping.scenarioTitle}</SubHead>
        <p className="wrn-lead">{d.shopping.scenario}</p>
        <ShoppingExercise id="c3-shopping" data={d.shopping} feedback={d.shoppingFeedback} />
      </Section>

      {/* שקף 68: הטיסה לחו"ל */}
      <Section id="c3-flight" slides={68} title={d.flight.title}>
        <p className="wrn-lead">{d.flight.intro}</p>
        <FlightExercise id="c3-flight" items={d.flight.items} />
      </Section>

      {/* שקפים 69–70: ארבעת השלבים על טבעת מחזורית; אחרי שלב ד׳ חוזרים לשלב א׳ */}
      <Section id="c3-process" slides={[69, 70]} title={d.process.title}>
        <p className="wrn-lead">{d.process.lead}</p>
        <Explorer
          variant="cycle"
          label={d.process.title}
          initial={0}
          steps
          loop
          groups={[
            {
              items: d.process.stages.map((s) => ({
                label: s.title,
                body: (
                  <>
                    <h3 className="wrn-panelTitle">{s.title}</h3>
                    <Blocks blocks={s.blocks} />
                  </>
                ),
              })),
            },
          ]}
        />
        <div className="wrn-note" data-source-slide={d.process.dynamic.slide}>
          <Prose paras={d.process.dynamic.paras} />
        </div>
      </Section>

      {/* שקפים 71–72: התוכן המקורי, ולצדו התמונה המקורית מן המצגת */}
      <Section id="c3-tools" slides={[71, 72]} title={d.tools[0].title}>
        {d.tools.map((tool) => {
          const image = TOOL_IMAGES[tool.image]
          return (
            <div key={tool.slide} className="wrn-tool" data-source-slide={tool.slide}>
              <div className="wrn-tool__text">
                <SubHead>{tool.sub}</SubHead>
                <Prose paras={tool.paras} />
              </div>
              <figure className="wrn-tool__figure">
                <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
              </figure>
            </div>
          )
        })}
      </Section>

      {/* שקף 73: הדילמה — "מצד אחד" מול "מצד שני" */}
      <Section id="c3-wording" slides={73} title={d.wording.title}>
        <p className="wrn-lead">{d.wording.paras[0]}</p>
        <div className="wrn-dilemma">
          <p className="wrn-dilemma__side">{d.wording.paras[1]}</p>
          <span className="wrn-dilemma__mid" aria-hidden="true" />
          <p className="wrn-dilemma__side">{d.wording.paras[2]}</p>
        </div>
      </Section>

      {/* שקף 74 */}
      <Section id="c3-kinds" slides={74} title={d.kinds.title}>
        <p className="wrn-lead">{d.kinds.lead}</p>
        <div className="wrn-pair">
          {d.kinds.items.map((item) => (
            <div key={item.title} className="wrn-pair__col">
              {titled(item)}
            </div>
          ))}
        </div>
      </Section>

      {/* שקף 75: שתי הדוגמאות המלאות, המודיעינית מימין והאג״מית משמאל */}
      <Section id="c3-dissemination" slides={75} title={d.dissemination.title}>
        <p className="wrn-lead">{d.dissemination.lead}</p>
        <SubHead>{d.dissemination.exampleTitle}</SubHead>
        <div className="wrn-docs">
          {d.dissemination.docs.map((doc) => (
            <figure key={doc.label} className="wrn-doc">
              <figcaption className="wrn-doc__label">{doc.label}</figcaption>
              <div className="wrn-doc__sheet">
                {doc.lines.map((line, i) => (
                  <p key={i} className={`wrn-doc__line wrn-doc__line--${i}`}>
                    {line}
                  </p>
                ))}
                <p className="wrn-doc__body">{doc.body}</p>
              </div>
            </figure>
          ))}
        </div>
      </Section>

      {/* שקפים 76–77 */}
      <Section id="c3-validation" slides={[76, 77]} title={d.validation.title}>
        <Prose paras={d.validation.paras} />
        <ol className="wrn-checks">
          {d.validation.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <Prose paras={d.validation.after} />
      </Section>

      {/* שקף 78 */}
      <Section id="c3-summary" slides={78} title={d.summary.title}>
        <Prose paras={d.summary.paras} />
      </Section>
    </>
  )
}
