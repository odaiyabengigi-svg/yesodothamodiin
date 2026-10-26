import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import World from './World'
import { CAMERA } from './scene'

/**
 * הסצנה כולה. נטענת בנפרד (lazy) רק כשהמקטע מתקרב לחלון, ומפסיקה לצייר
 * כשהוא יוצא ממנו (active). רנדרר אחד לכל חיי המקטע — שינויי מצב אינם
 * יוצרים אותו מחדש. DPR מוגבל ל-1–1.5, ושני מקורות אור בלבד (ועוד סביבה
 * רכה שמחושבת פעם אחת, להשתקפויות הפליז והזכוכית).
 */
export default function Experience({ active, reduced, onReady }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: CAMERA.fov, near: 0.05, far: 12, position: [0, 1.7, 1.2] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 0.92
        gl.outputColorSpace = SRGBColorSpace
        /* רק הציור עצמו מוסתר מקוראי מסך: כל מה שעל המפה כתוב גם ב-panel */
        gl.domElement.setAttribute('aria-hidden', 'true')
      }}
    >
      <color attach="background" args={['#2b2018']} />
      <hemisphereLight args={['#fff1dc', '#4a3624', 0.62]} />
      {/* אור החלונות — מאחור-מימין, כמו בתמונות הייחוס. הוא שמטיל את הצללים */}
      <directionalLight
        position={[1.5, 2.4, -1.3]}
        intensity={1.85}
        color="#ffd9ad"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.012}
        shadow-radius={3}
        shadow-camera-left={-1.05}
        shadow-camera-right={1.05}
        shadow-camera-top={0.95}
        shadow-camera-bottom={-0.95}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
      />
      <Environment resolution={256} frames={1} environmentIntensity={0.8}>
        {/* בסיס חם לסביבה — בלעדיו הפליז משקף שחור בכל כיוון שאין בו חלון */}
        <color attach="background" args={['#6b5338']} />
        <Lightformer form="rect" intensity={3} color="#ffd6a8" position={[2.2, 2.4, -3.4]} scale={[5, 2.6, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#fff1df" position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 6, 1]} />
        <Lightformer form="rect" intensity={0.5} color="#ffe2c0" position={[-3.5, 1.6, 1.2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <World reduced={reduced} onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
