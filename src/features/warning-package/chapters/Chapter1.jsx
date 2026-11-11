import * as d from '../data/chapter-1.js'
import { DataTable, Prose, Section, SubHead, TopicLinks, VideoArea } from '../components/parts'
import Explorer from '../interactions/Explorer'
import { CaseStudies, ChoiceRows } from '../interactions/exercises'
import { ArtCaptions, GapChart, ToggleTabs } from '../interactions/visuals'

/* פרק 1 — "מבוא להתרעה" (שקפים 1–28). כאן רק ההרכבה: איזה שקף מוצג
   באיזה מקטע ובאיזה רכיב. כל הטקסט בא מ-data/chapter-1.js. */

const [DETERRENCE, WARNING, DECISION, DEFENCE] = d.principlesQuiz.options
const TYPE_OPTIONS = [...new Set(d.typesQuiz.rows.map((r) => r.answer))]
/* הכיתובים שבתרשים של מודל לניר, לפי סדרם בשקף */
const chartLabels = ([failure, basic, situational, assessment, reality]) => ({ failure, basic, situational, assessment, reality })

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
    { id: 'c1-oct7-a', label: d.oct7a.question, to: 'c1-oct7' },
    { id: 'c1-oct7-b', label: d.oct7b.question, to: 'c1-oct7-b' },
    { id: 'c1-oct7-c', label: d.oct7c.question, to: 'c1-oct7-c' },
  ],
}

function Block({ title, paras, children }) {
  return (
    <>
      <h3 className="wrn-panelTitle">{title}</h3>
      <Prose paras={paras} />
      {children}
    </>
  )
}

export default function Chapter1() {
  const stageNames = d.lanir.stages.map((s) => s.title)

  return (
    <>
      {/* שקפים 2–3 */}
      <Section id="c1-intro" slides={[2, 3]} title={d.intro.title}>
        <Prose paras={d.intro.paras} />
        <TopicLinks title={d.learn.title} items={d.learn.items} />
      </Section>

      {/* שקפים 4–5: הסרטון, ואחריו ארבעת העקרונות סביב מוקד */}
      <Section id="c1-principles" slides={[4, 5]} title={d.principlesVideo.title}>
        <VideoArea title={d.principlesVideo.title} slide={4} />
        <Explorer
          variant="radial"
          label={d.principlesVideo.title}
          center={d.learn.items[3].text}
          groups={[
            {
              items: d.principles.items.map((p) => ({
                label: p.title,
                body: (
                  <Block title={p.title} paras={p.paras}>
                    <p className="wrn-example">{p.example}</p>
                  </Block>
                ),
              })),
            },
          ]}
        />
      </Section>

      {/* שקף 6 */}
      <Section id="c1-principles-quiz" slides={6} title={d.principlesQuiz.title}>
        <Prose paras={d.principlesQuiz.intro} className="wrn-instrBlock" />
        <ChoiceRows
          id="c1-principles-quiz"
          multi
          keyed
          head={[d.principlesQuiz.rowHead]}
          rows={d.principlesQuiz.rows.map((r) => ({
            text: r.text,
            options: d.principlesQuiz.options,
            correct: r.answers.map((a) => d.principlesQuiz.options.indexOf(a)),
          }))}
        />
      </Section>

      {/* שקף 7 */}
      <Section id="c1-warning" slides={7} title={d.warning.title}>
        <Prose paras={d.warning.paras} />
        <SubHead>{d.warning.tableTitle}</SubHead>
        <DataTable caption={d.warning.tableTitle} head={d.warning.head} rows={d.warning.rows} className="wrn-tableWrap--narrow" />
      </Section>

      {/* שקף 8: התרעה במרכז, ושלושת העקרונות האחרים סביבה */}
      <Section id="c1-affinities" slides={8} title={d.affinities.title}>
        <Prose paras={d.affinities.intro} />
        <Explorer
          variant="radial"
          label={d.affinities.title}
          center={WARNING}
          groups={[
            {
              items: d.affinities.items.map((item, i) => ({
                label: [DETERRENCE, DECISION, DEFENCE][i],
                body: <Block title={item.title} paras={item.paras} />,
              })),
            },
          ]}
        />
      </Section>

      {/* שקף 9 */}
      <Section id="c1-types-quiz" slides={9} title={d.typesQuiz.title}>
        <p className="wrn-instr">{d.typesQuiz.intro}</p>
        <ChoiceRows
          id="c1-types-quiz"
          keyed
          head={d.typesQuiz.head}
          rows={d.typesQuiz.rows.map((r) => ({ text: r.text, options: TYPE_OPTIONS, correct: [TYPE_OPTIONS.indexOf(r.answer)] }))}
        />
      </Section>

      {/* שקפים 10–11: שתי ההפתעות כלשוניות, עם תרשים הפער לצדן */}
      <Section id="c1-surprise" slides={[10, 11]} title={d.surprise.title}>
        <Prose paras={d.surprise.paras} />
        <ToggleTabs
          label={d.surprise.title}
          items={d.surpriseTypes.items.map((item, i) => ({
            label: item.title,
            body: (
              <div className="wrn-compare">
                <div>
                  <h3 className="wrn-panelTitle">{item.title}</h3>
                  <Prose paras={item.paras} />
                </div>
                <GapChart
                  focus={i === 0 ? 'basic' : 'situational'}
                  labels={{ basic: d.surpriseTypes.items[0].title, situational: d.surpriseTypes.items[1].title }}
                />
              </div>
            ),
          }))}
        />
      </Section>

      {/* שקף 12 */}
      <Section id="c1-surprise-diff" slides={12} title={d.surpriseDiff.title}>
        <div className="wrn-compare">
          <Prose paras={d.surpriseDiff.paras} />
          <div>
            <GapChart labels={{ basic: d.surpriseDiff.captions[0], situational: d.surpriseDiff.captions[1] }} />
            <div className="wrn-art">
              <h3 className="wrn-art__title">{d.surpriseDiff.captionsTitle}</h3>
              <ul className="wrn-art__lines">
                {d.surpriseDiff.captions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Section>

      {/* שקפים 13–16: ארבעת השלבים כרצף, לפי הסדר שבמצגת */}
      <Section id="c1-lanir" slides={[13, 14, 15, 16]} title={d.lanir.title}>
        <Explorer
          variant="path"
          label={d.lanir.title}
          initial={0}
          steps
          groups={[
            {
              items: d.lanir.stages.map((s, i) => ({
                label: s.title,
                badge: i + 1,
                body: (
                  <div className="wrn-stage" data-source-slide={s.slide}>
                    <div className="wrn-stage__text">
                      <Block title={s.title} paras={s.paras} />
                      <h4 className="wrn-stage__sub">{s.exampleTitle}</h4>
                      <Prose paras={s.example} />
                      <ArtCaptions title={s.artTitle} groups={s.art} />
                    </div>
                    <GapChart labels={chartLabels(s.chart)} stages={stageNames} active={i} caption={s.chartTitle} />
                  </div>
                ),
              })),
            },
          ]}
        />
      </Section>

      {/* שקף 17 */}
      <Section id="c1-failures-video" slides={17} title={d.failuresVideo.title}>
        <VideoArea title={d.failuresVideo.title} slide={17} />
      </Section>

      {/* שקפים 18–23 */}
      <Section id="c1-failures" slides={[18, 19, 20, 21, 22, 23]} title={d.failures.title}>
        <Prose paras={d.failures.paras} className="wrn-instrBlock" />
        <SubHead>{d.failures.listTitle}</SubHead>
        <CaseStudies id="c1-cases" cases={d.failures.cases} />
      </Section>

      {/* שקף 24 — במצגת אין סימון של תשובה נכונה, ולכן הבחירה נשמרת בלי משוב */}
      <Section id="c1-oct7" slides={24} title={d.oct7a.title}>
        <ChoiceRows id="c1-oct7-a" layout="stack" rows={[{ text: d.oct7a.question, options: d.oct7a.options }]} />
      </Section>

      {/* שקף 25 — "ישנן כמה תשובות נכונות", בלי מפתח תשובות במצגת */}
      <Section id="c1-oct7-b" slides={25} title={d.oct7b.title}>
        <p className="wrn-question">{d.oct7b.question}</p>
        <p className="wrn-instr">{d.oct7b.note}</p>
        <ChoiceRows id="c1-oct7-b" multi head={d.oct7b.head} rows={d.oct7b.rows} />
      </Section>

      {/* שקף 26 — המשוב שבמצגת: "תשובות 1 ו-3 נכונות." */}
      <Section id="c1-oct7-c" slides={26} title={d.oct7c.title}>
        <ChoiceRows
          id="c1-oct7-c"
          multi
          keyed
          numbered
          showKey={false}
          layout="stack"
          feedback={d.oct7c.feedback}
          rows={[{ text: d.oct7c.question, options: d.oct7c.options, correct: d.oct7c.correct }]}
        />
      </Section>

      {/* שקפים 27–28 */}
      <Section id="c1-duty" slides={27} title={d.duty.title}>
        <Prose paras={d.duty.paras} />
      </Section>
      <Section id="c1-report" slides={28} title={d.report.title}>
        <Prose paras={d.report.paras} />
      </Section>
    </>
  )
}
