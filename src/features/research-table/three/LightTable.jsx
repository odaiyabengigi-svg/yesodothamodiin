import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, Color, MathUtils, SRGBColorSpace, Vector3 } from 'three'
import { hypothesisStates, initialCheck, useResearch } from '../state'
import { draft } from '../content'
import { onSurface, YAW } from './scene'
import Icon from '../ui/icons'
import SurfaceLabel from './SurfaceLabel'

const sci = draft.scientific
const g = sci.game
const yaw = YAW.scientific
const NOTE = { w: 0.15, d: 0.095 }

/* מסגרת זוהרת סביב כרטיס — טקסטורת קנבס אחת לשלושת הכרטיסים */
function useFrameTexture() {
  return useMemo(() => {
    const w = 512
    const h = 400
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')
    ctx.shadowColor = 'rgba(255,255,255,1)'
    ctx.shadowBlur = 36
    ctx.strokeStyle = 'rgba(255,255,255,1)'
    ctx.lineWidth = 10
    ctx.strokeRect(60, 60, w - 120, h - 120)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
}

/** מקום הפתק כשהוא מונח על כרטיס: לרוחב תחתית הכרטיס */
function slotOn(card) {
  return onSurface(card, yaw, 0, -0.075, 0.004)
}

/* בהירות הכרטיס לפי מצבו: פעיל ומואר, ממתין חלש יותר, מופרך — הכי חלש */
const TONE = {
  active: new Color('#ffffff'),
  open: new Color('#ffffff'),
  standing: new Color('#ffffff'),
  waiting: new Color('#9b9b9b'),
  refuted: new Color('#6d6d6d'),
  idle: new Color('#ffffff'),
}
/* עוצמת המסגרת הזוהרת (טורקיז) */
const GLOW = { active: 0.85, open: 0.45, standing: 1, waiting: 0, refuted: 0, idle: 0 }

/* ריחוף: הכרטיס הפעיל מתרומם מעט ומתרחב מעט — פעם אחת בכניסה, פעם אחת ביציאה */
const LIFT = 0.012
const GROW = 0.025
const UP = new Vector3(0, 1, 0)

/* ריחוף על התחנה כולה במבט על השולחן: עלייה עדינה, הגדלה עד 1.025
   והתחזקות האור של שולחן האור. damp בקצב 12 — כ-250 מ"ש ל-95% מן הדרך */
const STATION_LIFT = 0.015
const STATION_GROW = 0.025
const STATION_RATE = 12
/* אובייקטי המודל של התחנה — עוברים אל VisualGroup; לאף אחד מהם אין raycast */
const STATION_NODES = /^(LightTable_|Hyp_Card_|Hyp_Tag_|Hyp_Pin_)/
const noRaycast = () => {}

/**
 * שולחן האור — "בדיקת השערה". שלושת תיקי ההשערות על המגש; בכל שלב רק
 * התיק של ההשערה הנבדקת פעיל ומואר, והאחרים חלשים יותר. אחרי תשובה
 * נכונה התיק מקבל חותמת — "הופרכה" (והוא מתעמעם) או "טרם הופרכה" — והפתק
 * של הידיעה עובר אליו. התשובה עצמה ניתנת באזור התוכן; המצלמה אינה זזה.
 */
export default function LightTable({ gltf, anchors, reduced }) {
  const { state } = useResearch()
  /* בשלב ההסבר (learn) השולחן במצב ההתחלתי: בלי תיק פעיל, בלי חותמות
     ובלי פתק מסומן. מצב המשחק עצמו נשמר, ומוצג שוב ב-practice. */
  const learn = state.scientificPhase === 'learn'
  const c = learn ? initialCheck : state.scientific
  const hyp = useMemo(() => (learn ? Object.fromEntries(sci.hypotheses.map((h) => [h.id, 'idle'])) : hypothesisStates(c)), [learn, c])
  const frameTex = useFrameTexture()

  const center = anchors.Scientific
  const cards = useMemo(() => Object.fromEntries(sci.hypotheses.map((h) => [h.id, anchors[`Hyp_${h.id}`]])), [anchors])
  const surfaceY = anchors.Notes.y

  /* מקומות המנוחה של הפתקים — שורה ממורכזת בחזית המגש */
  const rest = useMemo(
    () => sci.checks.map((_, i) => onSurface(center, yaw, ((sci.checks.length - 1) / 2 - i) * 0.17, -0.165, surfaceY - center.y + 0.001)),
    [center, surfaceY],
  )

  /* כרטיסי ההשערות: עותק חומר לכל כרטיס, כדי שאפשר יהיה לעמעם אותו */
  const cardMats = useMemo(() => {
    const out = {}
    for (const h of sci.hypotheses) {
      const mesh = gltf.nodes[`Hyp_Card_${h.id}`]
      mesh.material = mesh.material.clone()
      out[h.id] = mesh.material
      /* מיקום וקנה מידה הבסיסיים של הכרטיס — נשמרים פעם אחת, לא בכל רינדור */
      mesh.userData.base = { y: mesh.position.y, scale: mesh.scale.clone() }
      const tag = gltf.nodes[`Hyp_Tag_${h.id}`]
      if (tag) tag.visible = false // התגית היא HTML — ראו למטה
    }
    return out
  }, [gltf])

  /* התגית יושבת בתוך קבוצת הכרטיס (VisualGroup), כדי שתתרומם יחד איתו:
     המיקום שלה במערכת הצירים של הכרטיס */
  const tagLocal = useMemo(
    () => Object.fromEntries(sci.hypotheses.map((h) => [h.id, anchors[`HypTag_${h.id}`].clone().sub(cards[h.id]).applyAxisAngle(UP, -yaw)])),
    [anchors, cards],
  )

  /* ריחוף — רק בשלב המשחק, ורק על הכרטיס הפעיל שטרם נענה. מצבי המשחק
     קודמים לריחוף: כרטיס שהופרך או שנבחר אינו מתרומם. המצב נשמר ב-ref:
     אין setState בזמן שהסמן זז, ואין רינדור מחדש בגלל ריחוף. */
  const interactive = state.mode === 'scientific' && !learn
  const canHover = (id) => interactive && hyp[id] === 'active' && !c.isAnswered
  const hoveredHypothesisId = useRef(null)
  const lift = useRef(Object.fromEntries(sci.hypotheses.map((h) => [h.id, 0])))
  const visuals = useRef({})
  useEffect(() => {
    if (!interactive) hoveredHypothesisId.current = null
  }, [interactive])

  /* VisualGroup של התחנה: ציר הסיבוב במרכז התחנה; הקבוצה הפנימית מחזירה
     את מערכת הצירים לעולם, כך שכל מה שבתוכה נשאר במקומו כשאין ריחוף */
  const stationVisual = useRef(null)
  const stationInner = useRef(null)
  const negCenter = useMemo(() => center.clone().multiplyScalar(-1), [center])
  useLayoutEffect(() => {
    const inner = stationInner.current
    if (!inner) return
    const nodes = []
    gltf.scene.traverse((o) => STATION_NODES.test(o.name) && o.parent !== inner && nodes.push(o))
    for (const o of nodes) {
      inner.attach(o) // שומר על המיקום בעולם
      o.traverse((m) => m.isMesh && (m.raycast = noRaycast))
    }
  }, [gltf])

  /* isScientificHovered — הריחוף המשותף (אזור הפגיעה או כפתור התחנה).
     בתוך התחנה (גם בזמן שהמצלמה נכנסת אליה) הערך קפוא: אין אנימציית
     חזרה בזמן הכניסה, והתחנה אינה זזה בזמן המשחק */
  const isScientificHovered = state.hovered === 'scientific'
  const overviewNow = state.mode === 'overview' || state.mode === 'summary'
  const stationLift = useRef(0)
  /* בפיתוח בלבד: ערך הריחוף לבדיקות אוטומטיות */
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__rtStationLift = stationLift
  const panelMat = gltf.nodes.LightTable_Panel?.material

  const paper = gltf.materials.paper
  const groups = useRef([])
  const goals = useRef(rest.map((p) => p.clone()))
  const frames = useRef({})

  /* פתק של ידיעה שנבדקה עובר אל התיק של ההשערה שלה */
  useEffect(() => {
    sci.checks.forEach((item, i) => {
      goals.current[i] = c.results[item.id] ? slotOn(cards[item.id]) : rest[i].clone()
    })
  }, [c.results, cards, rest])

  useFrame((_, dt) => {
    if (state.mode !== 'scientific') {
      const target = overviewNow && isScientificHovered ? 1 : 0
      stationLift.current = reduced ? target : MathUtils.damp(stationLift.current, target, STATION_RATE, dt)
    }
    const sl = stationLift.current
    const sv = stationVisual.current
    if (sv) {
      sv.position.y = sl * STATION_LIFT
      sv.scale.setScalar(1 + sl * STATION_GROW)
    }
    if (panelMat && panelMat.userData.baseGlow === undefined) panelMat.userData.baseGlow = panelMat.emissiveIntensity
    if (panelMat) panelMat.emissiveIntensity = panelMat.userData.baseGlow + sl * 0.35

    const k = reduced ? 1 : Math.min(1, dt * 9)
    groups.current.forEach((grp, i) => grp && grp.position.lerp(goals.current[i], k))
    for (const h of sci.hypotheses) {
      /* מעבר יציב: damp לעבר 0 או 1, וממנו מיקום וקנה מידה מן הבסיס */
      const target = hoveredHypothesisId.current === h.id && canHover(h.id) ? 1 : 0
      const l = (lift.current[h.id] = reduced ? target : MathUtils.damp(lift.current[h.id], target, 14, dt))
      const v = visuals.current[h.id]
      if (v) {
        v.position.y = l * LIFT
        v.scale.setScalar(1 + l * GROW)
      }
      const mesh = gltf.nodes[`Hyp_Card_${h.id}`]
      const base = mesh.userData.base
      mesh.position.y = base.y + l * LIFT
      mesh.scale.copy(base.scale).multiplyScalar(1 + l * GROW)

      cardMats[h.id].color.lerp(TONE[hyp[h.id]], 0.1)
      const f = frames.current[h.id]
      if (f) f.opacity += (GLOW[hyp[h.id]] - f.opacity) * 0.12
    }
  })

  const current = !learn && !c.isCompleted ? sci.checks[c.step]?.id : null

  return (
    <group position={center}>
     <group name="VisualGroup" ref={stationVisual}>
      <group position={negCenter} ref={stationInner}>
      {/* תגיות ההשערות ומצבן — HTML חי על פני המגש */}
      {sci.hypotheses.map((h) => {
        const s = hyp[h.id]
        const result = c.results[h.id]
        return (
          /* קבוצה חיצונית קבועה: אינה זזה ואינה משנה קנה מידה */
          <group key={h.id} position={cards[h.id]} rotation-y={yaw}>
            {/* אזור הפגיעה היחיד של הכרטיס — שקוף, בגודל הכרטיס והתגית. רק הוא
                נבדק בקרן העכבר (לחלקים החזותיים אין מאזינים), ולכן מעבר בין
                התמונה, הכותרת והחותמת אינו מפעיל כניסה ויציאה חוזרות */}
            {interactive ? (
              <mesh
                name={`Hypothesis_${h.id}_Hitbox`}
                position={[0, 0.008, -0.045]}
                rotation-x={-Math.PI / 2}
                onPointerEnter={(e) => {
                  e.stopPropagation()
                  if (hoveredHypothesisId.current === h.id) return
                  hoveredHypothesisId.current = h.id
                }}
                onPointerLeave={(e) => {
                  e.stopPropagation()
                  if (hoveredHypothesisId.current === h.id) hoveredHypothesisId.current = null
                }}
              >
                <planeGeometry args={[0.24, 0.3]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            ) : null}

            {/* החלקים החזותיים — רק הם מתרוממים בריחוף */}
            <group name="VisualGroup" ref={(v) => (visuals.current[h.id] = v)}>
              <SurfaceLabel position={tagLocal[h.id]} width={190} height={58}>
                <div className={`rt-tag rt-tag--${s}`} dir="rtl">
                  <strong>{h.label}</strong>
                  <span>{h.text}</span>
                </div>
              </SurfaceLabel>
              <mesh position-y={0.0035} rotation-x={-Math.PI / 2} renderOrder={5}>
                <planeGeometry args={[0.27, 0.21]} />
                <meshBasicMaterial
                  ref={(m) => (frames.current[h.id] = m)}
                  map={frameTex}
                  color="#45e3df"
                  transparent
                  opacity={0}
                  blending={AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              {result ? (
                <SurfaceLabel position={[0, 0.006, -0.01]} width={result === 'refuted' ? 150 : 180} height={52}>
                  <div className={`rt-stamp${result === 'open' ? ' rt-stamp--open' : ''}`} aria-hidden="true">
                    {result === 'refuted' ? g.refuted : g.open}
                  </div>
                </SurfaceLabel>
              ) : null}
            </group>
          </group>
        )
      })}

      {/* הידיעות — פתקי נייר על המגש; הידיעה של השלב הנוכחי מסומנת */}
      {sci.checks.map((item, i) => {
        const result = c.results[item.id]
        const rel = result === 'refuted' ? 'refutes' : result === 'open' ? 'supports' : null
        return (
          <group
            key={item.id}
            /* המיקום נקבע פעם אחת כאן ומשם מנוהל ב-useFrame — prop של position
               היה מחזיר את הפתק למקום המנוחה בכל רינדור */
            ref={(grp) => {
              if (grp && !groups.current[i]) grp.position.copy(rest[i])
              groups.current[i] = grp
            }}
          >
            <group rotation-y={yaw + (i - 1) * 0.04}>
              <mesh castShadow receiveShadow material={paper}>
                <boxGeometry args={[NOTE.w, 0.0016, NOTE.d]} />
              </mesh>
              <SurfaceLabel position-y={0.0012} width={NOTE.w * 1000} height={NOTE.d * 1000}>
                <div className={`rt-note${state.mode === 'scientific' && current === item.id ? ' is-picked' : ''}${rel ? ` rt-note--${rel}` : ''}`} dir="rtl">
                  <strong>{item.evidence.label}</strong>
                  <span>{item.evidence.short}</span>
                  {rel ? (
                    <i className="rt-note__badge" aria-hidden="true">
                      <Icon name={rel === 'refutes' ? 'close' : 'check'} size={16} />
                    </i>
                  ) : null}
                </div>
              </SurfaceLabel>
            </group>
          </group>
        )
      })}
      </group>
     </group>
    </group>
  )
}
