import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, MathUtils, SRGBColorSpace } from 'three'
import { useResearch, isComplete } from '../state'
import { STATIONS } from '../content'
import { TABLE_TOP, YAW } from './scene'

/* טבעת אור רכה — טקסטורה אחת שנוצרת בקנבס, ומשמשת את שלוש התחנות */
function useRingTexture() {
  return useMemo(() => {
    const s = 256
    const c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d')
    const grad = g.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(0.62, 'rgba(255,255,255,0.08)')
    grad.addColorStop(0.8, 'rgba(255,255,255,0.95)')
    grad.addColorStop(0.86, 'rgba(255,255,255,0.4)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, s, s)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
}

const COLORS = { systemic: '#45e3df', scientific: '#e7c46a', humanistic: '#e7c46a' }
const SIZE = { systemic: 0.95, scientific: 1.38, humanistic: 1.36 }

/**
 * טבעת האור שמתחת לכל תחנה, ואזור הלחיצה הבלתי נראה שלה.
 * הטבעת מתחזקת בריחוף, נעלמת כשתחנה אחרת בפוקוס, ונדלקת במלואה
 * בתמונה המודיעינית. הלחיצה פעילה במצב הסקירה בלבד.
 */
export default function StationGlow({ anchors, reduced }) {
  const { state, dispatch } = useResearch()
  const tex = useRingTexture()
  const { gl } = useThree()
  const mats = useRef({})
  const overview = state.mode === 'overview' || state.mode === 'summary'
  const { isScientificHovered } = state

  /* כשאזורי הלחיצה יורדים מן הסצנה (מעבר לתחנה, גם מן המקלדת) או כשהרכיב
     מתפרק — הסמן חוזר למצבו הרגיל ואינו נשאר pointer */
  useEffect(() => {
    const el = gl.domElement
    if (!overview) {
      el.style.cursor = ''
      document.body.style.cursor = ''
    }
    return () => {
      el.style.cursor = ''
      document.body.style.cursor = ''
    }
  }, [overview, gl])

  useFrame(({ clock }, dt) => {
    for (const s of STATIONS) {
      const m = mats.current[s]
      if (!m) continue
      /* התחנה המדעית במבט על השולחן: רק ה-opacity של הטבעת שלה משתנה,
         0.45 ↔ 0.85, במעבר רך (damp). החומר שייך לטבעת הזו בלבד */
      if (s === 'scientific' && overview && state.mode !== 'summary') {
        const goal = isScientificHovered ? 0.85 : 0.45
        m.opacity = reduced ? goal : MathUtils.damp(m.opacity, goal, 10, dt)
        continue
      }
      let target = 0.32
      if (state.mode === 'summary') target = 0.75 + (reduced ? 0 : 0.2 * Math.sin(clock.elapsedTime * 2 + STATIONS.indexOf(s)))
      else if (state.mode === s) target = 0.55
      else if (!overview) target = 0.05
      else if (state.hovered === s) target = 0.95
      else if (isComplete(state, s)) target = 0.5
      m.opacity += (target - m.opacity) * 0.12
    }
  })

  const pos = (s) => {
    const a = anchors[s[0].toUpperCase() + s.slice(1)]
    return [a.x, TABLE_TOP + 0.004, a.z]
  }

  const over = (s) => (e) => {
    if (!overview) return
    e.stopPropagation()
    dispatch({ type: 'hover', station: s, src: 'scene' })
    gl.domElement.style.cursor = 'pointer'
  }
  const out = () => {
    dispatch({ type: 'hover', station: null, src: 'scene' })
    gl.domElement.style.cursor = ''
  }
  /* ScientificApproachHitbox: מעדכנים את המצב רק כשהוא משתנה בפועל */
  const sciOver = (e) => {
    e.stopPropagation()
    if (!isScientificHovered) dispatch({ type: 'scientific-hover', on: true })
    gl.domElement.style.cursor = 'pointer'
  }
  const sciOut = (e) => {
    e.stopPropagation()
    if (isScientificHovered) dispatch({ type: 'scientific-hover', on: false })
    gl.domElement.style.cursor = ''
  }
  const sciClick = (e) => {
    e.stopPropagation()
    gl.domElement.style.cursor = ''
    /* הריחוף מתאפס מיד, ואזור הפגיעה יורד מן הסצנה עם הכניסה לתחנה */
    dispatch({ type: 'scientific-hover', on: false })
    dispatch({ type: 'open', station: 'scientific' })
  }

  const click = (s) => (e) => {
    if (!overview) return
    e.stopPropagation()
    gl.domElement.style.cursor = ''
    dispatch({ type: 'open', station: s })
  }

  const sys = anchors.Systemic
  const sci = anchors.Scientific
  const hum = anchors.Humanistic

  return (
    <group>
      {STATIONS.map((s) => (
        <mesh key={s} position={pos(s)} rotation-x={-Math.PI / 2} renderOrder={2} raycast={() => null}>
          <planeGeometry args={[SIZE[s], SIZE[s]]} />
          <meshBasicMaterial
            ref={(m) => (mats.current[s] = m)}
            map={tex}
            color={COLORS[s]}
            transparent
            opacity={0.32}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* אזורי הלחיצה — שקופים לגמרי, אבל נבדקים בקרן העכבר. קיימים רק
          כשהשולחן כולו גלוי: בתוך תחנה הם היו חוסמים את הפתקים והלשוניות */}
      {overview ? (
        <>
      <mesh position={[sys.x, sys.y - 0.1, sys.z]} onPointerOver={over('systemic')} onPointerOut={out} onClick={click('systemic')}>
        <cylinderGeometry args={[0.36, 0.36, 0.9, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* ScientificApproachHitbox — המקום היחיד שבו התחנה המדעית מקבלת אירועי
          עכבר. קבוע, שקוף, ולא זז; התחנה עצמה אינה מונפשת בריחוף. הוא מכסה את
          הספר והכרטיסים, וגם את הכפתור העגול ואת שמו שלפניהם (הכפתור שקוף לעכבר) */}
      <group position={[sci.x, TABLE_TOP + 0.06, sci.z]} rotation-y={YAW.scientific}>
        <mesh name="ScientificApproachHitbox" position-z={0.42} onPointerOver={sciOver} onPointerOut={sciOut} onClick={sciClick}>
          <boxGeometry args={[0.97, 0.16, 1.56]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <mesh position={[hum.x, TABLE_TOP + 0.05, hum.z]} rotation-y={YAW.humanistic} onPointerOver={over('humanistic')} onPointerOut={out} onClick={click('humanistic')}>
        <boxGeometry args={[0.84, 0.12, 0.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
        </>
      ) : null}
    </group>
  )
}
