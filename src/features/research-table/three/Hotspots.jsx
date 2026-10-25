import { Html } from '@react-three/drei'
import { useResearch, isComplete } from '../state'
import { source, STATIONS } from '../content'
import Icon, { STATION_ICON } from '../ui/icons'

/**
 * הכפתורים העגולים שבבסיס כל תחנה, במצב הסקירה — כמו בתמונת הכניסה.
 * הם כפתורי HTML אמיתיים: מקלדת (Tab, Enter, חצים) וקוראי מסך פועלים
 * עליהם כמו על כל כפתור. ריחוף עליהם ועל התחנה עצמה מסונכרן.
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

  return STATIONS.map((s, i) => {
    const key = s[0].toUpperCase() + s.slice(1)
    const done = isComplete(state, s)
    return (
      <Html key={s} position={anchors[`${key}_Hotspot`]} center zIndexRange={[40, 0]}>
        <button
          id={`rt-hotspot-${s}`}
          type="button"
          className={`rt-hotspot${state.hovered === s ? ' is-hover' : ''}${done ? ' is-done' : ''}`}
          onPointerEnter={() => dispatch({ type: 'hover', station: s })}
          onPointerLeave={() => dispatch({ type: 'hover', station: null })}
          onFocus={() => dispatch({ type: 'hover', station: s })}
          onBlur={() => dispatch({ type: 'hover', station: null })}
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
