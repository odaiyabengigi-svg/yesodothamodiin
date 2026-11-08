// מריץ את build_terrain.py ב-Blender (מצב רקע) ובונה את
// public/models/intelligence-terrain.glb ואת intelligence-terrain-map.webp —
// זירת הסימולטור "בונים תמונה מודיעינית" (מעגל המודיעין, פרק 1).
// נתיב Blender: משתנה הסביבה BLENDER, או התקנה סטנדרטית.
//
//   node scripts/cycle-simulator/build-model.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

function findBlender() {
  if (process.env.BLENDER) return process.env.BLENDER
  const roots = ['C:/Program Files/Blender Foundation', '/Applications/Blender.app/Contents/MacOS']
  for (const root of roots) {
    if (!existsSync(root)) continue
    if (existsSync(join(root, 'Blender'))) return join(root, 'Blender')
    const versions = readdirSync(root).filter((d) => /^Blender/.test(d)).sort().reverse()
    for (const v of versions) if (existsSync(join(root, v, 'blender.exe'))) return join(root, v, 'blender.exe')
  }
  return 'blender'
}

const script = fileURLToPath(new URL('./build_terrain.py', import.meta.url))
execFileSync(findBlender(), ['-b', '--factory-startup', '-P', script, '--'], { stdio: 'inherit' })
