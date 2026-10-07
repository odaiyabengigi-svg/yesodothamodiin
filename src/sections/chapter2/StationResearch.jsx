import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../../components/Icons/Icons'
import { strategicResearch as sr } from '../../data/chapter2'
import './chapter2.css'

/* שקופית 11 — המחקר האסטרטגי, בשני שלבים זה מתחת לזה.

   למעלה: מהו המחקר האסטרטגי — שתי שורות הפתיחה, מטרתו, למי הוא מיועד,
   כיצד הוא ממלא את מטרתו ומה הניתוח בוחן — כרצף אנכי על מלוא הרוחב,
   שקווים דקים מפרידים בין חלקיו. בלי איור לצידו.

   למטה: שלוש הזוויות שמהן מתבצע הניתוח — שלושה עיגולים גדולים באותה
   שורה, בקו מתאר דק ובלי מילוי. בראש כל עיגול אייקון בעיגול קטן, ונתיב
   זהב מעוגל עובר בין שלושת האייקונים. ב-RTL הטור הראשון בגריד הוא
   הימני, ולכן סדר המקור — סדר הקובץ — הוא גם הסדר מימין לשמאל.

   בלי כרטיסים, רקעים או צללים, ובלי מצב, לחיצה, אקורדיון או אנימציה:
   כל התוכן גלוי עם טעינת העמוד. */

/* "לדוגמא: ..." — המילה שלפני הנקודתיים מודגשת ויושבת בשורה משלה,
   והדוגמה מתחתיה. הטקסט עצמו לא משתנה; רק הפיצול לשני רכיבים. */
const splitExample = (text) => {
  const m = text.match(/^(\S+:)\s*([\s\S]*)$/)
  return m ? [m[1], m[2]] : [null, text]
}

/* הנתיב שבין שלושת האייקונים: קשת אחת בין כל שניים סמוכים, שנקודת
   הבקרה שלה מורמת מעל האמצע ביניהם — כך הקו עולה מעל הפער שבין
   העיגולים ואינו חוצה אותם. נקודת זהב יושבת בראש כל קשת. */
const LIFT = 0.16

export default function StationResearch() {
  const orbitRef = useRef(null)
  const badgeRefs = useRef([])
  const [route, setRoute] = useState(null)

  const measure = useCallback(() => {
    const orbit = orbitRef.current
    if (!orbit) return
    const box = orbit.getBoundingClientRect()
    const pts = badgeRefs.current.filter(Boolean).map((el) => {
      const b = el.getBoundingClientRect()
      return { x: b.left + b.width / 2 - box.left, y: b.top + b.height / 2 - box.top }
    })
    const arcs = []
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i]
      const c = pts[i + 1]
      const span = Math.hypot(c.x - a.x, c.y - a.y)
      const ctrl = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 - span * LIFT }
      arcs.push({
        d: `M ${a.x} ${a.y} Q ${ctrl.x} ${ctrl.y} ${c.x} ${c.y}`,
        dot: { x: 0.25 * a.x + 0.5 * ctrl.x + 0.25 * c.x, y: 0.25 * a.y + 0.5 * ctrl.y + 0.25 * c.y },
      })
    }
    setRoute({ w: box.width, h: box.height, arcs })
  }, [])

  useLayoutEffect(() => {
    measure()
    const orbit = orbitRef.current
    if (!orbit || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(orbit)
    return () => ro.disconnect()
  }, [measure])

  // גופנים שנטענים אחרי הרינדור משנים את מידות העיגולים — מודדים שוב
  useEffect(() => {
    if (!document.fonts) return undefined
    let alive = true
    document.fonts.ready.then(() => {
      if (alive) measure()
    })
    return () => {
      alive = false
    }
  }, [measure])

  return (
    <section className="section section--cream" id={sr.id} aria-labelledby="ch2-research-title">
      <div className="container srch">
        <div className="srch__top">
          <div className="srch__main">
            <h2 className="section-title" id="ch2-research-title">
              {sr.title}
            </h2>
            <span className="gold-rule" aria-hidden="true" />
            {sr.openers.map((text) => (
              <p className="srch__opener" key={text}>
                {text}
              </p>
            ))}

            {sr.rows.map((r) => (
              <div className="srch__row" key={r.id}>
                <h3 className="srch__rowTitle">
                  <span className="srch__icon" aria-hidden="true">
                    <Icon name={r.icon} size={20} />
                  </span>
                  {r.label}
                </h3>
                <p className="srch__rowText">{r.text}</p>
              </div>
            ))}

            <div className="srch__row">
              <h3 className="srch__rowTitle">
                <span className="srch__icon" aria-hidden="true">
                  <Icon name={sr.examineIcon} size={20} />
                </span>
                {sr.examineTitle}
              </h3>
              <ul className="srch__examine">
                {sr.examine.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="srch__lenses">
          <h3 className="srch__lensesTitle">{sr.lensesTitle}</h3>
          <span className="gold-rule gold-rule--sm" aria-hidden="true" />

          <div className="srch__orbit" ref={orbitRef}>
            {/* הנתיב ונקודות הזהב — קישוט בלבד */}
            {route ? (
              <svg
                className="srch__route"
                width={route.w}
                height={route.h}
                viewBox={`0 0 ${route.w} ${route.h}`}
                aria-hidden="true"
                focusable="false"
              >
                {route.arcs.map((a) => (
                  <g key={a.d}>
                    <path className="srch__routeLine" d={a.d} />
                    <circle className="srch__routeDot" cx={a.dot.x} cy={a.dot.y} r="3.5" />
                  </g>
                ))}
              </svg>
            ) : null}

            <ul className="srch__circles">
              {sr.lenses.map((l, i) => {
                const [lead, example] = splitExample(l.example)
                return (
                  <li className={`srch__circle srch__circle--${i + 1}`} key={l.id}>
                    <span
                      className="srch__badge"
                      aria-hidden="true"
                      ref={(el) => {
                        badgeRefs.current[i] = el
                      }}
                    >
                      <Icon name={l.icon} size={22} />
                    </span>
                    {/* שני הצפים חוסמים את מה שמחוץ לעיגול, והטקסט זורם
                        ביניהם לאורך הקו המעוגל */}
                    <div className="srch__circleBody">
                      <i className="srch__wrap srch__wrap--l" aria-hidden="true" />
                      <i className="srch__wrap srch__wrap--r" aria-hidden="true" />
                      <h4 className="srch__circleTitle">{l.title}</h4>
                      <p className="srch__circleText">{l.text}</p>
                      <p className="srch__circleText srch__circleExample">
                        {lead ? <strong className="srch__exampleLead">{lead}</strong> : null}
                        {lead ? ' ' : null}
                        {example}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
