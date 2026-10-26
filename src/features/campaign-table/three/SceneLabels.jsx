import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Vector3 } from 'three'
import Icon from '../../../components/Icons/Icons'
import { content } from '../content'
import { CORRECT_ROUTE, ROUTES, useCampaign } from '../state'
import { WarningIcon } from '../ui/icons'

const EDGE = 8 // מרחק מזערי (px) בין תווית לקצה הסצנה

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

  /* תווית שנקודת העיגון שלה קרובה לקצה הסצנה (סצנה צרה, טלפון) מוזזת
     פנימה — היא לעולם אינה נחתכת. ההזזה היא translate על התווית עצמה,
     מעבר למיקום ש-drei נותן לעטיפה */
  const tags = useRef({})
  const v = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const t of TOOLS) {
      const g = labels.current[t.key]
      const el = tags.current[t.key]
      if (!g || !el) continue
      g.getWorldPosition(v).project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      const hw = el.offsetWidth / 2
      const hh = el.offsetHeight / 2
      const dx = Math.max(EDGE - (x - hw), 0) + Math.min(size.width - EDGE - (x + hw), 0)
      const dy = Math.max(EDGE - (y - hh), 0) + Math.min(size.height - EDGE - (y + hh), 0)
      const next = dx || dy ? `${Math.round(dx)}px ${Math.round(dy)}px` : ''
      if (el.style.translate !== next) el.style.translate = next
    }
  })

  return (
    <>
      {/* התווית: השם מימין והאייקון בעיגול משמאל, כמו בתמונות הייחוס.
          הכלי של השלב הנוכחי מודגש בזהב */}
      {TOOLS.map((t) => (
        <group key={t.key} ref={reg(t.key)}>
          <Html center zIndexRange={[40, 20]} wrapperClass="cpt-html" className="cpt-html">
            <div
              ref={(el) => {
                if (el) tags.current[t.key] = el
                else delete tags.current[t.key]
              }}
              className={`cpt-tag cpt-tag--${t.key}${phase === t.phase || (phase === 'intro' && t.key === 'objective') ? ' is-active' : ''}${summary || (t.key === 'lens' && phase === 'concept') ? ' is-hidden' : ''}`}
              dir="rtl"
              aria-hidden="true"
            >
              <span className="cpt-tag__text">{content.ui.tools[t.key]}</span>
              <span className="cpt-tag__icon">
                <Icon name={t.icon} size={18} />
              </span>
            </div>
          </Html>
        </group>
      ))}

      <group ref={reg('weak')}>
        <Html center zIndexRange={[41, 20]} wrapperClass="cpt-html" className="cpt-html">
          <div className={`cpt-weak${weakOn ? ' is-on' : ''}`} aria-hidden="true">
            <WarningIcon size={18} />
          </div>
        </Html>
      </group>

      {ROUTES.map((id) => {
        const p = anchors[`RouteLabel_${id}`]
        const on = phase === 'concept' && (state.route === null || state.route === id)
        const cls = state.route === id && id === CORRECT_ROUTE ? ' is-right' : state.routeTried.includes(id) ? ' is-tried' : ''
        return (
          <group key={id} position={p}>
            <Html center zIndexRange={[39, 20]} wrapperClass="cpt-html" className="cpt-html">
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
