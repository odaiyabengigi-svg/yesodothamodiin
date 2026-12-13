// מפת הרקע של מסך בחירת הלומדה (src/shell/CourseSelect/assets/landing-map.svg):
// אזורי "מים" בכחול-אפור בהיר, קווי גובה חלשים, וקווי ניווט ומעגלי
// קואורדינטות דקים. נוצר פעם אחת, והפלט נשמר כקובץ SVG סטטי.
//   node tools/landing-map/build.mjs src/shell/CourseSelect/assets/landing-map.svg
import fs from 'node:fs'

const W = 1920, H = 942, STEP = 8
const out = process.argv[2]

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const rnd = mulberry32(7331)
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]] } for (let i = 0; i < 512; i++) P[i] = p[i & 255] }
const G = Array.from({ length: 256 }, () => { const a = rnd() * Math.PI * 2; return [Math.cos(a), Math.sin(a)] })
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
function perlin(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const g = (i, j) => G[P[(P[(xi + i) & 255] + yi + j) & 255]]
  const dot = (i, j) => { const [gx, gy] = g(i, j); return gx * (xf - i) + gy * (yf - j) }
  const u = fade(xf), v = fade(yf)
  const a = dot(0, 0) + u * (dot(1, 0) - dot(0, 0)), b = dot(0, 1) + u * (dot(1, 1) - dot(0, 1))
  return a + v * (b - a)
}
const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * perlin(x * f, y * f); f *= 2.03; a *= 0.5 } return s }
function height(x, y) {
  const sx = x / 520, sy = y / 520
  const qx = fbm(sx + 1.7, sy + 9.2, 4), qy = fbm(sx + 8.3, sy + 2.8, 4)
  return fbm(sx + 1.6 * qx, sy + 1.6 * qy, 6)
}

const M = 32, cols = Math.floor((W + 2 * M) / STEP) + 1, rows = Math.floor((H + 2 * M) / STEP) + 1
const grid = new Float32Array(cols * rows)
let min = Infinity, max = -Infinity
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const v = height(i * STEP - M, j * STEP - M); grid[j * cols + i] = v; if (v < min) min = v; if (v > max) max = v }

const CASES = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[0, 1], [3, 2]], [[0, 2]], [[3, 0]], [[3, 0]], [[0, 2]], [[3, 0], [2, 1]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], []]
function isolines(grid, cols, rows, level) {
  const segs = [], vOff = cols * rows
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = grid[j * cols + i], b = grid[j * cols + i + 1], c = grid[(j + 1) * cols + i + 1], d = grid[(j + 1) * cols + i]
    const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)
    const pairs = CASES[idx]; if (!pairs.length) continue
    const edge = (e) => e === 0 ? { key: j * cols + i, x: i + (level - a) / (b - a), y: j } : e === 1 ? { key: vOff + j * cols + i + 1, x: i + 1, y: j + (level - b) / (c - b) } : e === 2 ? { key: (j + 1) * cols + i, x: i + (level - d) / (c - d), y: j + 1 } : { key: vOff + j * cols + i, x: i, y: j + (level - a) / (d - a) }
    for (const [e1, e2] of pairs) segs.push([edge(e1), edge(e2)])
  }
  const byKey = new Map(); const add = (k, s) => { const l = byKey.get(k); l ? l.push(s) : byKey.set(k, [s]) }
  segs.forEach(([p, q], s) => { add(p.key, s); add(q.key, s) })
  const order = []; for (const l of byKey.values()) if (l.length === 1) order.push(l[0]); for (let s = 0; s < segs.length; s++) order.push(s)
  const used = new Uint8Array(segs.length), lines = []
  for (const s0 of order) {
    if (used[s0]) continue; used[s0] = 1
    let [p, q] = segs[s0]; if (byKey.get(q.key).length === 1 && byKey.get(p.key).length !== 1) [p, q] = [q, p]
    const pts = [p, q]; let tail = q
    for (;;) { const nx = byKey.get(tail.key).find((s) => !used[s]); if (nx === undefined) break; used[nx] = 1; const [u, v] = segs[nx]; tail = u.key === tail.key ? v : u; pts.push(tail) }
    const closed = pts.length > 3 && pts[pts.length - 1].key === pts[0].key; if (closed) pts.pop()
    lines.push({ pts, closed })
  }
  return lines
}
const r1 = (n) => Math.round(n)
function smooth(points, closed, minGap = 9) {
  const pts = []
  for (const p of points) { const x = p.x * STEP - M, y = p.y * STEP - M, l = pts[pts.length - 1]; if (l && Math.hypot(x - l[0], y - l[1]) < minGap) continue; pts.push([x, y]) }
  if (pts.length < 3) return null
  const f = ([x, y]) => `${r1(x)} ${r1(y)}`, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  if (closed) { let d = `M${f(mid(pts[pts.length - 1], pts[0]))}`; for (let i = 0; i < pts.length; i++) d += `Q${f(pts[i])} ${f(mid(pts[i], pts[(i + 1) % pts.length]))}`; return d + 'Z' }
  let d = `M${f(pts[0])}`; for (let i = 1; i < pts.length - 1; i++) d += `Q${f(pts[i])} ${f(mid(pts[i], pts[i + 1]))}`; return d + `L${f(pts[pts.length - 1])}`
}

// אזורי המים: הגבול של הרשת "גבוה", כך שכל אזור נסגר לפוליגון
const pad = new Float32Array(grid); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (i === 0 || j === 0 || i === cols - 1 || j === rows - 1) pad[j * cols + i] = max + 1
const q = (t) => min + (max - min) * t
const fills = (t) => isolines(pad, cols, rows, q(t)).filter((l) => l.closed && l.pts.length > 10).map((l) => smooth(l.pts, true, 4)).filter(Boolean).join('')
const water = fills(0.36), shallow = fills(0.43)
// קווי הגובה
const contour = []
const LEVELS = 10
for (let n = 1; n <= LEVELS; n++) {
  const lv = q(n / (LEVELS + 1))
  for (const l of isolines(grid, cols, rows, lv)) { if (l.pts.length < 8) continue; const d = smooth(l.pts, l.closed); if (d) contour.push({ d, major: n % 4 === 0 }) }
}
const minor = contour.filter((c) => !c.major).map((c) => c.d).join('')
const major = contour.filter((c) => c.major).map((c) => c.d).join('')

// קווי ניווט ומעגלי קואורדינטות — בין לוח הסריקה לכותרת
const T = [1020, 252]
const nav = `
<g fill="none" stroke="#2D9295" stroke-width="1" stroke-opacity=".32">
  <circle cx="${T[0]}" cy="${T[1]}" r="86"/>
  <circle cx="${T[0]}" cy="${T[1]}" r="44" stroke-opacity=".22"/>
  <path d="M${T[0]} 70V560M820 ${T[1]}H1240" stroke-dasharray="3 7" stroke-opacity=".28"/>
  <path d="M706 236L${T[0] - 86} ${T[1] - 4}" stroke-dasharray="2 6"/>
  <path d="M520 430Q860 300 1500 330" stroke-dasharray="4 8" stroke-opacity=".24"/>
  <path d="M1069 378Q1300 520 1650 600" stroke-dasharray="4 8" stroke-opacity=".18"/>
  <path d="M600 140Q900 80 1240 150" stroke-opacity=".12"/>
</g>
<g fill="#2D9295" fill-opacity=".55">
  <circle cx="${T[0]}" cy="${T[1]}" r="6"/>
</g>
<g fill="#F4F0E7" stroke="#2D9295" stroke-width="1.2" stroke-opacity=".55">
  <circle cx="706" cy="236" r="4.5"/>
  <circle cx="856" cy="246" r="3.5"/>
  <circle cx="1069" cy="378" r="4.5"/>
  <circle cx="1292" cy="330" r="3"/>
</g>`

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<path fill="#DCE7E8" fill-opacity=".38" d="${shallow}"/>
<path fill="#DCE7E8" fill-opacity=".62" d="${water}"/>
<path fill="none" stroke="#071D2D" stroke-opacity=".055" stroke-width="1" d="${minor}"/>
<path fill="none" stroke="#071D2D" stroke-opacity=".085" stroke-width="1.1" d="${major}"/>
<path fill="none" stroke="#7FA3AA" stroke-opacity=".5" stroke-width="1" d="${water}"/>
${nav}
</svg>`
fs.writeFileSync(out, svg)
console.log('bytes', svg.length, 'contours', contour.length)
