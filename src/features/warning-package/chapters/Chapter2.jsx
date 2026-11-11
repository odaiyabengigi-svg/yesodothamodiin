import * as d from '../data/chapter-2.js'
import { Prose, Section, SubHead, TopicLinks, VideoArea } from '../components/parts'
import Explorer from '../interactions/Explorer'
import { PagedChoice, QuizStepper } from '../interactions/exercises'
import { FourMs, ReadinessBalance, SpaceTimeline } from '../interactions/visuals'
import { ui } from '../data/ui'

/* פרק 2 — "יסודות ההתרעה" (שקפים 29–56). כאן רק ההרכבה; כל הטקסט בא
   מ-data/chapter-2.js. */

/* שם המד השני במאזני המוכנות — צירוף מתוך שקף 35, כפי שהוא כתוב שם */
const COLLECTION = d.space1.paras[0].match(/יכולות האיסוף והמחקר/)[0]

export const meta = {
  hero: d.hero,
  topics: [
    { id: 'c2-intro', label: d.intro.topicsTitle },
    { id: 'c2-basics', label: d.basicsVideo.title },
    { id: 'c2-concepts', label: d.concepts.title },
    { id: 'c2-four-m', label: d.fourM.title },
    { id: 'c2-space', label: d.space1.title },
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

const body = (item) => (
  <>
    <h3 className="wrn-panelTitle">{item.title}</h3>
    <Prose paras={item.paras} />
  </>
)

export default function Chapter2() {
  return (
    <>
      {/* שקף 29 */}
      <Section id="c2-intro" slides={29} label={d.intro.topicsTitle}>
        <Prose paras={d.intro.paras} />
        <p className="wrn-instr">{d.intro.hint}</p>
        <TopicLinks title={d.intro.topicsTitle} items={d.intro.topics} />
      </Section>

      {/* שקפים 30–31 */}
      <Section id="c2-basics" slides={[30, 31]} title={d.basicsVideo.title}>
        <VideoArea title={d.basicsVideo.title} slide={30} />
        <SubHead>{d.language.title}</SubHead>
        <Prose paras={d.language.paras} />
      </Section>

      {/* שקפים 32–33 — במצגת אין סימון של התשובות, ולכן הבחירה נשמרת בלי משוב */}
      <Section id="c2-concepts" slides={[32, 33]} title={d.concepts.title}>
        <PagedChoice id="c2-concepts" pages={d.concepts.pages} />
      </Section>

      {/* שקף 34 */}
      <Section id="c2-four-m" slides={34} title={d.fourM.title}>
        <p className="wrn-lead">{d.fourM.intro}</p>
        <FourMs items={d.fourM.items} />
        <Prose paras={d.fourM.paras} />
      </Section>

      {/* שקף 35 */}
      <Section id="c2-space" slides={35} title={d.space1.title}>
        <SpaceTimeline lanes={d.space1.paras} />
      </Section>

      {/* שקף 36 */}
      <Section id="c2-space-readiness" slides={36} title={d.space2.title}>
        <p className="wrn-lead">{d.space2.lead}</p>
        <ReadinessBalance title={d.space2.readinessTitle} levels={d.space2.levels} meters={[d.space2.readinessTitle, COLLECTION]} />
        <Prose paras={d.space2.paras} />
      </Section>

      {/* שקפים 37–38 */}
      <Section id="c2-four-m-video" slides={[37, 38]} title={d.fourMVideo.title}>
        <VideoArea title={d.fourMVideo.title} slide={37} />
        <SubHead>{d.fourM2.title}</SubHead>
        <p className="wrn-lead">{d.fourM2.intro}</p>
        <FourMs items={d.fourM2.items} />
        <Prose paras={d.fourM2.paras} />
      </Section>

      {/* שקפים 39–43: המדרג האנכי, ולצדו — מחוץ למדרג — "צפי" ו"דג״ש קמ״ן" */}
      <Section id="c2-ladder" slides={[39, 40, 41, 42, 43]} title={d.ladderIntro.title}>
        <Prose paras={d.ladderIntro.paras} />
        <Explorer
          variant="ladder"
          label={d.ladderIntro.title}
          initial={0}
          groups={[
            { items: d.ladder.map((rung, i) => ({ label: rung.title, badge: i + 1, body: <div data-source-slide={rung.slide}>{body(rung)}</div> })) },
            {
              kind: 'beside',
              title: d.beside.title,
              lead: d.beside.lead,
              items: d.beside.items.map((item) => ({ label: item.title, body: <div data-source-slide={d.beside.slide}>{body(item)}</div> })),
            },
          ]}
        />
      </Section>

      {/* שקפים 44–53 */}
      <Section id="c2-quiz" slides={[44, 45, 46, 47, 48, 49, 50, 51, 52, 53]} title={d.quiz.title}>
        <QuizStepper id="c2-quiz" questions={d.quiz.questions} />
      </Section>

      {/* שקף 54 — סרטון בלי כותרת במצגת */}
      <Section id="c2-video" slides={54} label={ui.videoUntitled}>
        <VideoArea slide={54} />
      </Section>

      {/* שקפים 55–56 */}
      <Section id="c2-responsibility" slides={55} title={d.responsibility.title}>
        <Prose paras={d.responsibility.paras} />
      </Section>
      <Section id="c2-authority" slides={56} title={d.authority.title}>
        <Prose paras={d.authority.paras} />
      </Section>
    </>
  )
}
