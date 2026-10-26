import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
} from 'three'

/* חומרים וטקסטורות שהקוד יוצר. כולם נוצרים פעם אחת (createMaterials) —
   לא בכל רינדור — ומשוחררים (dispose) כשהסצנה יוצאת מן העמוד. */

export const COLORS = {
  gold: '#e7c46a',
  goldBright: '#ffd98a',
  teal: '#45e3df',
  coral: '#e8877a',
  cream: '#f6ecd2',
}

/* ---------- "כל מה שמחוץ לטבעת נעשה מעט כהה יותר" ----------
   מדים משותפים לכל החומרים: מרכז הטבעת ורדיוסה (במישור XZ) ועוצמת ההכהיה.
   החומרים של המפה, השולחן והחפצים מקבלים את הקטע הזה בזמן הקומפילציה. */
export function createBounds() {
  return {
    uBoundCenter: { value: new Vector2() },
    uBoundRadius: { value: 10 },
    uBoundAmount: { value: 0 },
  }
}

const BOUNDS_GLSL = /* glsl */ `
uniform vec2 uBoundCenter;
uniform float uBoundRadius;
uniform float uBoundAmount;
float boundsShade(vec3 w) {
  float d = length(w.xz - uBoundCenter);
  return 1.0 - uBoundAmount * smoothstep(uBoundRadius - 0.004, uBoundRadius + 0.03, d);
}
`

export function patchBounds(material, bounds) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bounds)
    shader.vertexShader =
      'varying vec3 vCptWorld;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  vCptWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 vCptWorld;\n' +
      BOUNDS_GLSL +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        'gl_FragColor.rgb *= boundsShade(vCptWorld);\n#include <dithering_fragment>',
      )
  }
  material.customProgramCacheKey = () => 'cpt-bounds'
  material.needsUpdate = true
  return material
}

/* ---------- טבעת הגבולות ----------
   הטבעת נבנתה ברדיוס בסיס אחד; כאן כל קודקוד זז לאורך הרדיוס שלו אל
   הרדיוס הנוכחי, כך שעובי הפליז נשאר זהה בכל גודל — בלי scale. */
export function patchRing(material, ring) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ring)
    shader.vertexShader =
      'uniform float uRingRadius;\nuniform float uRingBase;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  {
    float l = length(transformed.xz);
    transformed.xz = transformed.xz / max(l, 1e-4) * (uRingRadius + (l - uRingBase));
  }`,
      )
  }
  material.customProgramCacheKey = () => 'cpt-ring'
  material.needsUpdate = true
  return material
}

/* ---------- שכבות אור על המפה ----------
   line — רצועה: ליבה בהירה והילה רכה לרוחב (uv.y), חשיפה לאורך (uv.x),
          קו מקווקו (uDash), ושוליים כהים דקים לניגודיות על מפה בהירה (uEdge).
   zone — דיסק: מילוי רך שנמוג אל השפה, ושפה עדינה.
   dot  — נקודה מלאה עם שפה רכה. */
const MODES = { line: 0, zone: 1, dot: 2 }

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vW;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

const FRAG = /* glsl */ `
varying vec2 vUv;
varying vec3 vW;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uReveal;
uniform float uGlow;
uniform float uCore;
uniform float uEdge;
uniform float uDash;
uniform float uWhite;
${BOUNDS_GLSL}
void main() {
  vec3 col = uColor;
  float a;
#if MODE == 0
  float x = abs(vUv.y - 0.5) * 2.0;
  float core = 1.0 - smoothstep(uCore, uCore + 0.14, x);
  float halo = pow(1.0 - x, 1.7);
  float rim = smoothstep(uCore + 0.12, uCore + 0.24, x) * (1.0 - smoothstep(uCore + 0.36, uCore + 0.5, x));
  a = max(core, halo * uGlow);
  col = mix(col, vec3(1.0), core * uWhite);
  col = mix(col, vec3(0.1, 0.07, 0.04), rim * uEdge * (1.0 - core));
  a = max(a, rim * uEdge * 0.6);
  if (uDash > 0.0) a *= step(0.42, fract(vUv.x * uDash));
  a *= 1.0 - smoothstep(uReveal - 0.012, uReveal, vUv.x);
#elif MODE == 1
  float r = length(vUv - 0.5) * 2.0;
  float fill = (1.0 - smoothstep(0.05, 1.0, r)) * 0.42;
  float rim = smoothstep(0.84, 0.94, r) * (1.0 - smoothstep(0.95, 1.0, r));
  a = fill + rim * 0.75;
#else
  float r = length(vUv - 0.5) * 2.0;
  a = 1.0 - smoothstep(0.86, 1.0, r);
  col = mix(col, vec3(1.0), (1.0 - smoothstep(0.0, 0.55, r)) * 0.3);
#endif
  gl_FragColor = vec4(col * boundsShade(vW), a * uOpacity);
}
`

export function overlayMaterial(mode, color, bounds, extra = {}) {
  return new ShaderMaterial({
    uniforms: {
      ...bounds,
      uColor: { value: new Color(color) },
      uOpacity: { value: 0 },
      uReveal: { value: 1.05 },
      uGlow: { value: 0.45 },
      uCore: { value: 0.32 },
      uEdge: { value: 0 },
      uDash: { value: 0 },
      uWhite: { value: 0.22 },
      ...extra,
    },
    defines: { MODE: MODES[mode] },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
}

/* ---------- טקסטורות קנבס ---------- */

/** הילה רכה מעגלית — לזוהר שמתחת לסמן המטרה ולפעימה של נקודת התורפה */
export function glowTexture(ring = false) {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  if (ring) {
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(0.62, 'rgba(255,255,255,0.05)')
    grad.addColorStop(0.82, 'rgba(255,255,255,0.95)')
    grad.addColorStop(0.9, 'rgba(255,255,255,0.35)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
  } else {
    grad.addColorStop(0, 'rgba(255,255,255,0.9)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
  }
  g.fillStyle = grad
  g.fillRect(0, 0, s, s)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export function glowMaterial(tex, color) {
  return new MeshBasicMaterial({
    map: tex,
    color,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
}

/** הדפוס המודפס על כל אחת משלוש שכבות הזכוכית: גוף שקוף-למחצה וקווים */
function sheetCanvas(kind, linesOnly) {
  const w = 320
  const h = 240
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  if (linesOnly) {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
  } else {
    g.fillStyle = 'rgba(214, 232, 234, 0.32)'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(255,255,255,0.7)'
    g.lineWidth = 3
    g.strokeRect(4, 4, w - 8, h - 8)
  }
  const ink = { capabilities: '#e7c46a', connections: '#45e3df', weaknesses: '#e8877a' }[kind]
  g.strokeStyle = ink
  g.fillStyle = ink
  g.lineWidth = 4
  if (kind === 'capabilities') {
    for (const [x, y, r] of [[90, 80, 34], [210, 70, 28], [170, 165, 38]]) {
      g.globalAlpha = 0.35
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
      g.globalAlpha = 1
      g.stroke()
    }
  } else if (kind === 'connections') {
    const pts = [[60, 60], [150, 110], [250, 60], [110, 190], [240, 180]]
    g.beginPath()
    for (const [a, b] of [[0, 1], [1, 2], [1, 3], [1, 4]]) {
      g.moveTo(...pts[a])
      g.lineTo(...pts[b])
    }
    g.stroke()
    for (const [x, y] of pts) {
      g.beginPath()
      g.arc(x, y, 9, 0, Math.PI * 2)
      g.fill()
    }
  } else {
    g.beginPath()
    g.arc(160, 120, 46, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.moveTo(160, 92)
    g.lineTo(186, 140)
    g.lineTo(134, 140)
    g.closePath()
    g.fill()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export function sheetMaterial(kind) {
  const map = sheetCanvas(kind, false)
  const glow = sheetCanvas(kind, true)
  const m = new MeshStandardMaterial({
    map,
    transparent: true,
    roughness: 0.08,
    metalness: 0,
    envMapIntensity: 1.4,
    emissive: new Color('#ffffff'),
    emissiveMap: glow,
    emissiveIntensity: 0.15,
    depthWrite: false,
  })
  m.userData.textures = [map, glow]
  return m
}
