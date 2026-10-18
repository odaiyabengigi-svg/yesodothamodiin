import Icon from '../../components/Icons/Icons'

/* התפוקות — "מה התפוקות?" במסך "מודיעין מבצעי / טקטי".

   חמש תפוקות עצמאיות, בלי קווי חיבור, בלי מעגל מרכזי ובלי כרטיסים:
   שלוש בשורה העליונה ושתיים מתחתן, ממורכזות ביניהן. כל תפוקה היא עיגול
   עם האייקון שלה וקשת מקווקוות עדינה סביב ראשו — הקשת היא מה שקושר
   את החמש לשפה חזותית אחת — ומתחתיו הכותרת וההסבר (כשיש). ב-RTL הטור
   הראשון ברשת הוא הימני, ולכן סדר ה-DOM — סדר התפוקות במשפט שבקובץ —
   הוא סדר הקריאה: o1 מימין למעלה, o2 באמצע, o3 משמאל; o4 מימין למטה
   ו-o5 משמאל. */

const PLACE = { o1: 'tr', o2: 'tm', o3: 'tl', o4: 'br', o5: 'bl' }

/* הקשת שמעל כל עיגול: 130 מעלות סביב הראש, ברדיוס שגדול מן העיגול
   בכמה פיקסלים. viewBox של 138 = קוטר העיגול (120) ועוד 9 מכל צד. */
const ARC = 'M9.2 41.1 A66 66 0 0 1 128.8 41.1'

export default function OutputsMap({ items }) {
  return (
    <div className="outmap">
      <ul className="outmap__items">
        {items.map((item) => (
          <li className={`outmap__item outmap__item--${PLACE[item.id] || 'tm'}`} key={item.id}>
            <span className="outmap__node" aria-hidden="true">
              <svg className="outmap__arc" viewBox="0 0 138 138" focusable="false">
                <path d={ARC} />
              </svg>
              <span className="outmap__dot">
                <Icon name={item.icon} size={36} />
              </span>
            </span>
            {/* הכותרת וההסבר יחד — בטלפון הם טור אחד שיושב לצד העיגול */}
            <div className="outmap__body">
              <h4 className="outmap__title">{item.title}</h4>
              {item.text ? <p className="outmap__text">{item.text}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
