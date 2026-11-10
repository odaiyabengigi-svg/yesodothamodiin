// מריץ את build_dikw_stage.py ב-Blender (מצב רקע) ומרנדר את זירת
// "נתונים → מידע → ידע → תבונה" אל src/features/intelligence-cycle/assets/dikw.
// נתיב Blender: משתנה הסביבה BLENDER, או התקנה סטנדרטית של Blender.
//
//   node tools/dikw-stage/build.mjs                         # כל הרינדורים
//   node tools/dikw-stage/build.mjs --preview --out=<dir>   # רזולוציה נמוכה, לבדיקה
//   node tools/dikw-stage/build.mjs --only=close --states=2 # חלק מן הרינדורים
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

const script = fileURLToPath(new URL('./build_dikw_stage.py', import.meta.url))
const extra = process.argv.slice(2)
execFileSync(findBlender(), ['-b', '--factory-startup', '-P', script, '--', ...extra], { stdio: 'inherit' })
