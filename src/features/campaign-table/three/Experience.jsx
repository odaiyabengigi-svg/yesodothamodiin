import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import World from './World'
import Backdrop from './Backdrop'
import { CAMERA } from './scene'

/**
 * הסצנה כולה. נטענת בנפרד (lazy) רק כשהמקטע מתקרב לחלון, ומפסיקה לצייר
 * כשהוא יוצא ממנו (active). רנדרר אחד לכל חיי המקטע — שינויי מצב אינם
 * יוצרים אותו מחדש. DPR מוגבל ל-1–1.5, ושני מקורות אור בלבד: אור שמש חם
 * ונמוך מן החלון (מאחור-מימין), שמטיל צללים ארוכים ורכים, ואור מילוי
 * חלש — ועוד סביבה רכה שמחושבת פעם אחת, להשתקפויות הפליז, הזכוכית והלכה.
 */
export default function Experience({ active, reduced, onReady }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: CAMERA.fov, near: 0.05, far: 14, position: [0.6, 1.5, 2] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1.0
        gl.outputColorSpace = SRGBColorSpace
        /* רק הציור עצמו מוסתר מקוראי מסך: כל מה שעל המפה כתוב גם ב-panel */
        gl.domElement.setAttribute('aria-hidden', 'true')
      }}
    >
      <color attach="background" args={['#1a120c']} />
      <fog attach="fog" args={['#21170f', 3.4, 7]} />
      <hemisphereLight args={['#ffeedc', '#3a2919', 0.36]} />
      <directionalLight
        position={[1.75, 1.3, -1.15]}
        intensity={3.3}
        color="#ffd5a1"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.008}
        shadow-radius={4}
        shadow-camera-left={-1.35}
        shadow-camera-right={1.35}
        shadow-camera-top={1.15}
        shadow-camera-bottom={-1.15}
        shadow-camera-near={0.3}
        shadow-camera-far={6}
      />
      <Environment resolution={256} frames={1} environmentIntensity={0.75}>
        {/* בסיס חם לסביבה — בלעדיו הפליז משקף שחור בכל כיוון שאין בו חלון */}
        <color attach="background" args={['#5a4330']} />
        <Lightformer form="rect" intensity={4} color="#ffd9aa" position={[2.4, 1.8, -3]} scale={[3.2, 2.6, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#fff1df" position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 6, 1]} />
        <Lightformer form="rect" intensity={0.4} color="#ffe2c0" position={[-3.5, 1.4, 1.2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <Backdrop />
      <Suspense fallback={null}>
        <World reduced={reduced} onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
