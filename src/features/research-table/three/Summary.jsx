import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { AdditiveBlending, CubicBezierCurve3, TubeGeometry, Vector3 } from 'three'
import { useResearch } from '../state'
import { draft, STATIONS } from '../content'
import { TABLE_TOP } from './scene'

const COLOR = { systemic: '#45e3df', scientific: '#f0cf78', humanistic: '#f7e7c4' }

/**
 * התמונה המודיעינית: מכל תחנה יוצאת קרן אור אל תיק המחקר שבמרכז,
 * ושלוש שכבות אור עולות מעליו ומתלכדות לשכבה אחת.
 */
export default function Summary({ anchors, reduced }) {
  const { state } = useResearch()
  const on = state.mode === 'summary'
  const target = anchors.CaseFile

  const beams = useMemo(
    () =>
      STATIONS.map((s) => {
        const a = anchors[s[0].toUpperCase() + s.slice(1)].clone()
        if (s === 'systemic') a.y = TABLE_TOP + 0.12
        else a.y = TABLE_TOP + 0.04
        const b = target.clone().add(new Vector3(0, 0.03, 0))
        const lift = new Vector3(0, 0.45, 0)
        const curve = new CubicBezierCurve3(a, a.clone().lerp(b, 0.3).add(lift), a.clone().lerp(b, 0.7).add(lift), b)
        return { s, curve, geo: new TubeGeometry(curve, 64, 0.006, 8, false) }
      }),
    [anchors, target],
  )

  const amount = useRef(0)
  const mats = useRef({})
  const sparks = useRef([])
  const plates = useRef([])

  useFrame(({ clock }, dt) => {
    amount.current += ((on ? 1 : 0) - amount.current) * Math.min(1, dt * 2.2)
    const k = amount.current
    const time = clock.elapsedTime
    for (const b of beams) {
      const m = mats.current[b.s]
      if (m) m.opacity = 0.75 * k
    }
    sparks.current.forEach((p, i) => {
      if (!p) return
      p.visible = k > 0.05
      const b = beams[Math.floor(i / 4)]
      const u = reduced ? 0.25 + (i % 4) * 0.2 : (time * 0.35 + (i % 4) / 4) % 1
      p.position.copy(b.curve.getPoint(u))
      p.scale.setScalar(k)
    })
    /* שלוש השכבות עולות זו מעל זו, ואז מתלכדות לגובה אחד */
    const merge = reduced ? 1 : Math.min(1, Math.max(0, (k - 0.5) * 2))
    plates.current.forEach((p, i) => {
      if (!p) return
      p.visible = k > 0.02
      const spread = (1 - merge) * (0.04 + i * 0.05)
      p.position.y = target.y + 0.06 + spread + merge * 0.05
      p.material.opacity = 0.16 * k
    })
  })

  return (
    <group>
      {beams.map((b, i) => (
        <group key={b.s}>
          <mesh geometry={b.geo} renderOrder={6}>
            <meshBasicMaterial ref={(m) => (mats.current[b.s] = m)} color={COLOR[b.s]} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} ref={(p) => (sparks.current[i * 4 + k] = p)} visible={false}>
              <sphereGeometry args={[0.012, 12, 10]} />
              <meshBasicMaterial color={COLOR[b.s]} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}

      {STATIONS.map((s, i) => (
        <mesh key={s} ref={(p) => (plates.current[i] = p)} position={[target.x, target.y + 0.06, target.z]} rotation-x={-Math.PI / 2} visible={false} renderOrder={7}>
          <planeGeometry args={[0.66 - i * 0.04, 0.46 - i * 0.03]} />
          <meshBasicMaterial color={COLOR[s]} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}

      {on ? (
        <Html position={[target.x, target.y + 0.14, target.z + 0.16]} center zIndexRange={[40, 0]} pointerEvents="none">
          <div className="rt-picture-label">{draft.summary.title}</div>
        </Html>
      ) : null}
    </group>
  )
}
