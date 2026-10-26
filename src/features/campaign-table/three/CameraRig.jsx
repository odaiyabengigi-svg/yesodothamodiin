import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { CAMERA, fitDistance } from './scene'

/**
 * המצלמה קבועה: זווית עליונה קלה, במרחק שמכניס את כל המפה לשטח הסצנה.
 * אין סיבוב חופשי ואין מעברים — רק תזוזת parallax עדינה בעקבות העכבר
 * (ובלעדיה, בתנועה מופחתת).
 */
export default function CameraRig({ reduced }) {
  const { camera, size, pointer } = useThree()
  const base = useRef(new Vector3())
  const off = useRef({ x: 0, y: 0 })

  useLayoutEffect(() => {
    const aspect = size.width / Math.max(size.height, 1)
    const d = fitDistance(camera, aspect)
    const dir = new Vector3(0, Math.sin(CAMERA.elevation), Math.cos(CAMERA.elevation))
    base.current.copy(CAMERA.target).addScaledVector(dir, d)
    camera.near = 0.05
    camera.far = d + 6
    camera.position.copy(base.current)
    camera.lookAt(CAMERA.target)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])

  useFrame((_, dt) => {
    const o = off.current
    const tx = reduced ? 0 : pointer.x * 0.035
    const ty = reduced ? 0 : pointer.y * 0.02
    o.x = MathUtils.damp(o.x, tx, 2.5, dt)
    o.y = MathUtils.damp(o.y, ty, 2.5, dt)
    camera.position.set(base.current.x + o.x, base.current.y + o.y, base.current.z)
    camera.lookAt(CAMERA.target)
  })

  return null
}
