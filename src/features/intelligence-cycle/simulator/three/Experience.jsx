import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { CAMERA } from './scene'
import World from './World'

/**
 * הזירה התלת־ממדית: Canvas אחד לכל חיי המקטע. שקוף — יושב על רקע השמנת
 * של העמוד. DPR מוגבל, שני מקורות אור (שמש חמה גבוהה + שמיים), והציור
 * נעצר כשהמקטע מחוץ לחלון (active).
 */
export default function Experience({ active, reduced, view, state, onReady }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: CAMERA.fov, near: 0.05, far: 20, position: [0, 2.2, 2.6] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 0.98
        gl.outputColorSpace = SRGBColorSpace
        gl.setClearColor(0x000000, 0)
        gl.domElement.setAttribute('aria-hidden', 'true')
      }}
    >
      <hemisphereLight args={['#fff6e8', '#5c6670', 0.55]} />
      <directionalLight
        position={[2.6, 3.6, 1.8]}
        intensity={2.1}
        color="#ffe6c4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.01}
        shadow-camera-left={-1.5}
        shadow-camera-right={1.5}
        shadow-camera-top={1.3}
        shadow-camera-bottom={-1.3}
        shadow-camera-near={0.5}
        shadow-camera-far={9}
      />
      <directionalLight position={[-2, 1.6, -2]} intensity={0.5} color="#dbe9f4" />
      <Suspense fallback={null}>
        <World reduced={reduced} view={view} state={state} onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
