import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../../components/Icons/Icons'

/* מפת התפוקות — מסך "מודיעין מבצעי / טקטי".

   מעגל במרכז ("תפוקות המודיעין") ותפוקות סביבו, כל אחת צומת: עיגול
   אייקון דק וכותרת לצידו, ומתחתיהם פסוקית ההמשך כשיש כזו. אין כרטיסים,
   רקעים או צללים — הרקע הטופוגרפי של העמוד נראה דרך המפה.

   הפריסה היא רשת בשלושה טורים ושלוש שורות (ראו ‎.outmap ב-chapter3.css):
   המעגל בטור האמצעי של השורה האמצעית, וארבע תפוקות בארבע הפינות —
   מימין ומשמאל, למעלה ולמטה — בסימטריה מלאה סביבו. החמישית יושבת
   מתחת למעגל, בטור האמצעי, והעיגול שלה על הציר האנכי שלו. הרשת היא
   שקובעת את מקום הטקסט, ולכן שבירת שורות שונה בכל רוחב מסך אינה
   גורמת להתנגשות.

   הקווים והטבעות נמדדים ולא מחושבים מראש: הם נמתחים משפת המעגל
   המרכזי אל שפת עיגול האייקון של כל תפוקה, במקום שבו הרשת הניחה אותו
   בפועל — אותה מדידה שהרכיב ExpandCards עושה לגובה הכרטיסים. */

const PLACE = { o1: 'tr', o2: 'tl', o3: 'bl', o4: 'br', o5: 'bot' }

/* כותרת ארוכה נשברת לשתי שורות במקום שבו הן יוצאות שוות ככל האפשר,
   ותמיד בין מילים; כותרת קצרה נשארת שורה אחת. השבירה נעשית כאן ולא
   בדפדפן — כמו בכיתובים של "המודיעין השלם" — כדי שרוחב הכותרת יהיה
   רוחב השורה הארוכה שבה: כך היא נצמדת אל עיגול האייקון שלה גם בצד
   ימין של המפה, שבו העיגול יושב משמאל לטקסט המיושר לימין. */
const titleLines = (title) => {
  const words = title.split(' ')
  if (title.length <= 20 || words.length < 3) return [title]
  const part = (a, b) => words.slice(a, b).join(' ')
  let cut = 1
  for (let k = 2; k < words.length; k += 1) {
    const diff = (i) => Math.abs(part(0, i).length - part(i).length)
    if (diff(k) < diff(cut)) cut = k
  }
  return [part(0, cut), part(cut)]
}

export default function OutputsMap({ items, core }) {
  const mapRef = useRef(null)
  const coreRef = useRef(null)
  const dotRefs = useRef([])
  const [wires, setWires] = useState(null)

  const measure = useCallback(() => {
    const map = mapRef.current
    const hub = coreRef.current
    if (!map || !hub) return
    const box = map.getBoundingClientRect()
    const h = hub.getBoundingClientRect()
    const cx = h.left + h.width / 2 - box.left
    const cy = h.top + h.height / 2 - box.top
    const hr = h.width / 2

    const segs = dotRefs.current.filter(Boolean).map((dot) => {
      const d = dot.getBoundingClientRect()
      const x = d.left + d.width / 2 - box.left
      const y = d.top + d.height / 2 - box.top
      const len = Math.hypot(x - cx, y - cy) || 1
      const ux = (x - cx) / len
      const uy = (y - cy) / len
      const dr = d.width / 2
      return { x1: cx + ux * hr, y1: cy + uy * hr, x2: x - ux * dr, y2: y - uy * dr }
    })

    setWires({ w: box.width, h: box.height, cx, cy, hr, segs })
  }, [])

  useLayoutEffect(() => {
    measure()
    const map = mapRef.current
    if (!map || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(map)
    return () => ro.disconnect()
  }, [items, measure])

  // גופנים שנטענים אחרי הרינדור משנים את שבירת השורות — מודדים שוב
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
    <div className="outmap" ref={mapRef}>
      {/* הקווים, הטבעות ונקודות החיבור — קישוט בלבד */}
      {wires ? (
        <svg
          className="outmap__wires"
          width={wires.w}
          height={wires.h}
          viewBox={`0 0 ${wires.w} ${wires.h}`}
          aria-hidden="true"
          focusable="false"
        >
          <circle className="outmap__ring" cx={wires.cx} cy={wires.cy} r={wires.hr * 1.32} />
          <circle className="outmap__ring outmap__ring--far" cx={wires.cx} cy={wires.cy} r={wires.hr * 1.78} />
          {wires.segs.map((s, i) => (
            <g key={i}>
              <line className="outmap__wire" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
              <circle className="outmap__joint" cx={s.x1} cy={s.y1} r="2.6" />
            </g>
          ))}
        </svg>
      ) : null}

      {/* הרשת — המעגל והתפוקות הם ילדיה הישירים (הרשימה שקופה לפריסה,
          display: contents), ולכן המעגל תופס תא משלו בשורה האמצעית */}
      <div className="outmap__grid">
        <div className="outmap__core" ref={coreRef}>
          <span className="outmap__coreIcon" aria-hidden="true">
            <Icon name="radar" size={38} />
          </span>
          <span className="outmap__coreText">
            {core.map((line) => (
              <span className="outmap__coreLine" key={line}>
                {line}
              </span>
            ))}
          </span>
        </div>

        <ul className="outmap__items">
          {items.map((item, i) => (
            <li className={`outmap__item outmap__item--${PLACE[item.id] || 'bot'}`} key={item.id}>
              <div className="outmap__head">
                <span
                  className="outmap__dot"
                  aria-hidden="true"
                  ref={(el) => {
                    dotRefs.current[i] = el
                  }}
                >
                  <Icon name={item.icon} size={28} />
                </span>
                <h4 className="outmap__title">
                  {titleLines(item.title).map((line, j) => (
                    <span className="outmap__titleLine" key={j}>
                      {j > 0 ? ' ' : null}
                      {line}
                    </span>
                  ))}
                </h4>
              </div>
              {item.text ? <p className="outmap__text">{item.text}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
