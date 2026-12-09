import { Fragment } from 'react'
import Icon from '../../../../components/Icons/Icons'
import { Prose, SubHead } from '../../components/parts'

/* ---------- אבני תצוגה של פרק 3 ----------
   כל הרכיבים כאן מציגים טקסט מן המצגת כפי שהוא, בסדר שלו — רק הפריסה
   וההיררכיה משתנות. פיצול מחרוזת (למשל מספר הצעד, "מצד אחד,") נעשה
   לתצוגה בלבד, והטקסט המלא נשאר רצוף ב-DOM. */

/* ---- כלים מסייעים (שקפים 71–72): הטקסט מימין, התמונה המקורית משמאל ----
   שתי התמונות באותו רוחב — הרוחב הטבעי של הצרה שבהן, כך שאף אחת אינה
   מוגדלת (ומיטשטשת) */
export function ToolRows({ tools, images }) {
  const width = Math.min(...tools.map((tool) => images[tool.image].width))
  return (
    <div className="c3-tools" style={{ '--c3-img-w': `${width}px` }}>
      {tools.map((tool) => {
        const image = images[tool.image]
        return (
          <article key={tool.slide} className="c3-tool" data-source-slide={tool.slide}>
            <div className="c3-tool__text">
              <SubHead>{tool.sub}</SubHead>
              <Prose paras={tool.paras} />
            </div>
            <figure className="c3-tool__fig">
              <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
            </figure>
          </article>
        )
      })}
    </div>
  )
}

/* "מצד אחד," / "מצד שני," — הפתיחה מודגשת, והטקסט כולו נשאר רצוף */
function leadIn(text) {
  const m = text.match(/^(מצד \S+,)(\s[\s\S]*)$/)
  if (!m) return text
  return (
    <>
      <strong className="c3-dilemma__lead">{m[1]}</strong>
      {m[2]}
    </>
  )
}

/* ---- הדילמה (שקף 73): שני צדדים, וביניהם מאזניים ---- */
export function Dilemma({ sides }) {
  return (
    <div className="c3-dilemma">
      {sides.map((side, i) => (
        <Fragment key={side}>
          {i ? (
            <span className="c3-dilemma__mid" aria-hidden="true">
              <Icon name="scale" size={30} />
            </span>
          ) : null}
          <p className={`c3-dilemma__side c3-dilemma__side--${i ? 'b' : 'a'}`}>{leadIn(side)}</p>
        </Fragment>
      ))}
    </div>
  )
}

/* ---- סוגי ניסוחים (שקף 74): שתי עמודות, והשורות המקבילות מיושרות ----
   כל עמודה היא subgrid של הרשת המשותפת, ולכן הפסקה השנייה של הניסוח
   המודיעיני עומדת מול הפסקה השנייה של הניסוח האג״מי, וכן הלאה. */
export function KindsCompare({ items }) {
  const rows = 1 + Math.max(...items.map((it) => it.paras.length))
  return (
    <div className="c3-kinds" style={{ '--c3-rows': rows }}>
      {items.map((item, i) => (
        <section key={item.title} className={`c3-kind c3-kind--${i ? 'ops' : 'intel'}`}>
          <h3 className="c3-kind__title">{item.title}</h3>
          {item.paras.map((p) => (
            <p key={p} className="c3-kind__row">
              {p}
            </p>
          ))}
        </section>
      ))}
    </div>
  )
}

/* השוואת מילים בין שני נוסחים (LCS): מילה שאינה ברצף המשותף מסומנת.
   הרווחים נשמרים כפי שהם, ומילים מסומנות סמוכות מתאחדות לסימון אחד. */
function diffMarks(text, other) {
  const tokens = text.split(/(\s+)/)
  const words = tokens.filter((t, i) => i % 2 === 0)
  const others = other.split(/\s+/)
  const n = words.length
  const m = others.length
  const lcs = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) lcs[i][j] = words[i] === others[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
  const changed = new Array(n).fill(true)
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (words[i] === others[j]) {
      changed[i] = false
      i += 1
      j += 1
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) i += 1
    else j += 1
  }
  const out = []
  let run = null
  tokens.forEach((t, k) => {
    const isWord = k % 2 === 0
    const mark = isWord ? changed[k / 2] : changed[(k - 1) / 2] && changed[(k + 1) / 2]
    if (mark) {
      run = run ?? []
      run.push(t)
    } else {
      if (run) out.push(<mark key={`m${k}`} className="c3-doc__diff">{run.join('')}</mark>)
      run = null
      out.push(t)
    }
  })
  if (run) out.push(<mark key="mEnd" className="c3-doc__diff">{run.join('')}</mark>)
  return out
}

/* ---- הפצת מדרג ההתרעה (שקף 75): שני מסמכים — המודיעיני מימין והאג״מי
   משמאל. המילים שבהן שני הנוסחים נבדלים זה מזה מסומנות בעדינות. ---- */
export function DocsCompare({ docs }) {
  return (
    <div className="c3-docs">
      {docs.map((doc, i) => {
        const other = docs[1 - i]?.body ?? doc.body
        const [org, phone, kind, stamp, version] = doc.lines
        return (
          <figure key={doc.label} className={`c3-doc c3-doc--${i ? 'ops' : 'intel'}`}>
            <figcaption className="c3-doc__label">{doc.label}</figcaption>
            <div className="c3-doc__sheet">
              <div className="c3-doc__head">
                <p className="c3-doc__org">{org}</p>
                <p className="c3-doc__meta">{phone}</p>
                <p className="c3-doc__kind">{kind}</p>
                <p className="c3-doc__meta">{stamp}</p>
                <p className="c3-doc__version">{version}</p>
              </div>
              <p className="c3-doc__body">{diffMarks(doc.body, other)}</p>
            </div>
          </figure>
        )
      })}
    </div>
  )
}

/* ---- תיקוף מדרג ההתרעה (שקפים 76–77) ----
   הצעדים — רצף ממוספר על קו אנכי אחד. המספר הוא חלק מן הטקסט ("1. …"),
   ולכן הוא מוצג כפי שהוא ("1.") בעיגול שעל הקו, והטקסט שאחריו לצדו. */
export function CheckSteps({ steps }) {
  return (
    <ol className="c3-steps">
      {steps.map((step) => {
        const m = step.match(/^(\d+\.)\s+([\s\S]*)$/)
        return (
          <li key={step} className="c3-step">
            {m ? (
              <>
                <span className="c3-step__num">{m[1]}</span> <span className="c3-step__text">{m[2]}</span>
              </>
            ) : (
              <span className="c3-step__text">{step}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* פסקאות שאחרי הצעדים: פסקה שפותחת ב"שימו לב" מוצגת כהערה בולטת */
export function ProseWithNotes({ paras }) {
  return paras.map((p) =>
    /^שימו לב/.test(p) ? (
      <div key={p} className="c3-callout">
        <span className="c3-callout__icon" aria-hidden="true">
          <Icon name="flag" size={20} />
        </span>
        <p>{p}</p>
      </div>
    ) : (
      <Prose key={p} paras={[p]} />
    ),
  )
}

/* ---- לסיכום (שקף 78): המשפט הפותח, ומתחתיו ארבע התובנות ברשת ---- */
export function Takeaways({ paras }) {
  const [opening, ...points] = paras
  return (
    <>
      <p className="c3-sum__lead">{opening}</p>
      <ul className="c3-sum">
        {points.map((p) => (
          <li key={p} className="c3-sum__item">
            {p}
          </li>
        ))}
      </ul>
    </>
  )
}
