import { useEffect, useMemo } from 'react'
import { CanvasTexture, Color, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'

/* הקיר שמאחורי השולחן, מחוץ למוקד: קיר עץ כהה, מדפים בצל, וחלון גדול
   מימין שממנו נכנס האור החם. הציור נעשה בקנבס קטן ומוגדל בשני שלבים —
   ההגדלה עצמה מטשטשת אותו, כמו רקע בצילום עם עומק שדה רדוד. */
function paintRoom() {
  const w = 192
  const h = 72
  const s = document.createElement('canvas')
  s.width = w
  s.height = h
  const g = s.getContext('2d')
  const wall = g.createLinearGradient(0, 0, 0, h)
  wall.addColorStop(0, '#140d09')
  wall.addColorStop(0.65, '#2a1c13')
  wall.addColorStop(1, '#3a281b')
  g.fillStyle = wall
  g.fillRect(0, 0, w, h)
  // מדפים וספרים בצל, משמאל
  g.fillStyle = 'rgba(8, 5, 3, 0.75)'
  g.fillRect(6, 6, 54, 66)
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(${60 + (i % 3) * 18}, ${36 + (i % 2) * 10}, 22, 0.5)`
    g.fillRect(9 + i * 5.6, 22 + (i % 4), 4.4, 16 - (i % 4))
    g.fillRect(9 + i * 5.6, 46 + (i % 3), 4.4, 14 - (i % 3))
  }
  // החלון: זוהר רך סביבו, שתי כנפיים בהירות ותריס דק
  const glow = g.createRadialGradient(140, 34, 6, 140, 34, 86)
  glow.addColorStop(0, 'rgba(255, 210, 150, 0.6)')
  glow.addColorStop(0.5, 'rgba(255, 190, 120, 0.18)')
  glow.addColorStop(1, 'rgba(255, 190, 120, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, w, h)
  const pane = g.createLinearGradient(0, 2, 0, 64)
  pane.addColorStop(0, '#fff3dc')
  pane.addColorStop(1, '#f6cf97')
  g.fillStyle = pane
  g.fillRect(112, 2, 27, 60)
  g.fillRect(142, 2, 27, 60)
  g.fillStyle = 'rgba(70, 46, 28, 0.42)'
  for (let y = 6; y < 62; y += 5) g.fillRect(112, y, 57, 1.2)
  g.fillStyle = '#3a271a'
  g.fillRect(139, 0, 3, 64)
  g.fillRect(108, 62, 66, 5)
  // אדן החלון והאור שנופל על הקיר מתחתיו
  const sill = g.createLinearGradient(0, 64, 0, h)
  sill.addColorStop(0, 'rgba(255, 196, 130, 0.35)')
  sill.addColorStop(1, 'rgba(255, 196, 130, 0)')
  g.fillStyle = sill
  g.fillRect(100, 64, 84, 8)

  let src = s
  for (const k of [4, 8]) {
    const c = document.createElement('canvas')
    c.width = w * k
    c.height = h * k
    const cg = c.getContext('2d')
    cg.imageSmoothingEnabled = true
    cg.imageSmoothingQuality = 'high'
    cg.drawImage(src, 0, 0, c.width, c.height)
    src = c
  }
  return src
}

export default function Backdrop() {
  const { geometry, material } = useMemo(() => {
    const map = new CanvasTexture(paintRoom())
    map.colorSpace = SRGBColorSpace
    return {
      geometry: new PlaneGeometry(6.4, 2.4),
      material: new MeshBasicMaterial({ map, color: new Color(1.6, 1.5, 1.4), fog: false }),
    }
  }, [])
  useEffect(
    () => () => {
      material.map.dispose()
      material.dispose()
      geometry.dispose()
    },
    [geometry, material],
  )
  return <mesh geometry={geometry} material={material} position={[-0.4, 1.12, -1.08]} raycast={() => null} />
}
