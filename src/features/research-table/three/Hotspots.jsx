import { Html } from '@react-three/drei'
import { useResearch, isComplete } from '../state'
import { source, STATIONS } from '../content'
import Icon, { STATION_ICON } from '../ui/icons'

/**
 * הכפתורים העגולים שבבסיס כל תחנה, במצב הסקירה — כמו בתמונת הכניסה.
 * הם כפתורי HTML אמיתיים: מקלדת (Tab, Enter, חצים) וקוראי מסך פועלים
 * עליהם כמו על כל כפתור. ריחוף עליהם ועל התחנה עצמה מסונכרן.
 * התחנה המדעית יוצאת מן הכלל: את העכבר שלה מקבל רק ScientificApproachHitbox
 * שבסצנה, והכפתור שלה שקוף לעכבר ומגיב למקלדת בלבד.
 */
export default function Hotspots({ anchors }) {
  const { state, dispatch } = useResearch()
  if (state.mode !== 'overview' && state.mode !== 'summary') return null

  const onKey = (i) => (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    /* RTL: חץ שמאלה מתקדם */
    const next = (i + (e.key === 'ArrowLeft' ? 1 : -1) + STATIONS.length) % STATIONS.length
    document.getElementById(`rt-hotspot-${STATIONS[next]}`)?.focus()
  }

  const sciHover = (on) => () => {
    if (state.isScientificHovered !== on) dispatch({ type: 'scientific-hover', on })
  }
  const hoverProps = (s) =>
    s === 'scientific'
      ? { onFocus: sciHover(true), onBlur: sciHover(false) }
      : {
          onPointerEnter: () => dispatch({ type: 'hover', station: s }),
          onPointerLeave: () => dispatch({ type: 'hover', station: null }),
          onFocus: () => dispatch({ type: 'hover', station: s }),
          onBlur: () => dispatch({ type: 'hover', station: null }),
        }

  return STATIONS.map((s, i) => {
    const key = s[0].toUpperCase() + s.slice(1)
    const done = isComplete(state, s)
    const hover = s === 'scientific' ? state.isScientificHovered : state.hovered === s
    /* שתי שכבות ה-div של Html עוטפות את הכפתור; גם הן שקופות לעכבר בתחנה המדעית */
    const host = s === 'scientific' ? 'rt-hotspot-host--scientific' : undefined
    return (
      <Html key={s} position={anchors[`${key}_Hotspot`]} center zIndexRange={[40, 0]} wrapperClass={host} className={host}>
        <button
          id={`rt-hotspot-${s}`}
          type="button"
          className={`rt-hotspot${hover ? ' is-hover' : ''}${done ? ' is-done' : ''}`}
          {...hoverProps(s)}
          onKeyDown={onKey(i)}
          onClick={() => dispatch({ type: 'open', station: s })}
        >
          <span className="rt-hotspot__ring" aria-hidden="true">
            <Icon name={STATION_ICON[s]} size={26} />
            {done ? (
              <span className="rt-hotspot__check">
                <Icon name="check" size={12} />
              </span>
            ) : null}
          </span>
          <span className="rt-hotspot__label">{source[s].title}</span>
        </button>
      </Html>
    )
  })
}
