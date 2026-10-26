import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { frameCamera } from './scene'

/**
 * המצלמה קבועה: מבט קולנועי באלכסון על השולחן, במרחק שמכניס את כל הכלים
 * לשטח הסצנה. אין סיבוב חופשי ואין מעברים בין השלבים — רק תזוזת parallax
 * עדינה בעקבות העכבר (ובלעדיה, בתנועה מופחתת).
 */
export default function CameraRig({ reduced }) {
  const { camera, size, pointer } = useThree()
  const base = useRef(new Vector3())
  const target = useRef(new Vector3())
  const right = useRef(new Vector3())
  const off = useRef({ x: 0, y: 0 })

  useLayoutEffect(() => {
    const aspect = size.width / Math.max(size.height, 1)
    const f = frameCamera(camera, aspect)
    base.current.copy(f.position)
    target.current.copy(f.target)
    right.current.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize()
    camera.near = 0.05
    camera.far = f.distance + 8
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])

  useFrame((_, dt) => {
    const o = off.current
    const tx = reduced ? 0 : pointer.x * 0.03
    const ty = reduced ? 0 : pointer.y * 0.018
    o.x = MathUtils.damp(o.x, tx, 2.5, dt)
    o.y = MathUtils.damp(o.y, ty, 2.5, dt)
    camera.position.copy(base.current).addScaledVector(right.current, o.x)
    camera.position.y += o.y
    camera.lookAt(target.current)
  })

  return null
}
