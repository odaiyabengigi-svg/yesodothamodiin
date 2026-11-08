import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils, Vector3 } from 'three'
import { CAMERA, fitDistance } from './scene'

/**
 * מצלמה מבוקרת: מבט אלכסוני קבוע על הלוח, סיבוב של כמה מעלות בלבד,
 * זום מוגבל, בלי pan. המרחק מתאים את עצמו ליחס המסגרת כך שהלוח כולו
 * נכנס. נקודת המבט זזה מעט אל המוקד של השלב (focus) במעבר רך.
 */
export default function CameraRig({ focus, reduced }) {
  const controls = useRef(null)
  const { camera, size } = useThree()
  const goal = useRef(CAMERA.target.clone())
  const base = useRef(fitDistance(1.4))

  useLayoutEffect(() => {
    const aspect = size.width / Math.max(size.height, 1)
    const d = fitDistance(aspect)
    base.current = d
    const c = controls.current
    const polar = CAMERA.polar.start
    camera.position.set(
      CAMERA.target.x + Math.sin(polar) * Math.sin(0) * d,
      CAMERA.target.y + Math.cos(polar) * d,
      CAMERA.target.z + Math.sin(polar) * Math.cos(0) * d,
    )
    camera.lookAt(CAMERA.target)
    if (c) {
      c.minDistance = d * 0.78
      c.maxDistance = d * 1.15
      c.update()
    }
  }, [camera, size.width, size.height])

  useEffect(() => {
    goal.current.copy(focus ? new Vector3(focus.x, focus.y, focus.z) : CAMERA.target)
    if (reduced && controls.current) {
      controls.current.target.copy(goal.current)
      controls.current.update()
    }
  }, [focus, reduced])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    const t = c.target
    t.x = MathUtils.damp(t.x, goal.current.x, 3, dt)
    t.y = MathUtils.damp(t.y, goal.current.y, 3, dt)
    t.z = MathUtils.damp(t.z, goal.current.z, 3, dt)
    c.update()
  })

  return (
    <OrbitControls
      ref={controls}
      target={CAMERA.target}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.35}
      zoomSpeed={0.5}
      minPolarAngle={CAMERA.polar.min}
      maxPolarAngle={CAMERA.polar.max}
      minAzimuthAngle={CAMERA.azimuth.min}
      maxAzimuthAngle={CAMERA.azimuth.max}
      minDistance={base.current * 0.78}
      maxDistance={base.current * 1.15}
      makeDefault
    />
  )
}
