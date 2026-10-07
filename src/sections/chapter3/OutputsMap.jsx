import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../../components/Icons/Icons'

/* מסלול התפוקות — "מה התפוקות?" במסך "מודיעין מבצעי / טקטי".

   חמש התפוקות כמסלול מחובר אחד, בלי מעגל מרכזי ובלי כרטיסים: שלוש
   בשורה העליונה ושתיים מתחתן, ממורכזות ביניהן. כל תפוקה היא עיגול גדול
   עם האייקון שלה וקשת מקווקוות עדינה סביב ראשו, ומתחתיו הכותרת וההסבר
   (כשיש). ב-RTL הטור הראשון ברשת הוא הימני, ולכן סדר ה-DOM — סדר
   התפוקות במשפט שבקובץ — הוא סדר הקריאה: o1 מימין למעלה, o2 באמצע,
   o3 משמאל; o4 מימין למטה ו-o5 משמאל.

   הקווים נמדדים ולא מחושבים מראש: הם נמתחים בין העיגולים במקום שבו
   הרשת הניחה אותם בפועל. בשורה העליונה קו אופקי בין שלושת העיגולים;
   מן הקו הזה, ליד העיגול הימני והשמאלי, יורד קו מעוגל אל כל אחד משני
   העיגולים התחתונים — הוא עובר במרווח שבין הטורים ולכן אינו חוצה
   טקסט — ושני התחתונים מחוברים זה לזה. בטאבלט (2+2+1) הקווים עוברים
   בציר האמצעי שבין שני הטורים. בטלפון — טור אחד — הקשרים הם קווים
   אנכיים קצרים בין התפוקות, ב-CSS בלבד. */

const PLACE = { o1: 'tr', o2: 'tm', o3: 'tl', o4: 'br', o5: 'bl' }

/* הקשת שמעל כל עיגול: 130 מעלות סביב הראש, ברדיוס שגדול מן העיגול
   בכמה פיקסלים. viewBox של 138 = קוטר העיגול (120) ועוד 9 מכל צד. */
const ARC = 'M9.2 41.1 A66 66 0 0 1 128.8 41.1'

/* המרחק מן העיגול שבו נעצר קו שנכנס מלמעלה — על הקשת ולא בתוכה */
const ARC_GAP = 6
/* רדיוס הפינה המעוגלת של קו שיורד מן השורה העליונה */
const BEND = 36

function buildWires(points) {
  const rows = []
  points.forEach((p) => {
    const row = rows.find((r) => Math.abs(r[0].y - p.y) < 2)
    if (row) row.push(p)
    else rows.push([p])
  })

  const paths = []
  const joints = []
  /* קו אופקי בין שפות שני עיגולים באותה שורה, עם נקודה בכל קצה */
  const link = (a, b) => {
    const [left, right] = a.x < b.x ? [a, b] : [b, a]
    paths.push(`M${left.x + left.r} ${left.y} H${right.x - right.r}`)
    joints.push([left.x + left.r, left.y], [right.x - right.r, right.y])
  }

  const [o1, o2, o3, o4, o5] = points
  if (rows[0]?.length === 3 && o5) {
    link(o1, o2)
    link(o2, o3)
    link(o4, o5)
    /* קו שיוצא מן הקו העליון, מצד העיגול החיצוני, ופונה בפינה מעוגלת
       אל ראש העיגול התחתון שמתחתיו */
    const drop = (from, to) => {
      const side = Math.sign(to.x - from.x)
      const k = Math.max(0, Math.min(BEND, Math.abs(to.x - from.x) - from.r, to.y - to.r - from.y))
      const jx = to.x - side * k
      const end = to.y - to.r - ARC_GAP
      paths.push(`M${jx} ${from.y} Q${to.x} ${from.y} ${to.x} ${from.y + k} V${end}`)
      joints.push([jx, from.y], [to.x, end])
    }
    drop(o1, o4)
    drop(o3, o5)
  } else if (rows[0]?.length === 2 && o5) {
    link(o1, o2)
    link(o3, o4)
    const m1 = (o1.x + o2.x) / 2
    const m2 = (o3.x + o4.x) / 2
    const end = o5.y - o5.r - ARC_GAP
    paths.push(`M${m1} ${o1.y} V${o3.y}`, `M${m2} ${o3.y} V${end}`)
    joints.push([m1, o1.y], [m2, o3.y], [o5.x, end])
  }
  return { paths, joints }
}

export default function OutputsMap({ items }) {
  const mapRef = useRef(null)
  const dotRefs = useRef([])
  const [wires, setWires] = useState(null)

  const measure = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const box = map.getBoundingClientRect()
    const points = dotRefs.current.filter(Boolean).map((dot) => {
      const d = dot.getBoundingClientRect()
      return { x: d.left + d.width / 2 - box.left, y: d.top + d.height / 2 - box.top, r: d.width / 2 }
    })
    setWires({ w: box.width, h: box.height, ...buildWires(points) })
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
      {/* הקווים ונקודות החיבור — קישוט בלבד */}
      {wires ? (
        <svg
          className="outmap__wires"
          width={wires.w}
          height={wires.h}
          viewBox={`0 0 ${wires.w} ${wires.h}`}
          aria-hidden="true"
          focusable="false"
        >
          {wires.paths.map((d) => (
            <path className="outmap__wire" d={d} key={d} />
          ))}
          {wires.joints.map(([x, y]) => (
            <circle className="outmap__joint" cx={x} cy={y} r="2.6" key={`${x},${y}`} />
          ))}
        </svg>
      ) : null}

      <ul className="outmap__items">
        {items.map((item, i) => (
          <li className={`outmap__item outmap__item--${PLACE[item.id] || 'tm'}`} key={item.id}>
            <span className="outmap__node" aria-hidden="true">
              <svg className="outmap__arc" viewBox="0 0 138 138" focusable="false">
                <path d={ARC} />
              </svg>
              <span
                className="outmap__dot"
                ref={(el) => {
                  dotRefs.current[i] = el
                }}
              >
                <Icon name={item.icon} size={36} />
              </span>
            </span>
            <h4 className="outmap__title">{item.title}</h4>
            {item.text ? <p className="outmap__text">{item.text}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
