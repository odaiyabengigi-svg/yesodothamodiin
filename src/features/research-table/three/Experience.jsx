import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { DRACO_PATH, MODEL_URL, readAnchors } from './scene'
import Room from './Room'
import CameraRig from './CameraRig'
import StationGlow from './StationGlow'
import Hotspots from './Hotspots'
import Globe from './Globe'
import LightTable from './LightTable'
import Dossier from './Dossier'
import Summary from './Summary'

/**
 * הסצנה כולה. נטענת בנפרד (lazy) רק כשהמקטע מתקרב לחלון, ומפסיקה
 * לצייר כשהוא יוצא ממנו (active).
 *
 * inset — רוחב הפאנל שמעל הסצנה, בפיקסלים: המצלמה מסיטה את התמונה כך
 * שהמוקד יושב באמצע השטח שנשאר פנוי.
 * blurRef — שכבת הטשטוש שמעל הקנבס; המצלמה מעדכנת את מרכז המוקד שלה.
 */
export default function Experience({ inset, blurRef, active, reduced, onReady }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 34, near: 0.05, far: 40, position: [0, 2.2, 2.6] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 0.98
        gl.outputColorSpace = SRGBColorSpace
        /* רק הציור עצמו מוסתר מקוראי מסך — הכפתורים שעל החפצים (HTML)
           יושבים באותה מעטפת ונשארים נגישים */
        gl.domElement.setAttribute('aria-hidden', 'true')
      }}
    >
      <color attach="background" args={['#2a1f17']} />
      <fog attach="fog" args={['#3a2b1f', 5.5, 13]} />
      <Lights />
      <Environment resolution={256} frames={1}>
        {/* החלונות — מקור האור החם, ומה שמשתקף בזכוכית ובפליז */}
        <Lightformer form="rect" intensity={3.2} color="#ffd6a8" position={[1.8, 2.6, -5]} scale={[7, 3.4, 1]} />
        <Lightformer form="rect" intensity={2.4} color="#ffe2c0" position={[5.4, 2.2, 0.4]} rotation-y={-Math.PI / 2} scale={[7, 3, 1]} />
        <Lightformer form="rect" intensity={0.7} color="#fff1df" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
        <Lightformer form="rect" intensity={0.35} color="#8fd9d6" position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <World inset={inset} blurRef={blurRef} reduced={reduced} onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}

function Lights() {
  return (
    <>
      <hemisphereLight args={['#ffe6c7', '#3a2618', 0.5]} />
      {/* אור השמש מן החלונות שמאחור-מימין: הוא שמטיל את הצללים על השולחן */}
      <directionalLight
        position={[2.6, 4.4, -3.4]}
        intensity={2.0}
        color="#ffd3a1"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={2.2}
        shadow-camera-bottom={-2.2}
        shadow-camera-near={1}
        shadow-camera-far={12}
      />
      <directionalLight position={[-2.5, 3, 3]} intensity={0.45} color="#ffe9d0" />
      <pointLight position={[0, 2.2, 0.5]} intensity={2.6} distance={6} decay={2} color="#ffdcb5" />
    </>
  )
}

function World({ inset, blurRef, reduced, onReady }) {
  const gltf = useGLTF(MODEL_URL, DRACO_PATH)
  const anchors = useMemo(() => readAnchors(gltf.scene), [gltf.scene])

  return (
    <>
      <Room gltf={gltf} onReady={onReady} />
      <CameraRig anchors={anchors} inset={inset} blurRef={blurRef} reduced={reduced} />
      <StationGlow anchors={anchors} reduced={reduced} />
      <Hotspots anchors={anchors} />
      <Globe gltf={gltf} anchors={anchors} reduced={reduced} />
      <LightTable gltf={gltf} anchors={anchors} reduced={reduced} />
      <Dossier gltf={gltf} anchors={anchors} reduced={reduced} />
      <Summary anchors={anchors} reduced={reduced} />
    </>
  )
}

useGLTF.preload(MODEL_URL, DRACO_PATH)
