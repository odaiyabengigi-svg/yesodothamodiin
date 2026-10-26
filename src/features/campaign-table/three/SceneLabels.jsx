import { Html } from '@react-three/drei'
import Icon from '../../../components/Icons/Icons'
import { content } from '../content'
import { CORRECT_ROUTE, ROUTES, useCampaign } from '../state'
import { WarningIcon } from '../ui/icons'

const TOOLS = [
  { key: 'objective', icon: 'target', phase: 'goal' },
  { key: 'ring', icon: 'bounds', phase: 'boundaries' },
  { key: 'lens', icon: 'network', phase: 'weaknesses' },
  { key: 'route', icon: 'compass', phase: 'concept' },
]

/**
 * התוויות שעל המפה: שם כל כלי, סימן התורפה ואותיות המסלולים. הן HTML
 * (drei <Html>) שצמוד לנקודה בעולם — מיקומן מתעדכן בלולאת ההנפשה, יחד עם
 * הכלי עצמו. הן חזותיות בלבד: aria-hidden, ושקופות לעכבר (הלחיצה עוברת
 * אל אזור הפגיעה שמתחתן). כל מה שהן אומרות כתוב גם ב-panel.
 */
export default function SceneLabels({ labels, anchors }) {
  const { state } = useCampaign()
  const { phase } = state
  const summary = phase === 'summary'
  const reg = (k) => (o) => {
    if (o) labels.current[k] = o
    else delete labels.current[k]
  }
  const weakOn = state.layers.weaknesses || state.weakFound || summary

  return (
    <>
      {TOOLS.map((t) => (
        <group key={t.key} ref={reg(t.key)}>
          <Html center zIndexRange={[30, 0]} wrapperClass="cpt-html" className="cpt-html">
            <div
              className={`cpt-tag${phase === t.phase ? ' is-active' : ''}${summary || (t.key === 'lens' && phase === 'concept') ? ' is-hidden' : ''}`}
              dir="rtl"
              aria-hidden="true"
            >
              <span className="cpt-tag__icon">
                <Icon name={t.icon} size={16} />
              </span>
              {content.ui.tools[t.key]}
            </div>
          </Html>
        </group>
      ))}

      <group ref={reg('weak')}>
        <Html center zIndexRange={[31, 0]} wrapperClass="cpt-html" className="cpt-html">
          <div className={`cpt-weak${weakOn ? ' is-on' : ''}`} aria-hidden="true">
            <WarningIcon size={15} />
          </div>
        </Html>
      </group>

      {ROUTES.map((id) => {
        const p = anchors[`RouteLabel_${id}`]
        const on = phase === 'concept' && (state.route === null || state.route === id)
        const cls = state.route === id && id === CORRECT_ROUTE ? ' is-right' : state.routeTried.includes(id) ? ' is-tried' : ''
        return (
          <group key={id} position={p}>
            <Html center zIndexRange={[29, 0]} wrapperClass="cpt-html" className="cpt-html">
              <span className={`cpt-letter${on ? ' is-on' : ''}${cls}`} aria-hidden="true">
                {content.routes[id].letter}
              </span>
            </Html>
          </group>
        )
      })}
    </>
  )
}
