import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Vector3 } from 'three'
import { useResearch } from '../state'
import { draft } from '../content'
import { YAW } from './scene'
import Icon from '../ui/icons'
import SurfaceLabel from './SurfaceLabel'

const hum = draft.humanistic
const yaw = YAW.humanistic
const TEAL = new Color('#7fe3df')
const PAPER = new Color('#ede5d3')

/**
 * תיק המנהיג. בדף השמאלי "מה ידוע" — העובדה, שאינה משתנה. בדף הימני
 * "כיצד מפרשים" — הפרשנות של השכבה שנבחרה. ארבע הלשוניות בשולי הדף הן
 * ארבע השכבות: לחיצה על לשונית שולפת אותה החוצה ומחליפה את הפרשנות.
 * הטקסט כולו HTML חי, מונח על הדפים.
 */
export default function Dossier({ gltf, anchors, reduced }) {
  const { state, dispatch } = useResearch()
  const active = state.mode === 'humanistic'
  const { layer, visited } = state.humanistic
  const current = hum.layers.find((l) => l.id === layer)

  /* חומר נפרד לכל לשונית, ומיקום המנוחה שלה */
  const tabs = useMemo(
    () =>
      hum.layers.map((l) => {
        const mesh = gltf.nodes[`Dossier_Tab_${l.id}`]
        mesh.material = mesh.material.clone()
        return { id: l.id, mesh, base: mesh.position.clone() }
      }),
    [gltf],
  )
  /* "החוצה" — לכיוון השולי הימני של התיק, במערכת הצירים שלו */
  const outward = useMemo(() => new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), [])
  const tmp = useRef(new Vector3())

  useFrame(() => {
    for (const t of tabs) {
      const on = t.id === layer && active
      tmp.current.copy(t.base).addScaledVector(outward, on ? 0.03 : 0).add(new Vector3(0, on ? 0.006 : 0, 0))
      t.mesh.position.lerp(tmp.current, reduced ? 1 : 0.18)
      t.mesh.material.color.lerp(on ? TEAL : PAPER, 0.15)
    }
  })

  return (
    <group>
      {/* מה ידוע */}
      <SurfaceLabel position={anchors.PageLeft} rotation-y={yaw} width={300} height={180}>
        <div className="rt-page rt-page--known" dir="rtl">
          <h4>{hum.knownLabel}</h4>
          <p>{hum.known}</p>
        </div>
      </SurfaceLabel>

      {/* כיצד מפרשים */}
      <SurfaceLabel position={anchors.PageRight} rotation-y={yaw} width={300} height={400}>
        <div className="rt-page rt-page--interpret" dir="rtl" key={layer || 'none'}>
          <h4>{hum.interpretLabel}</h4>
          {current ? (
            <>
              <p className="rt-page__layer">{current.label}</p>
              <p>{current.text}</p>
            </>
          ) : (
            <p className="rt-page__hint">{hum.pickLayer}</p>
          )}
        </div>
      </SurfaceLabel>

      {/* הלשוניות — כפתורים אמיתיים, צמודים ללשוניות התלת־ממדיות ונשלפים איתן */}
      {active
        ? tabs.map((t) => {
            const l = hum.layers.find((x) => x.id === t.id)
            return (
              <SurfaceLabel key={t.id} follow={t.mesh} lift={0.003} width={75} height={100} interactive>
                <button
                  type="button"
                  className={`rt-tab${t.id === layer ? ' is-on' : ''}${visited.includes(t.id) ? ' is-visited' : ''}`}
                  aria-pressed={t.id === layer}
                  onClick={() => dispatch({ type: 'layer', id: t.id })}
                >
                  <Icon name={l.icon} size={22} />
                  <span>{l.label}</span>
                </button>
              </SurfaceLabel>
            )
          })
        : null}
    </group>
  )
}
