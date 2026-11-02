import Screen, { ScreenHead } from '../components/Screen'
import { Blocks, Term } from '../components/Text'
import { media } from '../data/media'
import { topicVisuals } from '../data/topics'
import { bidi } from '../components/Bidi'
import IntroScreen from './IntroScreen'

/* מסכי ההסבר — כותרת, טקסט וויזואל מקור. כל סוג מסך בפריסה שמתאימה
   לתוכן שלו, באותה שפה: כותרת וקו זהב, טקסט פתוח על רקע העמוד, וכרטיס
   רק במקום שבו יש היררכיה אמיתית. */

const tid = (s) => `${s.id}-title`

/* ---------- הסבר כללי: טקסט, ולפעמים תרשים לצדו ----------
   layout: 'intro' — מסך המבוא של הפרק, בפריסה משלו (IntroScreen.jsx) */
export function ContentScreen({ screen: s }) {
  if (s.layout === 'intro') return <IntroScreen screen={s} />
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className={`icy-content${s.aside ? ' icy-content--aside' : ''}`}>
        <div className="icy-content__main">
          <div className="icy-flow">
            <Blocks blocks={s.body} />
          </div>
        </div>
        {s.aside ? (
          <div className="icy-content__aside">
            <Blocks blocks={[s.aside]} />
          </div>
        ) : null}
      </div>
    </Screen>
  )
}

/* ---------- "לחצו על כל נושא להרחבה" (שקף 4) ----------
   ארבעה כרטיסים אנכיים: תמונת אווירה למעלה, אייקון עגול בתפר שבין התמונה
   לאזור הכחול, שם הנושא, וכפתור חץ קטן. הכרטיס כולו הוא הקישור למקטע.
   הוויזואל והאייקון של כל נושא — ב-data/topics.js */

/* האייקונים: line-art בזהב, viewBox 24, קו אחד בעובי אחיד */
const TOPIC_ICONS = {
  /* שכבות — בסיס ומבנה */
  layers: (
    <>
      <path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16 8.5 4.5 8.5-4.5" />
    </>
  ),
  /* מצפן — כיוון ותהליך */
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.6 8.4-2.2 5-5 2.2 2.2-5 5-2.2Z" />
      <path d="M12 2.2v1.6M12 20.2v1.6M2.2 12h1.6M20.2 12h1.6" />
    </>
  ),
  /* מסמך, תרשים וזכוכית מגדלת — בחינה וניתוח */
  analysis: (
    <>
      <path d="M13 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21H10" />
      <path d="M13 3v4h4M13 3l4 4v2.5" />
      <path d="M8 16.5v-2.5M10.5 16.5v-5M13 11.5v-1" />
      <circle cx="16" cy="16" r="3.2" />
      <path d="m18.3 18.3 2.4 2.4" />
    </>
  ),
  /* גלגל שיניים וחצים מעגליים — תהליך ושינוי */
  process: (
    <>
      <circle cx="12" cy="12" r="2.4" />
      <path d="M12 7.7v1.4M12 14.9v1.4M7.7 12h1.4M14.9 12h1.4M8.95 8.95l1 1M14.05 14.05l1 1M8.95 15.05l1-1M14.05 9.95l1-1" />
      <path d="M4.3 10.2A8 8 0 0 1 18.4 6.6" />
      <path d="M18.6 3.6v3.2h-3.2" />
      <path d="M19.7 13.8A8 8 0 0 1 5.6 17.4" />
      <path d="M5.4 20.4v-3.2h3.2" />
    </>
  ),
}

function TopicIcon({ name }) {
  return (
    <span className="icy-topic__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        {TOPIC_ICONS[name]}
      </svg>
    </span>
  )
}

export function TopicsScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="icy-hint">{s.hint}</p>
      <ul className="icy-topics">
        {s.items.map((item) => {
          const visual = topicVisuals[item.target]
          return (
            <li key={item.target}>
              <a className="icy-topic" href={`#${item.target}`}>
                {/* תמונת אווירה בלבד (alt ריק) — שם הנושא כתוב בכרטיס */}
                <span className="icy-topic__media">
                  <img
                    className="icy-topic__img"
                    src={visual.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: visual.position, '--topic-img-tone': visual.tone }}
                  />
                </span>
                <span className="icy-topic__body">
                  <TopicIcon name={visual.icon} />
                  <span className="icy-topic__label">{item.label}</span>
                  {/* כפתור החץ — קישוט בלבד: הכרטיס כולו הוא הקישור. ב-RTL
                      "קדימה" הוא שמאלה */}
                  <span className="icy-topic__go" aria-hidden="true">
                    <svg viewBox="0 0 24 24" focusable="false">
                      <path d="m14.5 7-5 5 5 5" />
                    </svg>
                  </span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </Screen>
  )
}

/* ---------- "מה נלמד" (שקפים 35, 50) ---------- */
export function LearnScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <ul className="icy-learn">
        {s.items.map((item) => (
          <li className="icy-learn__item" key={item}>
            {item}
          </li>
        ))}
      </ul>
    </Screen>
  )
}

/* ---------- משפט סיכום בלי כותרת (שקף 31) ---------- */
export function StatementScreen({ screen: s }) {
  return (
    <Screen screen={s} label={s.a11yLabel}>
      <blockquote className="icy-statement">
        {s.paragraphs.map((p, i) => (
          <p key={p} className={i === s.paragraphs.length - 1 ? 'icy-statement__last' : undefined}>
            {bidi(p)}
          </p>
        ))}
      </blockquote>
    </Screen>
  )
}

/* ---------- הידעת? (שקף 32) — התצלום שבשקף לצד הטקסט ---------- */
export function DidYouKnowScreen({ screen: s }) {
  const img = media[s.image.key]
  return (
    <Screen screen={s} titleId={tid(s)}>
      <div className="icy-know">
        <figure className="icy-know__photo">
          <img src={img.src} width={img.width} height={img.height} alt={s.image.alt} loading="lazy" />
        </figure>
        <div className="icy-know__body">
          <ScreenHead id={tid(s)} title={s.title} />
          {s.paragraphs.map((p) => (
            <p className="icy-p" key={p}>
              {bidi(p)}
            </p>
          ))}
          <p className="icy-know__note">{bidi(s.note)}</p>
        </div>
      </div>
    </Screen>
  )
}

/* ---------- בעידן המידע (שקף 28) — ארבעה אתגרים ---------- */
export function ChallengesScreen({ screen: s }) {
  const img = media[s.image.key]
  return (
    <Screen screen={s} titleId={tid(s)}>
      <div className="icy-challengesHead">
        <div>
          <ScreenHead id={tid(s)} title={s.title} />
          <p className="lead icy-lead">{bidi(s.lead)}</p>
        </div>
        <figure className="icy-challengesHead__img">
          <img src={img.src} width={img.width} height={img.height} alt={s.image.alt} loading="lazy" />
        </figure>
      </div>
      <ul className="icy-challenges">
        {s.items.map((item) => (
          <li className="icy-challenge" key={item.title}>
            <h3 className="icy-challenge__title">{bidi(item.title)}</h3>
            <p className="icy-challenge__text">{bidi(item.challenge)}</p>
            <p className="icy-challenge__label">{item.meaningLabel}</p>
            <p className="icy-challenge__meaning">{bidi(item.meaning)}</p>
          </li>
        ))}
      </ul>
    </Screen>
  )
}

/* ---------- "האם מכונה יכולה...?" (שקף 30) ---------- */
export function MachineScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="icy-line">{bidi(s.lead)}</p>
      <p className="icy-p icy-machine__intro">{s.intro}</p>
      <ul className="icy-machine">
        {s.questions.map((q) => (
          <li className="icy-machine__q" key={q}>
            {q}
          </li>
        ))}
      </ul>
    </Screen>
  )
}

/* ---------- המקור לאיסוף (שקפים 36–38) ----------
   שלושת המקורות על רצף אחד — גלוי, חצי גלוי, חשאי — כפי ששלוש הכותרות
   מסדרות אותם. הרצף מסמן את המקור הנוכחי; התוויות שעליו הן החלק של כל
   כותרת שאחרי הקו המפריד. */
const SCALE = ['גלוי', 'חצי גלוי', 'חשאי']
export function SourceTypeScreen({ screen: s }) {
  const [label, value] = splitExample(s.example)
  return (
    <Screen screen={s} titleId={tid(s)}>
      <div className="icy-source">
        <div className="icy-source__main">
          <ScreenHead id={tid(s)} title={s.title} />
          {s.paragraphs.map((p) => (
            <p className="icy-p" key={p}>
              {bidi(p)}
            </p>
          ))}
        </div>
        <aside className="icy-source__side">
          <ol className="icy-scale" aria-hidden="true">
            {SCALE.map((name, i) => (
              <li key={name} className={`icy-scale__step${i === s.scale ? ' is-on' : ''}`}>
                {name}
              </li>
            ))}
          </ol>
          <p className="icy-example">
            <span className="icy-example__label">{label}</span>
            <span className="icy-example__value">{bidi(value)}</span>
          </p>
        </aside>
      </div>
    </Screen>
  )
}

/* "דוגמא: רשתות חברתיות" — התווית והערך, בלי שינוי בטקסט */
function splitExample(text) {
  const i = text.indexOf(':')
  return i < 0 ? ['', text] : [text.slice(0, i + 1), text.slice(i + 1)]
}

/* ---------- שיטת איסוף (שקפים 40–43) — הגדרה, ויתרונות מול חסרונות ---------- */
export function MethodScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="lead icy-lead">{bidi(s.intro)}</p>
      {s.subs ? (
        <ul className="icy-subs">
          {s.subs.map((sub) => (
            <li className="icy-sub" key={sub}>
              <Term text={sub} sep={s.subTerm} />
            </li>
          ))}
        </ul>
      ) : null}
      <div className="icy-proscons">
        <section className="icy-pc icy-pc--pros" aria-label={s.prosLabel}>
          <h3 className="icy-pc__title">{s.prosLabel}</h3>
          <ul className="icy-pc__list">
            {s.pros.map((p) => (
              <li key={p}>
                <Term text={p} sep={s.term} />
              </li>
            ))}
          </ul>
        </section>
        <section className="icy-pc icy-pc--cons" aria-label={s.consLabel}>
          <h3 className="icy-pc__title">{s.consLabel}</h3>
          <ul className="icy-pc__list">
            {s.cons.map((p) => (
              <li key={p}>
                <Term text={p} sep={s.term} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Screen>
  )
}

/* ---------- שלושת המרכיבים (שקף 51) ---------- */
export function ComponentsScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="lead icy-lead">{s.lead}</p>
      <ol className="icy-parts">
        {s.items.map((item, i) => (
          <li className="icy-part" key={item}>
            <span className="icy-part__num" aria-hidden="true">
              {i + 1}
            </span>
            <span className="icy-part__text">{item}</span>
          </li>
        ))}
      </ol>
      <p className="icy-line">{s.closing}</p>
    </Screen>
  )
}

/* ---------- נתונים, מידע, ידע, תבונה (שקף 52) ----------
   הפירמידה של השקף משמאל, וארבע הרמות מימין. בשקף התוויות Tacit
   ו-Explicit יושבות משני צידי קו שחוצה את הפירמידה מתחת לרמה העליונה. */
export function DikwScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className="icy-dikw">
        <div className="icy-dikw__text">
          <p className="lead icy-lead">{s.lead}</p>
          <ol className="icy-levels">
            {s.levels.map((lvl, i) => (
              <li className="icy-level" key={lvl.name}>
                <h3 className="icy-level__name">
                  <span className="icy-level__num">{i + 1}.</span> {bidi(lvl.name)}
                </h3>
                <p className="icy-level__text">{lvl.text}</p>
              </li>
            ))}
          </ol>
        </div>
        {/* הפירמידה ושתי התוויות שבשקף: Tacit משמאל ו-Explicit מימין, על
            קו מקווקו שחוצה את הפירמידה מתחת לרמה העליונה. התוויות הן טקסט
            בתוך ה-SVG — כך הן נשארות במקומן בכל גודל. */}
        <figure className="icy-pyramid">
          <svg viewBox="-110 -10 726 340" aria-hidden="true" focusable="false">
            {s.pyramid.map((name, i) => (
              <g key={name} className={`icy-pyramid__tier icy-pyramid__tier--${i}`}>
                <polygon points={tierPoints(i)} />
                <text x="253" y={i * 80 + (i === 0 ? 62 : 50)} textAnchor="middle">
                  {name}
                </text>
              </g>
            ))}
            <line className="icy-pyramid__divide" x1="-100" y1="80" x2="606" y2="80" />
            {/* כל תווית בשתי שורות, כדי שתיכנס לצד הפירמידה */}
            <PyramidLabel text={s.tacit} x={-100} anchor="start" />
            <PyramidLabel text={s.explicit} x={606} anchor="end" />
          </svg>
        </figure>
      </div>
      <p className="icy-think">
        <span className="icy-think__label">{s.question.label}</span> {s.question.text}
      </p>
    </Screen>
  )
}

/* שכבה i בפירמידה של 506×320 — כמידות ה-SmartArt בשקף: ארבע שכבות של 80,
   ורוחב שגדל ב-126.5 בכל שכבה. מרווח של 3 בין שכבה לשכבה. */
function tierPoints(i) {
  const half = (y) => (253 * y) / 320
  const y0 = i === 0 ? 0 : i * 80 + 3
  const y1 = (i + 1) * 80
  return `${253 - half(y0)},${y0} ${253 + half(y0)},${y0} ${253 + half(y1)},${y1} ${253 - half(y1)},${y1}`
}

/* תווית לצד הפירמידה: המילה הראשונה בשורה אחת ושאר התווית בשנייה,
   מעל הקו המקווקו */
function PyramidLabel({ text, x, anchor }) {
  const [first, ...rest] = text.split(' ')
  return (
    <text className="icy-pyramid__label" x={x} y="44" textAnchor={anchor} direction="ltr">
      <tspan x={x}>{first}</tspan>
      <tspan x={x} dy="26">
        {rest.join(' ')}
      </tspan>
    </text>
  )
}

/* ---------- סיבות (שקף 53) — אין בשקף כותרת ---------- */
export function ReasonsScreen({ screen: s }) {
  return (
    <Screen screen={s} label={s.a11yLabel}>
      <p className="icy-line icy-reasons__lead">{s.lead}</p>
      <ul className="icy-reasons">
        {s.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Screen>
  )
}

/* ---------- גישת מחקר (שקפים 54–55) — הגדרה ושתי דוגמאות ---------- */
export function ApproachScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <p className="lead icy-lead">{s.lead}</p>
      <div className="icy-approach">
        <h3 className="icy-approach__name">{bidi(s.name)}</h3>
        <p className="icy-approach__def">{s.definition}</p>
        <div className="icy-examples">
          {s.examples.map((ex) => (
            <div className="icy-ex" key={ex.label}>
              <p className="icy-ex__label">{ex.label}</p>
              <p className="icy-ex__text">{ex.text}</p>
            </div>
          ))}
        </div>
      </div>
    </Screen>
  )
}

/* ---------- טבלת השוואה (שקף 56) ----------
   בטלפון כל שורה נפרשת לכרטיס; שם העמודה מוצג בתוך התא (data-label) */
export function TableScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className="icy-table">
        <table>
          <thead>
            <tr>
              <td aria-hidden="true" />
              {s.columns.map((c) => (
                <th scope="col" key={c}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.rows.map(([head, ...cells]) => (
              <tr key={head}>
                <th scope="row">{head}</th>
                {cells.map((c, i) => (
                  <td key={c} data-label={s.columns[i]}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Screen>
  )
}

/* ---------- הגדרות (שקפים 63–65) — המונח מודגש בתחילת כל שורה ---------- */
export function DefinitionsScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <ul className="icy-defs">
        {s.items.map((item) => (
          <li className="icy-def" key={item}>
            <Term text={item} sep={s.term} className="icy-def__term" />
          </li>
        ))}
      </ul>
    </Screen>
  )
}

/* ---------- לסיכום (שקף 76) ---------- */
export function SummaryScreen({ screen: s }) {
  return (
    <Screen screen={s} titleId={tid(s)}>
      <ScreenHead id={tid(s)} title={s.title} />
      <div className="icy-summary">
        {s.paragraphs.map((p, i) => (
          <p className={i === s.paragraphs.length - 1 ? 'icy-summary__last' : 'icy-p'} key={p}>
            {p}
          </p>
        ))}
      </div>
    </Screen>
  )
}

/* ---------- שקף ריק (59) — סימון הסיווג בלבד ---------- */
export function EmptyScreen({ screen: s }) {
  return <Screen screen={s} label={`שקף ${s.slide}`} className="icy-screen--bare" />
}
